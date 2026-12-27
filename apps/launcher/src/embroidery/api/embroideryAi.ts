import {
  embroideryAiChatResponseSchema,
  embroideryAiConversationDetailSchema,
  embroideryAiConversationSchema,
  embroideryAiInsightsSchema,
  embroideryAiStatusSchema,
  type EmbroideryAiChatRequest,
  type EmbroideryAiChatResponse,
  type EmbroideryAiConversation,
  type EmbroideryAiConversationDetail,
  type EmbroideryAiInsights,
  type EmbroideryAiStatus,
} from "@platform/contracts";
import { authFetch } from "../../lib/authFetch";

export async function fetchEmbroideryAiStatus(): Promise<EmbroideryAiStatus> {
  const res = await authFetch("/v1/embroidery-ai/status");
  if (!res.ok) throw new Error(`AI status failed: ${res.status}`);
  return embroideryAiStatusSchema.parse(await res.json());
}

export async function fetchEmbroideryAiInsights(input: {
  branchCode: string;
  from?: string;
  to?: string;
}): Promise<EmbroideryAiInsights> {
  const params = new URLSearchParams({ branchCode: input.branchCode });
  if (input.from) params.set("from", input.from);
  if (input.to) params.set("to", input.to);
  const res = await authFetch(`/v1/embroidery-ai/insights?${params}`);
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(err?.message ?? `AI insights failed: ${res.status}`);
  }
  return embroideryAiInsightsSchema.parse(await res.json());
}

export async function listEmbroideryAiConversations(): Promise<EmbroideryAiConversation[]> {
  const res = await authFetch("/v1/embroidery-ai/conversations");
  if (!res.ok) throw new Error("Failed to load conversations");
  const json = (await res.json()) as unknown;
  return embroideryAiConversationSchema.array().parse(json);
}

export async function fetchEmbroideryAiConversation(id: string): Promise<EmbroideryAiConversationDetail> {
  const res = await authFetch(`/v1/embroidery-ai/conversations/${id}`);
  if (!res.ok) throw new Error("Failed to load conversation");
  return embroideryAiConversationDetailSchema.parse(await res.json());
}

export async function chatEmbroideryAi(body: EmbroideryAiChatRequest): Promise<EmbroideryAiChatResponse> {
  const res = await authFetch("/v1/embroidery-ai/chat", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(err?.message ?? `AI chat failed: ${res.status}`);
  }
  return embroideryAiChatResponseSchema.parse(await res.json());
}
