"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  GitBranch,
  PanelRightOpen,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
  Wrench,
  FileText,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { ChatMessage } from "@/types";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { cn, formatRelativeTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
  onRegenerate?: () => void;
  onEdit?: (messageId: string, newContent: string) => void;
  onBranch?: (messageId: string) => void;
  onFeedback?: (messageId: string, rating: "like" | "dislike") => void;
  onOpenInCanvas?: (content: string) => void;
  onOpenInStudio?: (code: string, language: string) => void;
}

function ToolChartPreview({ result }: { result: Record<string, unknown> }) {
  const data = (result.data as Array<{ name: string; value: number }>) || [];
  const chartType = String(result.chartType || "bar");
  const title = String(result.title || "Chart");

  if (data.length === 0) return null;

  return (
    <div className="my-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
      <p className="mb-3 text-xs font-semibold text-[var(--text-primary)]">{title}</p>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "line" ? (
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="var(--accent)" strokeWidth={2} />
            </LineChart>
          ) : chartType === "area" ? (
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--accent)"
                fill="var(--accent-muted)"
              />
            </AreaChart>
          ) : (
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function MessageBubble({
  message,
  isStreaming,
  onRegenerate,
  onEdit,
  onBranch,
  onFeedback,
  onOpenInCanvas,
  onOpenInStudio,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);
  const [speaking, setSpeaking] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSaveEdit = () => {
    const trimmed = editText.trim();
    if (trimmed && onEdit) {
      onEdit(message.id, trimmed);
    }
    setEditing(false);
  };

  return (
    <div
      className={cn(
        "group flex w-full gap-3 py-4",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="mt-0.5 h-8 w-8 shrink-0 overflow-hidden rounded-full ring-1 ring-[var(--border-color)] shadow-xs">
          <img src="/nexus-logo.jpg" alt="Nexus AI" className="h-full w-full object-cover" />
        </div>
      )}

      <div
        className={cn(
          "flex max-w-[85%] flex-col gap-1.5 sm:max-w-[78%]",
          isUser ? "items-end" : "items-start w-full"
        )}
      >
        {/* Attachments preview */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="max-w-[160px] truncate font-medium">{att.name}</span>
              </div>
            ))}
          </div>
        )}

        {/* Message body */}
        {isUser ? (
          editing ? (
            <div className="w-full min-w-[280px] rounded-2xl border border-[var(--accent)] bg-[var(--bg-surface)] p-3">
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={3}
                className="w-full resize-none bg-transparent text-sm text-[var(--text-primary)] focus:outline-none"
              />
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-md px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="rounded-md bg-[var(--accent)] px-3 py-1 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
                >
                  Save & Regenerate
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--bg-elevated)] px-4 py-2.5 text-[15px] leading-relaxed text-[var(--text-primary)]">
              <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
          )
        ) : (
          <div
            className={cn(
              "w-full rounded-2xl px-1 py-0.5 text-[var(--text-primary)]",
              message.isError &&
                "border border-red-500/30 bg-red-500/5 px-4 py-3 text-red-600 dark:text-red-400"
            )}
          >
            {/* Tool execution badges & charts */}
            {message.toolCalls && message.toolCalls.length > 0 && (
              <div className="mb-2 flex flex-col gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {message.toolCalls.map((tc, i) => (
                    <Badge key={i} variant="accent" className="gap-1">
                      <Wrench className="h-3 w-3" />
                      <span>Used {tc.name}</span>
                    </Badge>
                  ))}
                </div>
                {message.toolCalls
                  .filter((tc) => tc.name === "generate_chart_data")
                  .map((tc, i) => (
                    <ToolChartPreview
                      key={i}
                      result={tc.result as Record<string, unknown>}
                    />
                  ))}
              </div>
            )}

            <MarkdownRenderer
              content={message.content || (isStreaming ? "Thinking…" : "")}
              onOpenInStudio={onOpenInStudio}
            />

            {/* Web Search Grounding Sources */}
            {message.sources && message.sources.length > 0 && (
              <div className="mt-3 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Grounded Sources
                </p>
                <div className="flex flex-wrap gap-2">
                  {message.sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] px-2.5 py-1 text-xs text-[var(--text-primary)] hover:border-[var(--accent)]"
                    >
                      <span className="max-w-[200px] truncate">{src.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-secondary)]" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action bar */}
        <div
          className={cn(
            "flex flex-wrap items-center gap-1 text-xs text-[var(--text-secondary)] transition-opacity",
            isStreaming ? "opacity-0" : "opacity-80 group-hover:opacity-100"
          )}
        >
          <span className="mr-1 text-[11px]">{formatRelativeTime(message.createdAt)}</span>

          <button
            type="button"
            onClick={handleCopy}
            className="rounded p-1 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            title="Copy message"
            aria-label="Copy message"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          {isUser && onEdit && !editing && (
            <button
              type="button"
              onClick={() => {
                setEditText(message.content);
                setEditing(true);
              }}
              className="rounded p-1 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              title="Edit message"
              aria-label="Edit message"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          )}

          {!isUser && (
            <>
              {onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="rounded p-1 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  title="Regenerate response"
                  aria-label="Regenerate response"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              )}
              {onBranch && (
                <button
                  type="button"
                  onClick={() => onBranch(message.id)}
                  className="rounded p-1 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  title="Branch conversation from here"
                  aria-label="Branch conversation"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                </button>
              )}
              {onOpenInCanvas && (
                <button
                  type="button"
                  onClick={() => onOpenInCanvas(message.content)}
                  className="rounded p-1 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  title="Open in AI Canvas"
                  aria-label="Open in AI Canvas"
                >
                  <PanelRightOpen className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleSpeak}
                className="rounded p-1 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                title={speaking ? "Stop reading" : "Read aloud"}
                aria-label="Read aloud"
              >
                {speaking ? (
                  <VolumeX className="h-3.5 w-3.5 text-[var(--accent)]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
              {onFeedback && (
                <>
                  <button
                    type="button"
                    onClick={() => onFeedback(message.id, "like")}
                    className={cn(
                      "rounded p-1 hover:bg-[var(--bg-elevated)]",
                      message.feedback === "like" && "text-emerald-500"
                    )}
                    title="Helpful"
                    aria-label="Like response"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFeedback(message.id, "dislike")}
                    className={cn(
                      "rounded p-1 hover:bg-[var(--bg-elevated)]",
                      message.feedback === "dislike" && "text-red-500"
                    )}
                    title="Not helpful"
                    aria-label="Dislike response"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              {message.tokenUsage && message.tokenUsage.totalTokens > 0 && (
                <span className="ml-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-mono">
                  {message.tokenUsage.totalTokens} tok
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
