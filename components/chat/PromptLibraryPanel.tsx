"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, Star, Trash2, X, Send } from "lucide-react";
import { useChatStore } from "@/stores/useChatStore";
import type { SavedPrompt } from "@/types";

const CATEGORIES: SavedPrompt["category"][] = [
  "Programming",
  "Education",
  "Productivity",
  "Business",
  "Research",
  "Writing",
  "Interview preparation",
  "Marketing",
  "Creative content",
];

export function PromptLibraryPanel({
  onUsePrompt,
  onClose,
}: {
  onUsePrompt: (content: string) => void;
  onClose: () => void;
}) {
  const { prompts, addPrompt, toggleFavoritePrompt, deletePrompt } = useChatStore();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState<SavedPrompt["category"]>("Programming");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return prompts.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
      );
    });
  }, [prompts, search, category]);

  const handleCreate = () => {
    if (!newTitle.trim() || !newContent.trim()) return;
    addPrompt({
      title: newTitle.trim(),
      content: newContent.trim(),
      category: newCategory,
      isFavorite: false,
    });
    setNewTitle("");
    setNewContent("");
    setCreating(false);
  };

  return (
    <div className="flex h-full w-full flex-col border-l border-[var(--border-color)] bg-[var(--bg-surface)]">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3">
        <span className="text-sm font-semibold">Prompt Library</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCreating(!creating)}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Close prompt library"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2 border-b border-[var(--border-color)] p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-secondary)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prompts…"
            className="h-8 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] pl-8 pr-3 text-xs"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-8 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 text-xs"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {creating && (
          <div className="rounded-xl border border-[var(--accent)] bg-[var(--bg-primary)] p-3 space-y-2">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Prompt title"
              className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as SavedPrompt["category"])}
              className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Prompt template…"
              rows={3}
              className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="text-xs text-[var(--text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="rounded-md bg-[var(--accent)] px-3 py-1 text-xs font-medium text-white"
              >
                Save Prompt
              </button>
            </div>
          </div>
        )}

        {filtered.map((p) => (
          <div
            key={p.id}
            className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">{p.title}</p>
                <span className="text-[10px] text-[var(--accent)]">{p.category}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleFavoritePrompt(p.id)}
                  className="p-1 text-[var(--text-secondary)] hover:text-amber-500"
                  title="Favorite"
                >
                  <Star
                    className={`h-3.5 w-3.5 ${p.isFavorite ? "fill-amber-400 text-amber-400" : ""}`}
                  />
                </button>
                {!p.isSystem && (
                  <button
                    type="button"
                    onClick={() => deletePrompt(p.id)}
                    className="p-1 text-[var(--text-secondary)] hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <p className="mt-1.5 line-clamp-3 text-xs text-[var(--text-secondary)]">
              {p.content}
            </p>
            <button
              type="button"
              onClick={() => onUsePrompt(p.content)}
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              <Send className="h-3 w-3" />
              <span>Run prompt</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
