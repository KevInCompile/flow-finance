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
      <div className="animate-pulse space-y-2">
        <div className="h-2 w-3/4 rounded bg-[#343034]" />
        <div className="h-2 w-1/2 rounded bg-[#343034]" />
        <div className="h-2 w-2/3 rounded bg-[#343034]" />
      </div>
    )
  }

  if (!content) return null

  return (
    <div className="prose prose-invert prose-sm min-w-0 max-w-none break-words [overflow-wrap:anywhere] prose-headings:text-[#f5f2f6] prose-p:text-[#b7b0bc] prose-strong:text-[#f5f2f6] prose-li:text-[#b7b0bc] prose-a:text-[#d3a5ff]">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  )
}
