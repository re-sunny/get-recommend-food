# AGENTS.md

## 구현 요약

이 프로젝트는 `backend/`와 `frontend/`를 분리한 풀스택 구조로 구현했다.

- 백엔드: FastAPI 기반 REST API
- 프론트엔드: Vite + React 기반 단일 페이지 앱
- 통신 방식: 프론트엔드 `fetch`로 백엔드 API 호출

## 구현 방식 상세

### 1) Backend (`backend/main.py`)

- Pydantic 모델로 요청/응답 스키마를 정의했다.
  - `RecommendRequest`, `RecommendResponse`, `MenuItem`
- Enum으로 입력 제약을 명확히 했다.
  - `Mood`, `Weather`, `Budget`, `Category`
- 인메모리 메뉴 DB(`MENU_DB`)를 두고 추천 점수 계산 로직을 구현했다.
  - 기분/날씨/예산 일치도 기반 점수 부여
  - `spicy`, `category`, `avoid_keywords` 필터 적용
- REST API 엔드포인트를 구성했다.
  - `GET /health`: 상태 확인
  - `GET /menus`: 메뉴 목록/필터 조회
  - `POST /recommend`: 조건 기반 상위 3개 추천
- 프론트 개발 편의를 위해 CORS를 허용했다.

### 2) Frontend (`frontend/src/App.jsx`, `frontend/src/api.js`)

- `App.jsx`에서 폼 상태를 관리하고 추천 요청 payload를 생성한다.
- `api.js`에서 API 호출을 분리해 화면 코드와 통신 코드를 나눴다.
- 최초 로딩 시 `GET /menus` 호출로 카테고리 목록을 동적으로 구성한다.
- 사용자 입력 후 `POST /recommend` 호출 결과를 카드 형태로 렌더링한다.
- 실패 시 에러 메시지를 노출하고, 로딩 상태를 버튼 상태로 반영한다.

### 3) UI/UX (`frontend/src/App.css`)

- 반응형 레이아웃(모바일/데스크톱)을 적용했다.
- 폼/결과 영역을 분리해 입력-출력 흐름이 명확하도록 구성했다.
- 단순 단색 대신 배경 그라데이션과 패널 스타일을 적용했다.

### 4) 실행 환경

- 백엔드 의존성: `backend/requirements.txt`
- 프론트엔드 의존성: `frontend/package.json`
- 환경 변수: `VITE_API_BASE_URL`로 API 주소 오버라이드 가능

## 데이터 흐름

1. 사용자가 프론트에서 조건을 선택한다.
2. 프론트가 `/recommend`에 JSON 요청을 보낸다.
3. 백엔드가 필터링 + 점수 계산 후 상위 메뉴를 반환한다.
4. 프론트가 결과와 추천 이유를 화면에 표시한다.
