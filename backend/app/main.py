from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routers import ai, dashboard, exercises, metrics, nutrition, records, workouts


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="FitTrack API",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(workouts.router)
app.include_router(nutrition.router)
app.include_router(metrics.router)
app.include_router(ai.router)
app.include_router(dashboard.router)
app.include_router(exercises.router)
app.include_router(records.router)


@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}
