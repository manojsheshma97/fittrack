"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, Trash2, X, Target, Flame, Brain, Sparkles } from "lucide-react";
import { useForm } from "react-hook-form";
import { api } from "@/lib/api";
import type { NutritionLogCreate } from "@/lib/types";

const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"];
const MEAL_COLORS: Record<string, { color: string; bg: string }> = {
  breakfast: { color: "#fbbf24", bg: "rgba(251,191,36,0.08)" },
  lunch:     { color: "#34d399", bg: "rgba(52,211,153,0.08)" },
  dinner:    { color: "#60a5fa", bg: "rgba(96,165,250,0.08)" },
  snack:     { color: "#fb923c", bg: "rgba(251,146,60,0.08)" },
};
const MEAL_EMOJI: Record<string, string> = { breakfast: "🌅", lunch: "☀️", dinner: "🌙", snack: "🍎" };

// Default macro goals
const MACRO_GOALS = { calories: 2500, protein: 180, carbs: 280, fat: 80 };

export default function NutritionPage() {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [showForm, setShowForm] = useState(false);
  const [defaultMealType, setDefaultMealType] = useState("breakfast");
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const qc = useQueryClient();

  const { data: summary, isLoading } = useQuery({
    queryKey: ["nutrition", selectedDate],
    queryFn: () => api.nutrition.summary(selectedDate),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.nutrition.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["nutrition", selectedDate] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const analyzeDay = async () => {
    setAnalyzingId("day");
    setAiAnalysis("");
    try {
      await api.ai.quickAction(
        "nutrition_check",
        "",
        (token) => setAiAnalysis((p) => p + token)
      );
    } finally {
      setAnalyzingId(null);
    }
  };

  const grouped = MEAL_TYPES.reduce((acc, type) => {
    acc[type] = (summary?.entries ?? []).filter((e) => e.meal_type === type);
    return acc;
  }, {} as Record<string, NonNullable<typeof summary>["entries"]>);

  const calories = summary?.total_calories ?? 0;
  const protein = summary?.total_protein_g ?? 0;
  const carbs = summary?.total_carbs_g ?? 0;
  const fat = summary?.total_fat_g ?? 0;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Nutrition</h1>
          <p className="page-subtitle">Track meals and macros</p>
        </div>
        <button className="btn-primary" onClick={() => { setShowForm(true); }}>
          <Plus size={15} />
          Add Food
        </button>
      </div>

      {/* Date selector */}
      <div className="flex items-center gap-3">
        <label className="label mb-0">Date</label>
        <input
          type="date"
          className="input w-auto"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
        <button
          className="btn-ghost text-xs"
          onClick={() => setSelectedDate(format(new Date(), "yyyy-MM-dd"))}
        >
          Today
        </button>
      </div>

      {showForm && (
        <NutritionForm
          defaultDate={selectedDate}
          defaultMealType={defaultMealType}
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            qc.invalidateQueries({ queryKey: ["nutrition", selectedDate] });
            qc.invalidateQueries({ queryKey: ["dashboard"] });
          }}
        />
      )}

      {/* Macro progress cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MacroCard
          label="Calories"
          value={calories}
          goal={MACRO_GOALS.calories}
          unit="kcal"
          color="#f97316"
          noProgress={false}
        />
        <MacroCard label="Protein" value={protein} goal={MACRO_GOALS.protein} unit="g" color="#10b981" />
        <MacroCard label="Carbs" value={carbs} goal={MACRO_GOALS.carbs} unit="g" color="#3b82f6" />
        <MacroCard label="Fat" value={fat} goal={MACRO_GOALS.fat} unit="g" color="#f97316" />
      </div>

      {/* AI Analysis button + result */}
      <div className="flex items-center gap-3">
        <button
          className="btn-outline text-xs flex items-center gap-1.5"
          onClick={analyzeDay}
          disabled={analyzingId === "day" || (summary?.entries ?? []).length === 0}
        >
          {analyzingId === "day" ? (
            <span className="w-3 h-3 rounded-full border border-white/40 border-t-emerald-400 animate-spin" />
          ) : (
            <Brain size={12} className="text-emerald-400" />
          )}
          AI Nutrition Analysis
        </button>
        {summary && summary.entries.length === 0 && (
          <span className="text-xs text-slate-600">Log some food first</span>
        )}
      </div>

      {aiAnalysis && (
        <div className="card card-inset animate-slide-up">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={12} className="text-emerald-400" />
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">AI Analysis</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap">
            {aiAnalysis}
            {analyzingId === "day" && (
              <span className="inline-block w-1.5 h-3 bg-emerald-400 ml-0.5 cursor-blink" />
            )}
          </p>
        </div>
      )}

      {/* Meal sections */}
      {isLoading ? (
        <p className="text-slate-600 text-sm">Loading...</p>
      ) : (
        <div className="space-y-4">
          {MEAL_TYPES.map((type) => {
            const entries = grouped[type] ?? [];
            const mc = MEAL_COLORS[type];
            const mealCals = entries.reduce((s, e) => s + (e.calories ?? 0), 0);

            return (
              <div
                key={type}
                className="card"
                style={{ borderColor: entries.length ? `${mc.color}20` : undefined }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{MEAL_EMOJI[type]}</span>
                    <h3 className="font-semibold capitalize text-sm" style={{ color: mc.color }}>
                      {type}
                    </h3>
                    {entries.length > 0 && (
                      <span className="badge text-[10px]" style={{ background: mc.bg, color: mc.color }}>
                        {entries.length} item{entries.length > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {mealCals > 0 && (
                      <span className="text-xs font-semibold text-slate-400">
                        {mealCals.toFixed(0)} kcal
                      </span>
                    )}
                    <button
                      className="btn-ghost text-xs py-1 px-2"
                      onClick={() => {
                        setDefaultMealType(type);
                        setShowForm(true);
                      }}
                    >
                      <Plus size={11} />
                      Add
                    </button>
                  </div>
                </div>

                {entries.length === 0 ? (
                  <p className="text-xs text-slate-700 py-1">Nothing logged</p>
                ) : (
                  <div className="space-y-1">
                    {entries.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between py-2 border-b last:border-0"
                        style={{ borderColor: "rgba(255,255,255,0.04)" }}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-slate-200 truncate">{entry.food_name}</p>
                          <p className="text-[10px] text-slate-600 mt-0.5">
                            {[
                              entry.protein_g && `P: ${entry.protein_g}g`,
                              entry.carbs_g && `C: ${entry.carbs_g}g`,
                              entry.fat_g && `F: ${entry.fat_g}g`,
                            ].filter(Boolean).join("  ·  ")}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {entry.calories != null && (
                            <span className="text-sm font-medium text-slate-400">
                              {entry.calories.toFixed(0)} kcal
                            </span>
                          )}
                          <button
                            className="btn-ghost p-1 text-slate-700 hover:text-red-400"
                            onClick={() => deleteMutation.mutate(entry.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MacroCard({
  label, value, goal, unit, color,
}: {
  label: string; value: number; goal: number; unit: string; color: string; noProgress?: boolean;
}) {
  const pct = Math.min((value / goal) * 100, 100);
  const over = value > goal;
  return (
    <div className="card" style={{ borderColor: over ? `${color}30` : undefined }}>
      <div className="flex items-center gap-1.5 mb-2">
        <Target size={11} style={{ color }} />
        <span className="stat-label">{label}</span>
      </div>
      <p className="text-xl font-bold text-white">
        {value.toFixed(0)}
        <span className="text-xs text-slate-600 font-normal ml-1">{unit}</span>
      </p>
      <p className="text-[10px] text-slate-600 mb-2">
        / {goal}{unit} goal
      </p>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{
            width: `${pct}%`,
            background: over ? "#ef4444" : color,
          }}
        />
      </div>
    </div>
  );
}

function NutritionForm({
  defaultDate,
  defaultMealType,
  onClose,
  onSaved,
}: {
  defaultDate: string;
  defaultMealType: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<NutritionLogCreate>({
    defaultValues: { date: defaultDate, meal_type: defaultMealType, quantity: 1 },
  });

  const onSubmit = async (data: NutritionLogCreate) => {
    await api.nutrition.create(data);
    onSaved();
  };

  return (
    <div className="card card-glow space-y-4 animate-slide-up">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-white">Add Food</h2>
        <button onClick={onClose} className="btn-ghost p-1.5"><X size={16} /></button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Food Name</label>
            <input className="input" placeholder="Chicken breast, Oats..." {...register("food_name", { required: true })} />
          </div>
          <div>
            <label className="label">Meal Type</label>
            <select className="input" {...register("meal_type")}>
              {MEAL_TYPES.map((t) => (
                <option key={t} value={t} className="bg-gray-900 capitalize">{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" {...register("date")} />
          </div>
          <div>
            <label className="label">Calories (kcal)</label>
            <input type="number" className="input" placeholder="350" {...register("calories", { valueAsNumber: true })} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Protein (g)</label>
            <input type="number" step="0.1" className="input" placeholder="30" {...register("protein_g", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="label">Carbs (g)</label>
            <input type="number" step="0.1" className="input" placeholder="45" {...register("carbs_g", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="label">Fat (g)</label>
            <input type="number" step="0.1" className="input" placeholder="12" {...register("fat_g", { valueAsNumber: true })} />
          </div>
        </div>

        <div className="flex gap-2 justify-end">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? (
              <><span className="w-3 h-3 rounded-full border border-white/40 border-t-white animate-spin" />Saving...</>
            ) : (
              <><Plus size={14} />Add Food</>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
