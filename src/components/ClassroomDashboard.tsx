import React, { useState, useEffect } from "react";
import { 
  googleSignIn, 
  logout, 
  initAuth, 
  getAccessToken 
} from "../lib/firebase";
import { 
  ClassroomCourse, 
  ClassroomCourseWork, 
  ClassroomAnnouncement 
} from "../types";
import { 
  BookOpen, 
  GraduationCap, 
  LogOut, 
  Plus, 
  Loader2, 
  Sparkles, 
  ArrowRight, 
  ExternalLink, 
  Calendar, 
  FileText, 
  Megaphone, 
  Send, 
  CheckCircle2, 
  X, 
  RefreshCw, 
  ClipboardList 
} from "lucide-react";

interface ClassroomDashboardProps {
  onStartChatSession: (title: string, initialMessage: string, personaId: string) => void;
}

export default function ClassroomDashboard({ onStartChatSession }: ClassroomDashboardProps) {
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [courses, setCourses] = useState<ClassroomCourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<ClassroomCourse | null>(null);
  
  // Tab for Selected Course Details
  const [activeTab, setActiveTab] = useState<"coursework" | "announcements">("coursework");
  const [coursework, setCoursework] = useState<ClassroomCourseWork[]>([]);
  const [announcements, setAnnouncements] = useState<ClassroomAnnouncement[]>([]);
  
  // AI Drafting Modal States
  const [isDrafting, setIsDrafting] = useState<boolean>(false);
  const [draftType, setDraftType] = useState<"announcement" | "coursework">("announcement");
  const [draftPrompt, setDraftPrompt] = useState<string>("");
  const [draftResult, setDraftResult] = useState<{ title?: string; body: string }>({ body: "" });
  const [loadingDraft, setLoadingDraft] = useState<boolean>(false);
  
  // Custom draft edit fields
  const [editedTitle, setEditedTitle] = useState<string>("");
  const [editedBody, setEditedBody] = useState<string>("");
  const [editedPoints, setEditedPoints] = useState<number>(100);

  // Confirmation Dialogue before posting to Classroom
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [publishSuccess, setPublishSuccess] = useState<boolean>(false);

  // Load user & token state on mount
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, currentToken) => {
        setUser(currentUser);
        setToken(currentToken);
        setLoading(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch Courses once token is acquired
  useEffect(() => {
    if (token) {
      fetchCourses();
    } else {
      setCourses([]);
      setSelectedCourse(null);
    }
  }, [token]);

  // Fetch Course details when Selected Course or Tab changes
  useEffect(() => {
    if (token && selectedCourse) {
      if (activeTab === "coursework") {
        fetchCourseWork(selectedCourse.id);
      } else {
        fetchAnnouncements(selectedCourse.id);
      }
    }
  }, [token, selectedCourse, activeTab]);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
      }
    } catch (error) {
      console.error("Erro ao conectar Google Classroom:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logout();
      setUser(null);
      setToken(null);
      setCourses([]);
      setSelectedCourse(null);
    } catch (error) {
      console.error("Erro ao desconectar:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCourses = async () => {
    setLoadingData(true);
    try {
      const res = await fetch("https://classroom.googleapis.com/v1/courses", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        // filter active or provisioned courses
        const activeCourses = (data.courses || []).filter(
          (c: any) => c.courseState === "ACTIVE" || c.courseState === "PROVISIONED"
        );
        setCourses(activeCourses);
        if (activeCourses.length > 0) {
          setSelectedCourse(activeCourses[0]);
        }
      } else {
        console.error("Falha ao buscar cursos:", await res.text());
      }
    } catch (error) {
      console.error("Erro na requisição de cursos:", error);
    } finally {
      setLoadingData(false);
    }
  };

  const fetchCourseWork = async (courseId: string) => {
    setLoadingData(true);
    try {
      const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/courseWork`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCoursework(data.courseWork || []);
      } else {
        setCoursework([]);
      }
    } catch (error) {
      console.error("Erro na requisição de atividades:", error);
      setCoursework([]);
    } finally {
      setLoadingData(false);
    }
  };

  const fetchAnnouncements = async (courseId: string) => {
    setLoadingData(true);
    try {
      const res = await fetch(`https://classroom.googleapis.com/v1/courses/${courseId}/announcements`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.announcements || []);
      } else {
        setAnnouncements([]);
      }
    } catch (error) {
      console.error("Erro na requisição de avisos:", error);
      setAnnouncements([]);
    } finally {
      setLoadingData(false);
    }
  };

  // Launch chat discussion about a specific coursework assignment
  const handleDiscussCourseWork = (work: ClassroomCourseWork) => {
    const courseName = selectedCourse?.name || "Classe";
    const title = `Estudo: ${work.title}`;
    const initialPrompt = `Olá! Gostaria de ajuda para estudar a atividade "${work.title}" da disciplina "${courseName}".
    
Descrição da atividade:
"${work.description || "Sem descrição disponível."}"

Pode me explicar os conceitos principais envolvidos nesta atividade e me dar dicas de como resolvê-la de forma excelente?`;
    
    // Switch to Chat tab & start session
    onStartChatSession(title, initialPrompt, "classroom");
  };

  // Generate Draft using server Gemini API
  const handleGenerateDraft = async () => {
    if (!draftPrompt.trim() || !selectedCourse) return;
    setLoadingDraft(true);
    try {
      const systemInstruction = draftType === "announcement" 
        ? "Você é um professor redigindo um aviso oficial para seus alunos no mural do Google Classroom. Redija de maneira clara, organizada, profissional e empática. Retorne apenas o aviso formatado de forma limpa em português."
        : "Você é um professor criando uma atividade (assignment) completa para o Google Classroom. Retorne um JSON com a seguinte estrutura: {\"title\": \"Título da Atividade\", \"body\": \"Instruções passo-a-passo detalhadas para os alunos\"}. Forneça instruções didáticas e completas em português.";

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", content: `Crie um rascunho de ${draftType === "announcement" ? "aviso para o mural" : "atividade acadêmica com título e instruções"} sobre o seguinte tema: "${draftPrompt}" para a disciplina de "${selectedCourse.name}".` }],
          systemInstruction,
          temperature: 0.7
        })
      });

      if (res.ok) {
        // Handle stream-like SSE or extract JSON
        const text = await res.text();
        
        // Extract the final message body from the data event stream
        const lines = text.split("\n");
        let completeText = "";
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const parsed = JSON.parse(line.slice(6));
              if (parsed.text) {
                completeText += parsed.text;
              }
            } catch (e) {
              // ignore
            }
          }
        }

        if (draftType === "announcement") {
          setDraftResult({ body: completeText.trim() });
          setEditedBody(completeText.trim());
        } else {
          // Attempt to parse JSON from the AI output
          try {
            // Find JSON boundaries
            const startIdx = completeText.indexOf("{");
            const endIdx = completeText.lastIndexOf("}");
            if (startIdx !== -1 && endIdx !== -1) {
              const jsonStr = completeText.slice(startIdx, endIdx + 1);
              const jsonParsed = JSON.parse(jsonStr);
              setDraftResult({ title: jsonParsed.title, body: jsonParsed.body });
              setEditedTitle(jsonParsed.title || "");
              setEditedBody(jsonParsed.body || "");
            } else {
              setDraftResult({ title: `Atividade: ${draftPrompt}`, body: completeText.trim() });
              setEditedTitle(`Atividade: ${draftPrompt}`);
              setEditedBody(completeText.trim());
            }
          } catch (err) {
            setDraftResult({ title: `Atividade: ${draftPrompt}`, body: completeText.trim() });
            setEditedTitle(`Atividade: ${draftPrompt}`);
            setEditedBody(completeText.trim());
          }
        }
      }
    } catch (error) {
      console.error("Erro ao gerar rascunho:", error);
    } finally {
      setLoadingDraft(false);
    }
  };

  // Publishes announcement or coursework to Google Classroom
  const handlePublishToClassroom = async () => {
    if (!selectedCourse || !token) return;
    setPublishing(true);
    try {
      let endpoint = "";
      let payload = {};

      if (draftType === "announcement") {
        endpoint = `https://classroom.googleapis.com/v1/courses/${selectedCourse.id}/announcements`;
        payload = {
          text: editedBody,
          state: "PUBLISHED"
        };
      } else {
        endpoint = `https://classroom.googleapis.com/v1/courses/${selectedCourse.id}/courseWork`;
        payload = {
          title: editedTitle,
          description: editedBody,
          state: "PUBLISHED",
          workType: "ASSIGNMENT",
          maxPoints: editedPoints
        };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setPublishSuccess(true);
        // Refresh local data list
        if (draftType === "announcement") {
          fetchAnnouncements(selectedCourse.id);
        } else {
          fetchCourseWork(selectedCourse.id);
        }
        setTimeout(() => {
          setIsDrafting(false);
          setShowConfirmModal(false);
          setPublishSuccess(false);
          setDraftPrompt("");
          setDraftResult({ body: "" });
        }, 1500);
      } else {
        const errorText = await res.text();
        alert(`Erro ao publicar no Google Classroom: ${errorText}`);
      }
    } catch (error) {
      console.error("Erro de publicação:", error);
      alert("Houve um erro de rede ao tentar publicar no Classroom.");
    } finally {
      setPublishing(false);
    }
  };

  // Loading Screen
  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-900 text-slate-100 p-6 h-full">
        <Loader2 className="h-10 w-10 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-400 font-medium">Verificando conexões do Google Workspace...</p>
      </div>
    );
  }

  // Not Connected Screen
  if (!user || !token) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-950 p-6 h-full text-slate-100 select-none overflow-y-auto">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 p-8 rounded-3xl shadow-2xl text-center space-y-6">
          <div className="inline-flex p-4 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20 shadow-inner">
            <GraduationCap className="h-10 w-10 animate-pulse" />
          </div>
          <div className="space-y-2">
            <h1 className="font-sans font-bold text-2xl text-white tracking-tight">Google Classroom</h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Conecte sua conta do Google Workspace para ver seus cursos, atividades e rascunhar novos comunicados ou roteiros de estudo inteligentes com ajuda de IA.
            </p>
          </div>

          <div className="pt-2">
            {/* Styled "Sign in with Google" Button mimicking GSI material design */}
            <button
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-3 py-3 px-6 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-2xl text-sm font-semibold shadow-lg hover:shadow-indigo-500/20 transition-all duration-150 cursor-pointer group"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="h-5 w-5 bg-white p-0.5 rounded flex-shrink-0">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
              <span>Conectar com Google Workspace</span>
            </button>
          </div>

          <p className="text-[10px] text-slate-500 font-sans">
            Com permissão, este app listará suas turmas e criará comunicados ou atividades com segurança em sua conta Google.
          </p>
        </div>
      </div>
    );
  }

  // Connected Interface
  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full bg-slate-900 text-slate-100 overflow-hidden relative">
      
      {/* Sidebar: Course List */}
      <div className="w-full lg:w-80 bg-slate-950 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col h-1/3 lg:h-full select-none">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-600 rounded-lg text-white">
              <GraduationCap className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="font-sans font-bold text-sm text-white">Suas Turmas</h2>
              <p className="text-[10px] text-slate-500">{courses.length} turmas conectadas</p>
            </div>
          </div>
          <button
            onClick={fetchCourses}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
            title="Sincronizar"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {/* Courses list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {courses.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs px-4">
              {loadingData ? "Carregando..." : "Nenhuma turma ativa encontrada no seu Google Classroom."}
            </div>
          ) : (
            courses.map((course) => {
              const isSelected = selectedCourse?.id === course.id;
              return (
                <button
                  key={course.id}
                  onClick={() => setSelectedCourse(course)}
                  className={`w-full text-left p-3 rounded-xl cursor-pointer transition-all border ${
                    isSelected 
                      ? "bg-slate-800 text-white border-slate-700 shadow-sm"
                      : "text-slate-400 hover:bg-slate-900 border-transparent hover:text-slate-200"
                  }`}
                >
                  <h3 className="font-semibold text-xs sm:text-sm truncate">{course.name}</h3>
                  {course.section && <p className="text-[10px] text-slate-500 truncate mt-0.5">{course.section}</p>}
                  {course.room && <p className="text-[10px] text-slate-600 truncate">Sala: {course.room}</p>}
                </button>
              );
            })
          )}
        </div>

        {/* User Info & Signout */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {user.photoURL ? (
              <img src={user.photoURL} alt={user.displayName} className="h-8 w-8 rounded-full border border-slate-700" referrerPolicy="no-referrer" />
            ) : (
              <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs uppercase">
                {user.displayName?.charAt(0) || user.email?.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-semibold text-xs text-slate-200 truncate">{user.displayName || "Usuário"}</p>
              <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-900 rounded-lg transition-all cursor-pointer"
            title="Sair"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area: Selected Course */}
      <div className="flex-1 flex flex-col h-2/3 lg:h-full bg-slate-900 overflow-hidden">
        {selectedCourse ? (
          <>
            {/* Header: Course Details & AI Actions */}
            <div className="p-5 border-b border-slate-800 bg-slate-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="font-sans font-bold text-lg sm:text-xl text-white leading-tight flex items-center gap-2">
                  {selectedCourse.name}
                  <a href={selectedCourse.alternateLink} target="_blank" rel="noreferrer" referrerPolicy="no-referrer" className="text-slate-500 hover:text-indigo-400 transition-colors">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedCourse.descriptionHeading || selectedCourse.description || "Sem descrição disponível."}
                </p>
              </div>

              {/* Quick Assistant Draft Buttons */}
              <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                <button
                  onClick={() => {
                    setDraftType("announcement");
                    setIsDrafting(true);
                  }}
                  className="flex items-center gap-1.5 py-1.5 px-3 bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 border border-teal-500/20 rounded-xl text-xs font-semibold cursor-pointer transition-all"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Criar Aviso com IA
                </button>
                <button
                  onClick={() => {
                    setDraftType("coursework");
                    setIsDrafting(true);
                  }}
                  className="flex items-center gap-1.5 py-1.5 px-3 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/20 rounded-xl text-xs font-semibold cursor-pointer transition-all"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Criar Atividade com IA
                </button>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="border-b border-slate-800 bg-slate-950 px-5 flex items-center gap-4">
              <button
                onClick={() => setActiveTab("coursework")}
                className={`py-3 text-xs sm:text-sm font-semibold relative transition-colors cursor-pointer ${
                  activeTab === "coursework" ? "text-indigo-400" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Atividades e Trabalhos
                {activeTab === "coursework" && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" />}
              </button>
              <button
                onClick={() => setActiveTab("announcements")}
                className={`py-3 text-xs sm:text-sm font-semibold relative transition-colors cursor-pointer ${
                  activeTab === "announcements" ? "text-indigo-400" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Mural de Avisos
                {activeTab === "announcements" ? <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-500" /> : null}
              </button>
            </div>

            {/* List Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loadingData ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 text-indigo-500 animate-spin mb-2" />
                  <p className="text-slate-500 text-xs">Carregando dados da turma...</p>
                </div>
              ) : activeTab === "coursework" ? (
                // CourseWork List
                coursework.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-sm">
                    Nenhuma atividade publicada nesta turma ainda.
                  </div>
                ) : (
                  coursework.map((work) => (
                    <div 
                      key={work.id} 
                      className="p-5 bg-slate-950/60 hover:bg-slate-950 transition-all border border-slate-800 rounded-2xl flex flex-col md:flex-row md:items-start md:justify-between gap-4"
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-slate-800 text-indigo-400 rounded-lg">
                            <ClipboardList className="h-4 w-4" />
                          </div>
                          <h3 className="font-semibold text-sm sm:text-base text-white truncate">{work.title}</h3>
                        </div>
                        {work.description && (
                          <p className="text-xs text-slate-400 leading-relaxed line-clamp-3 whitespace-pre-line">
                            {work.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 font-medium">
                          {work.dueDate && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Entrega: {work.dueDate.day}/{work.dueDate.month}/{work.dueDate.year}
                            </span>
                          )}
                          {work.maxPoints !== undefined && (
                            <span>Pontuação Máxima: {work.maxPoints} pts</span>
                          )}
                          <span className="capitalize">Status: {work.state.toLowerCase()}</span>
                        </div>
                      </div>

                      {/* Item Actions */}
                      <div className="flex items-center gap-2 self-end md:self-center">
                        <button
                          onClick={() => handleDiscussCourseWork(work)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer"
                        >
                          <Sparkles className="h-3 w-3 animate-pulse" />
                          Explicar com IA
                        </button>
                        <a
                          href={work.alternateLink}
                          target="_blank"
                          rel="noreferrer"
                          referrerPolicy="no-referrer"
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all"
                          title="Abrir no Google Classroom"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  ))
                )
              ) : (
                // Announcements List
                announcements.length === 0 ? (
                  <div className="text-center py-12 text-slate-500 text-sm">
                    Nenhum aviso no mural desta turma ainda.
                  </div>
                ) : (
                  announcements.map((ann) => (
                    <div 
                      key={ann.id} 
                      className="p-5 bg-slate-950/60 hover:bg-slate-950 transition-all border border-slate-800 rounded-2xl flex flex-col md:flex-row md:items-start md:justify-between gap-4"
                    >
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-slate-800 text-teal-400 rounded-lg">
                            <Megaphone className="h-4 w-4" />
                          </div>
                          <span className="text-xs text-slate-500">Postado em {new Date(ann.creationTime).toLocaleDateString()}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                          {ann.text}
                        </p>
                      </div>

                      <div className="self-end md:self-center">
                        <a
                          href={ann.alternateLink}
                          target="_blank"
                          rel="noreferrer"
                          referrerPolicy="no-referrer"
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-all flex items-center gap-1 text-xs"
                        >
                          <span>Mural</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))
                )
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500">
            <BookOpen className="h-12 w-12 mb-3 text-slate-600" />
            <p>Selecione uma turma para ver suas atividades e avisos.</p>
          </div>
        )}
      </div>

      {/* AI Drafting Drawer / Overlay */}
      {isDrafting && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex justify-end z-30 select-none animate-fade-in">
          <div className="w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl relative">
            
            {/* Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950">
              <div className="flex items-center gap-2">
                <Sparkles className={`h-5 w-5 ${draftType === "announcement" ? "text-teal-400" : "text-indigo-400"}`} />
                <div>
                  <h2 className="font-sans font-bold text-white text-base">
                    Rascunhar {draftType === "announcement" ? "Aviso" : "Atividade"} com IA
                  </h2>
                  <p className="text-[10px] text-slate-500">Para a turma: {selectedCourse?.name}</p>
                </div>
              </div>
              <button
                onClick={() => setIsDrafting(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              
              {/* Prompt Input Form */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  O que você quer ensinar ou comunicar?
                </label>
                <textarea
                  value={draftPrompt}
                  onChange={(e) => setDraftPrompt(e.target.value)}
                  placeholder={
                    draftType === "announcement"
                      ? "Ex: Um aviso lembrando do teste de Física de amanhã, tópicos de mecânica clássica e trazer calculadora..."
                      : "Ex: Uma atividade prática sobre ligações químicas, contendo um experimento com água e sal, e 3 questões reflexivas no final..."
                  }
                  className="w-full h-24 bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 placeholder-slate-500 text-sm focus:border-indigo-500 outline-none resize-none leading-relaxed"
                />
                <button
                  onClick={handleGenerateDraft}
                  disabled={loadingDraft || !draftPrompt.trim()}
                  className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    draftPrompt.trim() && !loadingDraft
                      ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/10"
                      : "bg-slate-850 text-slate-500 cursor-not-allowed border border-slate-800"
                  }`}
                >
                  {loadingDraft ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Rascunhando ideias...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 animate-pulse" />
                      Gerar Rascunho de Aula
                    </>
                  )}
                </button>
              </div>

              {/* Edited Draft Result Block */}
              {(draftResult.body || draftResult.title) && (
                <div className="space-y-4 pt-4 border-t border-slate-800">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Rascunho Gerado (Você pode editar!)</span>
                  </div>

                  {draftType === "coursework" && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] text-slate-500 font-medium">Título da Atividade</label>
                      <input
                        type="text"
                        value={editedTitle}
                        onChange={(e) => setEditedTitle(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-sm focus:border-indigo-500 outline-none font-semibold"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-[11px] text-slate-500 font-medium">Corpo do Texto / Instruções</label>
                    <textarea
                      value={editedBody}
                      onChange={(e) => setEditedBody(e.target.value)}
                      className="w-full h-56 bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 text-sm focus:border-indigo-500 outline-none resize-y leading-relaxed font-sans"
                    />
                  </div>

                  {draftType === "coursework" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[11px] text-slate-500 font-medium">Pontos Máximos</label>
                        <input
                          type="number"
                          value={editedPoints}
                          onChange={(e) => setEditedPoints(parseInt(e.target.value) || 100)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 text-sm focus:border-indigo-500 outline-none font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] text-slate-500 font-medium">Tipo</label>
                        <div className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-400 text-sm select-none">
                          Trabalho / Tarefa
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Submit / Action Button */}
                  <div className="pt-2">
                    <button
                      onClick={() => setShowConfirmModal(true)}
                      className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white rounded-xl text-sm font-semibold shadow-lg hover:shadow-teal-500/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="h-4 w-4" />
                      Publicar Diretamente no Google Classroom
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center z-40 p-4 select-none animate-fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-center space-y-5">
            <div className="mx-auto h-12 w-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20">
              <Megaphone className="h-6 w-6 animate-bounce" />
            </div>

            <div className="space-y-2">
              <h3 className="font-sans font-bold text-lg text-white">Publicar no Google Classroom?</h3>
              <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                Você tem certeza de que deseja publicar esta {draftType === "announcement" ? "mensagen de aviso" : "atividade de trabalho"} de forma pública na turma <b>{selectedCourse?.name}</b>? Seus alunos serão notificados imediatamente.
              </p>
            </div>

            {/* Displaying preview title */}
            <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl text-left text-xs max-h-32 overflow-y-auto">
              <p className="font-bold text-indigo-400">{draftType === "announcement" ? "Mural de Avisos" : editedTitle}</p>
              <p className="text-slate-300 mt-1 line-clamp-3 leading-relaxed whitespace-pre-line">{editedBody}</p>
            </div>

            {publishSuccess ? (
              <div className="flex items-center justify-center gap-2 text-teal-400 font-semibold text-sm py-2">
                <CheckCircle2 className="h-5 w-5 animate-pulse" />
                Publicado com Sucesso!
              </div>
            ) : (
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  disabled={publishing}
                  className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handlePublishToClassroom}
                  disabled={publishing}
                  className="flex-1 py-2.5 px-4 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  {publishing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Publicando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Sim, Publicar
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
