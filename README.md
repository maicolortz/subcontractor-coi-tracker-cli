# subcontractor-coi-tracker-cli

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-informational.svg)
![Network: Offline](https://img.shields.io/badge/network-offline%20local-black.svg)

Zero-dependency Node.js (ESM) CLI for general contractors, property managers, and AP teams to audit subcontractor Certificate of Insurance (GL / Workers' Comp) expirations, minimum coverage limits, Additional Insured / Waiver of Subrogation endorsements, and W-9/TIN status (`24%` IRS backup withholding exposure).

- **Interactive Browser Tracker (`$0.00 USD`):** [Subcontractor COI + W-9 Audit Tracker](https://tools.universomaoai.com/tools/subcontractor-coi-tracker/)

## Quickstart

```bash
git clone https://github.com/maicolortz/subcontractor-coi-tracker-cli.git
cd subcontractor-coi-tracker-cli
node --test

# Audit bundled 5-subcontractor roster
node bin/cli.mjs --demo

# JSON export for AP hold workflows
node bin/cli.mjs --demo --json

# Fast-forward audit date to preview upcoming expirations
node bin/cli.mjs --input examples/vendor-roster.json --as-of 2027-01-15
```

## Worked Output (`node bin/cli.mjs --demo`, as of `2026-12-27`)

| Subcontractor | Status | GL Days | Pending Invoice | Key Issues |
| :--- | :---: | ---: | ---: | :--- |
| Apex Electrical LLC | `CLEARED` | `109` | `$18,500.00 USD` | OK |
| BlueRidge Roofing Co | `HOLD_PAYMENT` | `-9` | `$12,400.00 USD` | `GL_EXPIRED` |
| Cedar HVAC Services | `WARNING` | `16` | `$9,200.00 USD` | `GL_EXPIRING_16D`, `WC_EXPIRING_14D` |
| Delta Concrete & Slab | `HOLD_PAYMENT` | `125` | `$15,000.00 USD` | `GL_LIMIT_BELOW_REQ`, `MISSING_ADDL_INSURED`, `MISSING_W9` |
| Evergreen Plumbing Inc | `WARNING` | `185` | `$6,800.00 USD` | `TIN_UNVERIFIED` |

- Held payments: **`$27,400.00 USD`** | Estimated `24%` backup withholding exposure: **`$5,232.00 USD`**.

## Browser Tool & Offline Pack (Explicit USD)

| Edition | Pricing (One-Time USD) | Included Capabilities |
| :--- | :--- | :--- |
| **MIT Open-Source CLI (`this repo`)** | `$0.00 USD` | COI expiry check, GL limit gate, W-9/TIN withholding math, JSON export |
| **Local Browser Tracker** | `$0.00 USD` | Visual vendor board, notice generator, and payment-hold filters |
| **COI + W-9 Offline Audit Pack** | `$49.00 USD` | Standalone HTML tracker, broker renewal email templates, and 1099 checklist |

- Open the browser tool or review the Offline Pack: [https://tools.universomaoai.com/tools/subcontractor-coi-tracker/](https://tools.universomaoai.com/tools/subcontractor-coi-tracker/)

## License

MIT License. See [LICENSE](./LICENSE).
