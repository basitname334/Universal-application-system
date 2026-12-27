import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EMBROIDERY_JOB_STAGES, type EmbroideryJobStage } from "@platform/contracts";
import { fetchEmbroideryProductionBoard, updateEmbroideryJob } from "../api/embroidery";
import { useEmbroideryAccess, useInvalidateEmbroidery } from "../hooks/useEmbroidery";
import { EmbButton, EmbPageShell, EmbStatusBadge } from "../ui/EmbUi";

const FLOW_STAGES = EMBROIDERY_JOB_STAGES.filter((stage) => stage !== "cancelled");

function nextStage(stage: EmbroideryJobStage): EmbroideryJobStage | null {
  if (stage === "delivered" || stage === "cancelled") return null;
  const index = FLOW_STAGES.indexOf(stage);
  if (index < 0 || index >= FLOW_STAGES.length - 1) return null;
  return FLOW_STAGES[index + 1] ?? null;
}

function stageLabel(stage: string): string {
  return stage.replace(/_/g, " ");
}

export function ProductionBoardPage(): JSX.Element {
  const { branchId, canManage } = useEmbroideryAccess();
  const invalidate = useInvalidateEmbroidery();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const boardQuery = useQuery({
    queryKey: ["embroidery", "production", branchId],
    enabled: Boolean(branchId),
    queryFn: () => fetchEmbroideryProductionBoard(branchId),
  });

  const moveMut = useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: EmbroideryJobStage }) => {
      setBusyId(id);
      return updateEmbroideryJob(id, { stage });
    },
    onSuccess: (job) => {
      invalidate(["jobs", "production", "reports"]);
      setNotice(`${job.jobNumber} ab ${stageLabel(job.stage)} par hai`);
      void boardQuery.refetch();
    },
    onSettled: () => setBusyId(null),
  });

  const stages = boardQuery.data?.stages ?? [];
  const machines = boardQuery.data?.machines ?? [];

  return (
    <EmbPageShell
      title="Production board"
      subtitle="Job ticket ko agli stage par move karo. Draft se delivered tak."
      error={
        (boardQuery.error instanceof Error ? boardQuery.error.message : null) ??
        (moveMut.error instanceof Error ? moveMut.error.message : null)
      }
    >
      {notice ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {notice}
        </div>
      ) : null}

      {!branchId ? (
        <p className="text-sm text-slate-500">Select a branch to view the board.</p>
      ) : boardQuery.isLoading ? (
        <p className="text-sm text-slate-500">Loading board…</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {machines.map((m) => (
              <div
                key={m.id}
                className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-950"
              >
                <span className="font-semibold text-slate-800 dark:text-slate-100">{m.code}</span>
                <EmbStatusBadge status={m.status} />
              </div>
            ))}
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {stages.map((col) => (
              <div
                key={col.stage}
                className="w-60 shrink-0 rounded-lg border border-slate-200 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-900/40"
              >
                <div className="mb-2 flex items-center justify-between gap-2 px-1">
                  <EmbStatusBadge status={col.stage} />
                  <span className="text-xs font-semibold text-slate-500">{col.count}</span>
                </div>
                <div className="space-y-2">
                  {col.jobs.length === 0 ? (
                    <p className="px-1 text-[11px] text-slate-400">Empty</p>
                  ) : (
                    col.jobs.map((job) => {
                      const next = nextStage(job.stage);
                      return (
                        <div
                          key={job.id}
                          className="rounded-md border border-slate-200 bg-white p-2 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-950"
                        >
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {job.jobNumber}
                          </div>
                          <div className="mt-0.5 text-slate-500">
                            Qty {job.lines.reduce((s, l) => s + l.quantity, 0)}
                            {job.dueDate ? ` · due ${job.dueDate.slice(0, 10)}` : ""}
                          </div>
                          {canManage && next ? (
                            <div className="mt-2">
                              <EmbButton
                                className="w-full px-2 py-1 text-[11px]"
                                disabled={busyId === job.id || moveMut.isPending}
                                onClick={() => {
                                  setNotice(null);
                                  moveMut.mutate({ id: job.id, stage: next });
                                }}
                              >
                                Next: {stageLabel(next)}
                              </EmbButton>
                            </div>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </EmbPageShell>
  );
}
