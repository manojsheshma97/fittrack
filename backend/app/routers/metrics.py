from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.metrics import BodyMetrics
from app.schemas.metrics import BodyMetricsCreate, BodyMetricsOut

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("/", response_model=list[BodyMetricsOut])
async def list_metrics(
    skip: int = 0,
    limit: int = 90,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(BodyMetrics).order_by(BodyMetrics.date.desc())
    if start_date:
        query = query.where(BodyMetrics.date >= start_date)
    if end_date:
        query = query.where(BodyMetrics.date <= end_date)
    query = query.offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/", response_model=BodyMetricsOut, status_code=201)
async def upsert_metrics(payload: BodyMetricsCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(BodyMetrics).where(BodyMetrics.date == payload.date))
    existing = result.scalar_one_or_none()
    if existing:
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(existing, field, value)
        await db.commit()
        await db.refresh(existing)
        return existing
    metrics = BodyMetrics(**payload.model_dump())
    db.add(metrics)
    await db.commit()
    await db.refresh(metrics)
    return metrics
