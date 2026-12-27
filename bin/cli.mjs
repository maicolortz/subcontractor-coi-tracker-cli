#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_ROSTER, auditSubcontractors, formatCoiReport } from "../src/index.mjs";

const args = process.argv.slice(2);

function printHelp() {
  console.log(`subcontractor-coi-tracker-cli — Offline subcontractor COI & W-9 audit tracker

Usage:
  node bin/cli.mjs --demo
  node bin/cli.mjs --demo --json
  node bin/cli.mjs --input examples/vendor-roster.json --as-of 2027-01-15 --warn-days 45

Options:
  --demo                 Audit bundled 5-subcontractor roster
  --input <file.json>    Load custom vendor roster JSON
  --as-of <YYYY-MM-DD>   Override audit reference date
  --warn-days <n>        Override expiration warning window in days
  --min-gl <usd>         Override minimum GL each-occurrence limit (USD)
  --json                 Emit structured JSON
  --help                 Show this help text
`);
}

function readVal(flag) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

if (args.includes("--help") || args.includes("-h")) {
  printHelp();
  process.exit(0);
}

let input = args.includes("--demo") ? { ...DEFAULT_ROSTER } : {};
const file = readVal("--input");
if (file) {
  const loaded = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), file), "utf8"));
  input = { ...input, ...loaded };
}
if (readVal("--as-of")) input.asOfDate = readVal("--as-of");
if (readVal("--warn-days") !== undefined) input.warningWindowDays = Number(readVal("--warn-days"));
if (readVal("--min-gl") !== undefined) input.requiredGlEachOccurrenceUsd = Number(readVal("--min-gl"));

if (!args.includes("--demo") && !file) {
  printHelp();
  process.exit(1);
}

const result = auditSubcontractors(input);
if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
else console.log(formatCoiReport(result));
