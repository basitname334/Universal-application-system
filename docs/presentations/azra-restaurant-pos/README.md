# Azra OS Restaurant POS — Complete Functional Overview

**8-page presentation** with **real production screenshots** and detailed how-each-function-works copy.

Live UI source: https://universal-application-system.vercel.app

## Open the deck

```bash
start index.html
```

Or serve locally:

```bash
npx serve -l 5188 .
```

Then open http://127.0.0.1:5188

## Slide map (8 pages)

| # | Title | Screenshots | Covers |
| --- | --- | --- | --- |
| 1 | Title + agenda | — | Full system scope |
| 2 | Dashboard + AZRA AI | `01-dashboard`, `05-azra-ai` | Live pulse, filters, AI chat/voice/tools |
| 3 | POS terminal | `02-pos` | Modes, cart, KOT, pay, drawer, fiscal |
| 4 | Floor + kitchen + delivery | `03-tables`, `10-waiter`, `04-kitchen` | Tables, waiter, reservations, orders, bills, KOT, riders |
| 5 | Menu + guest QR | `06-menu` | Catalog, happy hour, table/reservation QR |
| 6 | Inventory chain | `07-inventory` | Supplier → PO → GRN → recipe → POS deduct |
| 7 | Accounting · HR · reports · tax | — (detail panels) | Journals, payroll, 30+ reports, FBR/PRA |
| 8 | Platform + AI Camera | `11-users`, `08-ai-camera-dashboard`, `09-ai-camera-live` | Roles, branches, sync, closing, cameras |

## Screenshots (`shots/`)

| File | Screen |
| --- | --- |
| `01-dashboard.png` | Operations dashboard |
| `02-pos.png` | POS full-screen |
| `03-tables.png` | Tables / sections |
| `04-kitchen.png` | Kitchen KOT Kanban |
| `05-azra-ai.png` | AZRA AI assistant |
| `06-menu.png` | Menu + happy hour |
| `07-inventory.png` | Inventory flow |
| `08-ai-camera-dashboard.png` | AI Camera control plane |
| `09-ai-camera-live.png` | AI Camera live (person + table boxes) |
| `10-waiter.png` | Waiter floor |
| `11-users.png` | Users & access |

## Controls

`→` / `Space` next · `←` back · `P` pause · `F` fullscreen · auto dwell ~6–16s (pause for reading)

## Handout

See `COMPLETE-OVERVIEW.md` for a printable, full-text walkthrough of every module.
