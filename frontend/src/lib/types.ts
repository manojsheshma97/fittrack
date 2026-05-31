export interface Exercise {
  id: number;
  workout_id: number;
  name: string;
  sets?: number;
  reps?: number;
  weight_kg?: number;
  duration_seconds?: number;
  notes?: string;
}

export interface Workout {
  id: number;
  name: string;
  date: string;
  notes?: string;
  duration_minutes?: number;
  created_at: string;
  exercises: Exercise[];
}

export interface WorkoutCreate {
  name: string;
  date: string;
  notes?: string;
  duration_minutes?: number;
  exercises: Omit<Exercise, "id" | "workout_id">[];
}

export interface NutritionLog {
  id: number;
  date: string;
  meal_type: string;
  food_name: string;
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  quantity?: number;
  unit?: string;
  created_at: string;
}

export interface NutritionLogCreate {
  date: string;
  meal_type: string;
  food_name: string;
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  quantity?: number;
  unit?: string;
}

export interface DailyNutritionSummary {
  date: string;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  entries: NutritionLog[];
}

export interface BodyMetrics {
  id: number;
  date: string;
  weight_kg?: number;
  body_fat_pct?: number;
  muscle_mass_kg?: number;
  resting_hr?: number;
  created_at: string;
}

export interface DashboardStats {
  total_workouts: number;
  workouts_this_week: number;
  total_exercises_logged: number;
  current_streak_days: number;
  avg_calories_last_7_days: number;
  latest_weight_kg?: number;
  weight_trend: { date: string; weight: number }[];
  workout_frequency: { date: string; count: number }[];
  macro_averages: { protein: number; carbs: number; fat: number };
}

export interface ExerciseItem {
  id: string;
  name: string;
  body_part: string;
  equipment: string;
  target: string;
  secondary: string[];
  default_sets: number;
  default_reps?: number;
  default_duration?: number;
  instructions: string;
}

export interface PersonalRecord {
  id: number;
  exercise_id: string;
  exercise_name: string;
  date: string;
  weight_kg?: number;
  reps?: number;
  estimated_1rm?: number;
}
