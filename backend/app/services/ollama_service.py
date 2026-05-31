import json
from typing import AsyncGenerator

import httpx

from app.config import settings

SYSTEM_PROMPT = """You are FitAI, an elite personal trainer and sports nutritionist with deep expertise in:
- Evidence-based strength training and hypertrophy protocols
- Periodization, progressive overload, and deload strategies
- Macronutrient optimization for different body composition goals
- Exercise biomechanics, form cues, and injury prevention
- Recovery, sleep, and lifestyle optimization

Your communication style:
- Direct, specific, and actionable — no vague advice
- Use data from the user's actual logs when available
- Structure responses with clear sections and bullet points
- Acknowledge what the user is doing well before suggesting improvements
- Reference specific exercises, weights, and rep schemes when relevant
- Keep responses concise unless a detailed plan is requested

Always base recommendations on the user's actual fitness context when provided."""


async def check_ollama_available() -> bool:
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(f"{settings.ollama_base_url}/api/tags")
            return resp.status_code == 200
    except Exception:
        return False


async def stream_chat(
    messages: list[dict],
    context: str = "",
) -> AsyncGenerator[str, None]:
    system = SYSTEM_PROMPT
    if context:
        system += f"\n\n{context}"

    payload = {
        "model": settings.ollama_model,
        "messages": [{"role": "system", "content": system}] + messages,
        "stream": True,
        "options": {
            "temperature": 0.7,
            "top_p": 0.9,
        },
    }

    async with httpx.AsyncClient(timeout=180.0) as client:
        async with client.stream(
            "POST",
            f"{settings.ollama_base_url}/api/chat",
            json=payload,
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if not line:
                    continue
                try:
                    data = json.loads(line)
                    token = data.get("message", {}).get("content", "")
                    if token:
                        yield token
                    if data.get("done"):
                        break
                except json.JSONDecodeError:
                    continue


async def generate_workout_plan(
    goal: str,
    fitness_level: str,
    available_days: int,
    recent_workouts: list[dict],
    focus_areas: list[str] = [],
) -> AsyncGenerator[str, None]:
    recent_summary = ""
    if recent_workouts:
        recent_summary = "\n\nRecent training history:\n" + "\n".join(
            f"- {w['name']} on {w['date']}"
            for w in recent_workouts[:5]
        )

    focus_str = f"\nFocus areas: {', '.join(focus_areas)}" if focus_areas else ""

    prompt = f"""Design a complete {available_days}-day/week training program for:
- Goal: {goal}
- Experience level: {fitness_level}{focus_str}{recent_summary}

Format the plan as:
## Training Split Overview
[Brief split description]

## Day-by-Day Program
### Day 1: [Muscle Group]
| Exercise | Sets | Reps | Rest |
|---|---|---|---|
[Table with exercises]
[Form notes for key lifts]

[Repeat for each training day]

## Progressive Overload Strategy
[How to progress over the weeks]

## Weekly Recovery Protocol
[Rest days, deload guidance]"""

    async for token in stream_chat([{"role": "user", "content": prompt}]):
        yield token


async def analyze_nutrition(
    daily_totals: dict,
    goal: str,
) -> AsyncGenerator[str, None]:
    prompt = f"""Analyze this daily nutrition for goal: **{goal}**

| Macro | Amount |
|---|---|
| Calories | {daily_totals.get('calories', 0):.0f} kcal |
| Protein | {daily_totals.get('protein', 0):.1f}g |
| Carbs | {daily_totals.get('carbs', 0):.1f}g |
| Fat | {daily_totals.get('fat', 0):.1f}g |

Provide:
1. **Assessment** — does this intake match their goal?
2. **Protein status** — adequate for muscle retention/growth?
3. **Key improvements** — top 2-3 specific changes
4. **Quick fix meals** — 2 specific food swaps or additions"""

    async for token in stream_chat([{"role": "user", "content": prompt}]):
        yield token
