import React, { useState } from "react";
import { Message, Persona } from "../types";
import { Copy, Check, Sparkles, User, Globe, ExternalLink } from "lucide-react";
import Markdown from "react-markdown";

interface MessageItemProps {
  message: Message;
  persona: Persona;
  groundingMetadata?: any;
}

export default function MessageItem({
  message,
  persona,
  groundingMetadata
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);
  const isModel = message.role === "model";

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // Helper to extract unique source links from grounding metadata
  const getGroundingSources = () => {
    if (!groundingMetadata) return [];
    const chunks = groundingMetadata.groundingChunks;
    if (!chunks || !Array.isArray(chunks)) return [];
    
    const uniqueSources: { title: string; url: string }[] = [];
    const seenUrls = new Set<string>();

    chunks.forEach((chunk: any) => {
      const web = chunk.web;
      if (web && web.uri && web.title) {
        if (!seenUrls.has(web.uri)) {
          seenUrls.add(web.uri);
          uniqueSources.push({
            title: web.title,
            url: web.uri
          });
        }
      }
    });

    return uniqueSources;
  };

  const sources = getGroundingSources();
  const searchQueries = groundingMetadata?.webSearchQueries || [];

  return (
    <div 
      className={`flex gap-4 p-5 ${
        isModel ? "bg-slate-50/50" : "bg-white"
      } border-b border-slate-100 transition-colors duration-150 relative group`}
      id={`msg-${message.id}`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        {isModel ? (
          <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
            <Sparkles className="h-4 w-4 animate-pulse" />
          </div>
        ) : (
          <div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center border border-slate-200">
            <User className="h-4.5 w-4.5" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 space-y-2 min-w-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-sans font-semibold text-sm text-slate-800">
              {isModel ? persona.name : "Você"}
            </span>
            <span className="text-[10px] text-slate-400 font-medium">
              {formatTime(message.timestamp)}
            </span>
          </div>

          {/* Action buttons (copy text) */}
          <button
            onClick={handleCopy}
            className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all duration-150 cursor-pointer"
            title="Copiar texto"
          >
            {copied ? <Check className="h-4 w-4 text-indigo-600" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>

        {/* Message body (Markdown parsed) */}
        <div className="text-slate-700 leading-relaxed font-sans break-words selection:bg-indigo-100">
          {message.content ? (
            <div className="markdown-body">
              <Markdown>{message.content}</Markdown>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-400 text-sm italic">
              <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" />
              Escrevendo resposta...
            </div>
          )}
        </div>

        {/* Google Search Grounding Metadata Display */}
        {isModel && (searchQueries.length > 0 || sources.length > 0) && (
          <div className="mt-4 pt-3 border-t border-slate-200/60 space-y-2">
            {/* Search query tag */}
            {searchQueries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="flex items-center gap-1 font-semibold text-slate-600">
                  <Globe className="h-3 w-3 text-indigo-600" />
                  Busca Google:
                </span>
                {searchQueries.map((query: string, idx: number) => (
                  <span key={idx} className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-medium text-[11px] border border-slate-200/80">
                    "{query}"
                  </span>
                ))}
              </div>
            )}

            {/* Sources links */}
            {sources.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Fontes de pesquisa:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sources.map((src, index) => (
                    <a
                      key={index}
                      href={src.url}
                      target="_blank"
                      referrerPolicy="no-referrer"
                      className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/60 hover:bg-slate-100/70 hover:border-indigo-300 transition-all text-xs font-medium text-slate-700 group/link"
                    >
                      <span className="truncate pr-2">{src.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover/link:text-indigo-600 flex-shrink-0 transition-colors" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
