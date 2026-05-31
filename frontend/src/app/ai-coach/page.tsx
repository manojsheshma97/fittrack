"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle, Bot, Brain, ChevronRight, Dumbbell,
  Salad, Send, Sparkles, TrendingUp, User, X, Zap,
} from "lucide-react";
import { api } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const QUICK_ACTIONS = [
  { key: "analyze_week", label: "Analyze My Week", icon: TrendingUp, desc: "Get insights on your last 7 days" },
  { key: "suggest_workout", label: "Suggest Today's Workout", icon: Dumbbell, desc: "AI picks the best workout based on your history" },
  { key: "nutrition_check", label: "Nutrition Check", icon: Salad, desc: "Review your recent macro intake" },
  { key: "recovery_tips", label: "Recovery Tips", icon: Sparkles, desc: "Signs of overtraining & recovery protocol" },
  { key: "progress_review", label: "Progress Review", icon: TrendingUp, desc: "Full overview of your fitness progress" },
];

const PLAN_GOALS = ["muscle gain", "fat loss", "strength", "endurance", "body recomposition", "general fitness"];
const PLAN_LEVELS = ["beginner", "intermediate", "advanced"];

export default function AICoachPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [activePanel, setActivePanel] = useState<"chat" | "plan" | "food">("chat");

  // Plan generator
  const [goal, setGoal] = useState("muscle gain");
  const [level, setLevel] = useState("intermediate");
  const [days, setDays] = useState(4);
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [planText, setPlanText] = useState("");
  const [planLoading, setPlanLoading] = useState(false);

  // Food parser
  const [foodInput, setFoodInput] = useState("");
  const [foodResult, setFoodResult] = useState("");
  const [foodLoading, setFoodLoading] = useState(false);
  const [parsedFood, setParsedFood] = useState<{ food_name: string; calories: number; protein_g: number; carbs_g: number; fat_g: number } | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: ollamaStatus } = useQuery({
    queryKey: ["ai-status"],
    queryFn: api.ai.status,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (content?: string) => {
    const text = content ?? input.trim();
    if (!text || isStreaming) return;
    setInput("");
    const newMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setIsStreaming(true);
    setMessages([...newMessages, { role: "assistant", content: "" }]);

    try {
      await api.ai.chat(
        newMessages.map((m) => ({ role: m.role, content: m.content })),
        (token) =>
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              content: updated[updated.length - 1].content + token,
            };
            return updated;
          })
      );
    } catch {
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1].content =
          "⚠️ Could not connect to Ollama. Make sure it's running (`ollama serve`).";
        return updated;
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const runQuickAction = async (key: string) => {
    setIsStreaming(true);
    const userMsg: Message = { role: "user", content: QUICK_ACTIONS.find((a) => a.key === key)?.label ?? key };
    setMessages((prev) => [
      ...prev,
      userMsg,
      { role: "assistant", content: "" },
    ]);
    try {
      await api.ai.quickAction(key, "", (token) =>
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1].content += token;
          return updated;
        })
      );
    } catch {
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1].content = "⚠️ Ollama not responding.";
        return updated;
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const generatePlan = async () => {
    setPlanLoading(true);
    setPlanText("");
    try {
      await api.ai.workoutPlan(
        { goal, fitness_level: level, available_days: days, focus_areas: focusAreas },
        (token) => setPlanText((p) => p + token)
      );
    } finally {
      setPlanLoading(false);
    }
  };

  const parseFood = async () => {
    if (!foodInput.trim()) return;
    setFoodLoading(true);
    setFoodResult("");
    setParsedFood(null);
    let raw = "";
    try {
      await api.ai.parseFood(foodInput, (token) => {
        raw += token;
        setFoodResult(raw);
      });
      // Try to extract JSON
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        setParsedFood(parsed);
      }
    } catch {
      setFoodResult("⚠️ Could not parse food. Check Ollama is running.");
    } finally {
      setFoodLoading(false);
    }
  };

  return (
    <div className="max-w-5xl space-y-5">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2">
          <Brain size={24} className="text-emerald-400" />
          AI Coach
        </h1>
        <p className="page-subtitle">Powered by Ollama — private, runs fully local</p>
      </div>

      {!ollamaStatus?.available && (
        <div
          className="flex items-start gap-3 rounded-xl px-4 py-3 text-sm"
          style={{ background: "rgba(234,179,8,0.08)", border: "1px solid rgba(234,179,8,0.2)", color: "#fbbf24" }}
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div>
            Ollama is not running. Start it with:{" "}
            <code className="px-1.5 py-0.5 rounded text-xs" style={{ background: "rgba(234,179,8,0.15)" }}>
              ollama serve
            </code>
            {" "}then pull a model:{" "}
            <code className="px-1.5 py-0.5 rounded text-xs" style={{ background: "rgba(234,179,8,0.15)" }}>
              ollama pull llama3.2
            </code>
          </div>
        </div>
      )}

      {/* Panel tabs */}
      <div className="flex gap-1" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "0" }}>
        {(["chat", "plan", "food"] as const).map((panel) => (
          <button
            key={panel}
            onClick={() => setActivePanel(panel)}
            className="px-4 py-2.5 text-sm font-medium capitalize transition-all"
            style={{
              color: activePanel === panel ? "#34d399" : "#64748b",
              borderBottom: activePanel === panel ? "2px solid #10b981" : "2px solid transparent",
              background: "transparent",
              marginBottom: "-1px",
            }}
          >
            {panel === "chat" && "💬"} {panel === "plan" && "📋"} {panel === "food" && "🍽️"}{" "}
            {panel.charAt(0).toUpperCase() + panel.slice(1)} {panel === "plan" && "Generator"}{panel === "food" && "Parser"}
          </button>
        ))}
      </div>

      {/* ── CHAT TAB ───────────────────────────────────────── */}
      {activePanel === "chat" && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Chat area */}
          <div className="lg:col-span-3 flex flex-col" style={{ height: "65vh" }}>
            <div className="card flex-1 overflow-y-auto space-y-4 mb-3" style={{ minHeight: 0 }}>
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center"
                    style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)" }}
                  >
                    <Brain size={28} className="text-emerald-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">Your AI Coach is ready</p>
                    <p className="text-sm text-slate-500 mt-1">Ask anything about fitness, nutrition, or recovery</p>
                  </div>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  {msg.role === "assistant" && (
                    <div
                      className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                      style={{ background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.2)" }}
                    >
                      <Bot size={13} className="text-emerald-400" />
                    </div>
                  )}
                  <div
                    className="max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap"
                    style={
                      msg.role === "user"
                        ? { background: "linear-gradient(135deg,#10b981,#059669)", color: "white" }
                        : { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", color: "#cbd5e1" }
                    }
                  >
                    {msg.content}
                    {i === messages.length - 1 && isStreaming && msg.role === "assistant" && (
                      <span className="inline-block w-1.5 h-4 bg-emerald-400 ml-0.5 cursor-blink" />
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div
                      className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                      style={{ background: "rgba(255,255,255,0.06)" }}
                    >
                      <User size={13} className="text-slate-400" />
                    </div>
                  )}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <div className="flex gap-2">
              <textarea
                ref={textareaRef}
                className="input flex-1 resize-none"
                style={{ minHeight: "56px" }}
                rows={2}
                placeholder="Ask about workouts, nutrition, recovery, form tips..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                disabled={isStreaming}
              />
              <button
                className="btn-primary self-end px-4"
                onClick={() => sendMessage()}
                disabled={isStreaming || !input.trim()}
              >
                <Send size={15} />
              </button>
            </div>
          </div>

          {/* Quick actions */}
          <div className="space-y-3">
            <p className="section-title">Quick Actions</p>
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.key}
                onClick={() => runQuickAction(action.key)}
                disabled={isStreaming}
                className="w-full text-left p-3 rounded-xl transition-all hover:border-emerald-500/30 disabled:opacity-40"
                style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.05)" }}
              >
                <div className="flex items-start gap-2.5">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: "rgba(16,185,129,0.1)" }}
                  >
                    <action.icon size={13} className="text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-200">{action.label}</p>
                    <p className="text-[10px] text-slate-600 mt-0.5">{action.desc}</p>
                  </div>
                </div>
              </button>
            ))}

            {messages.length > 0 && (
              <button
                className="w-full btn-ghost text-xs py-2"
                onClick={() => setMessages([])}
              >
                <X size={11} />
                Clear conversation
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── PLAN GENERATOR TAB ─────────────────────────────── */}
      {activePanel === "plan" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="card space-y-4">
            <p className="section-title">Configure Plan</p>
            <div>
              <label className="label">Fitness Goal</label>
              <select className="input" value={goal} onChange={(e) => setGoal(e.target.value)}>
                {PLAN_GOALS.map((g) => (
                  <option key={g} value={g} className="bg-gray-900 capitalize">{g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Experience Level</label>
              <select className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
                {PLAN_LEVELS.map((l) => (
                  <option key={l} value={l} className="bg-gray-900 capitalize">{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Days per Week</label>
              <div className="flex gap-2">
                {[2, 3, 4, 5, 6].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all"
                    style={
                      days === d
                        ? { background: "rgba(16,185,129,0.2)", color: "#34d399", border: "1px solid rgba(16,185,129,0.3)" }
                        : { background: "rgba(255,255,255,0.03)", color: "#64748b", border: "1px solid rgba(255,255,255,0.06)" }
                    }
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <button
              className="btn-primary w-full"
              onClick={generatePlan}
              disabled={planLoading}
            >
              {planLoading ? (
                <>
                  <span className="w-3 h-3 rounded-full border border-white/40 border-t-white animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  Generate Plan
                </>
              )}
            </button>
          </div>

          <div className="lg:col-span-2 card overflow-y-auto" style={{ maxHeight: "70vh" }}>
            {!planText && !planLoading ? (
              <div className="flex flex-col items-center justify-center h-full py-16 text-slate-600 gap-3">
                <Dumbbell size={32} />
                <p className="text-sm">Configure your plan and click Generate</p>
              </div>
            ) : (
              <div className="prose prose-invert prose-sm max-w-none">
                <pre className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
                  {planText}
                  {planLoading && (
                    <span className="inline-block w-1.5 h-4 bg-emerald-400 ml-0.5 cursor-blink" />
                  )}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── FOOD PARSER TAB ────────────────────────────────── */}
      {activePanel === "food" && (
        <div className="max-w-2xl space-y-5">
          <div className="card">
            <p className="section-title">AI Food Parser</p>
            <p className="text-sm text-slate-500 mb-4">
              Describe what you ate in plain text — the AI will estimate the macros.
            </p>
            <div className="flex gap-2">
              <textarea
                className="input flex-1 resize-none"
                rows={3}
                placeholder='e.g. "200g chicken breast with 150g rice and a side of broccoli" or "a large Starbucks latte and a blueberry muffin"'
                value={foodInput}
                onChange={(e) => setFoodInput(e.target.value)}
              />
            </div>
            <button
              className="btn-primary mt-3"
              onClick={parseFood}
              disabled={foodLoading || !foodInput.trim()}
            >
              {foodLoading ? (
                <>
                  <span className="w-3 h-3 rounded-full border border-white/40 border-t-white animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  Estimate Macros
                </>
              )}
            </button>
          </div>

          {parsedFood && (
            <div className="card card-glow animate-slide-up">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={14} className="text-emerald-400" />
                <p className="font-semibold text-white">{parsedFood.food_name}</p>
              </div>
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: "Calories", value: `${parsedFood.calories}`, unit: "kcal", color: "#f97316" },
                  { label: "Protein", value: `${parsedFood.protein_g}`, unit: "g", color: "#10b981" },
                  { label: "Carbs", value: `${parsedFood.carbs_g}`, unit: "g", color: "#3b82f6" },
                  { label: "Fat", value: `${parsedFood.fat_g}`, unit: "g", color: "#f97316" },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="text-center p-3 rounded-xl"
                    style={{ background: `${m.color}10`, border: `1px solid ${m.color}20` }}
                  >
                    <p className="text-lg font-bold" style={{ color: m.color }}>{m.value}</p>
                    <p className="text-[10px] text-slate-500">{m.unit}</p>
                    <p className="text-[10px] font-medium text-slate-400 mt-0.5">{m.label}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-600 mt-3 text-center">
                These are AI estimates — verify with a nutrition database for accuracy.
              </p>
            </div>
          )}

          {foodResult && !parsedFood && (
            <div className="card">
              <p className="text-sm text-slate-400 whitespace-pre-wrap">{foodResult}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
