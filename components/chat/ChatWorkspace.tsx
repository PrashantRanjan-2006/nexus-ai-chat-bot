"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  Code2,
  Download,
  FileText,
  Globe,
  Menu,
  MoreHorizontal,
  PanelLeftOpen,
  PanelRight,
  Plus,
  Radio,
  Settings,
  Share2,
  Sparkles,
  WifiOff,
  Check,
  EyeOff,
} from "lucide-react";
import { motion } from "motion/react";
import { useChatStore } from "@/stores/useChatStore";
import { AI_MODES, getModelCatalog } from "@/lib/gemini/config";
import type { AttachmentItem, ChatMessage, ModelTier } from "@/types";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { MessageBubble } from "./MessageBubble";
import { MessageComposer } from "./MessageComposer";
import { AICanvasPanel } from "@/components/canvas/AICanvasPanel";
import { CodingStudioPanel } from "@/components/editor/CodingStudioPanel";
import { VoiceAssistantPanel } from "@/components/voice/VoiceAssistantPanel";
import { PromptLibraryPanel } from "./PromptLibraryPanel";
import { Badge } from "@/components/ui/badge";

export function ChatWorkspace() {
  const {
    user,
    conversations,
    activeConversationId,
    messagesByConversation,
    createConversation,
    addMessage,
    updateMessage,
    deleteMessagesAfter,
    branchConversation,
    activeMode,
    activeTier,
    setActiveTier,
    enableWebSearch,
    setEnableWebSearch,
    activeAssistantId,
    assistants,
    memories,
    memoryEnabled,
    sidebarOpen,
    setSidebarOpen,
    rightPanelMode,
    setRightPanelMode,
    saveWorkspaceDoc,
    isTemporaryChat,
  } = useChatStore();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [studioSeed, setStudioSeed] = useState<{ code?: string; language?: string }>({});
  const [shareCopied, setShareCopied] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const userScrolledUpRef = useRef(false);

  const modelCatalog = getModelCatalog();
  const activeConversation = conversations.find((c) => c.id === activeConversationId);
  const messages = activeConversationId
    ? messagesByConversation[activeConversationId] || []
    : [];

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const scrollToBottom = (smooth = true) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      scrollToBottom(false);
    }
  }, [messages.length, isGenerating]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distanceFromBottom > 120;
    setShowScrollBottom(distanceFromBottom > 200);
  };

  const runAssistantTurn = async (
    convId: string,
    historyForApi: ChatMessage[]
  ) => {
    setIsGenerating(true);
    userScrolledUpRef.current = false;
    const assistantMsgId = crypto.randomUUID();
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      conversationId: convId,
      role: "assistant",
      content: "",
      mode: activeMode,
      createdAt: new Date().toISOString(),
    };
    addMessage(convId, assistantMsg);

    // Image generation mode
    if (activeTier === "image") {
      const lastUserText = historyForApi[historyForApi.length - 1]?.content || "";
      try {
        const res = await fetch("/api/images/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: lastUserText }),
        });
        const data = await res.json();
        if (!res.ok) {
          updateMessage(convId, assistantMsgId, {
            content: data.error || "Image generation unavailable.",
            isError: true,
          });
        } else {
          updateMessage(convId, assistantMsgId, {
            content: `Generated image for: *${lastUserText}*\n\n![Generated Image](${data.image})`,
          });
        }
      } catch {
        updateMessage(convId, assistantMsgId, {
          content: "Network error while generating image.",
          isError: true,
        });
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    const activeAssistant = assistants.find((a) => a.id === activeAssistantId);
    const memoryContext = memoryEnabled
      ? memories.slice(0, 8).map((m) => m.content)
      : [];

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId: convId,
          messages: historyForApi.map((m) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: m.content,
            attachments: m.attachments,
          })),
          mode: activeMode,
          modelTier: activeTier,
          enableWebSearch,
          customSystemInstruction: activeAssistant?.systemInstructions,
          memoryContext,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        updateMessage(convId, assistantMsgId, {
          content: errJson.error || "Failed to connect to Gemini API.",
          isError: true,
        });
        setIsGenerating(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("Empty response stream");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let accumulatedText = "";
      const collectedTools: NonNullable<ChatMessage["toolCalls"]> = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const block of lines) {
          const dataLine = block
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine.slice(6));

          if (payload.type === "delta" && payload.text) {
            accumulatedText += payload.text;
            updateMessage(convId, assistantMsgId, { content: accumulatedText });
          } else if (payload.type === "sources" && payload.sources) {
            updateMessage(convId, assistantMsgId, { sources: payload.sources });
          } else if (payload.type === "tool" && payload.toolCall) {
            collectedTools.push(payload.toolCall);
            updateMessage(convId, assistantMsgId, { toolCalls: [...collectedTools] });
          } else if (payload.type === "usage" && payload.usage) {
            updateMessage(convId, assistantMsgId, { tokenUsage: payload.usage });
          } else if (payload.type === "error") {
            updateMessage(convId, assistantMsgId, {
              content: accumulatedText
                ? `${accumulatedText}\n\n**Error:** ${payload.error}`
                : payload.error,
              isError: true,
            });
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        // User stopped generation cleanly
      } else {
        updateMessage(convId, assistantMsgId, {
          content:
            err instanceof Error
              ? err.message
              : "Network interruption while streaming response.",
          isError: true,
        });
      }
    } finally {
      abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleSend = async (text: string, attachments: AttachmentItem[]) => {
    const convId =
      activeConversationId ||
      createConversation({
        mode: activeMode,
        modelTier: activeTier,
        isTemporary: isTemporaryChat,
      });

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      conversationId: convId,
      role: "user",
      content: text,
      attachments,
      mode: activeMode,
      createdAt: new Date().toISOString(),
    };

    const prevMsgs = messagesByConversation[convId] || [];
    addMessage(convId, userMsg);

    await runAssistantTurn(convId, [...prevMsgs, userMsg]);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsGenerating(false);
  };

  const handleRegenerate = async (assistantMsgIndex: number) => {
    if (!activeConversationId || isGenerating) return;
    const upToUser = messages.slice(0, assistantMsgIndex);
    const targetMsg = messages[assistantMsgIndex];
    if (!targetMsg) return;
    deleteMessagesAfter(activeConversationId, targetMsg.id);
    await runAssistantTurn(activeConversationId, upToUser);
  };

  const handleEditUserMessage = async (messageId: string, newContent: string) => {
    if (!activeConversationId || isGenerating) return;
    const idx = messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;
    updateMessage(activeConversationId, messageId, { content: newContent });
    const nextMsg = messages[idx + 1];
    if (nextMsg) {
      deleteMessagesAfter(activeConversationId, nextMsg.id);
    }
    const updatedHistory = messages
      .slice(0, idx + 1)
      .map((m) => (m.id === messageId ? { ...m, content: newContent } : m));
    await runAssistantTurn(activeConversationId, updatedHistory);
  };

  const handleFeedback = async (messageId: string, rating: "like" | "dislike") => {
    if (!activeConversationId) return;
    updateMessage(activeConversationId, messageId, { feedback: rating });
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, rating }),
    }).catch(() => {});
  };

  const handleExport = async (format: "markdown" | "txt" | "json") => {
    setExportMenuOpen(false);
    if (!activeConversation) return;
    const res = await fetch("/api/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: activeConversation.title,
        format,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        })),
      }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeConversation.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${
      format === "markdown" ? "md" : format
    }`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = () => {
    const url = `${window.location.origin}/chat?conv=${activeConversationId || "new"}`;
    navigator.clipboard.writeText(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 1800);
  };

  const currentModeConfig = AI_MODES[activeMode];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop & Mobile Sidebar */}
      <Sidebar />
      {mobileSidebarOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <Sidebar mobileOpen onCloseMobile={() => setMobileSidebarOpen(false)} />
        </>
      )}

      {/* Main Content + Optional Split Panel */}
      <div className="flex min-w-0 flex-1 overflow-hidden">
        <main className="flex min-w-0 flex-1 flex-col">
          {/* Top Header */}
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-surface)] px-3 sm:px-5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] md:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="hidden rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] md:inline-flex"
                  aria-label="Expand sidebar"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </button>
              )}

              {/* Model Selector */}
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  Nexus AI
                </span>
                <select
                  value={activeTier}
                  onChange={(e) => setActiveTier(e.target.value as ModelTier)}
                  aria-label="Select AI Model Tier"
                  className="rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium leading-none text-[var(--text-secondary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                >
                  {modelCatalog.map((m) => (
                    <option key={m.tier} value={m.tier}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              {isTemporaryChat && (
                <Badge variant="warning" className="gap-1">
                  <EyeOff className="h-3 w-3" />
                  <span className="hidden sm:inline">Temp Chat</span>
                </Badge>
              )}

              {!isOnline && (
                <Badge variant="danger" className="gap-1">
                  <WifiOff className="h-3 w-3" />
                  <span>Offline (Gemini requires internet)</span>
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              >
                <span>Configuration</span>
                <Settings className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              </Link>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                title="Copy share link"
              >
                <span className="hidden sm:inline">{shareCopied ? "Copied" : "Share"}</span>
                {shareCopied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Share2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => createConversation({ isTemporary: isTemporaryChat })}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 py-1.5 text-xs font-medium text-white shadow-xs hover:opacity-90 dark:bg-[var(--accent)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New Chat</span>
                <Sparkles className="h-3 w-3 opacity-80" />
              </button>

              {messages.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setExportMenuOpen(!exportMenuOpen)}
                    className="rounded-full border border-[var(--border-color)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                    title="Export conversation"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  {exportMenuOpen && (
                    <div className="absolute right-0 mt-1 w-36 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-1 shadow-lg z-30">
                      <button
                        type="button"
                        onClick={() => handleExport("markdown")}
                        className="w-full rounded px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-elevated)]"
                      >
                        Export Markdown
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport("txt")}
                        className="w-full rounded px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-elevated)]"
                      >
                        Export TXT
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport("json")}
                        className="w-full rounded px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-elevated)]"
                      >
                        Export JSON
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Messages / Welcome Screen */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="relative flex-1 overflow-y-auto"
          >
            {messages.length === 0 ? (
              <div className="relative mx-auto flex h-full max-w-4xl flex-col items-center justify-center px-4 py-8 text-center">
                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25 }}
                  className="mb-4 relative"
                >
                  <div className="absolute -inset-2 rounded-full bg-sky-400/20 blur-xl" />
                  <div className="relative h-14 w-14 overflow-hidden rounded-full ring-2 ring-sky-400/30 shadow-md">
                    <img
                      src="/nexus-logo.jpg"
                      alt="Nexus AI"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </motion.div>

                <h1 className="text-2xl font-semibold tracking-tight sm:text-[26px]">
                  {user?.fullName
                    ? `Hi, ${user.fullName.split(" ")[0]} 👋`
                    : "Hi, there 👋"}
                </h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Tell us what you need, and we&apos;ll handle the rest.
                </p>

                {/* 3 Featured Cards matching reference layout */}
                <div className="mt-7 grid w-full max-w-3xl gap-3.5 sm:grid-cols-3 text-left">
                  {/* Card 1: Dark Navy Featured Assistant Card */}
                  <div className="flex flex-col justify-between rounded-2xl bg-[#0F172A] p-4 text-zinc-100 shadow-sm dark:border dark:border-[var(--border-color)]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src="/nexus-logo.jpg"
                          alt="Nexus"
                          className="h-5 w-5 shrink-0 rounded-full object-cover"
                        />
                        <span className="truncate text-xs font-medium">Nexus AI</span>
                      </div>
                      <span className="shrink-0 rounded-md bg-sky-500 px-2 py-0.5 text-[10px] font-medium text-white">
                        {currentModeConfig.shortName} Assistant
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                      {currentModeConfig.description}
                    </p>
                  </div>

                  {/* Card 2: Tasks Card */}
                  <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 shadow-2xs">
                    <div className="space-y-2 text-xs text-[var(--text-primary)]">
                      <button
                        type="button"
                        onClick={() => handleSend("Summarize and extract key takeaways from my notes", [])}
                        className="flex w-full items-center gap-2 rounded-md py-0.5 text-left hover:text-[var(--accent)]"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                        <span className="truncate">Summarize &amp; analyze docs</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSend("Design a system architecture with a Mermaid diagram", [])}
                        className="flex w-full items-center gap-2 rounded-md py-0.5 text-left hover:text-[var(--accent)]"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                        <span className="truncate">Generate architecture diagrams</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRightPanelMode("coding")}
                        className="flex w-full items-center gap-2 rounded-md py-0.5 text-left hover:text-[var(--accent)]"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                        <span className="truncate">Review code &amp; fix bugs</span>
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px]">
                      <span className="text-[var(--text-secondary)]">Tasks</span>
                      <button
                        type="button"
                        onClick={() => setRightPanelMode("prompts")}
                        className="font-medium text-sky-500 hover:underline"
                      >
                        View All
                      </button>
                    </div>
                  </div>

                  {/* Card 3: Suggested Prompt Card */}
                  <button
                    type="button"
                    onClick={() => handleSend(currentModeConfig.suggestedPrompts[0], [])}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 text-left shadow-2xs transition-colors hover:border-[var(--accent)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium leading-relaxed text-[var(--text-primary)]">
                        {currentModeConfig.suggestedPrompts[0]}
                      </p>
                      <MoreHorizontal className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    </div>
                    <span className="mt-3 text-[11px] text-[var(--text-secondary)]">
                      Suggested prompt
                    </span>
                  </button>
                </div>

                {/* 4 Tinted-Icon Pill Chips */}
                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEnableWebSearch(!enableWebSearch)}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-2xs transition-colors hover:border-[var(--accent)]"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/10 text-rose-500">
                      <Globe className="h-3 w-3" />
                    </span>
                    <span>{enableWebSearch ? "Web Search On" : "Web Search"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelMode("coding")}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-2xs transition-colors hover:border-[var(--accent)]"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-500/10 text-sky-500">
                      <Code2 className="h-3 w-3" />
                    </span>
                    <span>Coding Studio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelMode("canvas")}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-2xs transition-colors hover:border-[var(--accent)]"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                      <PanelRight className="h-3 w-3" />
                    </span>
                    <span>AI Canvas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRightPanelMode("voice")}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-2xs transition-colors hover:border-[var(--accent)]"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500">
                      <Radio className="h-3 w-3" />
                    </span>
                    <span>Voice Mode</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-3xl px-4 py-4">
                {messages.map((msg, idx) => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    isStreaming={isGenerating && idx === messages.length - 1 && msg.role === "assistant"}
                    onRegenerate={
                      msg.role === "assistant"
                        ? () => handleRegenerate(idx)
                        : undefined
                    }
                    onEdit={msg.role === "user" ? handleEditUserMessage : undefined}
                    onBranch={(id) =>
                      activeConversationId &&
                      branchConversation(activeConversationId, id)
                    }
                    onFeedback={handleFeedback}
                    onOpenInCanvas={(content) => {
                      if (activeConversationId) {
                        saveWorkspaceDoc(activeConversationId, { content });
                        setRightPanelMode("canvas");
                      }
                    }}
                    onOpenInStudio={(code, language) => {
                      setStudioSeed({ code, language });
                      setRightPanelMode("coding");
                    }}
                  />
                ))}
              </div>
            )}

            {showScrollBottom && (
              <button
                type="button"
                onClick={() => {
                  userScrolledUpRef.current = false;
                  scrollToBottom(true);
                }}
                className="fixed bottom-32 left-1/2 -translate-x-1/2 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 shadow-md hover:bg-[var(--bg-elevated)]"
                aria-label="Scroll to bottom"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Composer */}
          <MessageComposer
            onSend={handleSend}
            onStop={handleStop}
            isGenerating={isGenerating}
            onOpenVoice={() => setRightPanelMode("voice")}
          />
        </main>

        {/* Split-Screen Right Workspace Panel */}
        {rightPanelMode !== "none" && (
          <div className="hidden w-[44%] max-w-[640px] min-w-[340px] md:block">
            {rightPanelMode === "canvas" && (
              <AICanvasPanel
                conversationId={activeConversationId || "default"}
                onClose={() => setRightPanelMode("none")}
              />
            )}
            {rightPanelMode === "coding" && (
              <CodingStudioPanel
                initialCode={studioSeed.code}
                initialLanguage={studioSeed.language}
                onClose={() => setRightPanelMode("none")}
              />
            )}
            {rightPanelMode === "voice" && (
              <VoiceAssistantPanel
                onTranscript={(text) => handleSend(text, [])}
                onClose={() => setRightPanelMode("none")}
              />
            )}
            {rightPanelMode === "prompts" && (
              <PromptLibraryPanel
                onUsePrompt={(content) => {
                  handleSend(content, []);
                  setRightPanelMode("none");
                }}
                onClose={() => setRightPanelMode("none")}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
