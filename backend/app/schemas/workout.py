from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel


class ExerciseCreate(BaseModel):
    name: str
    sets: Optional[int] = None
    reps: Optional[int] = None
    weight_kg: Optional[float] = None
    duration_seconds: Optional[int] = None
    notes: Optional[str] = None


class ExerciseOut(ExerciseCreate):
    id: int
    workout_id: int

    model_config = {"from_attributes": True}


class WorkoutCreate(BaseModel):
    name: str
    date: date
    notes: Optional[str] = None
    duration_minutes: Optional[int] = None
    exercises: list[ExerciseCreate] = []


class WorkoutUpdate(BaseModel):
    name: Optional[str] = None
    notes: Optional[str] = None
    duration_minutes: Optional[int] = None


class WorkoutOut(BaseModel):
    id: int
    name: str
    date: date
    notes: Optional[str]
    duration_minutes: Optional[int]
    created_at: datetime
    exercises: list[ExerciseOut] = []

    model_config = {"from_attributes": True}
