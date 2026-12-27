/** Factory role apps — each working person gets only their functions. */

export const EMBROIDERY_APP_ROLES = [
  "admin",
  "production_manager",
  "manager",
  "digitizer",
  "machine_operator",
  "qc",
  "cashier",
  "accountant",
  "hr",
] as const;

export type EmbroideryAppRole = (typeof EMBROIDERY_APP_ROLES)[number];

export const EMBROIDERY_ROLE_LABELS: Record<EmbroideryAppRole, string> = {
  admin: "Admin",
  production_manager: "Production Manager",
  manager: "Manager",
  digitizer: "Digitizer",
  machine_operator: "Machine Operator",
  qc: "QC Inspector",
  cashier: "Job Booking",
  accountant: "Accountant",
  hr: "HR",
};

export const EMBROIDERY_ROLE_HOME: Record<EmbroideryAppRole, string> = {
  admin: "embroidery/dashboard",
  production_manager: "embroidery/production",
  manager: "embroidery/dashboard",
  digitizer: "embroidery/designs",
  machine_operator: "embroidery/production",
  qc: "embroidery/qc",
  cashier: "embroidery/orders",
  accountant: "embroidery/cash",
  hr: "embroidery/attendance",
};

/** `null` = every factory page. */
export const EMBROIDERY_ROLE_NAV: Record<EmbroideryAppRole, readonly string[] | null> = {
  admin: null,
  production_manager: [
    "embroidery/dashboard",
    "embroidery/designs",
    "embroidery/machines",
    "embroidery/operators",
    "embroidery/inventory",
    "embroidery/inward-cn",
    "embroidery/orders",
    "embroidery/jobs",
    "embroidery/daily-sheet",
    "embroidery/print-jobs",
    "embroidery/materials",
    "embroidery/production",
    "embroidery/machine-production",
    "embroidery/qc",
    "embroidery/packing",
    "embroidery/outward-cn",
    "embroidery/delivery",
    "embroidery/receipt",
    "embroidery/attendance",
    "embroidery/piece-rate",
    "embroidery/maintenance-logs",
    "embroidery/mis",
    "embroidery/reports",
  ],
  manager: [
    "embroidery/dashboard",
    "embroidery/parties",
    "embroidery/designs",
    "embroidery/machines",
    "embroidery/operators",
    "embroidery/inventory",
    "embroidery/inward-cn",
    "embroidery/orders",
    "embroidery/jobs",
    "embroidery/daily-sheet",
    "embroidery/materials",
    "embroidery/production",
    "embroidery/machine-production",
    "embroidery/qc",
    "embroidery/packing",
    "embroidery/outward-cn",
    "embroidery/delivery",
    "embroidery/receipt",
    "embroidery/attendance",
    "embroidery/leave",
    "embroidery/piece-rate",
    "embroidery/cash",
    "embroidery/expenses",
    "embroidery/job-bills",
    "embroidery/job-costing",
    "embroidery/mis",
    "embroidery/reports",
  ],
  digitizer: ["embroidery/dashboard", "embroidery/designs", "embroidery/jobs", "embroidery/print-jobs"],
  machine_operator: [
    "embroidery/dashboard",
    "embroidery/jobs",
    "embroidery/machines",
    "embroidery/daily-sheet",
    "embroidery/production",
    "embroidery/machine-production",
    "embroidery/piece-rate",
  ],
  qc: ["embroidery/dashboard", "embroidery/jobs", "embroidery/materials", "embroidery/production", "embroidery/qc"],
  cashier: [
    "embroidery/dashboard",
    "embroidery/parties",
    "embroidery/inward-cn",
    "embroidery/orders",
    "embroidery/jobs",
    "embroidery/receipt",
  ],
  accountant: [
    "embroidery/dashboard",
    "embroidery/parties",
    "embroidery/job-bills",
    "embroidery/cash",
    "embroidery/accounts",
    "embroidery/expenses",
    "embroidery/job-costing",
    "embroidery/payroll",
    "embroidery/reports",
  ],
  hr: [
    "embroidery/dashboard",
    "embroidery/operators",
    "embroidery/attendance",
    "embroidery/leave",
    "embroidery/salary-slips",
    "embroidery/piece-rate",
    "embroidery/payroll",
  ],
};

const EMBROIDERY_ROLE_PERMISSIONS: Record<EmbroideryAppRole, readonly string[]> = {
  admin: ["*"],
  production_manager: [
    "pops.read",
    "embroidery.read",
    "embroidery.manage",
    "embroidery.production",
    "embroidery.qc",
    "embroidery.delivery",
    "pops.inventory.manage",
  ],
  manager: [
    "pops.read",
    "embroidery.read",
    "embroidery.manage",
    "embroidery.production",
    "embroidery.qc",
    "embroidery.delivery",
    "pops.inventory.manage",
    "pops.hr.manage",
    "pops.accounting.manage",
  ],
  digitizer: ["pops.read", "embroidery.read", "embroidery.manage"],
  machine_operator: ["pops.read", "embroidery.read", "embroidery.production"],
  qc: ["pops.read", "embroidery.read", "embroidery.qc"],
  cashier: ["pops.read", "embroidery.read", "embroidery.manage"],
  accountant: ["pops.read", "pops.accounting.manage", "embroidery.read", "embroidery.manage"],
  hr: ["pops.read", "pops.hr.manage", "embroidery.read", "embroidery.manage"],
};

export function normalizeEmbroideryAppRole(role: string | undefined | null): EmbroideryAppRole | null {
  if (!role) return null;
  if (role === "owner" || role === "admin") return "admin";
  return (EMBROIDERY_APP_ROLES as readonly string[]).includes(role) ? (role as EmbroideryAppRole) : null;
}

export function embroideryNavAllowlistForRole(role: string | undefined | null): string[] | null {
  const id = normalizeEmbroideryAppRole(role);
  if (!id) return ["embroidery/dashboard"];
  const nav = EMBROIDERY_ROLE_NAV[id];
  return nav == null ? null : [...nav];
}

export function embroideryPermissionsForRole(role: string | undefined | null): string[] {
  const id = normalizeEmbroideryAppRole(role);
  if (!id) return ["pops.read", "embroidery.read"];
  return [...EMBROIDERY_ROLE_PERMISSIONS[id]];
}

export function embroideryHomePathForRole(role: string | undefined | null): string {
  const id = normalizeEmbroideryAppRole(role) ?? "admin";
  return `/pops/${EMBROIDERY_ROLE_HOME[id]}`;
}

/** Prefer a saved embroidery allowlist; otherwise use the role's factory pages. */
export function resolveEmbroideryNavAllowlist(
  role: string | undefined | null,
  stored: readonly string[] | null | undefined,
): string[] | null {
  const id = normalizeEmbroideryAppRole(role);
  if (id === "admin") return null;
  if (stored?.some((path) => path.startsWith("embroidery/"))) return [...stored];
  return embroideryNavAllowlistForRole(role);
}
