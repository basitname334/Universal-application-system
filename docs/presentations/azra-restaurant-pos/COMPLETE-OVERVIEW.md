# Azra OS Restaurant POS — Complete Functional Overview

Detailed how-the-system-works reference aligned to the **8-page** live-screenshot deck (`index.html`).

---

## Page 1 — What Azra OS is

Azra OS is a full restaurant operating system (POPS), not only a cash register:

- Front of house: POS, tables, waiter, reservations, guest QR
- Kitchen: KOT Kanban + printers
- Delivery: riders, charges, order status
- Stock: ingredients → recipes → automatic POS deduction
- Back office: accounting, HR/payroll, 30+ reports
- Compliance: FBR / PRA fiscal invoicing
- Intelligence: AZRA AI assistant + AI Camera occupancy
- Platform: roles, multi-branch, offline sync, printers, day close

---

## Page 2 — Dashboard & AZRA AI

### Operations dashboard

| Function | How it works |
| --- | --- |
| Role landing | Managers get dashboard; cashiers → POS; waiters → Waiter floor |
| Business-day filter | Today / Yesterday / Last 7 / custom date+time (PKT) |
| Live sales | Completed payable bills in range; % vs yesterday |
| Kitchen pulse | Active tickets (new/cooking/ready), priority, SLA green/yellow/red |
| Stock alerts | Low-stock SKUs + critical reorder from ops API |
| Finance strip | Day/week/month sales, expenses, P&L, AR/AP, cash+bank |
| Charts | Revenue trend, kitchen load, inventory/customer signals |
| Items sold | A–Z qty + revenue for filtered orders |
| End of day | Navigates to Closing checklist |

### AZRA AI

| Function | How it works |
| --- | --- |
| Insight cards | Sales, profit, stock, forecast, kitchen, customers |
| Chat | Multi-conversation history; EN / UR / AR / FR / DE |
| Voice | Browser mic → STT; answers → TTS |
| Tools (permission-gated) | Sales summary/compare, product performance, profit, inventory, kitchen, forecast, customer accounts |
| Floating widget | Ask from any page without leaving the screen |

**Shots:** `01-dashboard.png`, `05-azra-ai.png`

---

## Page 3 — POS terminal

### End-to-end sell path

1. **Order type** — Dine-in, Takeaway, Delivery, Online, Foodpanda, Staff food (per-branch visibility)
2. **Menu** — Categories / icon grid / full-screen; search + barcode; happy-hour discounts
3. **Cart** — Qty, line notes, line/ticket discounts, bill note
4. **Context**
   - Dine-in → table, waiter, transfer
   - Delivery/online → customer, rider, delivery charge
   - Staff food → employee/guest → optional HR expense
5. **Send to kitchen** — Creates KOT; routed print by kitchen section
6. **Pay / Hold / Split** — Multi-method, tax-by-method, partial pay, hold without payment
7. **After pay** — Recipe stock deduction; optional reprint; PRA/FBR fiscal path; recent-order actions

### Cash drawer

Cashier in/out, pay-in / pay-out from POS; dedicated Cash drawer page for shift session and cash movements.

### Printing

Per-user receipt / kitchen / bar assignment; thermal templates; bill vs KOT customization.

**Shot:** `02-pos.png`

---

## Page 4 — Floor, kitchen & delivery

### Tables

Sections (halls) + tables (number, seats, sort). Admin CRUD. Feeds POS seating and waiter map.

### Waiter

Floor map by section; per-table draft cart; fire KOT + print; guest QR **table calls** (Ack/Done); staff mobile credentials; printer parity with cashier.

### Reservations

Status pipeline: pending → contacted → confirmed → checked-in → seated → completed (or cancelled / no-show). Seat assigns table. Public reservation QR.

### Orders & bills

- **Orders:** kitchen tickets + bills; edit, change table, complete held, print, PRA/RPRA, WhatsApp
- **Bills:** held / completed / void; manual create; receipt customization; on-account parties

### Kitchen Kanban

**Received → Preparing → Ready → Done**

Cards show order ref, table/station, items, delivery strip, priority, SLA. Advance status, bump priority, reprint. Sources: POS, waiter, guest QR.

### Delivery

Tabs: Orders · Riders · Charges. Assign rider; statuses through delivered; default fee synced to POS.

**Shots:** `03-tables.png`, `10-waiter.png`, `04-kitchen.png`

---

## Page 5 — Menu & customer journeys

### Back-office menu

Categories/items with variants, prices, images, barcode, kitchen section. Excel import/export. Scan-menu-photo wizard. Happy hour from Settings. Changes immediate on POS.

### Customer menu

House public menu QR. Per-table QR ordering → kitchen. Reservation QR. Guest security: PIN, geofence, cooldown, max session. Guest service requests → waiter calls.

**Shot:** `06-menu.png`

---

## Page 6 — Inventory

### Flow

**Supplier → Kitchen demand (PO) → Goods receiving → Stock → Recipe → POS sale deduct**

(+ adjustments, waste, stock count, production batches, reports, audit logs)

| Module | Function |
| --- | --- |
| Ingredients | Raw materials, units, reorder levels |
| Categories | Ingredient taxonomy |
| Suppliers | Contacts, terms, history |
| Kitchen demand | PO Draft → Pending → Approved → Ordered → Partial/Received |
| Goods receiving | Against PO or ad-hoc GRN; batches |
| Stock | On-hand by batch, location, expiry |
| Recipes | Dish ↔ ingredient qty; sale deducts |
| Adjustments | Damage / spoilage / manual |
| Waste | Expired, burnt, kitchen waste, returns |
| Stock count | Physical → variance → adjustment |
| Production | Batch: recipe → output qty → post consumes ingredients |
| Reports / audit | Usage, cost, waste, purchase; full audit |

**Shot:** `07-inventory.png`

---

## Page 7 — Accounting, HR, reports, tax

### Accounting

Sales journals auto from completed POS bills. Expenses, purchases, vendors, customers. Inventory valuation. Cash drawer sessions. Bank accounts. AR/AP. Journals + chart of accounts. Tax books. Payroll JV when HR pays. Reports + audit logs.

### HR & payroll

Employees (linked users). Counter duties. Staff food → expenses. Attendance. Leave. Payroll runs (create → approve → pay). Salary slips.

### Reports (30+)

Sales by item/employee/kitchen/hall/order type · Cashier out / overshort · Cash & drawer · Delivery · Discount · Canceled · Item remove · P&L · Expense · Day book · In-out · Kitchen print/missing/cancellations · Table server change · Customer/employee/vendor/universal ledgers · Kitchen-wise purchase · Party reports · Ingredients usage/stock

Each: date/time filters + Excel export.

### FBR / PRA

NTN/STRN, FBR token. Modes: FBR · PRA Real · PRA Fake (FPRA). POS Pay/Close issues fiscal slip; RPRA for late upload. Period + today panels.

---

## Page 8 — Platform & AI Camera

### Users & access

Roles: admin, manager, cashier, waiter, kitchen, rider. Module permissions, nav allowlist, branch scope, PIN/password, device allow list, sessions, controlled sale delete.

### Multi-branch

Overview, transfers, receive, branch pricing, consolidated sales.

### Sync

Local DB operational; cloud multi-device; pending outbox; push/pull; offline-capable.

### Settings & printers

Business profile, POS/tax/numbering/business day, delivery, happy hour, AI Camera toggle. Printer routing + thermal templates. Security audit.

### Closing & daily sheet

Pause orders → reconcile cash → close kitchen → Z-report → backup → close cash → close business day (blockers: held bills / open KOTs). Daily sheet for specialty production variants.

### Notifications

SMS / WhatsApp / in-app; templates with variables; delivery & kitchen triggers.

### AI Camera

Licensing unlock → org activate. Control plane: cameras, edge, integrations, events. Live feed with AI boxes (person, table, queue, anomaly). Does not alter POS/KOT.

**Shots:** `11-users.png`, `08-ai-camera-dashboard.png`, `09-ai-camera-live.png`

---

## Module index (nav)

Dashboard · AZRA AI · Users & access · Menu · Customer menu · POS · Cash drawer · Waiter · Tables · Reservations · Orders · Bills · Kitchen · Delivery · Inventory (full chain) · Purchase · Accounting (full suite) · HR & payroll · FBR/PRA · Multi-branch · Sync · Reports · Notifications · Production · Content · Settings · Printer · Security · Daily Sheet · Closing
