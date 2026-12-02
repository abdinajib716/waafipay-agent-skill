# WaafiPay `API_PURCHASE` Schema Reference

**Endpoint:** `POST https://api.waafipay.net/asm`
**Header:** `Content-Type: application/json`

## Request payload

```json
{
  "schemaVersion": "1.0",
  "requestId": "6f1c2a40-7a53-4a2e-9d07-3f1b2f0f9a11",
  "timestamp": "2026-11-26 14:00:00.000",
  "channelName": "WEB",
  "serviceName": "API_PURCHASE",
  "serviceParams": {
    "merchantUid": "YOUR_MERCHANT_UID",
    "apiUserId": "YOUR_API_USER_ID",
    "apiKey": "YOUR_API_KEY",
    "paymentMethod": "mwallet_account",
    "payerInfo": {
      "accountNo": "252618827482"
    },
    "transactionInfo": {
      "referenceId": "ORD-12334",
      "invoiceId": "INV-7896504",
      "amount": 1.00,
      "currency": "USD",
      "description": "Order ORD-12334"
    }
  }
}
```

## Request fields

| Field path | Type | Required | Rules |
|---|---|---|---|
| `schemaVersion` | string | Yes | Always `"1.0"` |
| `requestId` | string | Yes | Unique per HTTP call (UUID) |
| `timestamp` | string | Yes | `YYYY-MM-DD HH:mm:ss.SSS` |
| `channelName` | string | Yes | `"WEB"`, `"MOBILE"`, or `"POS"` |
| `serviceName` | string | Yes | Always `"API_PURCHASE"` |
| `serviceParams.merchantUid` | string | Yes | From `WAAFI_MERCHANT_UID` |
| `serviceParams.apiUserId` | string | Yes | From `WAAFI_API_USER_ID` |
| `serviceParams.apiKey` | string | Yes | From `WAAFI_API_KEY`. Secret, never log |
| `serviceParams.paymentMethod` | string | Yes | `"mwallet_account"` or `"mwallet_bankaccount"` |
| `serviceParams.payerInfo.accountNo` | string | Yes | `252XXXXXXXXX`, no `+`, no leading `0` |
| `serviceParams.transactionInfo.referenceId` | string | Yes | Unique, `[a-zA-Z0-9._-]`, max 50 chars |
| `serviceParams.transactionInfo.invoiceId` | string | Yes | Merchant invoice identifier |
| `serviceParams.transactionInfo.amount` | number | Yes | Positive, max 2 decimals |
| `serviceParams.transactionInfo.currency` | string | Yes | `"USD"`, `"SLSH"`, `"DJF"` |
| `serviceParams.transactionInfo.description` | string | No | Free text shown on the transaction |

## Approved response (`responseCode: "2001"`)

```json
{
  "schemaVersion": "1.0",
  "timestamp": "2026-11-26 14:00:08.110",
  "responseId": "482910",
  "responseCode": "2001",
  "errorCode": "0",
  "responseMsg": "RCS_SUCCESS",
  "params": {
    "accountNo": "252618****82",
    "accountType": "MWALLET_ACCOUNT",
    "state": "APPROVED",
    "merchantCharges": "0.01",
    "referenceId": "ORD-12334",
    "transactionId": "99817263",
    "txAmount": "1.0"
  }
}
```

## Response fields

| Field path | Type | Description |
|---|---|---|
| `responseCode` | string | `"2001"` = approved; anything else = not approved |
| `errorCode` | string | `"0"` on success; sub-code on failure |
| `responseMsg` | string | `RCS_SUCCESS` or the decline reason |
| `responseId` | string | Gateway response identifier |
| `params.state` | string | Must equal `"APPROVED"` to confirm capture |
| `params.transactionId` | string | WaafiPay transaction ID (store it) |
| `params.referenceId` | string | Echo of your `referenceId`; compare before marking paid |
| `params.merchantCharges` | string | Gateway fee charged to the merchant |
| `params.txAmount` | string | Processed amount; compare with requested amount |
| `params.accountNo` | string | Masked payer account |

All response values arrive as **strings**. Parse numbers explicitly; compare amounts as decimals, not floats.

## Success condition

```
responseCode === "2001"  AND  params.state === "APPROVED"
```

Anything else is not a success. See `response-codes.md`.
