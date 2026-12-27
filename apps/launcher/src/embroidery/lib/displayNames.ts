const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): boolean {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

export function isIdKey(key: string): boolean {
  return key === "id" || /Id$/.test(key);
}

export function nameById<T extends { id: string }>(
  id: string | null | undefined,
  rows: readonly T[],
  label: (row: T) => string,
): string {
  if (!id) return "—";
  const hit = rows.find((row) => row.id === id);
  if (!hit) return "—";
  const text = label(hit).trim();
  return text || "—";
}

export function humanHeader(key: string): string {
  const labels: Record<string, string> = {
    userName: "User",
    operatorName: "Operator",
    partyName: "Party",
    createdByName: "User",
    vendorName: "Vendor",
    jobNumber: "Job",
    billNumber: "Bill",
    orderNumber: "Order",
    challanNumber: "Challan",
    cnNumber: "CN",
    movementDate: "Date",
    attendDate: "Date",
    billDate: "Date",
    entryDate: "Date",
    expenseDate: "Date",
    workDate: "Date",
    amountPkr: "Amount",
    billedPkr: "Billed",
    collectedPkr: "Collected",
    remainingPkr: "Remaining",
    cashInPkr: "Cash in",
    cashOutPkr: "Cash out",
    debitPkr: "Debit",
    creditPkr: "Credit",
    balancePkr: "Balance",
    overtimeHours: "OT hours",
    checkInAt: "Aaya",
    checkOutAt: "Gaya",
    qtyOnHand: "On hand",
    invoiceAmountPkr: "Invoice",
    deliveredQty: "Qty",
    deliveredAt: "Delivered",
    createdAt: "When",
  };
  if (labels[key]) return labels[key]!;
  const pkr = /Pkr$/i.test(key);
  const base = pkr ? key.replace(/Pkr$/i, "") : key;
  const words = base
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
  return pkr ? `${words} PKR` : words;
}

export function formatDisplayValue(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return Number.isFinite(value) ? value.toLocaleString() : "—";
  const text = String(value);
  if (isUuid(text)) return "—";
  if (/^\d{4}-\d{2}-\d{2}T/.test(text)) return text.slice(0, 16).replace("T", " ");
  return text;
}

export function visibleReportKeys(row: Record<string, unknown>): string[] {
  const keys = Object.keys(row).filter((key) => !isIdKey(key));
  const nameKeys = keys.filter((key) => /Name$/.test(key) || key === "name" || key === "code");
  const rest = keys.filter((key) => !nameKeys.includes(key));
  return [...nameKeys, ...rest];
}
