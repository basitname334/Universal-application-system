import { useQuery } from "@tanstack/react-query";
import { fetchFactoryMis } from "../api/factory";
import { fetchEmbroideryAiInsights, fetchEmbroideryAiStatus } from "../api/embroideryAi";
import { useEmbroideryAccess } from "../hooks/useEmbroidery";
import { usePopsStore } from "../../stores/popsStore";
import { EmbKpiCard, EmbPageShell, EmbPanel } from "../ui/EmbUi";

export function FactoryMisPage(): JSX.Element {
  const { branchId } = useEmbroideryAccess();
  const branch = usePopsStore((s) => s.branch);
  const misQuery = useQuery({
    queryKey: ["embroidery", "factory", "mis", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchFactoryMis(branchId),
  });
  const aiStatusQuery = useQuery({
    queryKey: ["embroidery-ai-status"],
    queryFn: fetchEmbroideryAiStatus,
  });
  const aiInsightsQuery = useQuery({
    queryKey: ["embroidery-ai-insights", branch?.code, "mis"],
    enabled: Boolean(branch?.code && aiStatusQuery.data?.aiAllowed),
    queryFn: () => fetchEmbroideryAiInsights({ branchCode: branch!.code }),
  });

  const d = (misQuery.data ?? {}) as {
    parties?: number;
    items?: number;
    openInwardChallans?: number;
    todayStitches?: number;
    openBills?: number;
    partyReceivablePkr?: number;
  };

  return (
    <EmbPageShell
      title="Factory MIS"
      subtitle="Machine, stock, job, dispatch, and wage snapshot for the floor & office."
      error={misQuery.error instanceof Error ? misQuery.error.message : null}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <EmbKpiCard label="Parties" value={d.parties ?? "—"} to="/pops/embroidery/parties" />
        <EmbKpiCard label="Factory items" value={d.items ?? "—"} to="/pops/embroidery/inventory" />
        <EmbKpiCard
          label="Open inward CN"
          value={d.openInwardChallans ?? "—"}
          to="/pops/embroidery/inward-cn"
        />
        <EmbKpiCard
          label="Stitches today"
          value={(d.todayStitches ?? 0).toLocaleString()}
          to="/pops/embroidery/daily-sheet"
        />
        <EmbKpiCard label="Open bills" value={d.openBills ?? "—"} to="/pops/embroidery/job-bills" />
        <EmbKpiCard
          label="Receivables PKR"
          value={(d.partyReceivablePkr ?? 0).toLocaleString()}
          to="/pops/embroidery/accounts"
        />
      </div>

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

      <EmbPanel title="How to read this">
        <p className="text-sm text-slate-500">
          MIS pulls from factory-native tables only (parties, CN, daily sheets, job bills, stock).
          Restaurant POS / store kitchen metrics never appear here.
        </p>
      </EmbPanel>
    </EmbPageShell>
  );
}
