import React, { useRef, useEffect, useState } from "react";
import { ChatSession, Persona } from "../types";
import { Send, Sparkles, ArrowDown, Ban, Globe, ShieldAlert } from "lucide-react";
import MessageItem from "./MessageItem";
import PersonaSelector from "./PersonaSelector";
import { SUGGESTIONS } from "../data";
import { motion, AnimatePresence } from "motion/react";

interface ChatWindowProps {
  session: ChatSession | null;
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  onSelectPersona: (id: string) => void;
  activePersona: Persona;
  onStopStreaming?: () => void;
  isApiKeyConfigured: boolean;
  groundingMetadataMap: Record<string, any>; // maps messageId to grounding metadata
}

export default function ChatWindow({
  session,
  onSendMessage,
  isLoading,
  onSelectPersona,
  activePersona,
  onStopStreaming,
  isApiKeyConfigured,
  groundingMetadataMap
}: ChatWindowProps) {
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);

  // Auto-scroll logic
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [session?.messages?.length, isLoading]);

  // Monitor scroll height to show/hide "Scroll to bottom" button
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 200;
    setShowScrollBottomBtn(!isNearBottom);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading || !isApiKeyConfigured) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(e as any);
    }
  };

  const filteredSuggestions = SUGGESTIONS.filter(
    (s) => s.personaId === activePersona.id
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50/40 relative" id="chat-window">
      {/* Session Title Header */}
      {session && (
        <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between select-none shadow-sm">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center`}>
              <Sparkles className="h-4.5 w-4.5 text-indigo-600 animate-pulse" />
            </div>
            <div>
              <h2 className="font-sans font-bold text-slate-900 text-sm md:text-base tracking-tight leading-none">
                {session.title}
              </h2>
              <span className="font-sans text-[11px] text-slate-500">
                Assistente Ativo: <span className="font-semibold text-indigo-600">{activePersona.name}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {session.searchGrounding && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold border border-indigo-200">
                <Globe className="h-3.5 w-3.5 animate-pulse" />
                Busca Google Ativa
              </span>
            )}
            <span className="text-[11px] text-slate-400 font-mono">
              Temp: {session.temperature.toFixed(1)}
            </span>
          </div>
        </div>
      )}

      {/* Main Messages & Empty State Container */}
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto"
        id="messages-scroll-container"
      >
        {!session || session.messages.length === 0 ? (
          // Welcome / Setup / Empty State
          <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">
            {/* Header / Intro */}
            <div className="text-center space-y-3 pt-6 select-none">
              <div className="inline-flex p-3 bg-indigo-50 rounded-2xl text-indigo-600 border border-indigo-100 shadow-sm mb-2">
                <Sparkles className="h-8 w-8 animate-spin-slow" />
              </div>
              <h1 className="font-sans font-extrabold text-slate-900 text-2xl sm:text-3.5xl tracking-tight">
                Como posso ajudar hoje?
              </h1>
              <p className="text-slate-500 text-sm max-w-lg mx-auto leading-relaxed">
                Inicie uma conversa inteligente com a tecnologia Gemini. Escolha um assistente especializado abaixo para começar.
              </p>
            </div>

            {/* Persona Selector card layout */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <PersonaSelector
                selectedPersonaId={activePersona.id}
                onSelectPersona={onSelectPersona}
                disabled={session ? session.messages.length > 0 : false}
              />
            </div>

            {/* Quick Suggestions */}
            {filteredSuggestions.length > 0 && (
              <div className="space-y-3">
                <div className="text-[11px] uppercase font-bold text-slate-400 tracking-wider text-center select-none">Sugestões de início</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
                  {filteredSuggestions.map((suggestion) => (
                    <button
                      key={suggestion.id}
                      onClick={() => !isLoading && isApiKeyConfigured && onSendMessage(suggestion.text)}
                      disabled={!isApiKeyConfigured || isLoading}
                      className="text-left p-4 rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/20 active:bg-indigo-50/50 transition-all duration-150 cursor-pointer text-xs sm:text-sm text-slate-700 font-sans shadow-sm"
                    >
                      <div className="font-bold text-indigo-600 text-[10px] uppercase tracking-wider mb-1">
                        {suggestion.label}
                      </div>
                      <div className="line-clamp-2 leading-relaxed text-slate-600 font-medium">
                        "{suggestion.text}"
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          // Messages list
          <div className="w-full flex flex-col">
            {session.messages.map((message) => (
              <MessageItem
                key={message.id}
                message={message}
                persona={activePersona}
                groundingMetadata={groundingMetadataMap[message.id]}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Floating Scroll to Bottom Button */}
      <AnimatePresence>
        {showScrollBottomBtn && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={scrollToBottom}
            className="absolute bottom-28 right-6 p-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 rounded-full shadow-md hover:shadow-lg transition-all duration-150 z-10 cursor-pointer"
            title="Ir para o final"
          >
            <ArrowDown className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Input Form Bar */}
      <div className="p-4 md:p-6 border-t border-slate-200 bg-white select-none shadow-sm" id="input-bar">
        <div className="max-w-4xl mx-auto">
          {!isApiKeyConfigured && (
            <div className="mb-4 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-800 text-xs sm:text-sm shadow-sm">
              <ShieldAlert className="h-5 w-5 text-amber-600 flex-shrink-0" />
              <div>
                Para poder enviar mensagens, por favor insira a sua <b>GEMINI_API_KEY</b> no painel de <b>Secrets (Settings no topo superior direito)</b>.
              </div>
            </div>
          )}

          <form onSubmit={handleSend} className="relative flex items-center bg-slate-50 border border-slate-200 rounded-2xl focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/10 transition-all p-1.5 shadow-xs">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isApiKeyConfigured 
                  ? `Fale com o ${activePersona.name}... (Pressione Enter para enviar)` 
                  : "Por favor, configure sua chave de API nas configurações acima."
              }
              disabled={!isApiKeyConfigured || (isLoading && !onStopStreaming)}
              className="flex-1 max-h-36 min-h-[44px] h-11 resize-none bg-transparent py-2.5 px-3.5 text-slate-800 text-sm font-sans outline-none leading-relaxed placeholder-slate-400"
              style={{ overflowY: "auto" }}
            />

            <div className="flex items-center gap-1.5 pr-2">
              {/* Show stop generation button if streaming */}
              {isLoading && onStopStreaming ? (
                <button
                  type="button"
                  onClick={onStopStreaming}
                  className="p-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl transition-all duration-150 flex items-center justify-center cursor-pointer"
                  title="Interromper geração"
                >
                  <Ban className="h-4.5 w-4.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputText.trim() || isLoading || !isApiKeyConfigured}
                  className={`p-2.5 rounded-xl flex items-center justify-center transition-all duration-150 ${
                    inputText.trim() && !isLoading && isApiKeyConfigured
                      ? "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white shadow-xs cursor-pointer"
                      : "bg-slate-100 text-slate-300 cursor-not-allowed"
                  }`}
                  id="btn-send-message"
                >
                  <Send className="h-4.5 w-4.5" />
                </button>
              )}
            </div>
          </form>

          {/* Prompt footer info */}
          <div className="mt-2 text-center text-[10px] text-slate-400 font-sans">
            A inteligência artificial pode cometer erros. Considere verificar informações importantes.
          </div>
        </div>
      </div>
    </div>
  );
}
