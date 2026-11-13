# Skills in this repo

Three skills, meant to be used in this order for the "generate a new test suite from a checklist" workflow — plus one that's a standing persona for everything else.

1. **`generate-qa-tests`** — paste a QA checklist in, get Playwright spec/config/documentation files out. Use this to bootstrap a new feature's test folder from scratch.
2. **`verify-test-scripts`** — run after `generate-qa-tests` (or after any manual edit to spec files). Static-audits and dry-runs the generated `.spec.js` files for missing `await`s, fragile selectors, false-positive assertions, and syntax errors; auto-fixes what it finds.
3. **`scorefit-qa-architect`** — the standing senior-QA-engineer persona for this repo. Use it for anything that creates, restructures, or reviews the suite: writing tests by hand, enforcing the folder/naming conventions, or running a full architecture/code-quality audit (see the "Architecture audit" section in its `SKILL.md`). `generate-qa-tests` output should still follow this skill's layout and readability rules even though it's a separate invocation.
