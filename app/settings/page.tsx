"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Brain, Download, Plus, Trash2 } from "lucide-react";
import { useChatStore } from "@/stores/useChatStore";
import { useTheme } from "@/components/shared/theme-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { ModelTier, SavedMemory, ThemeMode } from "@/types";

export default function SettingsPage() {
  const {
    user,
    memoryEnabled,
    setMemoryEnabled,
    memories,
    addMemory,
    deleteMemory,
    clearMemories,
    activeTier,
    setActiveTier,
    conversations,
  } = useChatStore();
  const { theme, setTheme } = useTheme();

  const [newMemory, setNewMemory] = useState("");
  const [memCategory, setMemCategory] = useState<SavedMemory["category"]>("preference");

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemory.trim()) return;
    addMemory(newMemory.trim(), memCategory);
    setNewMemory("");
  };

  const handleExportAccountData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: user || { mode: "guest" },
      preferences: { theme, memoryEnabled, preferredTier: activeTier },
      memories,
      conversationsCount: conversations.length,
      conversations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nexus-ai-account-export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/chat"
            className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Back to chat"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold">Settings & Personalization</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Manage appearance, default Gemini model, AI memory, and privacy controls.
            </p>
          </div>
        </div>

        {/* Appearance & Defaults */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 space-y-4">
          <h2 className="text-sm font-semibold">Preferences</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Theme
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeMode)}
                className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 text-sm"
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Default Model Tier
              </label>
              <select
                value={activeTier}
                onChange={(e) => setActiveTier(e.target.value as ModelTier)}
                className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 text-sm"
              >
                <option value="fast">Fast Mode</option>
                <option value="balanced">Balanced Mode</option>
                <option value="advanced">Advanced Mode</option>
              </select>
            </div>
          </div>
        </section>

        {/* AI Memory */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-[var(--accent)]" />
              <div>
                <h2 className="text-sm font-semibold">AI Memory</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Allow Nexus AI to remember your language, style, and project preferences.
                </p>
              </div>
            </div>
            <Switch checked={memoryEnabled} onCheckedChange={setMemoryEnabled} />
          </div>

          <form onSubmit={handleAddMemory} className="flex flex-wrap gap-2">
            <Input
              value={newMemory}
              onChange={(e) => setNewMemory(e.target.value)}
              placeholder="e.g., Prefer concise TypeScript examples with Zod validation"
              className="flex-1 min-w-[220px]"
            />
            <select
              value={memCategory}
              onChange={(e) =>
                setMemCategory(e.target.value as SavedMemory["category"])
              }
              className="h-9 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 text-xs"
            >
              <option value="preference">Preference</option>
              <option value="style">Style</option>
              <option value="context">Context</option>
              <option value="fact">Fact</option>
            </select>
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </Button>
          </form>

          <div className="space-y-2">
            {memories.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">No saved memories yet.</p>
            ) : (
              memories.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="mr-2 rounded bg-[var(--accent-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                      {m.category}
                    </span>
                    <span>{m.content}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMemory(m.id)}
                    className="p-1 text-[var(--text-secondary)] hover:text-red-500"
                    aria-label="Delete memory"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {memories.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearMemories}>
              Clear All Memories
            </Button>
          )}
        </section>

        {/* Privacy & Data */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 space-y-3">
          <h2 className="text-sm font-semibold">Privacy & Account Data</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Temporary chats are never persisted to the database or browser storage. Export your
            saved data anytime.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleExportAccountData}>
              <Download className="h-3.5 w-3.5" />
              <span>Export Account Data (JSON)</span>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
