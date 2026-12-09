"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AIModeId,
  ChatMessage,
  Conversation,
  ConversationFolder,
  CustomAssistant,
  ModelTier,
  SavedMemory,
  SavedPrompt,
  UserProfile,
  WorkspaceDocument,
} from "@/types";

export interface DocumentVersionEntry {
  id: string;
  documentId: string;
  version: number;
  content: string;
  createdAt: string;
}

interface ChatState {
  // User & Preferences
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  memoryEnabled: boolean;
  setMemoryEnabled: (enabled: boolean) => void;

  // Conversations & Folders
  conversations: Conversation[];
  folders: ConversationFolder[];
  activeConversationId: string | null;
  messagesByConversation: Record<string, ChatMessage[]>;
  isTemporaryChat: boolean;
  setTemporaryChat: (temp: boolean) => void;

  // Active controls
  activeMode: AIModeId;
  activeTier: ModelTier;
  enableWebSearch: boolean;
  activeAssistantId: string | null;
  sidebarOpen: boolean;
  rightPanelMode: "none" | "canvas" | "coding" | "voice" | "prompts";
  setActiveMode: (mode: AIModeId) => void;
  setActiveTier: (tier: ModelTier) => void;
  setEnableWebSearch: (enabled: boolean) => void;
  setActiveAssistantId: (id: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
  setRightPanelMode: (mode: "none" | "canvas" | "coding" | "voice" | "prompts") => void;

  // Conversation CRUD
  createConversation: (opts?: {
    title?: string;
    mode?: AIModeId;
    modelTier?: ModelTier;
    folderId?: string | null;
    assistantId?: string | null;
    isTemporary?: boolean;
  }) => string;
  setActiveConversation: (id: string | null) => void;
  updateConversation: (id: string, updates: Partial<Conversation>) => void;
  deleteConversation: (id: string) => void;
  duplicateConversation: (id: string) => string | null;
  branchConversation: (conversationId: string, upToMessageId: string) => string | null;
  bulkDeleteConversations: (ids: string[]) => void;

  // Messages CRUD
  addMessage: (conversationId: string, message: ChatMessage) => void;
  updateMessage: (conversationId: string, messageId: string, updates: Partial<ChatMessage>) => void;
  deleteMessagesAfter: (conversationId: string, messageId: string) => void;

  // Folders
  createFolder: (name: string, color?: string) => string;
  deleteFolder: (id: string) => void;

  // Memories
  memories: SavedMemory[];
  addMemory: (content: string, category?: SavedMemory["category"]) => void;
  updateMemory: (id: string, content: string) => void;
  deleteMemory: (id: string) => void;
  clearMemories: () => void;

  // Prompts
  prompts: SavedPrompt[];
  addPrompt: (prompt: Omit<SavedPrompt, "id" | "createdAt">) => void;
  toggleFavoritePrompt: (id: string) => void;
  deletePrompt: (id: string) => void;

  // Custom Assistants
  assistants: CustomAssistant[];
  addAssistant: (assistant: Omit<CustomAssistant, "id" | "createdAt">) => void;
  deleteAssistant: (id: string) => void;

  // Canvas / Workspace Documents
  workspaceDocs: Record<string, WorkspaceDocument>;
  documentVersions: Record<string, DocumentVersionEntry[]>;
  saveWorkspaceDoc: (
    conversationId: string,
    doc: Partial<WorkspaceDocument> & { content: string }
  ) => void;

  // Draft recovery
  drafts: Record<string, string>;
  setDraft: (key: string, text: string) => void;
}

const DEFAULT_PROMPTS: SavedPrompt[] = [
  {
    id: "sys-1",
    title: "TypeScript Architecture Review",
    content:
      "Review the following TypeScript module for type safety, edge cases, performance, and clean architecture. Provide refactored code.",
    category: "Programming",
    isFavorite: true,
    isSystem: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "sys-2",
    title: "Feynman Concept Breakdown",
    content:
      "Explain this topic from first principles using a simple real-world analogy, then give 3 self-test questions.",
    category: "Education",
    isFavorite: false,
    isSystem: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "sys-3",
    title: "Executive Meeting Summary",
    content:
      "Convert these raw notes into: 1) Executive Summary, 2) Key Decisions, 3) Action Items with Owners & Deadlines.",
    category: "Productivity",
    isFavorite: false,
    isSystem: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "sys-4",
    title: "System Design Mock Interview",
    content:
      "Act as a Staff Engineer interviewing me for a distributed systems role. Ask one question at a time and critique my trade-offs.",
    category: "Interview preparation",
    isFavorite: false,
    isSystem: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "sys-5",
    title: "B2B Go-To-Market Brief",
    content:
      "Create a concise GTM launch plan covering ICP, value proposition, pricing tiers, and 90-day milestones.",
    category: "Business",
    isFavorite: false,
    isSystem: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "sys-6",
    title: "Literature Synthesis Matrix",
    content:
      "Compare the key methodologies, findings, and limitations across these research topics in a structured comparison table.",
    category: "Research",
    isFavorite: false,
    isSystem: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
];

const DEFAULT_ASSISTANTS: CustomAssistant[] = [
  {
    id: "tpl-code",
    userId: "system",
    name: "Staff Code Reviewer",
    icon: "Code2",
    description: "Strict TypeScript, React, and backend security & performance reviewer.",
    systemInstructions:
      "You are a Staff Software Engineer. Review code rigorously for correctness, security vulnerabilities, N+1 queries, and maintainability.",
    preferredTier: "advanced",
    conversationStarters: [
      "Audit this API route for security issues",
      "Refactor this React hook to prevent stale closures",
    ],
    allowedTools: ["calculator"],
    responseStyle: "concise",
    isTemplate: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "tpl-edu",
    userId: "system",
    name: "Socratic Tutor",
    icon: "GraduationCap",
    description: "Patient STEM tutor guiding you step-by-step with questions.",
    systemInstructions:
      "You are a Socratic tutor. Never immediately dump the final answer; guide the student through intuition, hints, and checks for understanding.",
    preferredTier: "balanced",
    conversationStarters: [
      "Help me understand eigenvectors intuitively",
      "Quiz me on database normalization",
    ],
    allowedTools: ["calculator"],
    responseStyle: "balanced",
    isTemplate: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "tpl-biz",
    userId: "system",
    name: "Product Strategist",
    icon: "Briefcase",
    description: "PRDs, user stories, pricing models, and competitive positioning.",
    systemInstructions:
      "You are a VP of Product. Structure recommendations with clear metrics, user segments, risks, and prioritized roadmaps.",
    preferredTier: "balanced",
    conversationStarters: [
      "Write a PRD for AI document collaboration",
      "Analyze freemium vs usage-based pricing",
    ],
    allowedTools: ["calculator", "generate_chart_data"],
    responseStyle: "detailed",
    isTemplate: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
];

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      user: null,
      setUser: (user) => set({ user }),
      memoryEnabled: true,
      setMemoryEnabled: (memoryEnabled) => set({ memoryEnabled }),

      conversations: [],
      folders: [],
      activeConversationId: null,
      messagesByConversation: {},
      isTemporaryChat: false,
      setTemporaryChat: (isTemporaryChat) => set({ isTemporaryChat }),

      activeMode: "general",
      activeTier: "fast",
      enableWebSearch: false,
      activeAssistantId: null,
      sidebarOpen: true,
      rightPanelMode: "none",

      setActiveMode: (activeMode) => set({ activeMode }),
      setActiveTier: (activeTier) => set({ activeTier }),
      setEnableWebSearch: (enableWebSearch) => set({ enableWebSearch }),
      setActiveAssistantId: (activeAssistantId) => set({ activeAssistantId }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      setRightPanelMode: (rightPanelMode) => set({ rightPanelMode }),

      createConversation: (opts) => {
        const id = crypto.randomUUID();
        const now = new Date().toISOString();
        const state = get();
        const newConv: Conversation = {
          id,
          userId: state.user?.id || "guest",
          title: opts?.title || "New Conversation",
          mode: opts?.mode || state.activeMode,
          modelTier: opts?.modelTier || state.activeTier,
          folderId: opts?.folderId ?? null,
          assistantId: opts?.assistantId ?? state.activeAssistantId,
          isPinned: false,
          isArchived: false,
          isTemporary: opts?.isTemporary ?? state.isTemporaryChat,
          createdAt: now,
          updatedAt: now,
        };
        set((s) => ({
          conversations: [newConv, ...s.conversations],
          activeConversationId: id,
          activeMode: newConv.mode,
          activeTier: newConv.modelTier,
          messagesByConversation: { ...s.messagesByConversation, [id]: [] },
        }));
        return id;
      },

      setActiveConversation: (id) => {
        const conv = get().conversations.find((c) => c.id === id);
        set({
          activeConversationId: id,
          ...(conv ? { activeMode: conv.mode, activeTier: conv.modelTier } : {}),
        });
      },

      updateConversation: (id, updates) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
          ),
        })),

      deleteConversation: (id) =>
        set((s) => {
          const nextMsgs = { ...s.messagesByConversation };
          delete nextMsgs[id];
          return {
            conversations: s.conversations.filter((c) => c.id !== id),
            messagesByConversation: nextMsgs,
            activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
          };
        }),

      duplicateConversation: (id) => {
        const state = get();
        const orig = state.conversations.find((c) => c.id === id);
        if (!orig) return null;
        const newId = crypto.randomUUID();
        const now = new Date().toISOString();
        const clonedMsgs = (state.messagesByConversation[id] || []).map((m) => ({
          ...m,
          id: crypto.randomUUID(),
          conversationId: newId,
        }));
        set((s) => ({
          conversations: [
            {
              ...orig,
              id: newId,
              title: `${orig.title} (Copy)`,
              isPinned: false,
              createdAt: now,
              updatedAt: now,
            },
            ...s.conversations,
          ],
          messagesByConversation: { ...s.messagesByConversation, [newId]: clonedMsgs },
          activeConversationId: newId,
        }));
        return newId;
      },

      branchConversation: (conversationId, upToMessageId) => {
        const state = get();
        const orig = state.conversations.find((c) => c.id === conversationId);
        const msgs = state.messagesByConversation[conversationId] || [];
        const idx = msgs.findIndex((m) => m.id === upToMessageId);
        if (!orig || idx === -1) return null;

        const newId = crypto.randomUUID();
        const now = new Date().toISOString();
        const branchedMsgs = msgs.slice(0, idx + 1).map((m) => ({
          ...m,
          id: crypto.randomUUID(),
          conversationId: newId,
        }));
        set((s) => ({
          conversations: [
            {
              ...orig,
              id: newId,
              title: `${orig.title} (Branch)`,
              isPinned: false,
              createdAt: now,
              updatedAt: now,
            },
            ...s.conversations,
          ],
          messagesByConversation: { ...s.messagesByConversation, [newId]: branchedMsgs },
          activeConversationId: newId,
        }));
        return newId;
      },

      bulkDeleteConversations: (ids) =>
        set((s) => {
          const idSet = new Set(ids);
          const nextMsgs = { ...s.messagesByConversation };
          ids.forEach((id) => delete nextMsgs[id]);
          return {
            conversations: s.conversations.filter((c) => !idSet.has(c.id)),
            messagesByConversation: nextMsgs,
            activeConversationId:
              s.activeConversationId && idSet.has(s.activeConversationId)
                ? null
                : s.activeConversationId,
          };
        }),

      addMessage: (conversationId, message) =>
        set((s) => {
          const existing = s.messagesByConversation[conversationId] || [];
          const conv = s.conversations.find((c) => c.id === conversationId);
          const shouldAutoTitle =
            conv &&
            conv.title === "New Conversation" &&
            message.role === "user" &&
            existing.length === 0;
          const autoTitle = shouldAutoTitle
            ? message.content.trim().slice(0, 48) + (message.content.length > 48 ? "…" : "")
            : conv?.title;

          return {
            messagesByConversation: {
              ...s.messagesByConversation,
              [conversationId]: [...existing, message],
            },
            conversations: s.conversations.map((c) =>
              c.id === conversationId
                ? {
                    ...c,
                    title: autoTitle || c.title,
                    updatedAt: new Date().toISOString(),
                  }
                : c
            ),
          };
        }),

      updateMessage: (conversationId, messageId, updates) =>
        set((s) => ({
          messagesByConversation: {
            ...s.messagesByConversation,
            [conversationId]: (s.messagesByConversation[conversationId] || []).map((m) =>
              m.id === messageId ? { ...m, ...updates } : m
            ),
          },
        })),

      deleteMessagesAfter: (conversationId, messageId) =>
        set((s) => {
          const msgs = s.messagesByConversation[conversationId] || [];
          const idx = msgs.findIndex((m) => m.id === messageId);
          if (idx === -1) return s;
          return {
            messagesByConversation: {
              ...s.messagesByConversation,
              [conversationId]: msgs.slice(0, idx),
            },
          };
        }),

      createFolder: (name, color = "#6366F1") => {
        const id = crypto.randomUUID();
        const folder: ConversationFolder = {
          id,
          userId: get().user?.id || "guest",
          name,
          color,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({ folders: [...s.folders, folder] }));
        return id;
      },

      deleteFolder: (id) =>
        set((s) => ({
          folders: s.folders.filter((f) => f.id !== id),
          conversations: s.conversations.map((c) =>
            c.folderId === id ? { ...c, folderId: null } : c
          ),
        })),

      memories: [],
      addMemory: (content, category = "preference") =>
        set((s) => ({
          memories: [
            {
              id: crypto.randomUUID(),
              userId: s.user?.id || "guest",
              content,
              category,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            ...s.memories,
          ],
        })),
      updateMemory: (id, content) =>
        set((s) => ({
          memories: s.memories.map((m) =>
            m.id === id ? { ...m, content, updatedAt: new Date().toISOString() } : m
          ),
        })),
      deleteMemory: (id) =>
        set((s) => ({ memories: s.memories.filter((m) => m.id !== id) })),
      clearMemories: () => set({ memories: [] }),

      prompts: DEFAULT_PROMPTS,
      addPrompt: (prompt) =>
        set((s) => ({
          prompts: [
            { ...prompt, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
            ...s.prompts,
          ],
        })),
      toggleFavoritePrompt: (id) =>
        set((s) => ({
          prompts: s.prompts.map((p) =>
            p.id === id ? { ...p, isFavorite: !p.isFavorite } : p
          ),
        })),
      deletePrompt: (id) =>
        set((s) => ({ prompts: s.prompts.filter((p) => p.id !== id || p.isSystem) })),

      assistants: DEFAULT_ASSISTANTS,
      addAssistant: (assistant) =>
        set((s) => ({
          assistants: [
            { ...assistant, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
            ...s.assistants,
          ],
        })),
      deleteAssistant: (id) =>
        set((s) => ({
          assistants: s.assistants.filter((a) => a.id !== id || a.isTemplate),
        })),

      workspaceDocs: {},
      documentVersions: {},
      saveWorkspaceDoc: (conversationId, doc) =>
        set((s) => {
          const existing = s.workspaceDocs[conversationId];
          const nextVersion = (existing?.version || 0) + 1;
          const docId = existing?.id || crypto.randomUUID();
          const updated: WorkspaceDocument = {
            id: docId,
            conversationId,
            title: doc.title || existing?.title || "Canvas Document",
            type: doc.type || existing?.type || "markdown",
            language: doc.language || existing?.language || "typescript",
            content: doc.content,
            version: nextVersion,
            updatedAt: new Date().toISOString(),
          };
          const prevVersions = s.documentVersions[docId] || [];
          return {
            workspaceDocs: { ...s.workspaceDocs, [conversationId]: updated },
            documentVersions: {
              ...s.documentVersions,
              [docId]: [
                {
                  id: crypto.randomUUID(),
                  documentId: docId,
                  version: nextVersion,
                  content: doc.content,
                  createdAt: updated.updatedAt,
                },
                ...prevVersions.slice(0, 19),
              ],
            },
          };
        }),

      drafts: {},
      setDraft: (key, text) =>
        set((s) => ({ drafts: { ...s.drafts, [key]: text } })),
    }),
    {
      name: "nexus-ai-store-v1",
      partialize: (state) => ({
        conversations: state.conversations.filter((c) => !c.isTemporary),
        folders: state.folders,
        messagesByConversation: Object.fromEntries(
          Object.entries(state.messagesByConversation).filter(([convId]) => {
            const conv = state.conversations.find((c) => c.id === convId);
            return !conv?.isTemporary;
          })
        ),
        memories: state.memories,
        memoryEnabled: state.memoryEnabled,
        prompts: state.prompts,
        assistants: state.assistants,
        workspaceDocs: state.workspaceDocs,
        documentVersions: state.documentVersions,
        drafts: state.drafts,
        activeMode: state.activeMode,
        activeTier: state.activeTier,
      }),
    }
  )
);
