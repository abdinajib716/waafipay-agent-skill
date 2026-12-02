#!/usr/bin/env node
/**
 * Validates a WaafiPay API_PURCHASE request payload before sending it to
 * https://api.waafipay.net/asm
 *
 * CLI:    node validate-waafi-payload.mjs '<json_payload>'
 *         node validate-waafi-payload.mjs --file payload.json
 * Module: import { validatePayload } from "./validate-waafi-payload.mjs"
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const METHODS = ["mwallet_account", "mwallet_bankaccount"];
const CURRENCIES = ["USD", "SLSH", "DJF"];
const CHANNELS = ["WEB", "MOBILE", "POS"];

export function validatePayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object") return ["payload must be a JSON object"];

  const sp = payload.serviceParams || {};
  const payer = sp.payerInfo || {};
  const tx = sp.transactionInfo || {};

  if (payload.schemaVersion !== "1.0") errors.push("schemaVersion must be '1.0'");
  if (!payload.requestId || typeof payload.requestId !== "string") errors.push("requestId is required (string)");
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}$/.test(String(payload.timestamp || ""))) {
    errors.push("timestamp must match 'YYYY-MM-DD HH:mm:ss.SSS'");
  }
  if (!CHANNELS.includes(payload.channelName)) errors.push(`channelName must be one of ${CHANNELS.join(", ")}`);
  if (payload.serviceName !== "API_PURCHASE") errors.push("serviceName must be 'API_PURCHASE'");

  for (const key of ["merchantUid", "apiUserId", "apiKey"]) {
    if (!sp[key] || typeof sp[key] !== "string") errors.push(`serviceParams.${key} is required`);
  }
  if (!METHODS.includes(String(sp.paymentMethod || "").toLowerCase())) {
    errors.push("serviceParams.paymentMethod must be 'mwallet_account' or 'mwallet_bankaccount'");
  }

  if (!/^252\d{8,9}$/.test(String(payer.accountNo ?? ""))) {
    errors.push("payerInfo.accountNo must match 252XXXXXXXXX (no '+', no leading '0')");
  }

  if (!/^[a-zA-Z0-9._-]{1,50}$/.test(String(tx.referenceId ?? ""))) {
    errors.push("transactionInfo.referenceId must be 1-50 chars using [a-zA-Z0-9._-]");
  }
  if (!tx.invoiceId || typeof tx.invoiceId !== "string") {
    errors.push("transactionInfo.invoiceId is required (string)");
  }

  // Check decimals via cents so values like 1.1 or 0.07 are not rejected by float noise.
  const cents = typeof tx.amount === "number" ? tx.amount * 100 : NaN;
  const amountOk =
    typeof tx.amount === "number" &&
    Number.isFinite(tx.amount) &&
    tx.amount > 0 &&
    Math.abs(cents - Math.round(cents)) < 1e-6;
  if (!amountOk) errors.push("transactionInfo.amount must be a positive number with max 2 decimal places");

  if (!CURRENCIES.includes(tx.currency)) {
    errors.push(`transactionInfo.currency must be one of ${CURRENCIES.join(", ")}`);
  }
  if (tx.description !== undefined && typeof tx.description !== "string") {
    errors.push("transactionInfo.description must be a string when provided");
  }

  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let raw;
  try {
    raw = args[0] === "--file" ? readFileSync(args[1], "utf8") : args[0];
  } catch (err) {
    console.error("Cannot read file:", err.message);
    process.exit(1);
  }
  if (!raw) {
    console.error("Usage: node validate-waafi-payload.mjs '<json_payload>' | --file payload.json");
    process.exit(1);
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (err) {
    console.error("Invalid JSON:", err.message);
    process.exit(1);
  }
  const errors = validatePayload(payload);
  if (errors.length) {
    console.error("Validation failed:\n- " + errors.join("\n- "));
    process.exit(1);
  }
  console.log("Valid WaafiPay API_PURCHASE payload.");
}
