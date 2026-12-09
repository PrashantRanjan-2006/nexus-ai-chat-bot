"use client";

import React, { useState } from "react";
import { Check, Copy, Download, Eye, Edit3, History, Save, X } from "lucide-react";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { jsPDF } from "jspdf";
import { useChatStore } from "@/stores/useChatStore";
import { MarkdownRenderer } from "@/components/chat/MarkdownRenderer";
import { formatRelativeTime } from "@/lib/utils";

export function AICanvasPanel({
  conversationId,
  onClose,
}: {
  conversationId: string;
  onClose: () => void;
}) {
  const { workspaceDocs, documentVersions, saveWorkspaceDoc } = useChatStore();
  const doc = workspaceDocs[conversationId];
  const [content, setContent] = useState(doc?.content || "# Untitled Canvas Document\n\nStart writing or send AI responses here to edit and export.");
  const [title, setTitle] = useState(doc?.title || "Canvas Document");
  const [viewMode, setViewMode] = useState<"edit" | "preview" | "history">("edit");
  const [copied, setCopied] = useState(false);

  const versions = doc ? documentVersions[doc.id] || [] : [];

  const handleSave = () => {
    saveWorkspaceDoc(conversationId, { title, content, type: "markdown" });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExportDocx = async () => {
    const paragraphs = content.split("\n").map(
      (line) =>
        new Paragraph({
          children: [new TextRun(line)],
        })
    );
    const docxFile = new Document({
      sections: [{ children: paragraphs }],
    });
    const blob = await Packer.toBlob(docxFile);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const pdf = new jsPDF();
    const lines = pdf.splitTextToSize(content, 180);
    pdf.text(lines, 15, 20);
    pdf.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`);
  };

  return (
    <div className="flex h-full w-full flex-col border-l border-[var(--border-color)] bg-[var(--bg-surface)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] px-3 py-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[var(--text-primary)] focus:outline-none"
          aria-label="Document title"
        />
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => setViewMode("edit")}
            className={`rounded-md p-1.5 text-xs ${
              viewMode === "edit"
                ? "bg-[var(--accent-muted)] text-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
            title="Edit"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("preview")}
            className={`rounded-md p-1.5 text-xs ${
              viewMode === "preview"
                ? "bg-[var(--accent-muted)] text-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
            title="Preview"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("history")}
            className={`rounded-md p-1.5 text-xs ${
              viewMode === "history"
                ? "bg-[var(--accent-muted)] text-[var(--accent)]"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            }`}
            title="Version history"
          >
            <History className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            title="Save version"
          >
            <Save className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            title="Copy content"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleExportDocx}
            className="rounded-md px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            title="Export DOCX"
          >
            DOCX
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="rounded-md px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            title="Export PDF"
          >
            <Download className="inline h-3 w-3 mr-0.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-1 rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Close canvas"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {viewMode === "edit" && (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="h-full min-h-[400px] w-full resize-none bg-transparent font-mono text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none"
            aria-label="Canvas editor"
          />
        )}
        {viewMode === "preview" && <MarkdownRenderer content={content} />}
        {viewMode === "history" && (
          <div className="space-y-2">
            {versions.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                No saved versions yet. Click Save to snapshot the current document.
              </p>
            ) : (
              versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-color)] p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold">Version {v.version}</p>
                    <p className="text-[var(--text-secondary)]">
                      {formatRelativeTime(v.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setContent(v.content);
                      setViewMode("edit");
                    }}
                    className="rounded-md bg-[var(--accent-muted)] px-2.5 py-1 font-medium text-[var(--accent)]"
                  >
                    Restore
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
