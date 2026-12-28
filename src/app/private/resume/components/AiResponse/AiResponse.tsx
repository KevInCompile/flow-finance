"use client"

import ReactMarkdown from "react-markdown"

export default function AIResponse({
  content,
  loading = false,
}: {
  content: string
  loading?: boolean
}) {
  if (loading) {
    return (
      <div className="animate-pulse space-y-2 rounded-[12px] border border-border bg-secondary/40 p-4">
        <div className="h-2 w-3/4 rounded bg-secondary" />
        <div className="h-2 w-1/2 rounded bg-secondary" />
        <div className="h-2 w-2/3 rounded bg-secondary" />
      </div>
    )
  }

  if (!content) return null

  return (
    <div className="rounded-[12px] border border-border bg-secondary/30 p-4">
      <div className="prose prose-invert prose-sm max-w-none prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-li:text-muted-foreground prose-a:text-primary">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
    </div>
  )
}
