"use client";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Trophy } from "lucide-react";
import { api } from "@/lib/api";

const BODY_PART_COLORS: Record<string, string> = {
  chest: "#f97316", back: "#3b82f6", shoulders: "#8b5cf6",
  biceps: "#10b981", triceps: "#14b8a6", quads: "#eab308",
  hamstrings: "#f59e0b", glutes: "#ec4899", core: "#ef4444",
  calves: "#a78bfa", cardio: "#06b6d4",
};

export default function RecordsPage() {
  const { data: records = [], isLoading } = useQuery({
    queryKey: ["records"],
    queryFn: api.records.list,
  });

  return (
    <div className="max-w-3xl space-y-6">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2">
          <Trophy size={22} className="text-yellow-400" />
          Personal Records
        </h1>
        <p className="page-subtitle">Your best lifts — automatically tracked when you log workouts</p>
      </div>

      {isLoading ? (
        <p className="text-slate-600 text-sm">Loading...</p>
      ) : records.length === 0 ? (
        <div className="card text-center py-16">
          <Trophy size={36} className="mx-auto mb-3 text-slate-700" />
          <p className="text-slate-500 font-medium">No records yet</p>
          <p className="text-slate-600 text-sm mt-1">
            Log a workout with weights — PRs are detected automatically!
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="px-5 py-4 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
            <p className="text-sm font-semibold text-slate-300">
              {records.length} personal record{records.length !== 1 ? "s" : ""}
            </p>
          </div>
          {records.map((r, i) => (
            <div
              key={r.id}
              className="flex items-center justify-between px-5 py-3.5 border-b last:border-0 hover:bg-white/[0.02] transition-colors"
              style={{ borderColor: "rgba(255,255,255,0.04)" }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs"
                  style={{
                    background: i < 3 ? "rgba(234,179,8,0.15)" : "rgba(255,255,255,0.04)",
                    color: i < 3 ? "#fbbf24" : "#64748b",
                    border: i < 3 ? "1px solid rgba(234,179,8,0.25)" : "1px solid rgba(255,255,255,0.05)",
                  }}
                >
                  {i < 3 ? ["🥇", "🥈", "🥉"][i] : `#${i + 1}`}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-200">{r.exercise_name}</p>
                  <p className="text-[10px] text-slate-600">
                    {format(new Date(r.date), "MMM d, yyyy")}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm font-bold text-white">
                  {r.weight_kg}kg × {r.reps} reps
                </p>
                {r.estimated_1rm && (
                  <div
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1 inline-block"
                    style={{
                      background: "rgba(16,185,129,0.1)",
                      color: "#34d399",
                      border: "1px solid rgba(16,185,129,0.2)",
                    }}
                  >
                    ~{r.estimated_1rm}kg 1RM
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
