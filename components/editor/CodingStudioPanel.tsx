"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Check, Copy, Download, Play, Plus, X, FileCode } from "lucide-react";
import { useTheme } from "@/components/shared/theme-provider";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-xs text-[var(--text-secondary)]">
      Loading Monaco Editor…
    </div>
  ),
});

interface CodeFileTab {
  id: string;
  name: string;
  language: string;
  content: string;
}

const LANGUAGES = [
  "typescript",
  "javascript",
  "python",
  "java",
  "cpp",
  "c",
  "sql",
  "html",
  "css",
];

export function CodingStudioPanel({
  initialCode,
  initialLanguage,
  onClose,
}: {
  initialCode?: string;
  initialLanguage?: string;
  onClose: () => void;
}) {
  const { resolvedTheme } = useTheme();
  const [files, setFiles] = useState<CodeFileTab[]>([
    {
      id: "main",
      name: initialLanguage === "html" ? "index.html" : `main.${initialLanguage === "python" ? "py" : "ts"}`,
      language: initialLanguage || "typescript",
      content:
        initialCode ||
        `// Nexus AI Coding Studio\nfunction greet(name: string): string {\n  return \`Hello, \${name}!\`;\n}\n\nconsole.log(greet("Nexus AI"));\n`,
    },
  ]);
  const [activeFileId, setActiveFileId] = useState("main");
  const [showPreview, setShowPreview] = useState(initialLanguage === "html");
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.id === activeFileId) || files[0];

  const updateActiveContent = (val: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === activeFile.id ? { ...f, content: val } : f))
    );
  };

  const updateActiveLanguage = (lang: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === activeFile.id ? { ...f, language: lang } : f))
    );
  };

  const handleAddTab = () => {
    const id = crypto.randomUUID().slice(0, 6);
    setFiles((prev) => [
      ...prev,
      { id, name: `snippet-${prev.length + 1}.html`, language: "html", content: "<h1>Hello Nexus</h1>" },
    ]);
    setActiveFileId(id);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = activeFile.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canPreviewSandbox = ["html", "css", "javascript"].includes(activeFile.language);

  return (
    <div className="flex h-full w-full flex-col border-l border-[var(--border-color)] bg-[var(--bg-surface)]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-color)] px-3 py-2">
        <div className="flex items-center gap-2">
          <FileCode className="h-4 w-4 text-[var(--accent)]" />
          <span className="text-sm font-semibold">Coding Studio</span>
          <select
            value={activeFile.language}
            onChange={(e) => updateActiveLanguage(e.target.value)}
            aria-label="Programming language"
            className="rounded-md border border-[var(--border-color)] bg-[var(--bg-elevated)] px-2 py-1 text-xs"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          {canPreviewSandbox && (
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                showPreview
                  ? "bg-[var(--accent-muted)] text-[var(--accent)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              <span>Preview</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            title="Copy code"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            title="Download file"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Close coding studio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* File Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border-color)] bg-[var(--bg-primary)] px-2 py-1">
        {files.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setActiveFileId(f.id)}
            className={`rounded-md px-2.5 py-1 text-xs font-mono ${
              f.id === activeFile.id
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-color)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {f.name}
          </button>
        ))}
        <button
          type="button"
          onClick={handleAddTab}
          className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
          title="New file tab"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Editor + Optional Sandboxed Preview */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className={showPreview && canPreviewSandbox ? "h-1/2" : "h-full"}>
          <MonacoEditor
            height="100%"
            language={activeFile.language}
            value={activeFile.content}
            onChange={(v) => updateActiveContent(v || "")}
            theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              lineNumbers: "on",
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </div>
        {showPreview && canPreviewSandbox && (
          <div className="h-1/2 border-t border-[var(--border-color)] bg-white">
            <div className="border-b border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] font-medium text-zinc-600">
              Sandboxed Live Preview
            </div>
            <iframe
              title="Sandboxed HTML Preview"
              sandbox="allow-scripts"
              srcDoc={
                activeFile.language === "javascript"
                  ? `<script>${activeFile.content}</script>`
                  : activeFile.language === "css"
                  ? `<style>${activeFile.content}</style><div class="preview">CSS Preview</div>`
                  : activeFile.content
              }
              className="h-[calc(100%-26px)] w-full border-0"
            />
          </div>
        )}
      </div>
    </div>
  );
}
