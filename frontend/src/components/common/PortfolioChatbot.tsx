import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bot, Loader2, MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { apiRequest } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatApiResponse {
  reply: string;
  mode: "gemini" | "assistant";
  suggestions: string[];
}

const INITIAL_SUGGESTIONS = [
  "Tell me about Muthupandi's projects",
  "What is his tech stack & skills?",
  "Any internships or experience?",
  "How can I contact or download resume?",
];

export const PortfolioChatbot: React.FC = () => {
  const { bundle } = useSettings();
  const reduce = useReducedMotion();
  const ownerName = bundle?.profile?.full_name || "Muthupandi C";

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [modeLabel, setModeLabel] = useState<"gemini" | "assistant" | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_SUGGESTIONS);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hi! I'm ${ownerName}'s Personal AI Assistant. Ask me about projects, skills, internships, education, or how to get in touch!`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };

    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const res = await apiRequest<ChatApiResponse>("/api/v1/public/chat", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          history: historyPayload,
        }),
      });
      setModeLabel(res.mode);
      if (res.suggestions && res.suggestions.length > 0) {
        setSuggestions(res.suggestions);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
        },
      ]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to reach assistant right now. Please try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content: msg,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: `Hi! I'm ${ownerName}'s Personal AI Assistant. Ask me about projects, skills, internships, education, or how to get in touch!`,
      },
    ]);
    setSuggestions(INITIAL_SUGGESTIONS);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label="Personal AI Chatbot"
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="w-[calc(100vw-2.5rem)] sm:w-96 h-[32rem] max-h-[75vh] glass-panel rounded-2xl shadow-2xl border border-slate-200/80 dark:border-slate-700/70 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-white/60 dark:bg-slate-900/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl accent-gradient-bg flex items-center justify-center text-white shrink-0 shadow-glow">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm truncate flex items-center gap-1.5">
                    {ownerName.split(" ")[0]} AI
                    <Sparkles className="w-3.5 h-3.5 text-electric-400 shrink-0" />
                  </p>
                  <p className="text-[11px] font-mono text-emerald-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {modeLabel === "gemini" ? "Gemini AI • Live Portfolio" : "Portfolio Assistant"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Close chat"
                  aria-label="Close chat"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      m.role === "user"
                        ? "accent-gradient-bg text-white rounded-br-sm shadow-sm"
                        : "bg-slate-100 dark:bg-slate-800/85 text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700/60 rounded-bl-sm"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl rounded-bl-sm bg-slate-100 dark:bg-slate-800/85 text-xs text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700/60">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-electric-400" />
                    Thinking...
                  </div>
                </div>
              )}

              {!loading && messages.length <= 2 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {suggestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="text-left text-[11px] px-2.5 py-1.5 rounded-xl border border-electric-500/30 bg-electric-500/10 text-electric-600 dark:text-electric-300 hover:bg-electric-500/20 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="p-3 border-t border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/70 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything — projects, coding, general questions..."
                maxLength={1000}
                className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="p-2.5 rounded-xl accent-gradient-bg text-white shadow-glow disabled:opacity-50 hover:opacity-95 transition-opacity"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        whileHover={reduce ? undefined : { scale: 1.05 }}
        whileTap={reduce ? undefined : { scale: 0.96 }}
        aria-label={open ? "Close AI Assistant" : "Open AI Assistant"}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full accent-gradient-bg text-white font-semibold text-sm shadow-glow hover:opacity-95 transition-opacity"
      >
        {open ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
        <span className="hidden sm:inline">{open ? "Close" : "Ask AI"}</span>
      </motion.button>
    </div>
  );
};
