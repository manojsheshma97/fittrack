from typing import Optional

from fastapi import APIRouter, Query

from app.data.exercises import BODY_PARTS, EQUIPMENT_TYPES, EXERCISES

router = APIRouter(prefix="/exercises", tags=["exercises"])


@router.get("/")
async def list_exercises(
    body_part: Optional[str] = Query(None),
    equipment: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
):
    results = EXERCISES
    if body_part:
        results = [e for e in results if e["body_part"] == body_part.lower()]
    if equipment:
        results = [e for e in results if e["equipment"] == equipment.lower()]
    if search:
        q = search.lower()
        results = [e for e in results if q in e["name"].lower() or q in e["target"].lower()]
    return results


@router.get("/body-parts")
async def get_body_parts():
    counts = {}
    for ex in EXERCISES:
        bp = ex["body_part"]
        counts[bp] = counts.get(bp, 0) + 1
    return [{"name": bp, "count": counts.get(bp, 0)} for bp in BODY_PARTS]


@router.get("/equipment-types")
async def get_equipment_types():
    return EQUIPMENT_TYPES


@router.get("/{exercise_id}")
async def get_exercise(exercise_id: str):
    for ex in EXERCISES:
        if ex["id"] == exercise_id:
            return ex
    from fastapi import HTTPException
    raise HTTPException(status_code=404, detail="Exercise not found")
