import { z } from "zod";

export const embroideryAiLocaleSchema = z.enum(["en", "ur", "ar", "fr", "de"]);
export type EmbroideryAiLocale = z.infer<typeof embroideryAiLocaleSchema>;

export const embroideryAiChatRequestSchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  message: z.string().min(1).max(4000),
  branchCode: z.string().min(1).max(64),
  locale: embroideryAiLocaleSchema.optional().default("en"),
});
export type EmbroideryAiChatRequest = z.infer<typeof embroideryAiChatRequestSchema>;

export const embroideryAiInsightCardSchema = z.object({
  id: z.string(),
  category: z.enum(["production", "cash", "receivable", "inventory", "payroll", "operations"]),
  title: z.string(),
  summary: z.string(),
  metricLabel: z.string().optional().nullable(),
  metricValue: z.string().optional().nullable(),
  severity: z.enum(["info", "positive", "warning", "critical"]).default("info"),
  limitations: z.array(z.string()).default([]),
});
export type EmbroideryAiInsightCard = z.infer<typeof embroideryAiInsightCardSchema>;

export const embroideryAiInsightsSchema = z.object({
  branchCode: z.string(),
  from: z.string(),
  to: z.string(),
  aiAllowed: z.boolean(),
  openaiConfigured: z.boolean(),
  overview: z.string(),
  cards: z.array(embroideryAiInsightCardSchema),
  recommendations: z.array(z.string()).default([]),
  limitations: z.array(z.string()).default([]),
});
export type EmbroideryAiInsights = z.infer<typeof embroideryAiInsightsSchema>;

export const embroideryAiStatusSchema = z.object({
  aiAllowed: z.boolean(),
  openaiConfigured: z.boolean(),
  openaiEnabled: z.boolean().default(true),
  provider: z.enum(["openai", "openrouter", "groq"]).default("openai"),
  model: z.string(),
  configSource: z.enum(["platform", "env", "none"]).default("none"),
  tools: z.array(z.string()),
  voice: z.object({
    mode: z.literal("browser_web_speech"),
    languages: z.array(z.string()),
  }),
});
export type EmbroideryAiStatus = z.infer<typeof embroideryAiStatusSchema>;

export const embroideryAiConversationSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  locale: z.string(),
  branchId: z.string().uuid().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type EmbroideryAiConversation = z.infer<typeof embroideryAiConversationSchema>;

export const embroideryAiMessageSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["user", "assistant", "system"]),
  content: z.string(),
  createdAt: z.string(),
  toolTrace: z.unknown().optional().nullable(),
});
export type EmbroideryAiMessage = z.infer<typeof embroideryAiMessageSchema>;

export const embroideryAiConversationDetailSchema = embroideryAiConversationSchema.extend({
  messages: z.array(embroideryAiMessageSchema),
});
export type EmbroideryAiConversationDetail = z.infer<typeof embroideryAiConversationDetailSchema>;

export const embroideryAiCreateConversationSchema = z.object({
  branchCode: z.string().min(1).max(64).optional(),
  locale: embroideryAiLocaleSchema.optional().default("en"),
  title: z.string().max(200).optional(),
});
export type EmbroideryAiCreateConversation = z.infer<typeof embroideryAiCreateConversationSchema>;

export const embroideryAiChatResponseSchema = z.object({
  conversationId: z.string().uuid(),
  message: embroideryAiMessageSchema,
  factsUsed: z.array(z.string()).default([]),
  limitations: z.array(z.string()).default([]),
  openaiConfigured: z.boolean(),
});
export type EmbroideryAiChatResponse = z.infer<typeof embroideryAiChatResponseSchema>;
