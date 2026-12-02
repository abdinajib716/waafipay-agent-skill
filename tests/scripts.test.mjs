import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizePhone } from "../.agents/skills/waafipay-integration/scripts/normalize-phone.mjs";
import { validatePayload } from "../.agents/skills/waafipay-integration/scripts/validate-waafi-payload.mjs";

const sample = () =>
  JSON.parse(readFileSync(new URL("../.agents/skills/waafipay-integration/assets/sample-payload.json", import.meta.url), "utf8"));

test("normalizePhone accepts common formats", () => {
  for (const input of ["0618827482", "+252618827482", "252618827482", "618827482", "+252 61 882 7482", "00252618827482", "061-882-7482"]) {
    assert.equal(normalizePhone(input), "252618827482", input);
  }
});

test("normalizePhone rejects bad input", () => {
  for (const input of ["", null, undefined, "abc", "12", "+25261", "252618827482999"]) {
    assert.equal(normalizePhone(input), null, String(input));
  }
});

test("sample payload is valid", () => {
  assert.deepEqual(validatePayload(sample()), []);
});

test("amount rules", () => {
  for (const ok of [1, 1.1, 0.07, 25.5, 100.25]) {
    const p = sample(); p.serviceParams.transactionInfo.amount = ok;
    assert.deepEqual(validatePayload(p), [], String(ok));
  }
  for (const bad of [0, -1, 1.005, "1.00", NaN, null]) {
    const p = sample(); p.serviceParams.transactionInfo.amount = bad;
    assert.ok(validatePayload(p).length > 0, String(bad));
  }
});

test("rejects bad phone, reference, currency, method, timestamp", () => {
  const cases = [
    (p) => (p.serviceParams.payerInfo.accountNo = "+252618827482"),
    (p) => (p.serviceParams.payerInfo.accountNo = "0618827482"),
    (p) => (p.serviceParams.transactionInfo.referenceId = "bad id!"),
    (p) => (p.serviceParams.transactionInfo.currency = "EUR"),
    (p) => (p.serviceParams.paymentMethod = "card"),
    (p) => (p.timestamp = "2026-11-26T14:00:00Z"),
    (p) => (p.channelName = "APP"),
    (p) => delete p.serviceParams.apiKey,
    (p) => delete p.serviceParams.transactionInfo.invoiceId,
  ];
  for (const mutate of cases) {
    const p = sample(); mutate(p);
    assert.ok(validatePayload(p).length > 0);
  }
});
