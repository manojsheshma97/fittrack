from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel


class NutritionLogCreate(BaseModel):
    date: date
    meal_type: str
    food_name: str
    calories: Optional[float] = None
    protein_g: Optional[float] = None
    carbs_g: Optional[float] = None
    fat_g: Optional[float] = None
    quantity: Optional[float] = 1.0
    unit: Optional[str] = None


class NutritionLogOut(NutritionLogCreate):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}


class DailyNutritionSummary(BaseModel):
    date: date
    total_calories: float
    total_protein_g: float
    total_carbs_g: float
    total_fat_g: float
    entries: list[NutritionLogOut]
