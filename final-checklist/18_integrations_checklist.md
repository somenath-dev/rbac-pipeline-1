# 18 — Integrations Manual & Automation QA Checklist

This checklist translates the ScoreFit Third-Party Integrations specification (`docs/business-specification/18-integrations.md`) into an executable QA checklist with Playwright automation guidelines.

---

## 📋 Module Overview & Test Objectives
- **Target Routes**: `/settings/integrations`, `/integrations/biometric`, `/integrations/payment-gateway`
- **Coverage**: Payment Gateway Setup (Razorpay, Stripe), Biometric Device Cloud Gateways (ZKTeco ADMS), WhatsApp/SMS Gateway Providers, and Webhook Ingestion.

---

## 1. Positive Flow Checklist (Happy Path)

**Goal:** Verify API credential validation, webhook handshakes, biometric device sync, and communication channels.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INT-POS-01` | Connect Payment Gateway (Razorpay / Stripe) | Admin on `/settings/integrations`. | 1. Enter Key ID and Key Secret.<br>2. Click "Test Connection".<br>3. Save credentials. | Connection test returns Success; gateway status updates to `Connected`. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-02` | Biometric Device Cloud Gateway Registration | ZKTeco ADMS device available. | 1. Navigate to `/integrations/biometric`.<br>2. Add Device Serial Number, Branch, and IP.<br>3. Save. | Cloud endpoint URL generated; device registers and shows `Online` heartbeat status. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-POS-03` | WhatsApp Business Cloud API Integration | Meta developer credentials. | 1. Configure Phone Number ID and System User Access Token.<br>2. Send test WhatsApp message. | Test message received on recipient phone; status shows `Active`. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 2. Negative Flow Checklist (Error Handling & Invalid Keys)

**Goal:** Prevent malformed API keys, invalid webhook secrets, and broken integrations.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INT-NEG-01` | Invalid Payment Gateway API Secret | Navigated to Gateway settings. | 1. Enter invalid API secret.<br>2. Click "Test Connection". | System displays error: `"Authentication failed. Please verify API keys."` Save is blocked. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-NEG-02` | Invalid Webhook Signature on Ingestion | Webhook endpoint active. | 1. Dispatch simulated payment webhook with invalid cryptographic signature. | Server rejects request with HTTP `400 Bad Request` / `"Invalid signature"`. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 3. Edge Case Checklist (Boundaries & Concurrency)

**Goal:** Verify webhook replay attacks and gateway outage fallbacks.

| Test Case ID | Scenario | Pre-conditions | Execution Steps | Expected Result | Manual Check | Automation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `TC-INT-EDGE-01` | Webhook Replay Attack Prevention | Valid webhook payload. | 1. Re-send identical timestamped payload 1 hour later. | Server detects expired timestamp (>5 min drift); rejects payload. | - [ ] Pass<br>- [ ] Fail | `Pending` |
| `TC-INT-EDGE-02` | Biometric Hardware Heartbeat Timeout | Device offline for 15 minutes. | 1. Simulate loss of device heartbeat. | UI device status changes from `Online` to `Offline` with warning badge. | - [ ] Pass<br>- [ ] Fail | `Pending` |

---

## 4. Playwright Automation Guidelines: Integrations

1. **Page Objects:** `IntegrationsPage.js`.
