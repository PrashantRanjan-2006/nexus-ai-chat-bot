"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bot, Plus, Trash2, MessageSquare } from "lucide-react";
import { useChatStore } from "@/stores/useChatStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import type { ModelTier } from "@/types";

export default function AssistantsPage() {
  const router = useRouter();
  const {
    assistants,
    addAssistant,
    deleteAssistant,
    setActiveAssistantId,
    createConversation,
  } = useChatStore();

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [tier, setTier] = useState<ModelTier>("balanced");
  const [style, setStyle] = useState<"concise" | "balanced" | "detailed">("balanced");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !instructions.trim()) return;
    addAssistant({
      userId: "local",
      name: name.trim(),
      icon: "Bot",
      description: description.trim() || "Custom Nexus AI Assistant",
      systemInstructions: instructions.trim(),
      preferredTier: tier,
      conversationStarters: [],
      allowedTools: ["calculator"],
      responseStyle: style,
    });
    setName("");
    setDescription("");
    setInstructions("");
    setShowForm(false);
  };

  const handleStartChat = (assistantId: string, preferredTier: ModelTier) => {
    setActiveAssistantId(assistantId);
    createConversation({ assistantId, modelTier: preferredTier });
    router.push("/chat");
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/chat"
              className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Back to chat"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-semibold">Custom AI Assistants</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Create specialized personas with custom instructions, models, and tools.
              </p>
            </div>
          </div>

          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="h-4 w-4" />
            <span>New Assistant</span>
          </Button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="mb-8 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 space-y-4"
          >
            <h2 className="text-sm font-semibold">Create Custom Assistant</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., SQL Performance Coach"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Preferred Model</label>
                <select
                  value={tier}
                  onChange={(e) => setTier(e.target.value as ModelTier)}
                  className="h-9 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-sm"
                >
                  <option value="fast">Fast Mode</option>
                  <option value="balanced">Balanced Mode</option>
                  <option value="advanced">Advanced Mode</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Description</label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary of what this assistant specializes in"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">System Instructions</label>
              <Textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Define persona, tone, constraints, and output format…"
                rows={4}
                required
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <span>Response style:</span>
                {(["concise", "balanced", "detailed"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStyle(s)}
                    className={`rounded-md px-2.5 py-1 capitalize ${
                      style === s
                        ? "bg-[var(--accent-muted)] text-[var(--accent)] font-medium"
                        : "bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Assistant</Button>
              </div>
            </div>
          </form>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assistants.map((a) => (
            <div
              key={a.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-muted)] text-[var(--accent)]">
                      <Bot className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold">{a.name}</h3>
                      <Badge variant="outline" className="mt-0.5 text-[10px]">
                        {a.preferredTier}
                      </Badge>
                    </div>
                  </div>
                  {!a.isTemplate && (
                    <button
                      type="button"
                      onClick={() => deleteAssistant(a.id)}
                      className="rounded p-1 text-[var(--text-secondary)] hover:text-red-500"
                      title="Delete assistant"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {a.description}
                </p>
              </div>

              <Button
                variant="secondary"
                size="sm"
                className="mt-4 w-full"
                onClick={() => handleStartChat(a.id, a.preferredTier)}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Start Chat</span>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
