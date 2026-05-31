"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import type { BodyMetrics } from "@/lib/types";

export default function MetricsPage() {
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

  const { data: metrics = [], isLoading } = useQuery({
    queryKey: ["metrics"],
    queryFn: api.metrics.list,
  });

  const sorted = [...metrics].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Body Metrics</h1>
          <p className="text-gray-500 text-sm mt-0.5">Track weight, body fat, and more</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Log Metrics
        </button>
      </div>

      {showForm && (
        <MetricsForm
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            qc.invalidateQueries({ queryKey: ["metrics"] });
            qc.invalidateQueries({ queryKey: ["dashboard"] });
          }}
        />
      )}

      {sorted.filter((m) => m.weight_kg).length > 1 && (
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-300 mb-4">Weight Over Time</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={sorted.filter((m) => m.weight_kg)}>
              <defs>
                <linearGradient id="wGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" tick={{ fill: "#6b7280", fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} domain={["auto", "auto"]} />
              <Tooltip
                contentStyle={{ background: "#111827", border: "1px solid #374151", borderRadius: 8 }}
                formatter={(v: number) => [`${v} kg`, "Weight"]}
              />
              <Area type="monotone" dataKey="weight_kg" stroke="#22c55e" fill="url(#wGrad)" strokeWidth={2} dot={{ fill: "#22c55e", r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {isLoading ? (
        <p className="text-gray-500 text-sm">Loading...</p>
      ) : metrics.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500">No metrics logged yet.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                {["Date", "Weight", "Body Fat", "Resting HR"].map((h) => (
                  <th key={h} className="text-left py-2 px-3 text-xs text-gray-500 font-medium uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...metrics].reverse().map((m) => (
                <tr key={m.id} className="border-b border-gray-800 last:border-0 hover:bg-gray-800/50">
                  <td className="py-2.5 px-3 text-gray-300">{format(new Date(m.date), "MMM d, yyyy")}</td>
                  <td className="py-2.5 px-3 text-white">{m.weight_kg ? `${m.weight_kg} kg` : "—"}</td>
                  <td className="py-2.5 px-3 text-white">{m.body_fat_pct ? `${m.body_fat_pct}%` : "—"}</td>
                  <td className="py-2.5 px-3 text-white">{m.resting_hr ? `${m.resting_hr} bpm` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function MetricsForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<Partial<BodyMetrics>>({
    defaultValues: { date: format(new Date(), "yyyy-MM-dd") },
  });

  const onSubmit = async (data: Partial<BodyMetrics>) => {
    await api.metrics.upsert(data);
    onSaved();
  };

  return (
    <div className="card border-brand-700 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-white">Log Metrics</h2>
        <button onClick={onClose} className="btn-ghost p-1"><X size={16} /></button>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Date</label>
            <input type="date" className="input" {...register("date")} />
          </div>
          <div>
            <label className="label">Weight (kg)</label>
            <input type="number" step="0.1" className="input" placeholder="75.5" {...register("weight_kg", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="label">Body Fat %</label>
            <input type="number" step="0.1" className="input" placeholder="18.5" {...register("body_fat_pct", { valueAsNumber: true })} />
          </div>
          <div>
            <label className="label">Resting HR (bpm)</label>
            <input type="number" className="input" placeholder="62" {...register("resting_hr", { valueAsNumber: true })} />
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
