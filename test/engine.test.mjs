import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_ROSTER, auditSubcontractors } from "../src/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "cli.mjs");

test("expired GL puts vendor on HOLD_PAYMENT", () => {
  const res = auditSubcontractors(DEFAULT_ROSTER);
  const roofing = res.vendors.find((v) => v.name.includes("BlueRidge"));
  assert.equal(roofing.status, "HOLD_PAYMENT");
  assert.ok(roofing.blockers.includes("GL_EXPIRED"));
});

test("missing W-9 and low GL limit trigger hold and 24% backup withholding exposure", () => {
  const res = auditSubcontractors(DEFAULT_ROSTER);
  const concrete = res.vendors.find((v) => v.name.includes("Delta"));
  assert.equal(concrete.status, "HOLD_PAYMENT");
  assert.ok(concrete.blockers.includes("MISSING_W9"));
  assert.ok(concrete.blockers.includes("GL_LIMIT_BELOW_REQ"));
  assert.equal(concrete.backupWithholdingExposureUsd, 3600);
});

test("fully compliant vendor returns CLEARED with zero withholding", () => {
  const res = auditSubcontractors(DEFAULT_ROSTER);
  const electrical = res.vendors.find((v) => v.name.includes("Apex"));
  assert.equal(electrical.status, "CLEARED");
  assert.equal(electrical.backupWithholdingExposureUsd, 0);
});

test("CLI --demo, --json, and --as-of flags run cleanly", () => {
  const out = execFileSync("node", [CLI, "--demo"], { encoding: "utf8" });
  assert.match(out, /HOLD_PAYMENT/);
  assert.match(out, /USD/);

  const parsed = JSON.parse(
    execFileSync("node", [CLI, "--input", "examples/vendor-roster.json", "--as-of", "2027-01-15", "--json"], {
      cwd: ROOT,
      encoding: "utf8",
    })
  );
  // By 2027-01-15, Cedar HVAC (2027-01-12) is also expired -> 3 HOLD_PAYMENT
  assert.equal(parsed.summary.holdPaymentCount, 3);
});
