# Response Handling Guide

Map every gateway outcome to one internal status. Codes below are those documented for WaafiPay; unlisted codes must fall through to the generic rule. Confirm the full list in your merchant documentation.

| Outcome | Detection | Internal status | Retry charge? |
|---|---|---|---|
| Approved | `responseCode == "2001"` and `params.state == "APPROVED"` | `PAID` | n/a |
| Customer cancelled PIN prompt | `5306` (`RCS_HPP_USERACTION_CANCELLED`) | `CANCELLED` | Yes, new `referenceId` |
| Request expired | `5307` (`RCS_HPPTOKEN_EXPIRED`) | `FAILED` | Yes, new `referenceId` |
| Service not enabled on merchant | `5308` (`RCS_HPP_SUBSCRIPTION_ISNOT_ENABLED`) | `FAILED` | No. Contact WaafiPay |
| Customer did not enter PIN in time | `5309` (`RCS_HPP_USERACTION_TIMEOUT`) | `FAILED` | Yes, new `referenceId` |
| Other `4xxx`/`5xxx` (insufficient balance, wrong PIN, invalid account) | `responseCode != "2001"` | `FAILED` | Yes, after user fixes the cause |
| `2001` but `state != "APPROVED"` | both checked | `UNKNOWN` (review) | No |
| Network error, client timeout, HTTP 5xx, unparsable body | no valid response | `UNKNOWN` (review) | **No**. Reconcile first |

## Rules

- Always store `responseCode`, `errorCode`, `responseMsg` for non-approved outcomes.
- `UNKNOWN` means money may have moved. Reconcile by `referenceId` in the WaafiPay merchant dashboard before allowing another charge for the same invoice.
- Never reuse a `referenceId` after a failed attempt.
- User-facing messages by category (suggested):
  - Cancelled: "Payment was cancelled. You can try again."
  - Timeout/expired: "You did not confirm in time. Please try again."
  - Failed (other): "Payment could not be completed. Check your balance and PIN, then try again."
  - Unknown: "We could not confirm your payment. Check your wallet balance before trying again."
