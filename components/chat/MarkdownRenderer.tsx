"use client";

import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Check, Copy, Download, Code2 } from "lucide-react";
import { MermaidDiagram } from "./MermaidDiagram";
import { useTheme } from "@/components/shared/theme-provider";

interface CodeBlockProps {
  language: string;
  code: string;
  onOpenInStudio?: (code: string, language: string) => void;
}

function CodeBlock({ language, code, onOpenInStudio }: CodeBlockProps) {
  const { resolvedTheme } = useTheme();
  const [highlightedHtml, setHighlightedHtml] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function highlight() {
      try {
        const { codeToHtml } = await import("shiki");
        const html = await codeToHtml(code, {
          lang: language || "text",
          theme: resolvedTheme === "dark" ? "github-dark" : "github-light",
        });
        if (!cancelled) setHighlightedHtml(html);
      } catch {
        // Fallback to plain pre if language isn't recognized
        if (!cancelled) setHighlightedHtml("");
      }
    }
    highlight();
    return () => {
      cancelled = true;
    };
  }, [code, language, resolvedTheme]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const extMap: Record<string, string> = {
      typescript: "ts",
      javascript: "js",
      python: "py",
      java: "java",
      cpp: "cpp",
      c: "c",
      sql: "sql",
      html: "html",
      css: "css",
      json: "json",
    };
    const ext = extMap[language.toLowerCase()] || "txt";
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexus-snippet.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)]">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
        <span className="font-mono font-medium lowercase">{language || "code"}</span>
        <div className="flex items-center gap-1">
          {onOpenInStudio && (
            <button
              type="button"
              onClick={() => onOpenInStudio(code, language)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
              title="Open in Coding Studio"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Studio</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            title="Download code"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            title="Copy code"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>
      {highlightedHtml ? (
        <div
          className="overflow-x-auto p-3 text-sm [&>pre]:!m-0 [&>pre]:!bg-transparent [&>pre]:!p-0"
          dangerouslySetInnerHTML={{ __html: highlightedHtml }}
        />
      ) : (
        <pre className="overflow-x-auto p-3 font-mono text-sm text-[var(--text-primary)]">
          <code>{code}</code>
        </pre>
      )}
    </div>
  );
}

export function MarkdownRenderer({
  content,
  onOpenInStudio,
}: {
  content: string;
  onOpenInStudio?: (code: string, language: string) => void;
}) {
  return (
    <div className="prose-nexus max-w-none break-words text-[15px]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        urlTransform={(url) => {
          if (url.startsWith("data:image/")) return url;
          if (/^https?:\/\//i.test(url) || url.startsWith("/") || url.startsWith("#")) {
            return url;
          }
          return "";
        }}
        components={{
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || "");
            const codeText = String(children).replace(/\n$/, "");
            const isBlock = Boolean(match) || codeText.includes("\n");

            if (!isBlock) {
              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            }

            const lang = match?.[1] || "text";
            if (lang.toLowerCase() === "mermaid") {
              return <MermaidDiagram code={codeText} />;
            }

            return (
              <CodeBlock
                language={lang}
                code={codeText}
                onOpenInStudio={onOpenInStudio}
              />
            );
          },
          a({ href, children, ...props }) {
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent)] underline underline-offset-2 hover:opacity-80"
                {...props}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
