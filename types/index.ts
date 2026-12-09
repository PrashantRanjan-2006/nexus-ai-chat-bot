export type ThemeMode = "light" | "dark" | "system";

export type ModelTier = "fast" | "balanced" | "advanced" | "live" | "image";

export type AIModeId =
  | "general"
  | "coding"
  | "research"
  | "study"
  | "writer"
  | "document"
  | "interview"
  | "creative"
  | "data"
  | "translator"
  | "math"
  | "business";

export interface AIModelInfo {
  id: string;
  tier: ModelTier;
  name: string;
  description: string;
  available: boolean;
  supportsStreaming: boolean;
  supportsMultimodal: boolean;
  supportsSearch: boolean;
  supportsTools: boolean;
  contextWindow: number;
}

export interface AIModeConfig {
  id: AIModeId;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  systemInstruction: string;
  suggestedPrompts: string[];
  recommendedTier: ModelTier;
  enableTools: boolean;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url?: string;
  base64Data?: string;
  extractedText?: string;
  storagePath?: string;
}

export interface GroundingSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface ToolCallLog {
  name: string;
  args: Record<string, unknown>;
  result: unknown;
  requiresConfirmation?: boolean;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  model?: string;
  mode?: AIModeId;
  attachments?: AttachmentItem[];
  sources?: GroundingSource[];
  toolCalls?: ToolCallLog[];
  tokenUsage?: TokenUsage;
  feedback?: "like" | "dislike" | null;
  parentMessageId?: string | null;
  isError?: boolean;
  createdAt: string;
}

export interface ConversationFolder {
  id: string;
  userId: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  folderId?: string | null;
  assistantId?: string | null;
  mode: AIModeId;
  modelTier: ModelTier;
  isPinned: boolean;
  isArchived: boolean;
  isTemporary?: boolean;
  summary?: string | null;
  shareSlug?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavedMemory {
  id: string;
  userId: string;
  content: string;
  category: "preference" | "context" | "fact" | "style";
  createdAt: string;
  updatedAt: string;
}

export interface CustomAssistant {
  id: string;
  userId: string;
  name: string;
  icon: string;
  description: string;
  systemInstructions: string;
  preferredTier: ModelTier;
  conversationStarters: string[];
  allowedTools: string[];
  responseStyle: "concise" | "balanced" | "detailed";
  isTemplate?: boolean;
  createdAt: string;
}

export interface SavedPrompt {
  id: string;
  userId?: string;
  title: string;
  content: string;
  category:
    | "Programming"
    | "Education"
    | "Productivity"
    | "Business"
    | "Research"
    | "Writing"
    | "Interview preparation"
    | "Marketing"
    | "Creative content";
  isFavorite: boolean;
  isSystem?: boolean;
  createdAt: string;
}

export interface WorkspaceDocument {
  id: string;
  conversationId: string;
  title: string;
  type: "markdown" | "code" | "diagram";
  language?: string;
  content: string;
  version: number;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role: "user" | "admin";
  preferredTier: ModelTier;
  preferredLanguage: string;
  memoryEnabled: boolean;
  theme: ThemeMode;
}
