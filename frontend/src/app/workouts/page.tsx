"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  ChevronDown, ChevronRight, Dumbbell, Flame, Plus, Trash2,
  Trophy, X, Zap, CheckCircle2, Brain
} from "lucide-react";
import { useForm } from "react-hook-form";
import { api } from "@/lib/api";
import type { ExerciseItem, WorkoutCreate } from "@/lib/types";
import ExercisePicker from "@/components/ExercisePicker";

const BODY_PART_COLORS: Record<string, string> = {
  chest: "#f97316", back: "#3b82f6", shoulders: "#8b5cf6",
  biceps: "#10b981", triceps: "#14b8a6", quads: "#eab308",
  hamstrings: "#f59e0b", glutes: "#ec4899", core: "#ef4444",
  calves: "#a78bfa", cardio: "#06b6d4",
};

const TEMPLATES = [
  { name: "Push Day A", exercises: [
    { id: "barbell-bench-press", sets: 4, reps: 8 },
    { id: "incline-dumbbell-press", sets: 3, reps: 10 },
    { id: "cable-crossover", sets: 3, reps: 15 },
    { id: "barbell-ohp", sets: 3, reps: 8 },
    { id: "lateral-raise", sets: 4, reps: 15 },
    { id: "tricep-pushdown", sets: 3, reps: 12 },
  ]},
  { name: "Pull Day A", exercises: [
    { id: "deadlift", sets: 4, reps: 5 },
    { id: "barbell-row", sets: 4, reps: 8 },
    { id: "pull-up", sets: 3, reps: 8 },
    { id: "seated-cable-row", sets: 3, reps: 12 },
    { id: "face-pull", sets: 3, reps: 15 },
    { id: "barbell-curl", sets: 3, reps: 10 },
  ]},
  { name: "Leg Day", exercises: [
    { id: "barbell-squat", sets: 4, reps: 6 },
    { id: "romanian-deadlift", sets: 3, reps: 10 },
    { id: "leg-press", sets: 4, reps: 12 },
    { id: "leg-curl", sets: 3, reps: 12 },
    { id: "leg-extension", sets: 3, reps: 15 },
    { id: "standing-calf-raise", sets: 4, reps: 20 },
  ]},
  { name: "Upper Body", exercises: [
    { id: "barbell-bench-press", sets: 4, reps: 8 },
    { id: "barbell-row", sets: 4, reps: 8 },
    { id: "db-shoulder-press", sets: 3, reps: 10 },
    { id: "lat-pulldown", sets: 3, reps: 12 },
    { id: "barbell-curl", sets: 3, reps: 12 },
    { id: "skull-crusher", sets: 3, reps: 12 },
  ]},
];

interface ExRow extends Omit<ExerciseItem, "id"> {
  _key: string;
  exercise_id: string;
  sets: number;
  reps: number | undefined;
  weight_kg: number | undefined;
  duration_seconds: number | undefined;
}

export default function WorkoutsPage() {
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [analysisText, setAnalysisText] = useState<Record<number, string>>({});
  const qc = useQueryClient();

  const { data: workouts = [], isLoading } = useQuery({
    queryKey: ["workouts"],
    queryFn: () => api.workouts.list(),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.workouts.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workouts"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const analyzeWorkout = async (id: number) => {
    setAnalyzingId(id);
    setAnalysisText((prev) => ({ ...prev, [id]: "" }));
    try {
      await api.ai.analyzeWorkout(id, (token) => {
        setAnalysisText((prev) => ({ ...prev, [id]: (prev[id] ?? "") + token }));
      });
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="page-header flex items-start justify-between">
        <div>
          <h1 className="page-title">Workouts</h1>
          <p className="page-subtitle">{workouts.length} sessions logged</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={15} />
          Log Workout
        </button>
      </div>

      {showForm && (
        <WorkoutForm
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            qc.invalidateQueries({ queryKey: ["workouts"] });
            qc.invalidateQueries({ queryKey: ["dashboard"] });
          }}
        />
      )}

      {isLoading ? (
        <p className="text-slate-600 text-sm">Loading...</p>
      ) : workouts.length === 0 ? (
        <div className="card text-center py-16">
          <Dumbbell size={32} className="mx-auto mb-3 text-slate-700" />
          <p className="text-slate-500">No workouts yet. Log your first session!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {workouts.map((w) => {
            const volume = w.exercises.reduce(
              (sum, e) => sum + (e.sets ?? 0) * (e.reps ?? 0) * (e.weight_kg ?? 0),
              0
            );
            const muscleGroups = [...new Set(
              w.exercises.map((e) => {
                // derive body part from exercise name heuristic
                return null;
              }).filter(Boolean)
            )];
            const isExpanded = expandedId === w.id;

            return (
              <div key={w.id} className="card hover:border-white/10 transition-all">
                <div className="flex items-center gap-3">
                  <button
                    className="flex items-center gap-3 flex-1 text-left min-w-0"
                    onClick={() => setExpandedId(isExpanded ? null : w.id)}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.15)" }}
                    >
                      <Dumbbell size={16} className="text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-white text-sm truncate">{w.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-slate-500">
                          {format(new Date(w.date), "MMM d, yyyy")}
                        </span>
                        {w.duration_minutes && (
                          <span className="text-xs text-slate-600">· {w.duration_minutes}m</span>
                        )}
                        <span className="text-xs text-slate-600">
                          · {w.exercises.length} exercises
                        </span>
                        {volume > 0 && (
                          <span className="badge-green text-[10px] hidden sm:inline-flex">
                            <Flame size={9} />
                            {(volume / 1000).toFixed(1)}t vol
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="ml-auto shrink-0">
                      {isExpanded ? (
                        <ChevronDown size={15} className="text-slate-600" />
                      ) : (
                        <ChevronRight size={15} className="text-slate-600" />
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      className="btn-ghost p-1.5 text-slate-500 hover:text-emerald-400"
                      title="AI Analysis"
                      onClick={() => {
                        setExpandedId(w.id);
                        analyzeWorkout(w.id);
                      }}
                    >
                      <Brain size={14} />
                    </button>
                    <button
                      className="btn-ghost p-1.5 text-slate-600 hover:text-red-400"
                      onClick={() => deleteMutation.mutate(w.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 animate-slide-up">
                    {w.exercises.length > 0 && (
                      <div className="card-inset overflow-hidden">
                        <div className="grid grid-cols-[1fr_60px_60px_80px] gap-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider mb-2 px-1">
                          <span>Exercise</span>
                          <span className="text-center">Sets</span>
                          <span className="text-center">Reps</span>
                          <span className="text-center">Weight</span>
                        </div>
                        {w.exercises.map((ex, i) => (
                          <div
                            key={ex.id}
                            className="grid grid-cols-[1fr_60px_60px_80px] gap-2 py-2 border-b text-sm last:border-0 px-1"
                            style={{ borderColor: "rgba(255,255,255,0.04)" }}
                          >
                            <span className="text-slate-200 truncate">{ex.name}</span>
                            <span className="text-center text-slate-400">{ex.sets ?? "—"}</span>
                            <span className="text-center text-slate-400">{ex.reps ?? "—"}</span>
                            <span className="text-center text-slate-400">
                              {ex.weight_kg ? `${ex.weight_kg}kg` : "—"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {(analysisText[w.id] || analyzingId === w.id) && (
                      <div className="mt-3 card-inset">
                        <div className="flex items-center gap-2 mb-2">
                          <Brain size={13} className="text-emerald-400" />
                          <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                            AI Analysis
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap">
                          {analysisText[w.id]}
                          {analyzingId === w.id && (
                            <span className="inline-block w-1.5 h-3 bg-emerald-400 ml-0.5 cursor-blink" />
                          )}
                        </p>
                      </div>
                    )}

                    {w.notes && (
                      <p className="text-xs text-slate-600 mt-2 italic px-1">{w.notes}</p>
                    )}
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

// ── Workout Form ──────────────────────────────────────────────────────────────
function WorkoutForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [exercises, setExercises] = useState<ExRow[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const { data: allExercises = [] } = useQuery({
    queryKey: ["exercises"],
    queryFn: () => api.exercises.list(),
    staleTime: Infinity,
  });
  const { register, handleSubmit, watch } = useForm({
    defaultValues: {
      name: "",
      date: format(new Date(), "yyyy-MM-dd"),
      duration_minutes: "",
      notes: "",
    },
  });

  const addExercise = (ex: ExerciseItem) => {
    setExercises((prev) => [
      ...prev,
      {
        ...ex,
        _key: `${ex.id}-${Date.now()}`,
        exercise_id: ex.id,
        sets: ex.default_sets,
        reps: ex.default_reps ?? undefined,
        weight_kg: undefined,
        duration_seconds: ex.default_duration ?? undefined,
      },
    ]);
  };

  const loadTemplate = (template: typeof TEMPLATES[0]) => {
    const found: ExRow[] = [];
    for (const t of template.exercises) {
      const match = allExercises.find((e) => e.id === t.id);
      if (match) {
        found.push({
          ...match,
          _key: `${match.id}-${Date.now()}-${Math.random()}`,
          exercise_id: match.id,
          sets: t.sets,
          reps: t.reps,
          weight_kg: undefined,
          duration_seconds: undefined,
        });
      }
    }
    setExercises(found);
    setShowTemplates(false);
  };

  const updateExercise = (key: string, field: keyof ExRow, value: unknown) => {
    setExercises((prev) =>
      prev.map((e) => (e._key === key ? { ...e, [field]: value } : e))
    );
  };

  const removeExercise = (key: string) => {
    setExercises((prev) => prev.filter((e) => e._key !== key));
  };

  const onSubmit = async (data: { name: string; date: string; duration_minutes: string; notes: string }) => {
    if (!data.name.trim()) return;
    setSaving(true);
    try {
      const workout = await api.workouts.create({
        name: data.name,
        date: data.date,
        duration_minutes: data.duration_minutes ? parseInt(data.duration_minutes) : undefined,
        notes: data.notes || undefined,
        exercises: exercises.map((e) => ({
          name: e.name,
          sets: e.sets || undefined,
          reps: e.reps || undefined,
          weight_kg: e.weight_kg || undefined,
          duration_seconds: e.duration_seconds || undefined,
        })),
      });

      // Check PRs for each exercise with weight
      for (const ex of exercises) {
        if (ex.weight_kg && ex.reps && ex.exercise_id) {
          await api.records.checkAndSave({
            exercise_id: ex.exercise_id,
            exercise_name: ex.name,
            date: data.date,
            weight_kg: ex.weight_kg,
            reps: ex.reps,
          });
        }
      }

      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="card card-glow space-y-5 animate-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-white">New Workout</h2>
          <button className="btn-ghost p-1.5" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Basic info */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Workout Name</label>
              <input className="input" placeholder="Push Day, Legs..." {...register("name", { required: true })} />
            </div>
            <div>
              <label className="label">Date</label>
              <input type="date" className="input" {...register("date")} />
            </div>
            <div>
              <label className="label">Duration (min)</label>
              <input type="number" className="input" placeholder="60" {...register("duration_minutes")} />
            </div>
            <div>
              <label className="label">Notes</label>
              <input className="input" placeholder="Optional..." {...register("notes")} />
            </div>
          </div>

          {/* Exercises section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="label mb-0">
                Exercises ({exercises.length})
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-ghost text-xs py-1.5 px-2.5"
                  onClick={() => setShowTemplates(!showTemplates)}
                >
                  <Zap size={11} />
                  Templates
                </button>
                <button
                  type="button"
                  className="btn-outline text-xs py-1.5 px-2.5"
                  onClick={() => setShowPicker(true)}
                >
                  <Plus size={12} />
                  Add Exercise
                </button>
              </div>
            </div>

            {/* Templates dropdown */}
            {showTemplates && (
              <div
                className="mb-3 rounded-xl overflow-hidden animate-slide-up"
                style={{ border: "1px solid rgba(255,255,255,0.07)" }}
              >
                {TEMPLATES.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-white/5 transition-colors border-b last:border-0"
                    style={{ borderColor: "rgba(255,255,255,0.05)" }}
                    onClick={() => loadTemplate(t)}
                  >
                    <span className="font-medium text-slate-200">{t.name}</span>
                    <span className="text-slate-600 text-xs">{t.exercises.length} exercises</span>
                  </button>
                ))}
              </div>
            )}

            {/* Exercise list */}
            {exercises.length === 0 ? (
              <button
                type="button"
                className="w-full py-8 rounded-xl text-slate-600 text-sm flex flex-col items-center gap-2 hover:text-slate-400 transition-colors"
                style={{
                  border: "1px dashed rgba(255,255,255,0.07)",
                  background: "rgba(255,255,255,0.01)",
                }}
                onClick={() => setShowPicker(true)}
              >
                <Dumbbell size={20} />
                Tap to choose exercises
              </button>
            ) : (
              <div className="space-y-2">
                {/* Header */}
                <div
                  className="grid gap-2 text-[10px] font-semibold text-slate-600 uppercase tracking-wider px-1 pb-1"
                  style={{ gridTemplateColumns: "1fr 70px 70px 80px 28px" }}
                >
                  <span>Exercise</span>
                  <span className="text-center">Sets</span>
                  <span className="text-center">Reps</span>
                  <span className="text-center">Weight (kg)</span>
                  <span />
                </div>

                {exercises.map((ex) => {
                  const color = BODY_PART_COLORS[ex.body_part] ?? "#64748b";
                  return (
                    <div
                      key={ex._key}
                      className="grid gap-2 items-center rounded-xl px-2 py-2"
                      style={{
                        gridTemplateColumns: "1fr 70px 70px 80px 28px",
                        background: `${color}08`,
                        border: `1px solid ${color}18`,
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="w-2 h-6 rounded-full shrink-0"
                          style={{ background: color }}
                        />
                        <span className="text-xs font-medium text-slate-200 truncate">
                          {ex.name}
                        </span>
                      </div>
                      <input
                        type="number"
                        className="input text-center px-2"
                        style={{ fontSize: "12px", height: "32px" }}
                        value={ex.sets ?? ""}
                        onChange={(e) => updateExercise(ex._key, "sets", parseInt(e.target.value) || 0)}
                      />
                      <input
                        type="number"
                        className="input text-center px-2"
                        style={{ fontSize: "12px", height: "32px" }}
                        placeholder={ex.duration_seconds ? "time" : "reps"}
                        value={ex.reps ?? ""}
                        onChange={(e) => updateExercise(ex._key, "reps", parseInt(e.target.value) || undefined)}
                      />
                      <input
                        type="number"
                        step="0.5"
                        className="input text-center px-2"
                        style={{ fontSize: "12px", height: "32px" }}
                        placeholder="—"
                        value={ex.weight_kg ?? ""}
                        onChange={(e) => updateExercise(ex._key, "weight_kg", parseFloat(e.target.value) || undefined)}
                      />
                      <button
                        type="button"
                        className="btn-ghost p-1 text-slate-700 hover:text-red-400"
                        onClick={() => removeExercise(ex._key)}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="w-full py-2 rounded-xl text-slate-600 text-xs flex items-center justify-center gap-1.5 hover:text-slate-400 transition-colors"
                  style={{ border: "1px dashed rgba(255,255,255,0.05)" }}
                  onClick={() => setShowPicker(true)}
                >
                  <Plus size={11} />
                  Add another exercise
                </button>
              </div>
            )}
          </div>

          <div className="flex gap-2 justify-end pt-1">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving || !exercises.length}>
              {saving ? (
                <>
                  <span className="w-3 h-3 rounded-full border border-white/40 border-t-white animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} />
                  Save Workout
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {showPicker && (
        <ExercisePicker
          onSelect={(ex) => {
            addExercise(ex);
            setShowPicker(false);
          }}
          onClose={() => setShowPicker(false)}
          selectedIds={exercises.map((e) => e.exercise_id)}
        />
      )}
    </>
  );
}
