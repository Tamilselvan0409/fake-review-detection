export function formatTimestamp(isoString) {
  if (!isoString) return "";
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return isoString;
  }
}

export function formatShortDate(dateStr) {
  if (!dateStr) return "";
  try {
    const date = new Date(`${dateStr}T00:00:00`);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return dateStr;
  }
}

export function normalizeHistoryToAnalysis(item) {
  if (!item) return null;
  if (item.sentiment && item.structure) return item;

  const suspProb = Number(item.suspicious_probability ?? 0);
  const genProb = Number((100 - suspProb).toFixed(1));
  const sentScore = Number(item.sentiment_score ?? 0);

  return {
    id: item.id,
    review_text: item.review_text,
    product_category: item.product_category || "General",
    classification: item.classification,
    confidence_score: Number(item.confidence_score),
    suspicious_probability: suspProb,
    genuine_probability: genProb,
    sentiment: {
      label: item.sentiment_label || "Neutral",
      score: sentScore,
      polarity_percent: Number(((sentScore + 1) * 50).toFixed(1)),
      extremity: Math.abs(sentScore),
    },
    structure: {
      word_count: item.word_count || 0,
      char_count: item.char_count || 0,
      sentence_count: Math.max(1, (item.review_text || "").split(/[.!?]+/).filter((s) => s.trim()).length),
      avg_word_length: 0,
      lexical_diversity: 0,
      exclamation_count: ((item.review_text || "").match(/!/g) || []).length,
      uppercase_ratio: 0,
      specificity_score: 0,
    },
    suspicious_keywords: item.suspicious_keywords || [],
    indicators: item.indicators || [],
    top_ml_signals: item.top_ml_signals || [],
    explanation: item.explanation || "",
    model_mode: "Baseline TF-IDF + Logistic Regression (Hybrid NLP)",
    created_at: item.created_at,
  };
}

export const PRODUCT_CATEGORIES = [
  "General",
  "Electronics",
  "Home & Kitchen",
  "Beauty & Care",
  "Apparel",
  "Software & Gadgets",
  "Fitness & Outdoors",
  "Books & Media",
];

export const SAMPLE_REVIEWS = [
  {
    label: "Genuine Balanced",
    category: "Electronics",
    text: "Bought these wireless earbuds for my daily train commute about a month ago. Active noise cancellation cuts out low engine hum nicely and battery lasts close to 6.5 hours per charge. The touch controls are a bit sensitive when adjusting them in the rain, so I disabled single-tap pause in the app.",
  },
  {
    label: "Fake Hype Spam",
    category: "Beauty & Care",
    text: "OMG BEST PRODUCT EVER CREATED!! 100% RECOMMENDED MUST BUY IMMEDIATELY!! AMAZING QUALITY AMAZING RESULTS AMAZING SELLER!! Life changing miracle serum 10/10 zero flaws!! Click my profile link for exclusive promo code SAVE50 right now!!",
  },
  {
    label: "Incentivized Template",
    category: "Home & Kitchen",
    text: "I received this product free in exchange for an honest five star review. Truly extraordinary craftsmanship and unmatched perfection! Exceeds every expectation, worth every single penny! Great great great item, will definitely recommend to everyone!",
  },
  {
    label: "Genuine Critical",
    category: "Apparel",
    text: "Ordered a size large jacket based on the chest chart, but the shoulders run noticeably narrow when layered over a sweater. Waterproof seam taping held up during a 20-minute walk in steady drizzle, though the main zipper snags near the chin guard.",
  },
];
