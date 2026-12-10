const API_BASE = import.meta.env.VITE_API_URL || "/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errorData = await response.json();
      if (Array.isArray(errorData?.detail)) {
        message = errorData.detail.map((d) => d.msg || String(d)).join("; ");
      } else if (typeof errorData?.detail === "string") {
        message = errorData.detail;
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return response.json();
}

export const api = {
  health: () => request("/health"),

  analyzeReview: ({ reviewText, productCategory = "General", saveToHistory = true }) =>
    request("/analyze", {
      method: "POST",
      body: JSON.stringify({
        review_text: reviewText,
        product_category: productCategory,
        save_to_history: saveToHistory,
      }),
    }),

  getHistory: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set("search", params.search);
    if (params.classification && params.classification !== "All") {
      query.set("classification", params.classification);
    }
    if (params.sentiment && params.sentiment !== "All") {
      query.set("sentiment", params.sentiment);
    }
    if (params.category && params.category !== "All") {
      query.set("category", params.category);
    }
    if (params.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return request(`/history${qs ? `?${qs}` : ""}`);
  },

  deleteHistoryItem: (id) =>
    request(`/history/${id}`, {
      method: "DELETE",
    }),

  clearHistory: () =>
    request("/history", {
      method: "DELETE",
    }),

  getStats: () => request("/stats"),

  getModelInfo: () => request("/model-info"),
};
