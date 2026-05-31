"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, Brain, Dumbbell, LayoutDashboard, Salad, TrendingUp, Trophy } from "lucide-react";
import { clsx } from "clsx";

const nav = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workouts", label: "Workouts", icon: Dumbbell },
  { href: "/nutrition", label: "Nutrition", icon: Salad },
  { href: "/metrics", label: "Metrics", icon: TrendingUp },
  { href: "/records", label: "Records", icon: Trophy },
  { href: "/ai-coach", label: "AI Coach", icon: Brain },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="w-[200px] flex flex-col py-5 px-2 shrink-0"
      style={{
        background: "rgba(5, 8, 16, 0.95)",
        borderRight: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      <div className="flex items-center gap-2.5 px-3 mb-8">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
        >
          <Activity size={16} className="text-white" />
        </div>
        <div>
          <p className="font-bold text-white text-sm leading-none">FitTrack</p>
          <p className="text-[10px] text-slate-600 mt-0.5">AI-Powered</p>
        </div>
      </div>

      <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-widest px-3 mb-2">
        Main
      </p>
      <nav className="flex flex-col gap-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
                active
                  ? "text-white"
                  : "text-slate-500 hover:text-slate-200 hover:bg-white/5"
              )}
              style={
                active
                  ? {
                      background: "linear-gradient(135deg, rgba(16,185,129,0.15), rgba(5,150,105,0.08))",
                      border: "1px solid rgba(16,185,129,0.2)",
                      color: "#34d399",
                    }
                  : {}
              }
            >
              <Icon size={15} />
              {label}
              {label === "AI Coach" && (
                <span
                  className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-md"
                  style={{
                    background: "rgba(16,185,129,0.15)",
                    color: "#34d399",
                    border: "1px solid rgba(16,185,129,0.2)",
                  }}
                >
                  AI
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto px-3 space-y-2">
        <div
          className="rounded-xl p-3 text-center"
          style={{
            background: "rgba(16,185,129,0.05)",
            border: "1px solid rgba(16,185,129,0.1)",
          }}
        >
          <BarChart3 size={16} className="mx-auto mb-1.5 text-emerald-500" />
          <p className="text-[10px] font-semibold text-emerald-400 leading-tight">Local & Private</p>
          <p className="text-[10px] text-slate-600 mt-0.5">Ollama LLM</p>
        </div>
      </div>
    </aside>
  );
}
