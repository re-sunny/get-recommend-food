from __future__ import annotations

from enum import Enum
from typing import List

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


class Mood(str, Enum):
    comfort = "comfort"
    light = "light"
    exciting = "exciting"


class Weather(str, Enum):
    cold = "cold"
    hot = "hot"
    rainy = "rainy"
    any = "any"


class Budget(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class Category(str, Enum):
    korean = "korean"
    japanese = "japanese"
    chinese = "chinese"
    western = "western"
    fastfood = "fastfood"


class MenuItem(BaseModel):
    name: str
    category: Category
    spicy: bool
    hot_food: bool
    budget: Budget
    tags: List[str] = Field(default_factory=list)


class RecommendRequest(BaseModel):
    mood: Mood = Mood.comfort
    weather: Weather = Weather.any
    budget: Budget = Budget.medium
    spicy: bool | None = None
    category: Category | None = None
    avoid_keywords: List[str] = Field(default_factory=list)


class RecommendResponse(BaseModel):
    menus: List[MenuItem]
    reason: str


app = FastAPI(title="What Should I Eat API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MENU_DB: List[MenuItem] = [
    MenuItem(name="김치찌개", category=Category.korean, spicy=True, hot_food=True, budget=Budget.low, tags=["comfort", "rainy", "cold"]),
    MenuItem(name="비빔밥", category=Category.korean, spicy=False, hot_food=False, budget=Budget.medium, tags=["balanced", "light"]),
    MenuItem(name="스시 세트", category=Category.japanese, spicy=False, hot_food=False, budget=Budget.high, tags=["fresh", "light"]),
    MenuItem(name="라멘", category=Category.japanese, spicy=False, hot_food=True, budget=Budget.medium, tags=["comfort", "cold"]),
    MenuItem(name="마파두부", category=Category.chinese, spicy=True, hot_food=True, budget=Budget.medium, tags=["exciting", "rainy"]),
    MenuItem(name="짜장면", category=Category.chinese, spicy=False, hot_food=True, budget=Budget.low, tags=["comfort"]),
    MenuItem(name="파스타", category=Category.western, spicy=False, hot_food=True, budget=Budget.medium, tags=["classic"]),
    MenuItem(name="스테이크", category=Category.western, spicy=False, hot_food=True, budget=Budget.high, tags=["reward"]),
    MenuItem(name="버거", category=Category.fastfood, spicy=False, hot_food=True, budget=Budget.low, tags=["quick", "comfort"]),
    MenuItem(name="매운 치킨 랩", category=Category.fastfood, spicy=True, hot_food=False, budget=Budget.low, tags=["quick", "exciting"]),
]


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/menus", response_model=List[MenuItem])
def list_menus(category: Category | None = None, spicy: bool | None = None) -> List[MenuItem]:
    menus = MENU_DB
    if category is not None:
        menus = [menu for menu in menus if menu.category == category]
    if spicy is not None:
        menus = [menu for menu in menus if menu.spicy == spicy]
    return menus


@app.post("/recommend", response_model=RecommendResponse)
def recommend_menu(payload: RecommendRequest) -> RecommendResponse:
    candidates = _filtered_candidates(
        payload,
        use_category=True,
        use_spicy=True,
        use_budget=True,
        use_avoid=True,
    )
    fallback_note = ""

    if not candidates:
        candidates = _filtered_candidates(
            payload,
            use_category=True,
            use_spicy=True,
            use_budget=True,
            use_avoid=False,
        )
        fallback_note = " 제외 키워드 조건을 완화해 추천했습니다."

    if not candidates:
        candidates = _filtered_candidates(
            payload,
            use_category=False,
            use_spicy=False,
            use_budget=True,
            use_avoid=False,
        )
        fallback_note = " 카테고리/매운맛 조건을 일부 완화해 추천했습니다."

    if not candidates:
        candidates = MENU_DB
        fallback_note = " 추천 결과를 제공하기 위해 전체 메뉴 기준으로 추천했습니다."

    scored = sorted(candidates, key=lambda menu: _score(menu, payload), reverse=True)
    top = scored[:1]

    return RecommendResponse(
        menus=top,
        reason=_build_reason(payload, fallback_note=fallback_note),
    )


def _filtered_candidates(
    payload: RecommendRequest,
    use_category: bool,
    use_spicy: bool,
    use_budget: bool,
    use_avoid: bool,
) -> List[MenuItem]:
    candidates = MENU_DB

    if use_category and payload.category is not None:
        candidates = [menu for menu in candidates if menu.category == payload.category]

    if use_spicy and payload.spicy is not None:
        candidates = [menu for menu in candidates if menu.spicy == payload.spicy]

    if use_budget:
        candidates = [menu for menu in candidates if menu.budget in _budget_window(payload.budget)]

    avoid_set = {keyword.strip().lower() for keyword in payload.avoid_keywords if keyword.strip()}
    if use_avoid and avoid_set:
        candidates = [
            menu
            for menu in candidates
            if all(keyword not in menu.name.lower() for keyword in avoid_set)
        ]

    return candidates


def _budget_window(target: Budget) -> set[Budget]:
    if target == Budget.low:
        return {Budget.low, Budget.medium}
    if target == Budget.medium:
        return {Budget.low, Budget.medium, Budget.high}
    return {Budget.medium, Budget.high}


def _score(menu: MenuItem, payload: RecommendRequest) -> int:
    score = 0

    if payload.mood == Mood.comfort and "comfort" in menu.tags:
        score += 3
    if payload.mood == Mood.light and "light" in menu.tags:
        score += 3
    if payload.mood == Mood.exciting and ("exciting" in menu.tags or menu.spicy):
        score += 3

    if payload.weather == Weather.cold and menu.hot_food:
        score += 2
    if payload.weather == Weather.hot and not menu.hot_food:
        score += 2
    if payload.weather == Weather.rainy and "rainy" in menu.tags:
        score += 2

    if payload.budget == menu.budget:
        score += 2

    return score


def _build_reason(payload: RecommendRequest, fallback_note: str = "") -> str:
    return (
        f"입력한 조건(mood={payload.mood.value}, weather={payload.weather.value}, "
        f"budget={payload.budget.value})을 기준으로 추천했습니다.{fallback_note}"
    )
