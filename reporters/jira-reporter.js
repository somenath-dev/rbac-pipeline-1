const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

class JiraReporter {
  constructor(options = {}) {
    this.baseUrl = process.env.JIRA_BASE_URL;
    this.email = process.env.JIRA_USER_EMAIL;
    this.apiToken = process.env.JIRA_API_TOKEN;
    this.projectKey = process.env.JIRA_PROJECT_KEY || options.projectKey || '';
    this.enabled = !!(this.baseUrl && this.email && this.apiToken);
    this.results = new Map();

    if (!this.enabled) {
      console.warn('[Jira Reporter] Disabled — missing JIRA_BASE_URL, JIRA_USER_EMAIL, or JIRA_API_TOKEN');
    }
  }

  get auth() {
    return {
      username: this.email,
      password: this.apiToken,
    };
  }

  get headers() {
    const token = Buffer.from(`${this.email}:${this.apiToken}`).toString('base64');
    return {
      Authorization: `Basic ${token}`,
      'Content-Type': 'application/json',
    };
  }

  extractJiraKey(title) {
    const match = title.match(/\[([A-Z]+-\d+)\]/);
    return match ? match[1] : null;
  }

  onBegin(config, suite) {
    this.config = config;
    this.startTime = new Date();
  }

  onTestEnd(test, result) {
    const jiraKey = this.extractJiraKey(test.title) || this.extractJiraKey(test.parent?.title);
    if (!jiraKey) return;

    if (!this.results.has(jiraKey)) {
      this.results.set(jiraKey, []);
    }

    this.results.get(jiraKey).push({
      title: test.title,
      status: result.status,
      duration: result.duration,
      steps: result.steps,
      errors: result.errors,
      attachments: result.attachments,
      retries: result.retry,
    });
  }

  async onEnd(result) {
    if (!this.enabled || this.results.size === 0) return;

    console.log(`[Jira Reporter] Updating ${this.results.size} Jira issue(s)...`);

    for (const [jiraKey, tests] of this.results.entries()) {
      try {
        await this.updateJiraIssue(jiraKey, tests);
        console.log(`[Jira Reporter] ✓ Updated ${jiraKey}`);
      } catch (err) {
        console.error(`[Jira Reporter] ✗ Failed to update ${jiraKey}:`, err.message);
      }
    }
  }

  async updateJiraIssue(jiraKey, tests) {
    const comment = this.buildGherkinComment(tests);
    await this.addComment(jiraKey, comment);

    for (const test of tests) {
      if (test.attachments && test.attachments.length > 0) {
        await this.uploadAttachments(jiraKey, test.attachments);
      }
    }
  }

  buildGherkinComment(tests) {
    const now = new Date().toISOString();
    const passed = tests.filter(t => t.status === 'passed').length;
    const failed = tests.filter(t => t.status === 'failed').length;
    const skipped = tests.filter(t => t.status === 'skipped').length;
    const total = tests.length;

    const statusIcon = failed > 0 ? '❌' : '✅';
    const overallStatus = failed > 0 ? 'FAILED' : 'PASSED';

    let adf = {
      version: 1,
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: `${statusIcon} Automated Test Report — ${overallStatus}` }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: `Run Date: ${now}`, marks: [{ type: 'em' }] },
          ],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: `Summary: `, marks: [{ type: 'strong' }] },
            { type: 'text', text: `${passed} passed, ${failed} failed, ${skipped} skipped (${total} total)` },
          ],
        },
      ],
    };

    for (const test of tests) {
      const testStatusIcon = test.status === 'passed' ? '✅' : test.status === 'failed' ? '❌' : '⏭️';

      adf.content.push({
        type: 'heading',
        attrs: { level: 3 },
        content: [{ type: 'text', text: `${testStatusIcon} ${test.title}` }],
      });

      adf.content.push({
        type: 'paragraph',
        content: [
          { type: 'text', text: `Status: ${test.status.toUpperCase()} | Duration: ${(test.duration / 1000).toFixed(2)}s` },
        ],
      });

      if (test.steps && test.steps.length > 0) {
        adf.content.push({
          type: 'heading',
          attrs: { level: 4 },
          content: [{ type: 'text', text: 'Steps (Gherkin)' }],
        });

        const gherkinSteps = this.convertToGherkin(test.steps);
        adf.content.push({
          type: 'codeBlock',
          attrs: { language: 'gherkin' },
          content: [{ type: 'text', text: gherkinSteps }],
        });
      }

      if (test.errors && test.errors.length > 0) {
        adf.content.push({
          type: 'heading',
          attrs: { level: 4 },
          content: [{ type: 'text', text: '🔴 Error Details' }],
        });

        for (const error of test.errors) {
          const errorMsg = error.message || error.stack || String(error);
          adf.content.push({
            type: 'codeBlock',
            attrs: { language: 'text' },
            content: [{ type: 'text', text: errorMsg.substring(0, 2000) }],
          });
        }
      }

      if (test.attachments && test.attachments.length > 0) {
        const mediaAttachments = test.attachments.filter(
          a => a.contentType?.startsWith('image/') || a.contentType?.startsWith('video/')
        );
        if (mediaAttachments.length > 0) {
          adf.content.push({
            type: 'paragraph',
            content: [
              { type: 'text', text: `📎 ${mediaAttachments.length} attachment(s) uploaded (screenshots/videos)`, marks: [{ type: 'em' }] },
            ],
          });
        }
      }
    }

    adf.content.push({
      type: 'rule',
    });

    adf.content.push({
      type: 'paragraph',
      content: [
        { type: 'text', text: '— Automated by Playwright + Jira Reporter', marks: [{ type: 'em' }] },
      ],
    });

    return adf;
  }

  convertToGherkin(steps, indent = 0) {
    let lines = [];
    const prefix = '  '.repeat(indent);

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const stepStatus = step.error ? '❌' : '✅';
      const keyword = this.inferGherkinKeyword(step.title, i);
      const duration = step.duration ? ` (${(step.duration / 1000).toFixed(2)}s)` : '';

      lines.push(`${prefix}${stepStatus} ${keyword} ${step.title}${duration}`);

      if (step.steps && step.steps.length > 0) {
        lines.push(this.convertToGherkin(step.steps, indent + 1));
      }
    }

    return lines.join('\n');
  }

  inferGherkinKeyword(title, index) {
    const lower = title.toLowerCase();
    if (lower.startsWith('given') || lower.includes('navigate') || lower.includes('open') || lower.includes('go to')) {
      return 'Given';
    }
    if (lower.startsWith('when') || lower.includes('click') || lower.includes('fill') || lower.includes('type') || lower.includes('select') || lower.includes('press')) {
      return 'When';
    }
    if (lower.startsWith('then') || lower.includes('expect') || lower.includes('assert') || lower.includes('should') || lower.includes('verify') || lower.includes('visible')) {
      return 'Then';
    }
    if (index === 0) return 'Given';
    return 'And';
  }

  async addComment(issueKey, adfBody) {
    const url = `${this.baseUrl}/rest/api/3/issue/${issueKey}/comment`;
    await axios.post(
      url,
      { body: adfBody },
      { headers: this.headers }
    );
  }

  async uploadAttachments(issueKey, attachments) {
    const url = `${this.baseUrl}/rest/api/3/issue/${issueKey}/attachments`;
    const token = Buffer.from(`${this.email}:${this.apiToken}`).toString('base64');

    for (const attachment of attachments) {
      if (!attachment.path || !fs.existsSync(attachment.path)) continue;

      const form = new FormData();
      form.append('file', fs.createReadStream(attachment.path), {
        filename: path.basename(attachment.path),
        contentType: attachment.contentType || 'application/octet-stream',
      });

      try {
        await axios.post(url, form, {
          headers: {
            ...form.getHeaders(),
            Authorization: `Basic ${token}`,
            'X-Atlassian-Token': 'no-check',
          },
        });
      } catch (err) {
        console.warn(`[Jira Reporter] Could not upload ${attachment.path}: ${err.message}`);
      }
    }
  }
}

module.exports = JiraReporter;
