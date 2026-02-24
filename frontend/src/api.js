const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

export async function recommendMenu(payload) {
  const response = await fetch(`${API_BASE}/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let detail = "";
    try {
      const data = await response.json();
      detail = data?.detail ? ` (${String(data.detail)})` : "";
    } catch {
      detail = "";
    }
    throw new Error(`추천 API 오류: ${response.status}${detail}`);
  }

  return response.json();
}

export async function fetchMenus() {
  const response = await fetch(`${API_BASE}/menus`);
  if (!response.ok) {
    throw new Error(`메뉴 API 오류: ${response.status}`);
  }
  return response.json();
}
