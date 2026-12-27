import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { chatEmbroideryAi, fetchEmbroideryAiStatus } from "../api/embroideryAi";
import {
  detectLocaleFromSpeech,
  isSpeechRecognitionSupported,
  speakText,
  startVoiceListening,
} from "../../pops/lib/restaurantAiVoice";
import { usePopsStore } from "../../stores/popsStore";
import { EmbButton, EmbPageShell, EmbPanel } from "../ui/EmbUi";

export function EmbroideryAiAssistantPage(): JSX.Element {
  const branch = usePopsStore((s) => s.branch);
  const locale = usePopsStore((s) => s.aiLocale);
  const setAiLocale = usePopsStore((s) => s.setAiLocale);
  const [draft, setDraft] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);

  const statusQuery = useQuery({
    queryKey: ["embroidery-ai-status"],
    queryFn: fetchEmbroideryAiStatus,
  });

  const chatMut = useMutation({
    mutationFn: () =>
      chatEmbroideryAi({
        conversationId,
        message: draft.trim(),
        branchCode: branch?.code ?? "MAIN",
        locale: locale ?? "en",
      }),
    onSuccess: (res) => {
      setConversationId(res.conversationId);
      setMessages((prev) => [...prev, { role: "user", content: draft.trim() }, { role: "assistant", content: res.message.content }]);
      setDraft("");
    },
  });

  const allowed = Boolean(statusQuery.data?.aiAllowed);
  const ready = Boolean(statusQuery.data?.openaiConfigured);

  return (
    <EmbPageShell
      title="Embroidery AI"
      subtitle="Ask about cash, collections, operators, jobs, and stock. Super Admin can turn this on or off per factory."
      error={
        (statusQuery.error instanceof Error ? statusQuery.error.message : null) ??
        (chatMut.error instanceof Error ? chatMut.error.message : null)
      }
    >
      {statusQuery.isLoading ? (
        <p className="text-sm text-slate-500">Checking Embroidery AI access…</p>
      ) : !allowed ? (
        <EmbPanel title="AI locked">
          <p className="text-sm text-slate-500">
            Super Admin has turned Embroidery AI off for this business.
          </p>
        </EmbPanel>
      ) : (
        <>
          {!ready ? (
            <p className="text-sm text-amber-700">
              LLM is disabled or missing an API key. Super Admin can enable it in Settings.
            </p>
          ) : null}
          <EmbPanel title="Conversation">
            <div className="mb-3 flex flex-wrap gap-2">
              {(["en", "ur"] as const).map((id) => (
                <EmbButton key={id} variant={locale === id ? "primary" : "secondary"} onClick={() => setAiLocale(id)}>
                  {id.toUpperCase()}
                </EmbButton>
              ))}
            </div>
            <div className="mb-3 max-h-[420px] space-y-2 overflow-auto">
              {messages.map((m, i) => (
                <div
                  key={`${m.role}-${i}`}
                  className={`rounded-lg px-3 py-2 text-sm ${
                    m.role === "user" ? "bg-teal-50 dark:bg-teal-950/30" : "bg-slate-50 dark:bg-slate-900"
                  }`}
                >
                  <p className="text-[11px] font-semibold uppercase text-slate-500">{m.role}</p>
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.role === "assistant" ? (
                    <button type="button" className="mt-1 text-xs text-teal-700" onClick={() => speakText(m.content, locale ?? "en")}>
                      Speak
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            <textarea
              className="min-h-[80px] w-full rounded-md border border-slate-200 p-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask about today's cash, collections, operators…"
            />
            <div className="mt-2 flex gap-2">
              <EmbButton disabled={!ready || !draft.trim() || chatMut.isPending} onClick={() => chatMut.mutate()}>
                {chatMut.isPending ? "Thinking…" : "Send"}
              </EmbButton>
              {isSpeechRecognitionSupported() ? (
                <EmbButton
                  variant="secondary"
                  disabled={!ready}
                  onClick={() =>
                    startVoiceListening({
                      locale: locale ?? "en",
                      onFinal: (text) => {
                        const detected = detectLocaleFromSpeech(text);
                        if (detected) setAiLocale(detected);
                        setDraft(text);
                      },
                      onError: () => undefined,
                    })
                  }
                >
                  Mic
                </EmbButton>
              ) : null}
            </div>
          </EmbPanel>
        </>
      )}
    </EmbPageShell>
  );
}
