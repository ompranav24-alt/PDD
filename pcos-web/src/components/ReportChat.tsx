import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Sparkles } from "lucide-react";
import { postChatMessage } from "@/services/api";
import type { Report } from "@/lib/mockData";

type Msg = { role: "user" | "assistant"; content: string };

export function ReportChat({ report }: { report: Report }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: `Hi ${report.patient.name} — I'm PCOSense AI. Ask me anything about your report: what a result means, next steps, foods, or how to talk to your doctor. 💜` },
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      // Call pcos-backend API
      const res = await postChatMessage(text, messages, report);
      setMessages([...next, res]);
    } catch (err) {
      console.error(err);
      setMessages([...next, { role: "assistant", content: "I encountered a connectivity issue. Please ensure the backend server is active and try again." }]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    "Explain my LH:FSH ratio",
    "What foods help most?",
    "Should I start Inositol?",
    "How do I talk to my doctor?",
  ];

  return (
    <>
      {/* Floating bubble */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 300, damping: 20 }}
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-card hover:scale-105 active:scale-95 transition cursor-pointer"
        aria-label="Ask PCOSense AI"
      >
        <MessageCircle className="h-6 w-6" />
        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent">
          <Sparkles className="h-2.5 w-2.5 text-accent-foreground animate-pulse" />
        </span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-45 bg-background/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
              className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-[520px] flex-col rounded-t-3xl bg-card border border-glass-border shadow-card"
              style={{ height: "80vh" }}
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">PCOSense AI</p>
                  <h3 className="font-display text-xl font-medium">Report Consultant</h3>
                </div>
                <button onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-muted cursor-pointer transition text-muted-foreground hover:text-foreground" aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-background/10">
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs md:text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                      m.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-md"
                        : "bg-glass border border-glass-border text-foreground rounded-bl-md"
                    }`}>
                      {m.content}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md bg-glass border border-glass-border px-4 py-3 shadow-sm">
                      <div className="flex gap-1.5">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "0ms" }} />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "150ms" }} />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {messages.length <= 1 && (
                <div className="flex flex-wrap gap-2 px-4 py-3 bg-background/20 border-t border-border/10">
                  {suggestions.map(s => (
                    <button
                      key={s}
                      onClick={() => setInput(s)}
                      className="rounded-pill border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer hover:border-muted-foreground/60 transition"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 border-t border-border/25 p-3 pb-6 bg-glass/10">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") send(); }}
                  placeholder="Ask about your specific results…"
                  className="flex-1 rounded-pill bg-glass px-4 py-3 text-xs md:text-sm border border-glass-border outline-none focus:border-primary/60 focus:bg-background/40 transition"
                  disabled={loading}
                />
                <button
                  onClick={send}
                  disabled={loading || !input.trim()}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40 cursor-pointer shadow hover:scale-105 active:scale-95 transition"
                  aria-label="Send"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
