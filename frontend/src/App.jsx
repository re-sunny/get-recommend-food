import { useEffect, useMemo, useState } from "react";
import { fetchMenus, recommendMenu } from "./api";

const initialForm = {
  mood: "comfort",
  weather: "any",
  budget: "medium",
  spicy: "any",
  category: "any",
  avoidKeywords: "",
};

const moodOptions = [
  { value: "comfort", label: "편안하게" },
  { value: "light", label: "가볍게" },
  { value: "exciting", label: "자극적으로" },
];

const weatherOptions = [
  { value: "any", label: "상관없음" },
  { value: "cold", label: "추운 날" },
  { value: "hot", label: "더운 날" },
  { value: "rainy", label: "비 오는 날" },
];

const budgetOptions = [
  { value: "low", label: "저예산" },
  { value: "medium", label: "중간" },
  { value: "high", label: "여유있게" },
];

const spicyOptions = [
  { value: "any", label: "상관없음" },
  { value: "true", label: "매운 음식" },
  { value: "false", label: "안 매운 음식" },
];

const categoryLabelMap = {
  korean: "한식",
  japanese: "일식",
  chinese: "중식",
  western: "양식",
  fastfood: "패스트푸드",
};

const budgetLabelMap = {
  low: "저예산",
  medium: "중간",
  high: "여유있게",
};

const moodLabelMap = {
  comfort: "편안하게",
  light: "가볍게",
  exciting: "자극적으로",
};

const weatherLabelMap = {
  any: "상관없음",
  cold: "추운 날",
  hot: "더운 날",
  rainy: "비 오는 날",
};

function App() {
  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [recommendation, setRecommendation] = useState([]);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchMenus()
      .then((menus) => {
        const values = Array.from(new Set(menus.map((menu) => menu.category)));
        setCategories(values);
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : "알 수 없는 오류";
        setError(`메뉴 목록을 불러오지 못했습니다. ${message}`);
      });
  }, []);

  const payload = useMemo(() => {
    const spicy = form.spicy === "any" ? null : form.spicy === "true";

    return {
      mood: form.mood,
      weather: form.weather,
      budget: form.budget,
      spicy,
      category: form.category === "any" ? null : form.category,
      avoid_keywords: form.avoidKeywords
        .split(",")
        .map((keyword) => keyword.trim())
        .filter(Boolean),
    };
  }, [form]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await recommendMenu(payload);
      setRecommendation(result.menus || []);
      setReason(
        `현재 조건: 기분 ${moodLabelMap[payload.mood]}, 날씨 ${weatherLabelMap[payload.weather]}, 예산 ${
          budgetLabelMap[payload.budget]
        }`
      );
      if (!result.menus || result.menus.length === 0) {
        setError("조건에 맞는 메뉴가 없습니다. 카테고리/제외 키워드를 완화해 보세요.");
      }
    } catch (err) {
      setRecommendation([]);
      setReason("");
      const message = err instanceof Error ? err.message : "알 수 없는 오류";
      setError(`추천 요청에 실패했습니다. ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page">
      <section className="panel">
        <h1>오늘 뭐 먹지</h1>
        <p className="subtitle">기분, 날씨, 예산에 맞춰 메뉴를 추천해 드립니다.</p>

        <form onSubmit={onSubmit} className="form-grid">
          <label>
            기분
            <select name="mood" value={form.mood} onChange={onChange}>
              {moodOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            날씨
            <select name="weather" value={form.weather} onChange={onChange}>
              {weatherOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            예산
            <select name="budget" value={form.budget} onChange={onChange}>
              {budgetOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            매운맛
            <select name="spicy" value={form.spicy} onChange={onChange}>
              {spicyOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            카테고리
            <select name="category" value={form.category} onChange={onChange}>
              <option value="any">상관없음</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {categoryLabelMap[category] || category}
                </option>
              ))}
            </select>
          </label>

          <label className="full-width">
            제외 키워드 (쉼표로 구분)
            <input
              name="avoidKeywords"
              value={form.avoidKeywords}
              onChange={onChange}
              placeholder="예: 두부, 스테이크"
            />
          </label>

          <button type="submit" disabled={loading}>
            {loading ? "추천 중..." : "메뉴 추천 받기"}
          </button>
        </form>

        {error && <p className="error">{error}</p>}

        <section className="result">
          <h2>추천 결과</h2>
          {reason && <p className="reason">{reason}</p>}
          <ul>
            {recommendation.map((menu) => (
              <li key={menu.name}>
                <strong>{menu.name}</strong>
                <span>
                  {categoryLabelMap[menu.category] || menu.category} / {budgetLabelMap[menu.budget] || menu.budget} / {menu.spicy ? "매움" : "안 매움"}
                </span>
              </li>
            ))}
          </ul>
          {!loading && recommendation.length === 0 && (
            <p className="placeholder">조건을 선택하고 버튼을 누르면 추천이 표시됩니다.</p>
          )}
        </section>
      </section>
    </main>
  );
}

export default App;
