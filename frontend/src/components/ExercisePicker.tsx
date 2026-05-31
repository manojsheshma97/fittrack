"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, X, ChevronRight, Plus, Dumbbell } from "lucide-react";
import { api } from "@/lib/api";
import type { ExerciseItem } from "@/lib/types";

// ── Body part configuration ─────────────────────────────────────────────────
const BODY_PARTS: Record<string, { label: string; color: string; emoji: string }> = {
  chest:      { label: "Chest",      color: "#f97316", emoji: "🫁" },
  back:       { label: "Back",       color: "#3b82f6", emoji: "🔷" },
  shoulders:  { label: "Shoulders",  color: "#8b5cf6", emoji: "🔮" },
  biceps:     { label: "Biceps",     color: "#10b981", emoji: "💪" },
  triceps:    { label: "Triceps",    color: "#14b8a6", emoji: "🦾" },
  quads:      { label: "Quads",      color: "#eab308", emoji: "🦵" },
  hamstrings: { label: "Hamstrings", color: "#f59e0b", emoji: "🦿" },
  glutes:     { label: "Glutes",     color: "#ec4899", emoji: "🍑" },
  core:       { label: "Core",       color: "#ef4444", emoji: "⚡" },
  calves:     { label: "Calves",     color: "#a78bfa", emoji: "🦶" },
  cardio:     { label: "Cardio",     color: "#06b6d4", emoji: "❤️" },
};

const EQUIPMENT_LABELS: Record<string, string> = {
  all:        "All",
  barbell:    "Barbell",
  dumbbell:   "Dumbbell",
  cable:      "Cable",
  machine:    "Machine",
  bodyweight: "Bodyweight",
  kettlebell: "Kettlebell",
  cardio:     "Cardio",
  other:      "Other",
};

interface ExercisePickerProps {
  onSelect: (exercise: ExerciseItem) => void;
  onClose: () => void;
  selectedIds?: string[];
}

export default function ExercisePicker({ onSelect, onClose, selectedIds = [] }: ExercisePickerProps) {
  const [selectedBodyPart, setSelectedBodyPart] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [equipment, setEquipment] = useState("all");
  const searchRef = useRef<HTMLInputElement>(null);

  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ["exercises", selectedBodyPart, equipment, search],
    queryFn: () =>
      api.exercises.list({
        body_part: selectedBodyPart ?? undefined,
        equipment: equipment !== "all" ? equipment : undefined,
        search: search || undefined,
      }),
    staleTime: Infinity,
  });

  const { data: bodyParts = [] } = useQuery({
    queryKey: ["exercise-body-parts"],
    queryFn: api.exercises.bodyParts,
    staleTime: Infinity,
  });

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full sm:max-w-2xl animate-slide-up flex flex-col"
        style={{
          background: "#0c111d",
          border: "1px solid rgba(255,255,255,0.07)",
          borderRadius: "20px 20px 0 0",
          maxHeight: "90vh",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4">
          <div className="flex items-center gap-2">
            <Dumbbell size={18} className="text-emerald-400" />
            <h2 className="font-bold text-white text-base">Add Exercise</h2>
            {selectedBodyPart && (
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{
                  color: BODY_PARTS[selectedBodyPart]?.color,
                  background: `${BODY_PARTS[selectedBodyPart]?.color}18`,
                  border: `1px solid ${BODY_PARTS[selectedBodyPart]?.color}35`,
                }}
              >
                {BODY_PARTS[selectedBodyPart]?.label}
              </span>
            )}
          </div>
          <button className="btn-ghost p-1.5" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Search + Equipment filter */}
        <div className="px-5 pb-3 space-y-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
            <input
              ref={searchRef}
              className="input pl-9"
              placeholder="Search exercises, muscles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-400"
                onClick={() => setSearch("")}
              >
                <X size={13} />
              </button>
            )}
          </div>
          {/* Equipment filter pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            {Object.entries(EQUIPMENT_LABELS).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setEquipment(key)}
                className="px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all"
                style={{
                  background: equipment === key
                    ? "rgba(16,185,129,0.15)"
                    : "rgba(255,255,255,0.04)",
                  color: equipment === key ? "#34d399" : "#64748b",
                  border: equipment === key
                    ? "1px solid rgba(16,185,129,0.3)"
                    : "1px solid rgba(255,255,255,0.05)",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Body part grid (only when no search active) */}
        {!search && (
          <div className="px-5 pb-3">
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {/* "All" tile */}
              <button
                onClick={() => setSelectedBodyPart(null)}
                className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-all"
                style={{
                  background: !selectedBodyPart
                    ? "rgba(16,185,129,0.15)"
                    : "rgba(255,255,255,0.03)",
                  border: !selectedBodyPart
                    ? "1px solid rgba(16,185,129,0.3)"
                    : "1px solid rgba(255,255,255,0.05)",
                }}
              >
                <span className="text-lg">🏋️</span>
                <span
                  className="text-[10px] font-semibold leading-tight text-center"
                  style={{ color: !selectedBodyPart ? "#34d399" : "#64748b" }}
                >
                  All
                </span>
              </button>

              {bodyParts.map(({ name, count }) => {
                const bp = BODY_PARTS[name];
                if (!bp) return null;
                const active = selectedBodyPart === name;
                return (
                  <button
                    key={name}
                    onClick={() => setSelectedBodyPart(active ? null : name)}
                    className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-all"
                    style={{
                      background: active ? `${bp.color}18` : "rgba(255,255,255,0.03)",
                      border: active
                        ? `1px solid ${bp.color}40`
                        : "1px solid rgba(255,255,255,0.05)",
                    }}
                  >
                    <span className="text-lg">{bp.emoji}</span>
                    <span
                      className="text-[10px] font-semibold leading-tight text-center"
                      style={{ color: active ? bp.color : "#64748b" }}
                    >
                      {bp.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Exercise list */}
        <div className="flex-1 overflow-y-auto px-5 pb-5 space-y-1.5">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-slate-600 text-sm">
              Loading exercises...
            </div>
          ) : exercises.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-600 gap-2">
              <Search size={24} />
              <p className="text-sm">No exercises found</p>
            </div>
          ) : (
            exercises.map((ex) => {
              const bp = BODY_PARTS[ex.body_part];
              const alreadyAdded = selectedIds.includes(ex.id);
              return (
                <ExerciseCard
                  key={ex.id}
                  exercise={ex}
                  bp={bp}
                  alreadyAdded={alreadyAdded}
                  onSelect={onSelect}
                />
              );
            })
          )}
        </div>

        {/* Count indicator */}
        <div
          className="px-5 py-3 text-center text-xs text-slate-600 border-t"
          style={{ borderColor: "rgba(255,255,255,0.05)" }}
        >
          {exercises.length} exercise{exercises.length !== 1 ? "s" : ""}
          {selectedBodyPart && ` in ${BODY_PARTS[selectedBodyPart]?.label}`}
        </div>
      </div>
    </div>
  );
}

function ExerciseCard({
  exercise: ex,
  bp,
  alreadyAdded,
  onSelect,
}: {
  exercise: ExerciseItem;
  bp?: { label: string; color: string; emoji: string };
  alreadyAdded: boolean;
  onSelect: (e: ExerciseItem) => void;
}) {
  const color = bp?.color ?? "#64748b";

  return (
    <button
      onClick={() => !alreadyAdded && onSelect(ex)}
      className="w-full text-left rounded-xl p-3.5 transition-all group"
      style={{
        background: alreadyAdded
          ? "rgba(16,185,129,0.06)"
          : "rgba(255,255,255,0.025)",
        border: alreadyAdded
          ? "1px solid rgba(16,185,129,0.2)"
          : "1px solid rgba(255,255,255,0.05)",
        cursor: alreadyAdded ? "default" : "pointer",
      }}
      onMouseEnter={(e) => {
        if (!alreadyAdded) {
          (e.currentTarget as HTMLElement).style.border = `1px solid ${color}35`;
          (e.currentTarget as HTMLElement).style.background = `${color}08`;
        }
      }}
      onMouseLeave={(e) => {
        if (!alreadyAdded) {
          (e.currentTarget as HTMLElement).style.border = "1px solid rgba(255,255,255,0.05)";
          (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.025)";
        }
      }}
    >
      <div className="flex items-center gap-3">
        {/* Body part indicator */}
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-lg"
          style={{ background: `${color}15`, border: `1px solid ${color}25` }}
        >
          {bp?.emoji ?? "🏋️"}
        </div>

        {/* Exercise info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-white text-sm truncate">{ex.name}</p>
            {alreadyAdded && (
              <span className="badge-green text-[10px] shrink-0">Added</span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span
              className="text-[10px] font-medium px-1.5 py-0.5 rounded-md"
              style={{
                color,
                background: `${color}15`,
                border: `1px solid ${color}25`,
              }}
            >
              {ex.equipment}
            </span>
            <span className="text-[11px] text-slate-500 truncate">{ex.target}</span>
          </div>
        </div>

        {/* Right side */}
        <div className="shrink-0 flex items-center gap-2">
          <span className="text-[10px] text-slate-600">
            {ex.default_sets}×{ex.default_reps ?? "⏱"}
          </span>
          {!alreadyAdded && (
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ background: `${color}20`, color }}
            >
              <Plus size={13} />
            </div>
          )}
        </div>
      </div>

      {/* Instructions (shown on hover) */}
      <div className="hidden group-hover:block mt-2 pl-12">
        <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">{ex.instructions}</p>
      </div>
    </button>
  );
}
