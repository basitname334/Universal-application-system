import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { chatEmbroideryAi, fetchEmbroideryAiStatus } from "../api/embroideryAi";
import { canAccessNavPath } from "../../pops/lib/roleAccess";
import { usePopsStore } from "../../stores/popsStore";
import { useSessionStore } from "../../stores/sessionStore";

export function EmbroideryAiFloatingWidget(): JSX.Element | null {
  const location = useLocation();
  const claims = useSessionStore((s) => s.claims);
  const branch = usePopsStore((s) => s.branch);
  const locale = usePopsStore((s) => s.aiLocale);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState("");

  const statusQuery = useQuery({
    queryKey: ["embroidery-ai-status"],
    queryFn: fetchEmbroideryAiStatus,
  });
  const chatMut = useMutation({
    mutationFn: () =>
      chatEmbroideryAi({
        message: draft.trim(),
        branchCode: branch?.code ?? "MAIN",
        locale: locale ?? "en",
      }),
    onSuccess: (res) => {
      setAnswer(res.message.content);
      setDraft("");
    },
  });

  if (!canAccessNavPath("embroidery/assistant", claims?.permissions ?? [])) return null;
  if (!statusQuery.data?.aiAllowed || !statusQuery.data.openaiEnabled) return null;
  if (location.pathname.includes("/embroidery/assistant")) return null;

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div className="mb-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-950">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">Embroidery AI</p>
            <Link to="/pops/embroidery/assistant" className="text-xs text-teal-700">
              Open
            </Link>
          </div>
          {answer ? <p className="mb-2 max-h-40 overflow-auto text-xs whitespace-pre-wrap">{answer}</p> : null}
          <textarea
            className="min-h-[64px] w-full rounded-md border border-slate-200 p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about cash, jobs, operators…"
          />
          <button
            type="button"
            className="mt-2 rounded-md bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            disabled={!statusQuery.data.openaiConfigured || !draft.trim() || chatMut.isPending}
            onClick={() => chatMut.mutate()}
          >
            {chatMut.isPending ? "…" : "Ask"}
          </button>
        </div>
      ) : null}
      <button
        type="button"
        className="rounded-full bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-lg"
        onClick={() => setOpen((v) => !v)}
      >
        AI
      </button>
    </div>
  );
}
