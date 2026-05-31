from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel


class BodyMetricsCreate(BaseModel):
    date: date
    weight_kg: Optional[float] = None
    body_fat_pct: Optional[float] = None
    muscle_mass_kg: Optional[float] = None
    resting_hr: Optional[int] = None


class BodyMetricsOut(BodyMetricsCreate):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}
