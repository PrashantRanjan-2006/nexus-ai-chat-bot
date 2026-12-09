"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Globe,
  Image as ImageIcon,
  Mic,
  MicOff,
  Paperclip,
  Square,
  X,
  FileText,
  Sparkles,
} from "lucide-react";
import type { AIModeId, AttachmentItem } from "@/types";
import { AI_MODE_LIST } from "@/lib/gemini/config";
import { useChatStore } from "@/stores/useChatStore";
import { cn, formatBytes } from "@/lib/utils";

interface MessageComposerProps {
  onSend: (text: string, attachments: AttachmentItem[]) => void;
  onStop: () => void;
  isGenerating: boolean;
  onOpenVoice?: () => void;
}

export function MessageComposer({
  onSend,
  onStop,
  isGenerating,
  onOpenVoice,
}: MessageComposerProps) {
  const {
    activeConversationId,
    activeMode,
    setActiveMode,
    enableWebSearch,
    setEnableWebSearch,
    drafts,
    setDraft,
  } = useChatStore();

  const draftKey = activeConversationId || "new";
  const text = drafts[draftKey] || "";
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  const handleTextChange = (val: string) => {
    setDraft(draftKey, val);
  };

  const uploadFiles = async (files: FileList | File[]) => {
    setUploadError(null);
    setUploading(true);
    try {
      const list = Array.from(files).slice(0, 5 - attachments.length);
      for (const file of list) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/files/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          setUploadError(data.error || `Failed to upload ${file.name}`);
        } else if (data.attachment) {
          setAttachments((prev) => [...prev, data.attachment]);
        }
      }
    } catch {
      setUploadError("Network error while uploading file.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = () => {
    const trimmed = text.trim();
    if ((!trimmed && attachments.length === 0) || isGenerating || uploading) return;
    onSend(trimmed || "Analyze the attached file(s).", attachments);
    setDraft(draftKey, "");
    setAttachments([]);
    setUploadError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const toggleDictation = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      onOpenVoice?.();
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const recognition = new (SpeechRec as any)();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const transcript = event.results[0]?.[0]?.transcript || "";
      if (transcript) {
        handleTextChange(text ? `${text} ${transcript}` : transcript);
      }
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    setIsListening(true);
    recognition.start();
  };

  return (
    <div
      className="mx-auto w-full max-w-3xl px-4 pb-4 pt-2"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.length) {
          uploadFiles(e.dataTransfer.files);
        }
      }}
    >
      {uploadError && (
        <div className="mb-2 flex items-center justify-between rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-600 dark:text-red-400">
          <span>{uploadError}</span>
          <button type="button" onClick={() => setUploadError(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div
        className={cn(
          "relative flex flex-col rounded-2xl border bg-[var(--bg-elevated)]/65 shadow-2xs transition-colors",
          isDragging
            ? "border-[var(--accent)] ring-2 ring-[var(--accent-muted)]"
            : "border-[var(--border-color)] focus-within:border-[var(--accent)]"
        )}
      >
        {/* Attachment previews */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 border-b border-[var(--border-color)] px-3 pt-3 pb-2">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="max-w-[140px] truncate font-medium">{att.name}</span>
                <span className="text-[var(--text-secondary)]">{formatBytes(att.size)}</span>
                <button
                  type="button"
                  onClick={() =>
                    setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                  }
                  className="rounded p-0.5 hover:bg-[var(--bg-surface)]"
                  aria-label={`Remove ${att.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-start gap-2 px-4 pt-3.5 pb-1">
          <Sparkles className="mt-1 h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isDragging
                ? "Drop files or images here..."
                : "Ask me anything..."
            }
            rows={1}
            aria-label="Message input"
            className="max-h-[200px] min-h-[40px] w-full resize-none bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
        </div>

        {/* Bottom toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 pb-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.docx,.xlsx,.txt,.csv,.md,.json,.mp3,.wav,.mp4,.webm"
              className="hidden"
              onChange={(e) => e.target.files && uploadFiles(e.target.files)}
            />
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => e.target.files && uploadFiles(e.target.files)}
            />

            <div className="relative inline-flex items-center">
              <select
                value={activeMode}
                onChange={(e) => setActiveMode(e.target.value as AIModeId)}
                aria-label="Select Source or AI Mode"
                className="appearance-none rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] py-1.5 pl-3.5 pr-7 text-xs font-medium leading-none text-[var(--text-primary)] shadow-2xs focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                {AI_MODE_LIST.map((mode) => (
                  <option key={mode.id} value={mode.id}>
                    {mode.id === "general" ? "Select Source" : mode.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setEnableWebSearch(!enableWebSearch)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                enableWebSearch
                  ? "border-[var(--accent)] bg-[var(--accent-muted)] text-[var(--accent)]"
                  : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              )}
              title="Toggle real-time Google Search grounding"
              aria-pressed={enableWebSearch}
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Web</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] shadow-2xs hover:bg-[var(--bg-elevated)]"
              title="Attach document or image"
              aria-label="Attach file"
            >
              <Paperclip className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span>Attach</span>
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-2xs hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              title="Upload image"
              aria-label="Upload image"
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleDictation}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 text-xs font-medium shadow-2xs transition-colors",
                isListening
                  ? "border-red-500/40 bg-red-500/10 text-red-500"
                  : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
              )}
              title={isListening ? "Stop dictation" : "Voice input"}
              aria-label="Voice input"
            >
              {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-[var(--text-secondary)]" />}
              <span>Voice</span>
            </button>

            {isGenerating ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 text-xs font-medium text-white hover:opacity-90 dark:bg-[var(--accent)]"
                aria-label="Stop generation"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={(!text.trim() && attachments.length === 0) || uploading}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0F172A] px-3.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40 dark:bg-[var(--accent)]"
                aria-label="Send message"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-1.5 text-center text-[11px] text-[var(--text-secondary)]">
        Nexus AI uses Google Gemini. Verify important outputs.
      </p>
    </div>
  );
}
