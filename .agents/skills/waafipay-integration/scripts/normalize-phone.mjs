#!/usr/bin/env node
/**
 * Normalizes a Somali mobile number to WaafiPay format: 252XXXXXXXXX
 * (no '+', no spaces, no leading '0').
 *
 * CLI:    node normalize-phone.mjs "+252 61 882 7482"
 * Module: import { normalizePhone } from "./normalize-phone.mjs"
 *
 * Returns the normalized string, or null if the number is invalid.
 */
export function normalizePhone(input) {
  if (input === null || input === undefined) return null;
  let digits = String(input).trim().replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (!/^\d+$/.test(digits)) return null;

  if (digits.startsWith("252")) {
    // already international
  } else if (digits.startsWith("0")) {
    digits = "252" + digits.slice(1);
  } else {
    digits = "252" + digits;
  }

  // 252 + 8 or 9 subscriber digits
  return /^252\d{8,9}$/.test(digits) ? digits : null;
}

import { fileURLToPath } from "node:url";
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const raw = process.argv[2];
  if (!raw) {
    console.error('Usage: node normalize-phone.mjs "<phone>"');
    process.exit(1);
  }
  const out = normalizePhone(raw);
  if (!out) {
    console.error("Invalid phone number");
    process.exit(1);
  }
  console.log(out);
}
