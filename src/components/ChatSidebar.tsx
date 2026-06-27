import React, { useState } from "react";
import { 
  Sparkles, Plus, MessageSquare, Trash2, Edit2, Check, X, 
  Sliders, Globe, AlertCircle, ShieldAlert, BadgeInfo
} from "lucide-react";
import { ChatSession } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface ChatSidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (id: string) => void;
  onUpdateSessionTitle: (id: string, newTitle: string) => void;
  temperature: number;
  onTemperatureChange: (temp: number) => void;
  searchGrounding: boolean;
  onSearchGroundingChange: (val: boolean) => void;
  isApiKeyConfigured: boolean;
  onClearAllSessions: () => void;
}

export default function ChatSidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onUpdateSessionTitle,
  temperature,
  onTemperatureChange,
  searchGrounding,
  onSearchGroundingChange,
  isApiKeyConfigured,
  onClearAllSessions
}: ChatSidebarProps) {
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  const startEditing = (e: React.MouseEvent, id: string, title: string) => {
    e.stopPropagation();
    setEditingSessionId(id);
    setEditTitle(title);
  };

  const cancelEditing = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(null);
  };

  const saveTitle = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      onUpdateSessionTitle(id, editTitle.trim());
    }
    setEditingSessionId(null);
  };

  return (
    <div className="w-80 border-r border-slate-800 bg-slate-900 flex flex-col h-full overflow-hidden select-none text-slate-100" id="chat-sidebar">
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-500 text-white rounded-lg flex items-center justify-center">
            <Sparkles className="h-4.5 w-4.5 animate-pulse" />
          </div>
          <div>
            <h1 className="font-sans font-bold text-white tracking-tight text-base leading-none">AI Chat</h1>
            <span className="font-mono text-[10px] text-slate-400">Powered by Gemini</span>
          </div>
        </div>

        {/* API Key Status Indicator */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-xs text-slate-300 font-medium border border-slate-700">
          <div className={`h-2 w-2 rounded-full ${isApiKeyConfigured ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span>{isApiKeyConfigured ? 'API Ativa' : 'Sem Chave'}</span>
        </div>
      </div>

      {/* New Chat Button */}
      <div className="p-4">
        <button
          onClick={onCreateSession}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl text-sm font-semibold shadow-sm transition-all duration-150 group"
          id="btn-new-chat"
        >
          <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
          <span>Nova Conversa</span>
        </button>
      </div>

      {/* Chat History List */}
      <div className="flex-1 overflow-y-auto px-3 space-y-1 py-1" id="chat-history-list">
        <div className="text-[10px] uppercase font-bold text-slate-500 px-3 py-1.5 tracking-wider">Histórico de conversas</div>
        
        {sessions.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs px-4">
            Nenhuma conversa criada ainda. Clique em "Nova Conversa" para começar!
          </div>
        ) : (
          <div className="space-y-1">
            {sessions.map((session) => {
              const isActive = session.id === activeSessionId;
              const isEditing = session.id === editingSessionId;

              return (
                <div
                  key={session.id}
                  onClick={() => !isEditing && onSelectSession(session.id)}
                  className={`group relative flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all duration-150 border ${
                    isActive
                      ? "bg-slate-800 text-white border-slate-700 shadow-sm"
                      : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-200 border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <MessageSquare className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-indigo-400' : 'text-slate-500'}`} />
                    
                    {isEditing ? (
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="flex-1 bg-slate-850 text-white text-sm px-2 py-0.5 rounded outline-none border border-slate-700 focus:border-indigo-500 font-sans"
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveTitle(e as any, session.id);
                          if (e.key === 'Escape') cancelEditing(e as any);
                        }}
                      />
                    ) : (
                      <span className="text-sm truncate font-sans font-medium">
                        {session.title}
                      </span>
                    )}
                  </div>

                  {/* Actions (visible on hover) */}
                  {!isEditing && (
                    <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 absolute right-2 bg-slate-800/90 pl-1 py-0.5 rounded-md transition-opacity">
                      <button
                        onClick={(e) => startEditing(e, session.id, session.title)}
                        className="p-1 text-slate-400 hover:text-slate-200 rounded"
                        title="Renomear"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSession(session.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-400 rounded"
                        title="Excluir"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {isEditing && (
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={(e) => saveTitle(e, session.id)}
                        className="p-1 text-indigo-400 hover:text-indigo-300 rounded bg-slate-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="p-1 text-slate-400 hover:text-slate-200 rounded bg-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Settings Area / Warnings */}
      <div className="border-t border-slate-800 bg-slate-950" id="settings-area">
        {!isApiKeyConfigured && (
          <div className="p-3 bg-amber-950/30 border-b border-amber-900/50 flex items-start gap-2 text-amber-200 text-xs">
            <ShieldAlert className="h-4 w-4 mt-0.5 text-amber-500 flex-shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold text-amber-400">Chave de API Ausente</p>
              <p className="text-slate-400 leading-relaxed text-[11px]">
                Configure sua <b>GEMINI_API_KEY</b> no menu de <b>Settings &gt; Secrets</b> no canto superior direito para conversar com a IA.
              </p>
            </div>
          </div>
        )}

        <div className="p-4 space-y-4">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-400 hover:text-slate-200 transition-colors uppercase tracking-wider"
          >
            <span className="flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5" />
              Parâmetros da Conversa
            </span>
            <span className="text-[10px] text-slate-500">{showSettings ? 'Ocultar' : 'Mostrar'}</span>
          </button>

          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="space-y-4 overflow-hidden pt-1"
              >
                {/* Temperature Slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-400 font-medium">
                    <span>Criatividade (Temp)</span>
                    <span className="font-mono text-slate-200">{temperature.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={temperature}
                    onChange={(e) => onTemperatureChange(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Mais Focado</span>
                    <span>Mais Criativo</span>
                  </div>
                </div>

                {/* Google Search Grounding Toggle */}
                <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                  <div className="flex items-start gap-2">
                    <Globe className="h-4 w-4 text-slate-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-slate-200">Busca Google</div>
                      <div className="text-[10px] text-slate-400 leading-tight">Inclui resultados da web em tempo real</div>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={searchGrounding}
                      onChange={(e) => onSearchGroundingChange(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-slate-800 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-200 after:border-slate-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Clean storage button */}
          {sessions.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm("Deseja realmente limpar todo o histórico de conversas? Isso não pode ser desfeito.")) {
                  onClearAllSessions();
                }
              }}
              className="w-full text-center text-xs text-slate-500 hover:text-red-400 transition-colors py-1 hover:bg-slate-900/50 rounded-lg"
            >
              Limpar todo o histórico
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
