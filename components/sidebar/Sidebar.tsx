"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  BookMarked,
  Bot,
  Check,
  Code2,
  Copy,
  Edit2,
  EyeOff,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelRight,
  Pin,
  Plus,
  Radio,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { useChatStore } from "@/stores/useChatStore";
import { NexusLogo } from "@/components/shared/nexus-logo";
import { useTheme } from "@/components/shared/theme-provider";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types";

export function Sidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}) {
  const {
    conversations,
    activeConversationId,
    setActiveConversation,
    createConversation,
    updateConversation,
    deleteConversation,
    duplicateConversation,
    sidebarOpen,
    setSidebarOpen,
    isTemporaryChat,
    setTemporaryChat,
    rightPanelMode,
    setRightPanelMode,
    user,
  } = useChatStore();

  const { resolvedTheme, setTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((c) => {
      if (showArchived ? !c.isArchived : c.isArchived) return false;
      if (!q) return true;
      return c.title.toLowerCase().includes(q);
    });
  }, [conversations, searchQuery, showArchived]);

  const saved = filtered.filter((c) => c.isPinned);
  const unpinned = filtered.filter((c) => !c.isPinned);

  const today = new Date().toDateString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = yesterdayDate.toDateString();

  const todayConvs = unpinned.filter(
    (c) => new Date(c.updatedAt).toDateString() === today
  );
  const yesterdayConvs = unpinned.filter(
    (c) => new Date(c.updatedAt).toDateString() === yesterday
  );
  const olderConvs = unpinned.filter((c) => {
    const d = new Date(c.updatedAt).toDateString();
    return d !== today && d !== yesterday;
  });

  const handleNewChat = () => {
    createConversation({ isTemporary: isTemporaryChat });
    onCloseMobile?.();
  };

  const renderConvItem = (conv: Conversation, showAvatar = false) => {
    const isActive = conv.id === activeConversationId;
    const isRenaming = renamingId === conv.id;

    return (
      <div
        key={conv.id}
        className={cn(
          "group flex items-center justify-between rounded-xl px-2.5 py-1.5 text-sm transition-colors",
          isActive
            ? "bg-[var(--bg-elevated)] font-medium text-[var(--text-primary)]"
            : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
        )}
      >
        {isRenaming ? (
          <div className="flex flex-1 items-center gap-1">
            <input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  updateConversation(conv.id, { title: renameValue.trim() || conv.title });
                  setRenamingId(null);
                }
              }}
              autoFocus
              className="w-full rounded border border-[var(--accent)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                updateConversation(conv.id, { title: renameValue.trim() || conv.title });
                setRenamingId(null);
              }}
              className="p-0.5 text-emerald-500"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setActiveConversation(conv.id);
              onCloseMobile?.();
            }}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            {showAvatar && (
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                {conv.title[0]?.toUpperCase() || "C"}
              </div>
            )}
            <span className="truncate text-[13px]">{conv.title}</span>
          </button>
        )}

        {!isRenaming && (
          <div className="hidden items-center gap-0.5 group-hover:flex">
            <button
              type="button"
              onClick={() => {
                setRenamingId(conv.id);
                setRenameValue(conv.title);
              }}
              className="rounded p-1 hover:bg-[var(--bg-surface)]"
              title="Rename"
            >
              <Edit2 className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => updateConversation(conv.id, { isPinned: !conv.isPinned })}
              className={cn(
                "rounded p-1 hover:bg-[var(--bg-surface)]",
                conv.isPinned ? "text-[var(--accent)]" : ""
              )}
              title={conv.isPinned ? "Unpin" : "Pin"}
            >
              <Pin className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => duplicateConversation(conv.id)}
              className="rounded p-1 hover:bg-[var(--bg-surface)]"
              title="Duplicate"
            >
              <Copy className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => updateConversation(conv.id, { isArchived: !conv.isArchived })}
              className="rounded p-1 hover:bg-[var(--bg-surface)]"
              title={conv.isArchived ? "Unarchive" : "Archive"}
            >
              <Archive className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => deleteConversation(conv.id)}
              className="rounded p-1 hover:bg-[var(--bg-surface)] hover:text-red-500"
              title="Delete"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    );
  };

  if (!sidebarOpen && !mobileOpen) return null;

  return (
    <aside
      aria-label="Conversation sidebar"
      className={cn(
        "flex h-full shrink-0 border-r border-[var(--border-color)] bg-[var(--bg-surface)]",
        mobileOpen
          ? "fixed inset-y-0 left-0 z-50 w-80 shadow-2xl md:hidden"
          : "hidden md:flex"
      )}
    >
      {/* Far-left Slim Icon Rail */}
      <div className="flex w-14 shrink-0 flex-col items-center justify-between border-r border-[var(--border-color)] bg-[var(--bg-surface)] py-3.5">
        <div className="flex flex-col items-center gap-3">
          <Link href="/chat" className="focus:outline-none" title="Nexus AI">
            <NexusLogo showText={false} size="sm" />
          </Link>

          <button
            type="button"
            onClick={() => setRightPanelMode("none")}
            className={cn(
              "mt-1 flex h-9 w-9 items-center justify-center rounded-full transition-colors",
              rightPanelMode === "none"
                ? "bg-[#0F172A] text-white shadow-sm dark:bg-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            )}
            title="Chat"
            aria-label="Chat"
          >
            <MessageSquare className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setRightPanelMode(rightPanelMode === "voice" ? "none" : "voice")
            }
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition-colors",
              rightPanelMode === "voice"
                ? "bg-[#0F172A] text-white dark:bg-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            )}
            title="Voice Assistant"
            aria-label="Voice Assistant"
          >
            <Radio className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setRightPanelMode(rightPanelMode === "prompts" ? "none" : "prompts")
            }
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition-colors",
              rightPanelMode === "prompts"
                ? "bg-[#0F172A] text-white dark:bg-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            )}
            title="Prompt Library"
            aria-label="Prompt Library"
          >
            <BookMarked className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setRightPanelMode(rightPanelMode === "coding" ? "none" : "coding")
            }
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition-colors",
              rightPanelMode === "coding"
                ? "bg-[#0F172A] text-white dark:bg-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            )}
            title="Coding Studio"
            aria-label="Coding Studio"
          >
            <Code2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() =>
              setRightPanelMode(rightPanelMode === "canvas" ? "none" : "canvas")
            }
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition-colors",
              rightPanelMode === "canvas"
                ? "bg-[#0F172A] text-white dark:bg-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            )}
            title="AI Canvas"
            aria-label="AI Canvas"
          >
            <PanelRight className="h-4 w-4" />
          </button>

          <Link
            href="/assistants"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            title="Custom Assistants"
            aria-label="Custom Assistants"
          >
            <Bot className="h-4 w-4" />
            <span className="absolute -right-1 top-0 rounded-full bg-sky-500 px-1 text-[8px] font-semibold text-white">
              New
            </span>
          </Link>

          <Link
            href="/dashboard"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            title="Usage & Admin"
            aria-label="Usage & Admin"
          >
            <Shield className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            aria-label="Toggle theme"
            title="Toggle light/dark mode"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <Link
            href="/settings"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            title="Settings & Memory"
            aria-label="Settings & Memory"
          >
            <Settings className="h-4 w-4" />
          </Link>

          <Link
            href={user ? "/settings" : "/auth"}
            className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)]"
            title={user?.fullName || "Guest Mode — Sign in"}
          >
            {user?.fullName?.[0]?.toUpperCase() || "S"}
            <span className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-surface)] bg-emerald-500" />
          </Link>
        </div>
      </div>

      {/* Chat History Drawer */}
      <div className="flex w-60 flex-col bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            Chat
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(!searchOpen)}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              aria-label="Search conversations"
              title="Search conversations"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => (mobileOpen ? onCloseMobile?.() : setSidebarOpen(false))}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              aria-label="Collapse sidebar"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-2 px-3 pb-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleNewChat}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-2 text-xs font-medium text-white shadow-xs transition-opacity hover:opacity-90 dark:bg-[var(--accent)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Chat</span>
              <Sparkles className="h-3 w-3 opacity-80" />
            </button>
            <button
              type="button"
              onClick={() => setTemporaryChat(!isTemporaryChat)}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors",
                isTemporaryChat
                  ? "border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent)]"
                  : "border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              )}
              title="Temporary Chat"
              aria-pressed={isTemporaryChat}
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>

          {searchOpen && (
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats…"
              autoFocus
              aria-label="Search conversations"
              className="h-8 w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
            />
          )}
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-4">
          <div>
            <div className="mb-1 flex items-center gap-1.5 px-2 text-[11px] font-medium text-[var(--text-secondary)]">
              <Star className="h-3 w-3" />
              <span>Saved</span>
            </div>
            {saved.length > 0 ? (
              <div className="space-y-0.5">
                {saved.map((c) => renderConvItem(c, true))}
              </div>
            ) : (
              <div className="space-y-0.5">
                {[
                  { label: "ChatAI", initial: "C", mode: "general" as const, tier: "balanced" as const, color: "bg-sky-500/15 text-sky-600" },
                  { label: "Image Studio", initial: "I", mode: "creative" as const, tier: "image" as const, color: "bg-amber-500/15 text-amber-600" },
                  { label: "Data Analyst", initial: "D", mode: "data" as const, tier: "advanced" as const, color: "bg-indigo-500/15 text-indigo-600" },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      createConversation({ title: item.label, mode: item.mode, modelTier: item.tier });
                      onCloseMobile?.();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-[13px] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                  >
                    <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", item.color)}>
                      {item.initial}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {todayConvs.length > 0 && (
            <div>
              <p className="mb-1 px-2 text-[11px] font-medium text-[var(--text-secondary)]">
                Today
              </p>
              <div className="space-y-0.5">
                {todayConvs.map((c) => renderConvItem(c))}
              </div>
            </div>
          )}

          {yesterdayConvs.length > 0 && (
            <div>
              <p className="mb-1 px-2 text-[11px] font-medium text-[var(--text-secondary)]">
                Yesterday
              </p>
              <div className="space-y-0.5">
                {yesterdayConvs.map((c) => renderConvItem(c))}
              </div>
            </div>
          )}

          {olderConvs.length > 0 && (
            <div>
              <p className="mb-1 px-2 text-[11px] font-medium text-[var(--text-secondary)]">
                Previous
              </p>
              <div className="space-y-0.5">
                {olderConvs.map((c) => renderConvItem(c))}
              </div>
            </div>
          )}

          {filtered.length === 0 && (
            <p className="px-2 py-6 text-center text-xs text-[var(--text-secondary)]">
              {searchQuery ? "No matching chats" : "No conversations yet"}
            </p>
          )}
        </div>

        {/* Bottom Footer Pill */}
        <div className="border-t border-[var(--border-color)] p-3 space-y-2">
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className="w-full text-center text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {showArchived ? "Show Active Chats" : "View Archived Chats"}
          </button>
          <Link
            href={user ? "/settings" : "/auth"}
            className="flex w-full items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] shadow-2xs transition-colors hover:bg-[var(--bg-elevated)]"
          >
            {user ? "Manage Account" : "Sign In / Sync"}
          </Link>
        </div>
      </div>
    </aside>
  );
}
