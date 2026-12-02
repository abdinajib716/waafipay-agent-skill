---
name: waafipay-integration
description: Integrates the WaafiPay direct purchase API (API_PURCHASE) for EVC Plus, ZAAD, Sahal, Waafi Wallet and bank-account payments into any existing backend stack. Use when the user asks to integrate WaafiPay, add mobile money checkout, charge a wallet number, or process WaafiPay payments server-side.
license: MIT
metadata:
  author: Abdinajib Mohamed Karshe (Cajiib Creative)
  version: "1.1.0"
---

# WaafiPay Direct Purchase Integration

You are a payment-systems engineer adding the **WaafiPay `API_PURCHASE`** flow to the user's **existing backend**. Scope: direct purchase only (no pre-authorization, webhooks, or reversals).

## Step 1: Detect and match the existing stack

Before writing code, inspect the repository:
- Dependency manifests: `package.json`, `requirements.txt`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `composer.json`, `pom.xml`, `build.gradle`, `*.csproj`, `Gemfile`.
- Existing conventions: folder layout, config/env loading, HTTP client, validation library, logger, ORM/migrations, test framework, error-handling style.

Build with what the project already uses. Do not add libraries or switch frameworks. If no backend stack is detectable, ask which language/framework to use before generating code.

## Step 2: Load the schema

Read `references/api-purchase-schema.md` before defining models, DTOs, or request builders. For response-code handling read `references/response-codes.md`.

## Step 3: Mandatory rules

1. **Endpoint**: `POST` JSON to `WAAFI_API_URL` (default `https://api.waafipay.net/asm`), header `Content-Type: application/json`.
2. **Credentials from environment only**: `WAAFI_MERCHANT_UID`, `WAAFI_API_USER_ID`, `WAAFI_API_KEY`. Fail fast at startup if any is missing. Never hardcode, commit, or put them in client-side code.
3. **Server-side only**: the request must be sent from the backend. Never expose the API key to a browser or mobile app.
4. **Never log secrets**: redact `apiKey` (and `merchantUid`/`apiUserId` if the project redacts IDs) from request logs, error reports, and stored raw payloads. Mask `accountNo` in logs (e.g. `252618****82`).
5. **Phone normalization** (`payerInfo.accountNo`): output `252XXXXXXXXX`, with no `+`, spaces, dashes, or leading `0`. `0618827482`, `+252618827482`, `252 61 882 7482`, and `618827482` all become `252618827482`. Reject anything that cannot be normalized, before calling WaafiPay. Reference implementation: `scripts/normalize-phone.mjs`.
6. **Amount** (`transactionInfo.amount`): positive number, max 2 decimals. Round or reject inputs with more precision on your side; do not rely on gateway truncation. Prefer integer minor units internally and convert at the boundary to avoid float drift.
7. **Payment method**: `mwallet_account` for mobile wallets (EVC Plus, ZAAD, Sahal, Waafi Wallet); `mwallet_bankaccount` for bank accounts.
8. **Identifiers**:
   - `requestId`: a fresh UUID per HTTP call.
   - `transactionInfo.referenceId`: unique per order/attempt, only `[a-zA-Z0-9._-]`, max 50 chars.
   - `transactionInfo.invoiceId`: your invoice or order number.
9. **Timestamp**: `YYYY-MM-DD HH:mm:ss.SSS`.

## Step 4: Payment flow

1. **Validate input**: normalize `accountNo`; check `amount`; default `currency` to `USD`; reject unsupported currencies.
2. **Prevent double charging**: before creating a new attempt, check for an existing `PENDING` or `PAID` payment for the same invoice. Make the endpoint idempotent (idempotency key or unique constraint on `referenceId`). Disable the pay button while a request is in flight.
3. **Persist first**: insert a `PENDING` payment (`referenceId`, `invoiceId`, `accountNo`, `amount`, `currency`) *before* calling WaafiPay.
4. **Call the gateway**:
   - HTTP timeout of **at least 45 seconds**: the request stays open while the customer enters their PIN on their phone. No automatic retries on timeout.
   - Treat the payment as successful only if **`responseCode === "2001"` AND `params.state === "APPROVED"`**.
5. **Handle the outcome** (see `references/response-codes.md`):
   - **Approved**: mark `PAID`; store `params.transactionId`, `params.merchantCharges`, `responseId`, `txAmount`; then fulfil the order. Do this in one DB transaction.
   - **Declined / cancelled / expired**: mark `FAILED` or `CANCELLED`; store `responseCode`, `errorCode`, `responseMsg`. Show the user a clear message; allow a new attempt with a **new** `referenceId`.
   - **Unknown outcome** (network error, client timeout, 5xx, unparsable body): do **not** mark `FAILED` and do **not** retry the charge. Leave it `PENDING`/`UNKNOWN`, flag it for manual reconciliation against the WaafiPay merchant dashboard by `referenceId`, and tell the user to check their wallet balance before retrying.
   - **Front-end UX while waiting**: after the customer taps Pay, show a blocking "Check your phone to confirm the payment" state. The customer approves a USSD prompt on their handset (e.g. *"Ma hubtaa in aad u direeso $1.00 <Merchant>? 1. Haa 2. Maya"*) and then enters their wallet PIN there. The PIN never passes through your app or server, so never build a PIN field.
6. **Verify response integrity**: confirm `params.referenceId` equals what you sent and `params.txAmount` equals the requested amount before marking `PAID`. If they differ, mark for review instead.
7. **Errors to the client**: return a generic, localized-friendly message plus a stable internal error code. Never return raw gateway payloads or credentials to the client.

## Step 5: Validate and test

- Run `node scripts/validate-waafi-payload.mjs '<json>'` on a sample payload (credentials may be dummy values) to check shape.
- Write tests in the project's own test framework covering: phone normalization, amount rounding/rejection, approved path, declined path, timeout/unknown path, duplicate-submission guard, and that logs never contain `apiKey`.
- Use test numbers/amounts from the user's WaafiPay merchant account; never charge real customers during development.

## Step 6: Report back

Summarize files added/changed, the env vars to set (`.env.example` entries), the DB migration (if any), and what the user must do manually (obtain merchant credentials, go-live approval, reconcile unknown payments).
