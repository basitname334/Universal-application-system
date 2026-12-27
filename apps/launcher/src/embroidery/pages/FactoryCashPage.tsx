import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  closeFactoryCashSession,
  createFactoryCashMovement,
  fetchFactoryCashMovements,
  fetchFactoryCashSession,
  fetchFactoryCashSessions,
  openFactoryCashSession,
} from "../api/factory";
import { useEmbroideryAccess, useInvalidateEmbroidery } from "../hooks/useEmbroidery";
import { EmbButton, EmbDataTable, EmbField, EmbInput, EmbKpiCard, EmbPageShell, EmbPanel } from "../ui/EmbUi";

type MoneyAction = "cash_in" | "paid_in" | "cash_out" | "paid_out";

const ACTIONS: Array<{ type: MoneyAction; label: string; hint: string }> = [
  { type: "cash_in", label: "Paisa aaya", hint: "Factory mein cash aaya" },
  { type: "paid_in", label: "Paisa dala", hint: "Aap / malik ne cash dala" },
  { type: "cash_out", label: "Kharcha", hint: "Factory ka kharcha" },
  { type: "paid_out", label: "Paisa nikala", hint: "Cash bahar nikalna" },
];

function moneyLabel(type: string): string {
  return ACTIONS.find((a) => a.type === type)?.label ?? type;
}

function whenLabel(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-PK", {
    timeZone: "Asia/Karachi",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function FactoryCashPage(): JSX.Element {
  const { branchId } = useEmbroideryAccess();
  const invalidate = useInvalidateEmbroidery();
  const [openingFloat, setOpeningFloat] = useState("0");
  const [countedCash, setCountedCash] = useState("");
  const [action, setAction] = useState<MoneyAction>("paid_in");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [category, setCategory] = useState("kharcha");

  const sessionQuery = useQuery({
    queryKey: ["embroidery", "factory", "cash-session", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryCashSession(branchId),
  });
  const sessionsQuery = useQuery({
    queryKey: ["embroidery", "factory", "cash-sessions", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryCashSessions(branchId),
  });
  const movementsQuery = useQuery({
    queryKey: ["embroidery", "factory", "cash-movements", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryCashMovements(branchId),
  });

  const session = sessionQuery.data as
    | {
        id: string;
        status: string;
        openingFloatPkr: number;
        openedAt?: string | null;
        expectedCashPkr?: number | null;
      }
    | null
    | undefined;

  const openMut = useMutation({
    mutationFn: () =>
      openFactoryCashSession({
        branchId: branchId!,
        openingFloatPkr: Math.max(0, Math.round(Number(openingFloat) || 0)),
      }),
    onSuccess: () => {
      invalidate(["factory"]);
      void sessionQuery.refetch();
      void sessionsQuery.refetch();
    },
  });
  const moveMut = useMutation({
    mutationFn: () =>
      createFactoryCashMovement({
        branchId: branchId!,
        type: action,
        amountPkr: Math.max(1, Math.round(Number(amount) || 0)),
        reason: reason.trim() || null,
        recordExpense: action === "cash_out",
        expenseCategory: action === "cash_out" ? category.trim() || "kharcha" : null,
      }),
    onSuccess: () => {
      setAmount("");
      setReason("");
      invalidate(["factory"]);
      void movementsQuery.refetch();
    },
  });
  const closeMut = useMutation({
    mutationFn: () =>
      closeFactoryCashSession(session!.id, {
        countedCashPkr: Math.max(0, Math.round(Number(countedCash) || 0)),
      }),
    onSuccess: () => {
      setCountedCash("");
      invalidate(["factory"]);
      void sessionQuery.refetch();
      void sessionsQuery.refetch();
    },
  });

  const rows = (movementsQuery.data ?? []) as Array<{
    id: string;
    movementDate: string;
    type: string;
    amountPkr: number;
    reason?: string | null;
    createdByName?: string | null;
  }>;
  const shifts = (sessionsQuery.data ?? []) as Array<{
    id: string;
    status: string;
    openedAt?: string | null;
    closedAt?: string | null;
    openingFloatPkr: number;
    countedCashPkr?: number | null;
    overShortPkr?: number | null;
  }>;
  const cashIn = rows
    .filter((r) => r.type === "cash_in" || r.type === "paid_in")
    .reduce((s, r) => s + Number(r.amountPkr), 0);
  const cashOut = rows
    .filter((r) => r.type === "cash_out" || r.type === "paid_out")
    .reduce((s, r) => s + Number(r.amountPkr), 0);
  const shiftOpen = session?.status === "open";

  return (
    <EmbPageShell
      title="Paisa, kharcha aur shift"
      subtitle="Shift shuru karo, paisa aaya / paisa dala / kharcha likho, phir shift band karo."
      error={
        (sessionQuery.error instanceof Error ? sessionQuery.error.message : null) ??
        (openMut.error instanceof Error ? openMut.error.message : null) ??
        (moveMut.error instanceof Error ? moveMut.error.message : null) ??
        (closeMut.error instanceof Error ? closeMut.error.message : null)
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <EmbKpiCard label="Shift" value={shiftOpen ? "Chal rahi hai" : "Band hai"} />
        <EmbKpiCard label="Paisa aaya / dala" value={`Rs ${cashIn.toLocaleString()}`} />
        <EmbKpiCard label="Kharcha / nikala" value={`Rs ${cashOut.toLocaleString()}`} />
      </div>

      {!shiftOpen ? (
        <EmbPanel title="Naya shift shuru">
          <div className="grid gap-3 sm:grid-cols-3">
            <EmbField label="Drawer mein pehle se cash (PKR)">
              <EmbInput type="number" value={openingFloat} onChange={(e) => setOpeningFloat(e.target.value)} />
            </EmbField>
            <div className="flex items-end">
              <EmbButton disabled={!branchId || openMut.isPending} onClick={() => openMut.mutate()}>
                Shift start
              </EmbButton>
            </div>
          </div>
        </EmbPanel>
      ) : (
        <>
          <EmbPanel title="Aaj ka paisa likho">
            <p className="mb-3 text-sm text-[color:var(--muted)]">
              Shift shuru: {whenLabel(session?.openedAt)} · Opening Rs {Number(session?.openingFloatPkr ?? 0).toLocaleString()}
            </p>
            <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {ACTIONS.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setAction(item.type)}
                  className={`rounded-lg border px-3 py-3 text-left transition ${
                    action === item.type
                      ? "border-teal-600 bg-teal-50 dark:bg-teal-950/40"
                      : "border-[color:var(--line)] hover:border-teal-500"
                  }`}
                >
                  <div className="text-sm font-semibold">{item.label}</div>
                  <div className="text-xs text-[color:var(--muted)]">{item.hint}</div>
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <EmbField label="Kitna paisa (PKR)">
                <EmbInput type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </EmbField>
              {action === "cash_out" ? (
                <EmbField label="Kharcha kis cheez ka">
                  <EmbInput value={category} onChange={(e) => setCategory(e.target.value)} placeholder="bijli / petrol / chai" />
                </EmbField>
              ) : (
                <EmbField label="Wajah">
                  <EmbInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="optional" />
                </EmbField>
              )}
              {action === "cash_out" ? (
                <EmbField label="Wajah">
                  <EmbInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="optional" />
                </EmbField>
              ) : null}
              <div className="flex items-end">
                <EmbButton disabled={!amount || moveMut.isPending} onClick={() => moveMut.mutate()}>
                  Save {moneyLabel(action)}
                </EmbButton>
              </div>
            </div>
          </EmbPanel>
          <EmbPanel title="Shift band karo">
            <div className="grid gap-3 sm:grid-cols-3">
              <EmbField label="Drawer mein kitna cash gina (PKR)">
                <EmbInput type="number" value={countedCash} onChange={(e) => setCountedCash(e.target.value)} />
              </EmbField>
              <div className="flex items-end">
                <EmbButton disabled={!countedCash || closeMut.isPending} onClick={() => closeMut.mutate()}>
                  Shift close
                </EmbButton>
              </div>
            </div>
          </EmbPanel>
        </>
      )}

      <EmbPanel title="Shift history">
        <EmbDataTable
          loading={sessionsQuery.isLoading}
          empty="Abhi koi shift nahi"
          rowKey={(r) => r.id}
          rows={shifts}
          columns={[
            { key: "openedAt", header: "Shuru", render: (r) => whenLabel(r.openedAt) },
            { key: "closedAt", header: "Band", render: (r) => whenLabel(r.closedAt) },
            { key: "status", header: "Status", render: (r) => (r.status === "open" ? "Chal rahi" : "Band") },
            { key: "openingFloatPkr", header: "Opening", render: (r) => Number(r.openingFloatPkr).toLocaleString() },
            {
              key: "countedCashPkr",
              header: "Gina cash",
              render: (r) => (r.countedCashPkr == null ? "—" : Number(r.countedCashPkr).toLocaleString()),
            },
            {
              key: "overShortPkr",
              header: "Over / short",
              render: (r) => (r.overShortPkr == null ? "—" : Number(r.overShortPkr).toLocaleString()),
            },
          ]}
        />
      </EmbPanel>

      <EmbDataTable
        loading={movementsQuery.isLoading}
        empty="Abhi koi paisa entry nahi"
        rowKey={(r) => r.id}
        rows={rows}
        columns={[
          { key: "movementDate", header: "Date" },
          { key: "type", header: "Kaam", render: (r) => moneyLabel(r.type) },
          { key: "amountPkr", header: "Amount", render: (r) => Number(r.amountPkr).toLocaleString() },
          { key: "reason", header: "Wajah", render: (r) => r.reason || "—" },
          { key: "createdByName", header: "User", render: (r) => r.createdByName || "—" },
        ]}
      />
    </EmbPageShell>
  );
}
