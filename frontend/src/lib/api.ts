import type {
  BodyMetrics,
  DailyNutritionSummary,
  DashboardStats,
  ExerciseItem,
  NutritionLog,
  NutritionLogCreate,
  PersonalRecord,
  Workout,
  WorkoutCreate,
} from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

async function streamRequest(
  path: string,
  body: unknown,
  onToken: (t: string) => void,
): Promise<void> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Stream API ${res.status}`);
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    onToken(decoder.decode(value));
  }
}

export const api = {
  workouts: {
    list: (params?: { start_date?: string; end_date?: string }) => {
      const q = new URLSearchParams(params as Record<string, string>).toString();
      return request<Workout[]>(`/workouts/${q ? `?${q}` : ""}`);
    },
    create: (data: WorkoutCreate) =>
      request<Workout>("/workouts/", { method: "POST", body: JSON.stringify(data) }),
    get: (id: number) => request<Workout>(`/workouts/${id}`),
    delete: (id: number) => fetch(`${BASE}/workouts/${id}`, { method: "DELETE" }),
  },

  nutrition: {
    list: (params?: { start_date?: string; end_date?: string }) => {
      const q = new URLSearchParams(params as Record<string, string>).toString();
      return request<NutritionLog[]>(`/nutrition/${q ? `?${q}` : ""}`);
    },
    create: (data: NutritionLogCreate) =>
      request<NutritionLog>("/nutrition/", { method: "POST", body: JSON.stringify(data) }),
    summary: (date: string) => request<DailyNutritionSummary>(`/nutrition/summary/${date}`),
    delete: (id: number) => fetch(`${BASE}/nutrition/${id}`, { method: "DELETE" }),
  },

  metrics: {
    list: () => request<BodyMetrics[]>("/metrics/"),
    upsert: (data: Partial<BodyMetrics>) =>
      request<BodyMetrics>("/metrics/", { method: "POST", body: JSON.stringify(data) }),
  },

  dashboard: {
    stats: () => request<DashboardStats>("/dashboard/stats"),
  },

  exercises: {
    list: (params?: { body_part?: string; equipment?: string; search?: string }) => {
      const q = new URLSearchParams(
        Object.fromEntries(Object.entries(params ?? {}).filter(([, v]) => v))
      ).toString();
      return request<ExerciseItem[]>(`/exercises/${q ? `?${q}` : ""}`);
    },
    bodyParts: () => request<{ name: string; count: number }[]>("/exercises/body-parts"),
  },

  records: {
    list: () => request<PersonalRecord[]>("/records/"),
    checkAndSave: (data: {
      exercise_id: string;
      exercise_name: string;
      date: string;
      weight_kg?: number;
      reps?: number;
    }) => request<{ is_pr: boolean; record: PersonalRecord | null }>("/records/check-and-save", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  },

  ai: {
    status: () => request<{ available: boolean }>("/ai/status"),

    chat: (messages: { role: string; content: string }[], onToken: (t: string) => void) =>
      streamRequest("/ai/chat", { messages, include_context: true }, onToken),

    quickAction: (action: string, extra: string, onToken: (t: string) => void) =>
      streamRequest("/ai/quick-action", { action, extra }, onToken),

    parseFood: (description: string, onToken: (t: string) => void) =>
      streamRequest("/ai/parse-food", { description }, onToken),

    analyzeWorkout: (workout_id: number, onToken: (t: string) => void) =>
      streamRequest("/ai/analyze-workout", { workout_id }, onToken),

    workoutPlan: (
      params: { goal: string; fitness_level: string; available_days: number; focus_areas?: string[] },
      onToken: (t: string) => void,
    ) => streamRequest("/ai/workout-plan", params, onToken),
  },
};
