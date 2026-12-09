import { z } from "zod";

export const modelTierSchema = z.enum(["fast", "balanced", "advanced", "live", "image"]);

export const aiModeSchema = z.enum([
  "general",
  "coding",
  "research",
  "study",
  "writer",
  "document",
  "interview",
  "creative",
  "data",
  "translator",
  "math",
  "business",
]);

export const attachmentSchema = z.object({
  id: z.string(),
  name: z.string().max(255),
  mimeType: z.string().max(120),
  size: z.number().nonnegative().max(15 * 1024 * 1024),
  base64Data: z.string().optional(),
  extractedText: z.string().max(120000).optional(),
  url: z.string().optional(),
});

export const chatRequestSchema = z.object({
  conversationId: z.string().optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(100000),
        attachments: z.array(attachmentSchema).max(5).optional(),
      })
    )
    .min(1)
    .max(100),
  mode: aiModeSchema.default("general"),
  modelTier: modelTierSchema.default("balanced"),
  enableWebSearch: z.boolean().default(false),
  customSystemInstruction: z.string().max(8000).optional(),
  memoryContext: z.array(z.string().max(500)).max(20).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxOutputTokens: z.number().int().min(64).max(32768).optional(),
});

export const createConversationSchema = z.object({
  title: z.string().min(1).max(200).default("New Conversation"),
  mode: aiModeSchema.default("general"),
  modelTier: modelTierSchema.default("balanced"),
  folderId: z.string().nullable().optional(),
  assistantId: z.string().nullable().optional(),
});

export const updateConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  folderId: z.string().nullable().optional(),
  isPinned: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  mode: aiModeSchema.optional(),
  modelTier: modelTierSchema.optional(),
});

export const imageGenerateSchema = z.object({
  prompt: z.string().min(3).max(2000),
});

export const memoryCreateSchema = z.object({
  content: z.string().min(2).max(1000),
  category: z.enum(["preference", "context", "fact", "style"]).default("preference"),
});

export const feedbackSchema = z.object({
  messageId: z.string().min(1),
  rating: z.enum(["like", "dislike"]),
  comment: z.string().max(1000).optional(),
});

export const assistantCreateSchema = z.object({
  name: z.string().min(2).max(80),
  icon: z.string().max(40).default("Bot"),
  description: z.string().max(400).default(""),
  systemInstructions: z.string().min(10).max(8000),
  preferredTier: modelTierSchema.default("balanced"),
  conversationStarters: z.array(z.string().max(200)).max(6).default([]),
  allowedTools: z.array(z.string().max(60)).max(10).default([]),
  responseStyle: z.enum(["concise", "balanced", "detailed"]).default("balanced"),
});
