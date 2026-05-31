from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.workout import Exercise, Workout
from app.schemas.workout import ExerciseCreate, ExerciseOut, WorkoutCreate, WorkoutOut, WorkoutUpdate

router = APIRouter(prefix="/workouts", tags=["workouts"])


@router.get("/", response_model=list[WorkoutOut])
async def list_workouts(
    skip: int = 0,
    limit: int = 50,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Workout).options(selectinload(Workout.exercises)).order_by(Workout.date.desc())
    if start_date:
        query = query.where(Workout.date >= start_date)
    if end_date:
        query = query.where(Workout.date <= end_date)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/", response_model=WorkoutOut, status_code=201)
async def create_workout(payload: WorkoutCreate, db: AsyncSession = Depends(get_db)):
    workout = Workout(
        name=payload.name,
        date=payload.date,
        notes=payload.notes,
        duration_minutes=payload.duration_minutes,
    )
    db.add(workout)
    await db.flush()

    for ex in payload.exercises:
        db.add(Exercise(workout_id=workout.id, **ex.model_dump()))

    await db.commit()
    await db.refresh(workout, ["exercises"])
    return workout


@router.get("/{workout_id}", response_model=WorkoutOut)
async def get_workout(workout_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Workout).options(selectinload(Workout.exercises)).where(Workout.id == workout_id)
    )
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")
    return workout


@router.patch("/{workout_id}", response_model=WorkoutOut)
async def update_workout(workout_id: int, payload: WorkoutUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Workout).where(Workout.id == workout_id))
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(workout, field, value)
    await db.commit()
    await db.refresh(workout, ["exercises"])
    return workout


@router.delete("/{workout_id}", status_code=204)
async def delete_workout(workout_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Workout).where(Workout.id == workout_id))
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=404, detail="Workout not found")
    await db.delete(workout)
    await db.commit()


@router.post("/{workout_id}/exercises", response_model=ExerciseOut, status_code=201)
async def add_exercise(workout_id: int, payload: ExerciseCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Workout).where(Workout.id == workout_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Workout not found")
    exercise = Exercise(workout_id=workout_id, **payload.model_dump())
    db.add(exercise)
    await db.commit()
    await db.refresh(exercise)
    return exercise


@router.delete("/{workout_id}/exercises/{exercise_id}", status_code=204)
async def delete_exercise(workout_id: int, exercise_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Exercise).where(Exercise.id == exercise_id, Exercise.workout_id == workout_id)
    )
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")
    await db.delete(exercise)
    await db.commit()
