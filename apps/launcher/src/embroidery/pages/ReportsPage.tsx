import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchFactoryOperators, fetchFactoryParties, fetchFactoryReport } from "../api/factory";
import { fetchEmbroideryAiInsights, fetchEmbroideryAiStatus } from "../api/embroideryAi";
import { useEmbroideryAccess } from "../hooks/useEmbroidery";
import { usePopsStore } from "../../stores/popsStore";
import { formatDisplayValue, humanHeader, visibleReportKeys } from "../lib/displayNames";
import { EmbButton, EmbDataTable, EmbField, EmbInput, EmbKpiCard, EmbPageShell, EmbPanel, EmbSelect } from "../ui/EmbUi";

const REPORTS = [
  { id: "daily", label: "Daily factory report" },
  { id: "cash-daybook", label: "Daily cash / day book" },
  { id: "in-out", label: "In-out (cash vs bank)" },
  { id: "user-wise", label: "User-wise" },
  { id: "operator-wise", label: "Operator-wise" },
  { id: "party-outstanding", label: "Party outstanding" },
  { id: "party-statement", label: "Party statement" },
  { id: "job-bills", label: "Job bills / collections" },
  { id: "expenses", label: "Expenses" },
  { id: "deliveries", label: "Deliveries / CN" },
  { id: "stock", label: "Stock" },
  { id: "qc", label: "QC / rework" },
  { id: "payroll", label: "Piece-rate payroll" },
  { id: "attendance", label: "Attendance / overtime" },
] as const;

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function flattenRows(data: Record<string, unknown> | undefined): Array<Record<string, unknown>> {
  if (!data) return [];
  if (Array.isArray(data.rows)) return data.rows as Array<Record<string, unknown>>;
  if (Array.isArray(data.cash)) return data.cash as Array<Record<string, unknown>>;
  if (Array.isArray(data.deliveries) || Array.isArray(data.inward) || Array.isArray(data.outward)) {
    return [
      ...((data.deliveries as Array<Record<string, unknown>>) ?? []).map((r) => ({ kind: "delivery", ...r })),
      ...((data.inward as Array<Record<string, unknown>>) ?? []).map((r) => ({ kind: "inward", ...r })),
      ...((data.outward as Array<Record<string, unknown>>) ?? []).map((r) => ({ kind: "outward", ...r })),
    ];
  }
  if (Array.isArray(data.operators)) return data.operators as Array<Record<string, unknown>>;
  return [];
}

export function ReportsPage(): JSX.Element {
  const { branchId } = useEmbroideryAccess();
  const branch = usePopsStore((s) => s.branch);
  const [kind, setKind] = useState<(typeof REPORTS)[number]["id"]>("daily");
  const [from, setFrom] = useState(todayKey());
  const [to, setTo] = useState(todayKey());
  const [partyId, setPartyId] = useState("");
  const [operatorId, setOperatorId] = useState("");

  const partiesQuery = useQuery({
    queryKey: ["embroidery", "factory", "parties", branchId],
    queryFn: () => fetchFactoryParties(branchId),
  });
  const operatorsQuery = useQuery({
    queryKey: ["embroidery", "factory", "operators", branchId],
    queryFn: () => fetchFactoryOperators(branchId),
  });
  const reportQuery = useQuery({
    queryKey: ["embroidery", "factory", "report", kind, branchId, from, to, partyId, operatorId],
    enabled: Boolean(branchId),
    queryFn: () =>
      fetchFactoryReport(kind, branchId!, {
        from,
        to,
        partyId: partyId || undefined,
        operatorId: operatorId || undefined,
      }),
  });
  const aiStatus = useQuery({
    queryKey: ["embroidery-ai-status"],
    queryFn: fetchEmbroideryAiStatus,
  });
  const aiInsights = useQuery({
    queryKey: ["embroidery-ai-insights", branch?.code, from, to],
    enabled: Boolean(branch?.code && aiStatus.data?.aiAllowed),
    queryFn: () => fetchEmbroideryAiInsights({ branchCode: branch!.code, from, to }),
  });

  const data = (reportQuery.data ?? {}) as Record<string, unknown>;
  const totals = (data.totals ?? data.kpis ?? {}) as Record<string, unknown>;
  const rows = flattenRows(data);
  const columns = useMemo(() => {
    const first = rows[0];
    if (!first) return [{ key: "empty", header: "Result", render: () => "—" }];
    return visibleReportKeys(first)
      .slice(0, 10)
      .map((key) => ({
        key,
        header: humanHeader(key),
        render: (r: Record<string, unknown>) => formatDisplayValue(r[key]),
      }));
  }, [rows]);

  function downloadCsv() {
    if (!rows.length) return;
    const keys = visibleReportKeys(rows[0]!);
    const csv = [
      keys.map((k) => humanHeader(k)).join(","),
      ...rows.map((r) => keys.map((k) => JSON.stringify(formatDisplayValue(r[k]))).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `embroidery-${kind}-${from}-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const parties = (partiesQuery.data ?? []) as Array<{ id: string; name: string; code: string }>;
  const operators = (operatorsQuery.data ?? []) as Array<{ id: string; name: string; code: string }>;

  return (
    <EmbPageShell
      title="Factory reports"
      subtitle="Daily cash, pay in/out, user-wise, operator-wise, and factory MIS reports."
      error={reportQuery.error instanceof Error ? reportQuery.error.message : null}
      actions={
        <Link to="/pops/embroidery/mis" className="text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
          Full MIS →
        </Link>
      }
    >
      <EmbPanel title="Report filters">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <EmbField label="Report">
            <EmbSelect value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
              {REPORTS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </EmbSelect>
          </EmbField>
          <EmbField label="From">
            <EmbInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </EmbField>
          <EmbField label="To">
            <EmbInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </EmbField>
          {kind === "party-statement" ? (
            <EmbField label="Party">
              <EmbSelect value={partyId} onChange={(e) => setPartyId(e.target.value)}>
                <option value="">All / outstanding</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </EmbSelect>
            </EmbField>
          ) : null}
          {kind === "operator-wise" || kind === "attendance" ? (
            <EmbField label="Operator">
              <EmbSelect value={operatorId} onChange={(e) => setOperatorId(e.target.value)}>
                <option value="">All operators</option>
                {operators.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.code} · {o.name}
                  </option>
                ))}
              </EmbSelect>
            </EmbField>
          ) : null}
        </div>
        <div className="mt-3 flex gap-2">
          <EmbButton variant="secondary" onClick={() => window.print()}>
            Print
          </EmbButton>
          <EmbButton variant="secondary" onClick={downloadCsv}>
            CSV
          </EmbButton>
        </div>
      </EmbPanel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(totals)
          .slice(0, 12)
          .map(([key, value]) => (
            <EmbKpiCard key={key} label={humanHeader(key)} value={formatDisplayValue(value)} />
          ))}
      </div>

      <EmbDataTable
        loading={reportQuery.isLoading}
        empty="No rows for this report"
        rowKey={(r) =>
          String(
            r.id ??
              r.billNumber ??
              r.jobNumber ??
              r.sku ??
              r.userName ??
              r.operatorName ??
              r.partyName ??
              JSON.stringify(r),
          )
        }
        rows={rows}
        columns={columns}
      />

      {aiStatus.data?.aiAllowed ? (
        <EmbPanel title="AI insights">
          {aiInsights.isLoading ? (
            <p className="text-sm text-slate-500">Loading AI insights…</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {(aiInsights.data?.cards ?? []).map((card) => (
                <div key={card.id} className="rounded-lg border border-slate-200 p-3 dark:border-white/10">
                  <p className="text-sm font-semibold">{card.title}</p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{card.summary}</p>
                </div>
              ))}
            </div>
          )}
        </EmbPanel>
      ) : null}
    </EmbPageShell>
  );
}
