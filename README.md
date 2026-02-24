# What Should I Eat (오늘 뭐 먹지)

FastAPI(backend) + React/Vite(frontend)로 구성된 메뉴 추천 데모 앱입니다.

## Project Structure

- `backend/`: FastAPI API 서버
- `frontend/`: React + Vite 웹 앱

## 구현 방식 (How It Was Built)

### Backend

- 파일: `backend/main.py`
- FastAPI + Pydantic + Enum 기반으로 API 스키마를 정의했습니다.
- 메뉴 데이터는 인메모리 `MENU_DB`로 구성했습니다.
- 추천 로직은 아래 순서로 동작합니다.
  1. `category`, `spicy`, `avoid_keywords` 필터 적용
  2. `budget` 허용 범위 필터 적용
  3. `mood`, `weather`, `budget` 일치도 점수 계산
  4. 점수 상위 3개 메뉴 반환
- 엔드포인트:
  - `GET /health`
  - `GET /menus`
  - `POST /recommend`

### Frontend

- 파일: `frontend/src/App.jsx`, `frontend/src/api.js`
- React 상태로 폼 입력(기분/날씨/예산/매운맛/카테고리/제외 키워드)을 관리합니다.
- `frontend/src/api.js`에서 `fetch` 호출을 분리해 API 통신을 담당합니다.
- 화면 진입 시 `GET /menus`로 카테고리 옵션을 구성하고,
  버튼 클릭 시 `POST /recommend` 결과를 렌더링합니다.
- 로딩/에러/빈 결과 상태를 각각 화면에서 처리합니다.

### UI

- 파일: `frontend/src/App.css`
- 입력 폼과 결과 리스트를 분리한 단일 페이지 레이아웃입니다.
- 그라데이션 배경 + 카드형 패널 스타일을 적용했습니다.
- 모바일에서는 1열 폼으로 자동 전환되도록 반응형 처리했습니다.

## 1) Backend 실행

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

API 확인:
- `GET http://127.0.0.1:8000/health`
- `GET http://127.0.0.1:8000/menus`
- `POST http://127.0.0.1:8000/recommend`

예시 요청:

```json
{
  "mood": "comfort",
  "weather": "rainy",
  "budget": "medium",
  "spicy": true,
  "category": "korean",
  "avoid_keywords": ["tofu"]
}
```

## 2) Frontend 실행

```bash
cd frontend
npm install
npm run dev
```

기본 API 주소는 `http://127.0.0.1:8000` 입니다.
필요하면 `frontend/.env`에 아래를 설정하세요.

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000
```

## 3) 통합 테스트

1. 백엔드 서버를 먼저 실행합니다.
2. 프론트엔드 개발 서버를 실행합니다.
3. 브라우저에서 Vite 주소(기본 `http://127.0.0.1:5173`)를 열고 조건을 선택해 추천을 확인합니다.
