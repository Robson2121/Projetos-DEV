import React, { useState, useEffect, useRef } from "react";
import ChatSidebar from "./components/ChatSidebar";
import ChatWindow from "./components/ChatWindow";
import ClassroomDashboard from "./components/ClassroomDashboard";
import { ChatSession, Message, Persona } from "./types";
import { PERSONAS } from "./data";
import { Sparkles, Menu, X, GraduationCap } from "lucide-react";

export default function App() {
  const [activeView, setActiveView] = useState<"chat" | "classroom">("chat");
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem("gemini_chat_sessions");
    return saved ? JSON.parse(saved) : [];
  });

  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    const saved = localStorage.getItem("gemini_active_session_id");
    return saved || null;
  });

  const [globalTemperature, setGlobalTemperature] = useState<number>(0.7);
  const [globalSearchGrounding, setGlobalSearchGrounding] = useState<boolean>(false);
  const [isApiKeyConfigured, setIsApiKeyConfigured] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Store grounding metadata for each message ID
  const [groundingMetadataMap, setGroundingMetadataMap] = useState<Record<string, any>>(() => {
    const saved = localStorage.getItem("gemini_chat_grounding");
    return saved ? JSON.parse(saved) : {};
  });

  // Reference to abort stream requests
  const abortControllerRef = useRef<AbortController | null>(null);

  // Sync sessions to localStorage
  useEffect(() => {
    localStorage.setItem("gemini_chat_sessions", JSON.stringify(sessions));
  }, [sessions]);

  // Sync activeSessionId to localStorage
  useEffect(() => {
    if (activeSessionId) {
      localStorage.setItem("gemini_active_session_id", activeSessionId);
    } else {
      localStorage.removeItem("gemini_active_session_id");
    }
  }, [activeSessionId]);

  // Sync grounding metadata to localStorage
  useEffect(() => {
    localStorage.setItem("gemini_chat_grounding", JSON.stringify(groundingMetadataMap));
  }, [groundingMetadataMap]);

  // Check backend health and API key presence on startup
  useEffect(() => {
    const checkApiKey = async () => {
      try {
        const res = await fetch("/api/health");
        const data = await res.json();
        setIsApiKeyConfigured(data.hasApiKey);
      } catch (err) {
        console.error("Failed to verify API key configuration:", err);
        setIsApiKeyConfigured(false);
      }
    };
    checkApiKey();
    
    // Check periodically in case the user updates it in the Secrets panel
    const interval = setInterval(checkApiKey, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateSession = (personaId = "gemini") => {
    const newSession: ChatSession = {
      id: crypto.randomUUID(),
      title: "Nova conversa",
      messages: [],
      personaId,
      createdAt: Date.now(),
      temperature: globalTemperature,
      searchGrounding: globalSearchGrounding
    };

    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setSidebarOpen(false);
  };

  const handleStartChatSession = (title: string, initialMessage: string, personaId: string) => {
    const newSessionId = crypto.randomUUID();
    const newSession: ChatSession = {
      id: newSessionId,
      title: title,
      messages: [],
      personaId,
      createdAt: Date.now(),
      temperature: globalTemperature,
      searchGrounding: globalSearchGrounding
    };

    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSessionId);
    setActiveView("chat");
    setSidebarOpen(false);

    // Give a short window for state to register, then trigger the AI reply
    setTimeout(() => {
      handleSendMessage(initialMessage, newSessionId);
    }, 100);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSessionId === id) {
      const remaining = sessions.filter((s) => s.id !== id);
      setActiveSessionId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  const handleUpdateSessionTitle = (id: string, newTitle: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: newTitle } : s))
    );
  };

  const handlePersonaChange = (personaId: string) => {
    if (!activeSessionId) {
      handleCreateSession(personaId);
      return;
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSessionId ? { ...s, personaId } : s
      )
    );
  };

  const handleTemperatureChange = (temp: number) => {
    setGlobalTemperature(temp);
    if (activeSessionId) {
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSessionId ? { ...s, temperature: temp } : s))
      );
    }
  };

  const handleSearchGroundingChange = (val: boolean) => {
    setGlobalSearchGrounding(val);
    if (activeSessionId) {
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSessionId ? { ...s, searchGrounding: val } : s))
      );
    }
  };

  const handleClearAllSessions = () => {
    setSessions([]);
    setActiveSessionId(null);
    setGroundingMetadataMap({});
    localStorage.removeItem("gemini_chat_sessions");
    localStorage.removeItem("gemini_active_session_id");
    localStorage.removeItem("gemini_chat_grounding");
  };

  // Main sendMessage routine implementing the SSE streams reader
  const handleSendMessage = async (text: string, sessionId?: string) => {
    if (isLoading || !isApiKeyConfigured) return;

    let currentSessionId = sessionId || activeSessionId;
    let targetSession = sessions.find((s) => s.id === currentSessionId);

    // If no active session, create one first
    if (!currentSessionId || !targetSession) {
      const newSession: ChatSession = {
        id: crypto.randomUUID(),
        title: text.slice(0, 30) + (text.length > 30 ? "..." : ""),
        messages: [],
        personaId: "gemini",
        createdAt: Date.now(),
        temperature: globalTemperature,
        searchGrounding: globalSearchGrounding
      };
      setSessions((prev) => [newSession, ...prev]);
      currentSessionId = newSession.id;
      setActiveSessionId(newSession.id);
      targetSession = newSession;
    }

    // Prepare messages
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      timestamp: Date.now()
    };

    const modelMessageId = crypto.randomUUID();
    const modelPlaceholderMessage: Message = {
      id: modelMessageId,
      role: "model",
      content: "",
      timestamp: Date.now()
    };

    // Update session title dynamically if it was the default "Nova conversa"
    const currentMessages = [...(targetSession.messages || [])];
    const newTitle = targetSession.title === "Nova conversa" && currentMessages.length === 0
      ? text.slice(0, 30) + (text.length > 30 ? "..." : "")
      : targetSession.title;

    // Append user message and loading state placeholder
    const updatedMessages = [...currentMessages, userMessage, modelPlaceholderMessage];
    
    setSessions((prev) =>
      prev.map((s) =>
        s.id === currentSessionId
          ? { ...s, title: newTitle, messages: updatedMessages }
          : s
      )
    );

    setIsLoading(true);

    // Initialize AbortController for cancelable requests
    abortControllerRef.current = new AbortController();

    const activePersona = PERSONAS.find((p) => p.id === (targetSession?.personaId || "gemini")) || PERSONAS[0];

    try {
      // API call body payload
      const contentsPayload = currentMessages.concat(userMessage).map((m) => ({
        role: m.role,
        content: m.content
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: contentsPayload,
          systemInstruction: activePersona.systemInstruction,
          temperature: targetSession.temperature,
          searchGrounding: targetSession.searchGrounding
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder("utf-8");

      if (!reader) {
        throw new Error("Falha ao abrir stream de leitura do servidor.");
      }

      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const cleanedLine = line.trim();
          if (!cleanedLine.startsWith("data: ")) continue;

          const jsonStr = cleanedLine.substring(6);
          try {
            const data = JSON.parse(jsonStr);

            if (data.error) {
              throw new Error(data.error);
            }

            if (data.text) {
              fullText = data.text;
              
              // Incrementally update UI with streamed text chunks
              setSessions((prev) =>
                prev.map((s) =>
                  s.id === currentSessionId
                    ? {
                        ...s,
                        messages: s.messages.map((m) =>
                          m.id === modelMessageId ? { ...m, content: fullText } : m
                        )
                      }
                    : s
                )
              );
            }

            if (data.groundingMetadata) {
              setGroundingMetadataMap((prev) => ({
                ...prev,
                [modelMessageId]: data.groundingMetadata
              }));
            }
          } catch (e: any) {
            console.error("Error parsing stream line:", e);
          }
        }
      }

    } catch (err: any) {
      if (err.name === "AbortError") {
        console.log("Response generation aborted by user.");
      } else {
        console.error("Chat error:", err);
        const errorMessage = err.message || "Ocorreu um erro desconhecido ao processar sua solicitação.";
        
        // Inject error directly into message bubble
        setSessions((prev) =>
          prev.map((s) =>
            s.id === currentSessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === modelMessageId 
                      ? { ...m, content: `⚠️ **Erro ao conectar com Gemini API:**\n\n${errorMessage}` } 
                      : m
                  )
                }
              : s
          )
        );
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;
  const activePersona = PERSONAS.find((p) => p.id === (activeSession?.personaId || "gemini")) || PERSONAS[0];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-900 select-none text-slate-100" id="app-root">
      {/* Mobile Header bar */}
      <div className="lg:hidden absolute top-0 left-0 right-0 h-14 bg-slate-950 border-b border-slate-850 flex items-center justify-between px-4 z-20">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4.5 w-4.5 text-indigo-400" />
          <span className="font-sans font-bold text-white tracking-tight text-sm">AI Chat & Classroom</span>
        </div>
        <div className={`h-2.5 w-2.5 rounded-full ${isApiKeyConfigured ? "bg-indigo-500" : "bg-amber-500"}`} />
      </div>

      {/* Sidebar - responsive behavior */}
      <div className={`
        fixed inset-y-0 left-0 z-30 transform lg:transform-none lg:static transition-transform duration-200 ease-in-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        <ChatSidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={(id) => {
            setActiveSessionId(id);
            setActiveView("chat"); // Auto switch to chat when selecting historical session
            setSidebarOpen(false);
          }}
          onCreateSession={() => {
            handleCreateSession();
            setActiveView("chat");
          }}
          onDeleteSession={handleDeleteSession}
          onUpdateSessionTitle={handleUpdateSessionTitle}
          temperature={activeSession ? activeSession.temperature : globalTemperature}
          onTemperatureChange={handleTemperatureChange}
          searchGrounding={activeSession ? activeSession.searchGrounding : globalSearchGrounding}
          onSearchGroundingChange={handleSearchGroundingChange}
          isApiKeyConfigured={isApiKeyConfigured}
          onClearAllSessions={handleClearAllSessions}
        />
      </div>

      {/* Backdrop overlay for mobile sidebar */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-20 transition-all duration-200"
        />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden pt-14 lg:pt-0">
        {/* Top Navigation Bar to Switch Views */}
        <div className="bg-slate-950 border-b border-slate-850 px-6 py-3 flex items-center justify-between select-none shrink-0 z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveView("chat")}
              className={`px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeView === "chat"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
              }`}
            >
              Conversa IA
            </button>
            <button
              onClick={() => setActiveView("classroom")}
              className={`px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeView === "classroom"
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Google Classroom
            </button>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Integração Escolar</span>
            <div className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
          </div>
        </div>

        {activeView === "chat" ? (
          <ChatWindow
            session={activeSession}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            onSelectPersona={handlePersonaChange}
            activePersona={activePersona}
            onStopStreaming={isLoading ? handleStopStreaming : undefined}
            isApiKeyConfigured={isApiKeyConfigured}
            groundingMetadataMap={groundingMetadataMap}
          />
        ) : (
          <ClassroomDashboard onStartChatSession={handleStartChatSession} />
        )}
      </div>
    </div>
  );
}
