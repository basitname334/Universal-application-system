import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchEmbroideryJobs,
  fetchEmbroideryMachines,
  fetchEmbroideryReportsSummary,
} from "../api/embroidery";
import {
  clockFactoryAttendance,
  fetchFactoryAttendanceBoard,
  fetchFactoryCashMovements,
  fetchFactoryCashSession,
  fetchFactoryMis,
  fetchFactoryShiftSettings,
  openFactoryCashSession,
  saveFactoryShiftSettings,
} from "../api/factory";
import { shiftLabel, type FactoryWorkShift } from "../lib/shifts";
import { fetchEmbroideryAiInsights, fetchEmbroideryAiStatus } from "../api/embroideryAi";
import { embroideryNavItems } from "../spec/nav";
import { usePopsStore } from "../../stores/popsStore";
import { useSessionStore } from "../../stores/sessionStore";
import { resolveEmbroideryNavAllowlist } from "@platform/contracts";
import { canAccessNavPath } from "../../pops/lib/roleAccess";
import { useEmbroideryAccess, useInvalidateEmbroidery } from "../hooks/useEmbroidery";
import {
  EmbButton,
  EmbDataTable,
  EmbKpiCard,
  EmbPageShell,
  EmbField,
  EmbPanel,
  EmbSelect,
  EmbStatusBadge,
} from "../ui/EmbUi";

const REFRESH_MS = 20_000;

function todayKey(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function clockNow(): string {
  return new Date().toLocaleString("en-PK", {
    timeZone: "Asia/Karachi",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function clockLabel(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-PK", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function moneyLabel(type: string): string {
  if (type === "cash_in") return "Paisa aaya";
  if (type === "paid_in") return "Paisa dala";
  if (type === "cash_out") return "Kharcha";
  if (type === "paid_out") return "Paisa nikala";
  return type;
}

type NavLink = { path: string; label: string; group: string };
type AttendanceRow = {
  operatorId: string;
  code: string;
  name: string;
  status: string;
  hours: number;
  overtimeHours: number;
  checkInAt?: string | null;
  checkOutAt?: string | null;
};

function flattenNav(): NavLink[] {
  const out: NavLink[] = [];
  for (const item of embroideryNavItems) {
    if (item.type === "link") {
      if (item.path !== "embroidery/dashboard") {
        out.push({ path: item.path, label: item.label, group: "Factory" });
      }
      continue;
    }
    for (const child of item.children) {
      out.push({ path: child.path, label: child.label, group: item.label });
    }
  }
  return out;
}

export function EmbroideryDashboardPage(): JSX.Element {
  const { branchId } = useEmbroideryAccess();
  const branch = usePopsStore((s) => s.branch);
  const claims = useSessionStore((s) => s.claims);
  const invalidate = useInvalidateEmbroidery();
  const today = todayKey();
  const [nowLabel, setNowLabel] = useState(clockNow);
  const [workShift, setWorkShift] = useState<FactoryWorkShift>("day");
  const permissions = claims?.permissions ?? [];
  const navAllowlist = resolveEmbroideryNavAllowlist(claims?.role, claims?.navAllowlist);
  const canManageMoney =
    permissions.includes("*") || permissions.includes("embroidery.manage");

  useEffect(() => {
    const id = window.setInterval(() => setNowLabel(clockNow()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const summaryQuery = useQuery({
    queryKey: ["embroidery", "reports", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchEmbroideryReportsSummary(branchId),
    refetchInterval: REFRESH_MS,
  });
  const misQuery = useQuery({
    queryKey: ["embroidery", "factory", "mis", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryMis(branchId),
    refetchInterval: REFRESH_MS,
  });
  const jobsQuery = useQuery({
    queryKey: ["embroidery", "jobs", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchEmbroideryJobs(branchId),
    refetchInterval: REFRESH_MS,
  });
  const machinesQuery = useQuery({
    queryKey: ["embroidery", "machines", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchEmbroideryMachines(branchId),
    refetchInterval: REFRESH_MS,
  });
  const cashQuery = useQuery({
    queryKey: ["embroidery", "factory", "cash-session", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryCashSession(branchId),
    refetchInterval: REFRESH_MS,
  });
  const movesQuery = useQuery({
    queryKey: ["embroidery", "factory", "cash-movements", branchId, today],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryCashMovements(branchId, today, today),
    refetchInterval: REFRESH_MS,
  });
  const shiftSettingsQuery = useQuery({
    queryKey: ["embroidery", "factory", "shift-settings", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryShiftSettings(branchId),
    refetchInterval: REFRESH_MS,
  });
  const shiftsPerDay = shiftSettingsQuery.data?.shiftsPerDay === 2 ? 2 : 1;

  useEffect(() => {
    if (shiftsPerDay === 1 && workShift !== "day") setWorkShift("day");
  }, [shiftsPerDay, workShift]);

  const attendanceQuery = useQuery({
    queryKey: ["embroidery", "factory", "attendance-board", branchId, today, workShift],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryAttendanceBoard(branchId, today, workShift),
    refetchInterval: REFRESH_MS,
  });
  const aiStatusQuery = useQuery({
    queryKey: ["embroidery-ai-status"],
    queryFn: fetchEmbroideryAiStatus,
  });
  const aiInsightsQuery = useQuery({
    queryKey: ["embroidery-ai-insights", branch?.code],
    enabled: Boolean(branch?.code && aiStatusQuery.data?.aiAllowed),
    queryFn: () => fetchEmbroideryAiInsights({ branchCode: branch!.code }),
    refetchInterval: REFRESH_MS,
  });

  const startShift = useMutation({
    mutationFn: () =>
      openFactoryCashSession({
        branchId: branchId!,
        openingFloatPkr: 0,
      }),
    onSuccess: () => invalidate(["factory"]),
  });
  const clockMut = useMutation({
    mutationFn: (body: Record<string, unknown>) => clockFactoryAttendance(body),
    onSuccess: () => invalidate(["factory"]),
  });
  const saveShiftMut = useMutation({
    mutationFn: (next: 1 | 2) => saveFactoryShiftSettings({ branchId: branchId!, shiftsPerDay: next }),
    onSuccess: () => invalidate(["factory"]),
  });

  const canOpen = (path: string) => {
    if (!canAccessNavPath(path, permissions)) return false;
    if (navAllowlist && !navAllowlist.includes(path)) return false;
    return true;
  };

  const summary = summaryQuery.data;
  const mis = (misQuery.data ?? {}) as {
    openInwardChallans?: number;
    todayStitches?: number;
    partyReceivablePkr?: number;
    openBills?: number;
  };
  const session = cashQuery.data as { status?: string; openingFloatPkr?: number } | null | undefined;
  const shiftOpen = session?.status === "open";
  const moves = (movesQuery.data ?? []) as Array<{
    id: string;
    type: string;
    amountPkr: number;
    reason?: string | null;
  }>;
  const cashIn = moves
    .filter((r) => r.type === "cash_in" || r.type === "paid_in")
    .reduce((s, r) => s + Number(r.amountPkr), 0);
  const cashOut = moves
    .filter((r) => r.type === "cash_out" || r.type === "paid_out")
    .reduce((s, r) => s + Number(r.amountPkr), 0);
  const attendance = (attendanceQuery.data ?? {}) as {
    present?: number;
    absent?: number;
    overtimeHours?: number;
    rows?: AttendanceRow[];
  };
  const attendanceRows = attendance.rows ?? [];
  const unmarked = attendanceRows.filter((r) => r.status === "unmarked").length;
  const jobs = jobsQuery.data ?? [];
  const openJobs = jobs.filter((j) => !["delivered", "cancelled", "ready"].includes(j.stage));
  const machines = machinesQuery.data ?? [];
  const idleMachines = machines.filter((m) => m.status === "idle").length;

  const modules = useMemo(() => {
    const allow = navAllowlist ? new Set(navAllowlist) : null;
    return flattenNav().filter((item) => {
      if (!canAccessNavPath(item.path, permissions)) return false;
      if (allow && !allow.has(item.path)) return false;
      if (
        (item.path === "embroidery/assistant" || item.path === "embroidery/design-ai") &&
        !aiStatusQuery.data?.aiAllowed
      ) {
        return false;
      }
      return true;
    });
  }, [permissions, navAllowlist, aiStatusQuery.data?.aiAllowed]);

  const groups = useMemo(() => {
    const map = new Map<string, NavLink[]>();
    for (const item of modules) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return [...map.entries()];
  }, [modules]);

  const alerts = [
    !shiftOpen
      ? {
          tone: "amber",
          text: "Shift band hai — paisa / kharcha likhne se pehle shift start karo.",
          to: "/pops/embroidery/cash",
          path: "embroidery/cash",
        }
      : null,
    unmarked > 0
      ? {
          tone: "amber",
          text: `${unmarked} operator ki aaj ${shiftLabel(workShift)} shift hazri unmarked hai.`,
          to: "/pops/embroidery/attendance",
          path: "embroidery/attendance",
        }
      : null,
    (mis.openInwardChallans ?? 0) > 0
      ? {
          tone: "sky",
          text: `${mis.openInwardChallans} inward CN pending hain.`,
          to: "/pops/embroidery/inward-cn",
          path: "embroidery/inward-cn",
        }
      : null,
    (mis.openBills ?? 0) > 0
      ? {
          tone: "sky",
          text: `${mis.openBills} job bills open hain.`,
          to: "/pops/embroidery/job-bills",
          path: "embroidery/job-bills",
        }
      : null,
    openJobs.length > 0 && idleMachines === machines.length && machines.length > 0
      ? {
          tone: "amber",
          text: "Open jobs hain lekin machines idle hain.",
          to: "/pops/embroidery/production",
          path: "embroidery/production",
        }
      : null,
  ].filter((alert): alert is NonNullable<typeof alert> => Boolean(alert && canOpen(alert.path)));

  const quickActions = [
    { path: "embroidery/cash", to: "/pops/embroidery/cash", label: "Paisa / kharcha" },
    { path: "embroidery/attendance", to: "/pops/embroidery/attendance", label: "Aaya / gaya" },
    { path: "embroidery/jobs", to: "/pops/embroidery/jobs", label: "Jobs" },
    { path: "embroidery/daily-sheet", to: "/pops/embroidery/daily-sheet", label: "Daily sheet" },
    { path: "embroidery/inward-cn", to: "/pops/embroidery/inward-cn", label: "Inward CN" },
    { path: "embroidery/job-bills", to: "/pops/embroidery/job-bills", label: "Job bills" },
    { path: "embroidery/production", to: "/pops/embroidery/production", label: "Production" },
    { path: "embroidery/qc", to: "/pops/embroidery/qc", label: "QC" },
    { path: "embroidery/reports", to: "/pops/embroidery/reports", label: "Reports" },
  ].filter((item) => canOpen(item.path));

  const error =
    (summaryQuery.error instanceof Error ? summaryQuery.error.message : null) ??
    (misQuery.error instanceof Error ? misQuery.error.message : null) ??
    (startShift.error instanceof Error ? startShift.error.message : null) ??
    (clockMut.error instanceof Error ? clockMut.error.message : null) ??
    (saveShiftMut.error instanceof Error ? saveShiftMut.error.message : null);

  function clockRow(row: AttendanceRow, action: "in" | "out") {
    clockMut.mutate({
      branchId,
      operatorId: row.operatorId,
      attendDate: today,
      shift: workShift,
      action,
    });
  }

  return (
    <EmbPageShell
      title="Factory command dashboard"
      subtitle="Live floor, cash, attendance, and one-click access to every allowed module."
      error={error}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
            Auto refresh · {nowLabel}
          </span>
          {canOpen("embroidery/reports") ? (
            <Link
              to="/pops/embroidery/reports"
              className="text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300"
            >
              Reports →
            </Link>
          ) : null}
        </div>
      }
    >
      {!branchId ? (
        <p className="text-sm text-slate-500">Select a branch to load factory data.</p>
      ) : (
        <>
          {alerts.length > 0 ? (
            <div className="grid gap-2">
              {alerts.map((alert) => (
                <Link
                  key={alert.text}
                  to={alert.to}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                    alert.tone === "amber"
                      ? "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100"
                      : "border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-100"
                  }`}
                >
                  {alert.text}
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-100">
              Aaj ke alerts clear hain. Floor, cash, aur attendance theek chal rahe hain.
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <EmbKpiCard
              label="Open jobs"
              value={summary?.openJobCount ?? "—"}
              to={canOpen("embroidery/jobs") ? "/pops/embroidery/jobs" : undefined}
            />
            <EmbKpiCard
              label="Machines running"
              value={summary ? `${summary.runningMachines}/${summary.machineCount}` : "—"}
              to={canOpen("embroidery/machines") ? "/pops/embroidery/machines" : undefined}
            />
            <EmbKpiCard
              label="Stitches today"
              value={(mis.todayStitches ?? 0).toLocaleString()}
              to={canOpen("embroidery/daily-sheet") ? "/pops/embroidery/daily-sheet" : undefined}
            />
            <EmbKpiCard
              label="Pending CN"
              value={mis.openInwardChallans ?? 0}
              to={canOpen("embroidery/inward-cn") ? "/pops/embroidery/inward-cn" : undefined}
            />
            <EmbKpiCard
              label="Shift"
              value={shiftOpen ? "Chal rahi hai" : "Band hai"}
              hint={
                shiftOpen
                  ? `Opening Rs ${Number(session?.openingFloatPkr ?? 0).toLocaleString()}`
                  : "Cash entry locked"
              }
              to={canOpen("embroidery/cash") ? "/pops/embroidery/cash" : undefined}
            />
            <EmbKpiCard
              label="Aaj paisa aaya"
              value={`Rs ${cashIn.toLocaleString()}`}
              to={canOpen("embroidery/cash") ? "/pops/embroidery/cash" : undefined}
            />
            <EmbKpiCard
              label="Aaj kharcha"
              value={`Rs ${cashOut.toLocaleString()}`}
              to={canOpen("embroidery/expenses") ? "/pops/embroidery/expenses" : undefined}
            />
            <EmbKpiCard
              label="Hazri / OT"
              value={`${attendance.present ?? 0} hazir`}
              hint={`${attendance.absent ?? 0} absent · OT ${attendance.overtimeHours ?? 0}`}
              to={canOpen("embroidery/attendance") ? "/pops/embroidery/attendance" : undefined}
            />
            <EmbKpiCard
              label="Receivables"
              value={`Rs ${(mis.partyReceivablePkr ?? 0).toLocaleString()}`}
              to={canOpen("embroidery/accounts") ? "/pops/embroidery/accounts" : undefined}
            />
            <EmbKpiCard
              label="Open bills"
              value={mis.openBills ?? 0}
              to={canOpen("embroidery/job-bills") ? "/pops/embroidery/job-bills" : undefined}
            />
            <EmbKpiCard
              label="Piece-rate PKR"
              value={`Rs ${(summary?.pieceRateTotalPkr ?? 0).toLocaleString()}`}
              to={canOpen("embroidery/piece-rate") ? "/pops/embroidery/piece-rate" : undefined}
            />
          </div>

          <EmbPanel title="Aaj ke kaam — ek click">
            <div className="flex flex-wrap gap-2">
              {canManageMoney && !shiftOpen && canOpen("embroidery/cash") ? (
                <EmbButton disabled={!branchId || startShift.isPending} onClick={() => startShift.mutate()}>
                  Shift start
                </EmbButton>
              ) : null}
              {quickActions.map((item) => (
                <Link key={item.path} to={item.to}>
                  <EmbButton variant="secondary">{item.label}</EmbButton>
                </Link>
              ))}
            </div>
          </EmbPanel>

          <EmbPanel title="Modules — dashboard se seedha kholo">
            <div className="space-y-4">
              {groups.map(([group, items]) => (
                <div key={group}>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {group}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {items.map((item) => (
                      <Link
                        key={item.path}
                        to={`/pops/${item.path}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 transition hover:border-teal-500 hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-100 dark:hover:border-teal-600"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </EmbPanel>

          <div className="grid gap-4 lg:grid-cols-2">
            <EmbPanel
              title="Open jobs"
              action={
                canOpen("embroidery/jobs") ? (
                  <Link to="/pops/embroidery/jobs" className="text-xs font-semibold text-teal-700 hover:underline">
                    All jobs
                  </Link>
                ) : null
              }
            >
              <EmbDataTable
                loading={jobsQuery.isLoading}
                empty="No open jobs"
                rowKey={(r) => r.id}
                rows={openJobs.slice(0, 8)}
                columns={[
                  { key: "jobNumber", header: "Job" },
                  {
                    key: "stage",
                    header: "Stage",
                    render: (r) => <EmbStatusBadge status={r.stage} />,
                  },
                  { key: "dueDate", header: "Due", render: (r) => r.dueDate?.slice(0, 10) ?? "—" },
                ]}
              />
            </EmbPanel>
            <EmbPanel
              title="Machines"
              action={
                canOpen("embroidery/machines") ? (
                  <Link
                    to="/pops/embroidery/machines"
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    Floor
                  </Link>
                ) : null
              }
            >
              <EmbDataTable
                loading={machinesQuery.isLoading}
                empty="No machines"
                rowKey={(r) => r.id}
                rows={machines}
                columns={[
                  { key: "code", header: "Code" },
                  { key: "name", header: "Name" },
                  {
                    key: "status",
                    header: "Status",
                    render: (r) => <EmbStatusBadge status={r.status} />,
                  },
                  { key: "heads", header: "Heads" },
                ]}
              />
            </EmbPanel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <EmbPanel
              title={`Aaj ki hazri — ${shiftLabel(workShift)} shift`}
              action={
                canOpen("embroidery/attendance") ? (
                  <Link
                    to="/pops/embroidery/attendance"
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    Full hazri
                  </Link>
                ) : null
              }
            >
              <div className="mb-3 grid gap-3 sm:grid-cols-2">
                <EmbField label="1 din mein shift">
                  <EmbSelect
                    value={String(shiftsPerDay)}
                    disabled={!canManageMoney || saveShiftMut.isPending}
                    onChange={(e) => saveShiftMut.mutate(e.target.value === "2" ? 2 : 1)}
                  >
                    <option value="1">1 shift</option>
                    <option value="2">2 shifts (Day aur Night)</option>
                  </EmbSelect>
                </EmbField>
                {shiftsPerDay === 2 ? (
                  <EmbField label="Hazri shift">
                    <EmbSelect value={workShift} onChange={(e) => setWorkShift(e.target.value as FactoryWorkShift)}>
                      <option value="day">Day</option>
                      <option value="night">Night</option>
                    </EmbSelect>
                  </EmbField>
                ) : null}
              </div>
              {attendanceQuery.isLoading ? (
                <p className="text-sm text-slate-500">Hazri load ho rahi hai…</p>
              ) : attendanceRows.length === 0 ? (
                <p className="text-sm text-slate-500">Is branch par koi operator nahi.</p>
              ) : (
                <div className="space-y-2">
                  {attendanceRows.slice(0, 8).map((row) => (
                    <div
                      key={row.operatorId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                    >
                      <div>
                        <div className="text-sm font-semibold">
                          {row.code} · {row.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.status} · Aaya {clockLabel(row.checkInAt)} · Gaya {clockLabel(row.checkOutAt)} · OT{" "}
                          {row.overtimeHours}
                        </div>
                      </div>
                      {canManageMoney ? (
                        <div className="flex gap-2">
                          <EmbButton
                            disabled={clockMut.isPending || Boolean(row.checkInAt)}
                            onClick={() => clockRow(row, "in")}
                          >
                            Aaya
                          </EmbButton>
                          <EmbButton
                            variant="secondary"
                            disabled={clockMut.isPending || !row.checkInAt || Boolean(row.checkOutAt)}
                            onClick={() => clockRow(row, "out")}
                          >
                            Gaya
                          </EmbButton>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </EmbPanel>
            <EmbPanel
              title="Aaj ki cash entries"
              action={
                canOpen("embroidery/cash") ? (
                  <Link to="/pops/embroidery/cash" className="text-xs font-semibold text-teal-700 hover:underline">
                    Cash desk
                  </Link>
                ) : null
              }
            >
              <EmbDataTable
                loading={movesQuery.isLoading}
                empty="Aaj koi paisa entry nahi"
                rowKey={(r) => r.id}
                rows={moves.slice(0, 8)}
                columns={[
                  { key: "type", header: "Kaam", render: (r) => moneyLabel(r.type) },
                  {
                    key: "amountPkr",
                    header: "Amount",
                    render: (r) => Number(r.amountPkr).toLocaleString(),
                  },
                  { key: "reason", header: "Wajah", render: (r) => r.reason || "—" },
                ]}
              />
            </EmbPanel>
          </div>

          <EmbPanel title="Stage load">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(summary?.byStage ?? [])
                .filter((s) => s.count > 0)
                .map((s) => (
                  <div
                    key={s.stage}
                    className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-800"
                  >
                    <EmbStatusBadge status={s.stage} />
                    <span className="font-semibold tabular-nums">{s.count}</span>
                  </div>
                ))}
              {(summary?.byStage ?? []).every((s) => s.count === 0) ? (
                <p className="text-sm text-slate-500">No jobs in pipeline.</p>
              ) : null}
            </div>
          </EmbPanel>

          {aiStatusQuery.data?.aiAllowed ? (
            <EmbPanel title="AI insights">
              <div className="grid gap-3 md:grid-cols-2">
                {(aiInsightsQuery.data?.cards ?? []).map((card) => (
                  <div key={card.id} className="rounded-lg border border-slate-200 p-3 dark:border-white/10">
                    <p className="text-sm font-semibold">{card.title}</p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{card.summary}</p>
                  </div>
                ))}
              </div>
            </EmbPanel>
          ) : null}
        </>
      )}
    </EmbPageShell>
  );
}
