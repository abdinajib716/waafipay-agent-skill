# WaafiPay Agent Skill

An open-standard **Agent Skill (`SKILL.md`)** that teaches AI coding agents (Claude Code, OpenAI Codex CLI, Gemini CLI, Cursor, GitHub Copilot) to integrate the **WaafiPay Direct Purchase API (`API_PURCHASE`)** into **your existing backend**, whatever the stack (Node.js, Python, Rust, PHP, Go, Java, .NET, and more).

Covers EVC Plus, ZAAD, Sahal, Waafi Wallet and bank-account payments.

## Demo

![WaafiPay API_PURCHASE demo: checkout, USSD confirmation, PIN, approved payment](demo/waafipay-demo.gif)

A simulated end-to-end purchase: the customer picks a wallet (EVC Plus · Hormuud, ZAAD · Telesom, Sahal · Golis, Jeeb · Somnet), enters `252619821172`, confirms the USSD prompt *"Ma hubtaa in aad u direeso $1.00 Cajiib Demo Store?"* with **1. Haa**, enters the PIN, and the payment is approved (`responseCode: "2001"`, `state: "APPROVED"`). Full-quality video: [`demo/waafipay-demo.mp4`](demo/waafipay-demo.mp4) · TikTok/Reels 9:16: [`demo/waafipay-demo-tiktok.mp4`](demo/waafipay-demo-tiktok.mp4).

> The demo is a simulation with sample data. No real API call or payment is made.

## What's inside

| Path | Purpose |
|---|---|
| `.agents/skills/waafipay-integration/SKILL.md` | Agent instructions: detect stack, enforce rules, safe payment flow |
| `references/api-purchase-schema.md` | Exact request/response schema and field rules |
| `references/response-codes.md` | Mapping of gateway outcomes to internal statuses and retry rules |
| `scripts/normalize-phone.mjs` | Normalizes phone numbers to `252XXXXXXXXX` |
| `scripts/validate-waafi-payload.mjs` | Validates a payload before sending |
| `assets/sample-payload.json` | Dummy-credential sample request |
| `tests/` | Tests for the scripts (`npm test`) |
| `demo/` | Demo video (MP4 + GIF) and the source scene used to render it |

## Built-in safety rules

- Stack-agnostic: reuses your framework, HTTP client, validation and ORM.
- Credentials from environment variables only; never logged, never client-side.
- Phone normalization and strict amount validation before any gateway call.
- Success only when `responseCode === "2001"` **and** `params.state === "APPROVED"`.
- Response integrity checks (`referenceId` and amount echo).
- Duplicate-charge guard and idempotency; no retry on timeout.
- "Unknown outcome" state with manual reconciliation instead of guessing.
- 45-second minimum timeout so customers can enter their PIN.

## Installation

**Gemini CLI**
```bash
gemini skills install https://github.com/abdinajib716/waafipay-agent-skill.git
```

**OpenAI Codex CLI / Cursor / cross-agent (skills.sh)**
```bash
npx skills add abdinajib716/waafipay-agent-skill
```

**Claude Code**
```bash
git clone https://github.com/abdinajib716/waafipay-agent-skill.git /tmp/waafipay-skill \
  && mkdir -p .claude/skills \
  && cp -r /tmp/waafipay-skill/.agents/skills/waafipay-integration .claude/skills/
```

## Usage

Add the variables from `.env.example` to your project, then prompt your agent:

> Integrate WaafiPay payment checkout into my existing backend using my current database and API setup.

## Development

```bash
npm test
node .agents/skills/waafipay-integration/scripts/validate-waafi-payload.mjs --file .agents/skills/waafipay-integration/assets/sample-payload.json
```

## Disclaimer

Unofficial community skill, not affiliated with WaafiPay. Verify field rules and response codes against your merchant documentation before going live.

## License

MIT © Abdinajib Mohamed Karshe
