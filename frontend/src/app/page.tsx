"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid,
  Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Activity, Dumbbell, Flame, Target, TrendingUp, Trophy, Zap } from "lucide-react";
import { api } from "@/lib/api";
import Link from "next/link";

const MACRO_COLORS = { protein: "#10b981", carbs: "#3b82f6", fat: "#f97316" };

export default function DashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: api.dashboard.stats,
  });
  const { data: records = [] } = useQuery({
    queryKey: ["records"],
    queryFn: api.records.list,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex items-center gap-3 text-slate-600">
          <span className="w-4 h-4 rounded-full border border-slate-700 border-t-emerald-500 animate-spin" />
          Loading...
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const macroData = [
    { name: "Protein", value: stats.macro_averages.protein, color: MACRO_COLORS.protein },
    { name: "Carbs", value: stats.macro_averages.carbs, color: MACRO_COLORS.carbs },
    { name: "Fat", value: stats.macro_averages.fat, color: MACRO_COLORS.fat },
  ];
  const totalMacros = macroData.reduce((s, m) => s + m.value, 0);

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Your fitness overview</p>
        </div>
        <Link
          href="/ai-coach"
          className="btn-outline text-xs flex items-center gap-1.5"
        >
          <Zap size={12} className="text-emerald-400" />
          Ask AI Coach
        </Link>
      </div>

      {/* Top stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Dumbbell size={16} className="text-emerald-400" />}
          label="Total Workouts"
          value={stats.total_workouts}
          sub={`${stats.workouts_this_week} this week`}
          accent="#10b981"
        />
        <StatCard
          icon={<Activity size={16} className="text-blue-400" />}
          label="Current Streak"
          value={`${stats.current_streak_days}d`}
          sub={stats.current_streak_days > 0 ? "Keep it up!" : "Start today"}
          accent="#3b82f6"
        />
        <StatCard
          icon={<Flame size={16} className="text-orange-400" />}
          label="Avg Daily Calories"
          value={`${stats.avg_calories_last_7_days.toFixed(0)}`}
          sub="last 7 days"
          accent="#f97316"
        />
        <StatCard
          icon={<TrendingUp size={16} className="text-purple-400" />}
          label="Current Weight"
          value={stats.latest_weight_kg ? `${stats.latest_weight_kg}kg` : "—"}
          sub={stats.latest_weight_kg ? "Latest reading" : "Log in metrics"}
          accent="#8b5cf6"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {stats.weight_trend.length > 1 && (
          <div className="card">
            <p className="section-title">Weight Trend</p>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={stats.weight_trend} margin={{ left: -10, right: 5 }}>
                <defs>
                  <linearGradient id="wGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="date" tick={{ fill: "#475569", fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fill: "#475569", fontSize: 10 }} domain={["auto", "auto"]} />
                <Tooltip
                  contentStyle={{ background: "#111827", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10 }}
                  itemStyle={{ color: "#10b981" }}
                  labelStyle={{ color: "#64748b" }}
                  formatter={(v: number) => [`${v} kg`, "Weight"]}
                />
                <Area type="monotone" dataKey="weight" stroke="#10b981" fill="url(#wGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {stats.workout_frequency.length > 0 && (
          <div className="card">
            <p className="section-title">Workout Frequency (30 days)</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.workout_frequency} margin={{ left: -10, right: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="date" tick={{ fill: "#475569", fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fill: "#475569", fontSize: 10 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "#111827", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10 }}
                  itemStyle={{ color: "#10b981" }}
                  labelStyle={{ color: "#64748b" }}
                />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {totalMacros > 0 && (
          <div className="card">
            <p className="section-title">Avg Macros (7 days)</p>
            <div className="flex items-center gap-4 mt-2">
              <ResponsiveContainer width="50%" height={150}>
                <PieChart>
                  <Pie data={macroData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" strokeWidth={0}>
                    {macroData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} opacity={0.9} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "#111827", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10 }}
                    formatter={(v: number) => [`${v.toFixed(1)}g`]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-3">
                {macroData.map((m) => (
                  <div key={m.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-400">{m.name}</span>
                      <span className="font-semibold text-white">{m.value.toFixed(1)}g</span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: totalMacros > 0 ? `${(m.value / totalMacros) * 100}%` : "0%",
                          background: m.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Personal Records */}
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <p className="section-title mb-0">Top Personal Records</p>
            <Link href="/records" className="text-xs text-emerald-500 hover:text-emerald-400">
              View all →
            </Link>
          </div>
          {records.length === 0 ? (
            <div className="text-center py-6 text-slate-600">
              <Trophy size={24} className="mx-auto mb-2 text-slate-700" />
              <p className="text-sm">No records yet. Start lifting!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {records.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                  style={{ borderColor: "rgba(255,255,255,0.04)" }}
                >
                  <div>
                    <p className="text-sm text-slate-200">{r.exercise_name}</p>
                    <p className="text-xs text-slate-600">{r.date}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-white">
                      {r.weight_kg}kg × {r.reps}
                    </p>
                    {r.estimated_1rm && (
                      <p className="text-[10px] text-slate-600">
                        est. 1RM: {r.estimated_1rm}kg
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick stats footer */}
      <div className="card">
        <div className="grid grid-cols-3" style={{ borderTop: "1px solid transparent" }}>
          <QuickStat label="Total exercises" value={stats.total_exercises_logged} />
          <QuickStat label="Workouts this week" value={stats.workouts_this_week} />
          <QuickStat label="Days tracked" value={stats.weight_trend.length} />
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon, label, value, sub, accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub: string;
  accent: string;
}) {
  return (
    <div
      className="stat-card relative overflow-hidden"
      style={{ borderColor: `${accent}18` }}
    >
      <div
        className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-5"
        style={{ background: accent, transform: "translate(30%, -30%)" }}
      />
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center"
          style={{ background: `${accent}15` }}
        >
          {icon}
        </div>
        <span className="stat-label">{label}</span>
      </div>
      <span className="stat-value" style={{ color: "#f1f5f9" }}>{value}</span>
      <span className="text-xs text-slate-600 mt-1">{sub}</span>
    </div>
  );
}

function QuickStat({ label, value }: { label: string; value: number }) {
  return (
    <div
      className="text-center px-4 py-2"
      style={{ borderRight: "1px solid rgba(255,255,255,0.05)" }}
    >
      <p className="text-xl font-bold text-white">{value}</p>
      <p className="text-xs text-slate-600 mt-0.5">{label}</p>
    </div>
  );
}
