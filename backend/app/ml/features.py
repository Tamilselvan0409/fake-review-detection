"""NLP & structural feature extraction for fake review detection and explainability."""

import math
import re
from collections import Counter
from typing import Any, Dict, List, Tuple

# Optional NLTK integration with resilient offline / DLL-free fallback
NLTK_AVAILABLE = False
_VADER_ANALYZER = None
_STOPWORDS = {
    "i", "me", "my", "myself", "we", "our", "ours", "you", "your", "yours",
    "he", "him", "his", "she", "her", "hers", "it", "its", "they", "them",
    "their", "what", "which", "who", "whom", "this", "that", "these", "those",
    "am", "is", "are", "was", "were", "be", "been", "being", "have", "has",
    "had", "do", "does", "did", "a", "an", "the", "and", "but", "if", "or",
    "because", "as", "until", "while", "of", "at", "by", "for", "with",
    "about", "against", "between", "into", "through", "during", "before",
    "after", "above", "below", "to", "from", "up", "down", "in", "out",
    "on", "off", "over", "under", "again", "further", "then", "once", "here",
    "there", "when", "where", "why", "how", "all", "any", "both", "each",
    "few", "more", "most", "other", "some", "such", "no", "nor", "not",
    "only", "own", "same", "so", "than", "too", "very", "s", "t", "can",
    "will", "just", "don", "should", "now", "ve", "ll", "re", "m",
}

try:
    import nltk
    from nltk.sentiment import SentimentIntensityAnalyzer

    try:
        _VADER_ANALYZER = SentimentIntensityAnalyzer()
        NLTK_AVAILABLE = True
    except Exception:
        NLTK_AVAILABLE = False
except Exception:
    NLTK_AVAILABLE = False


# Built-in curated sentiment lexicon (fallback when VADER lexicon isn't downloaded)
POSITIVE_LEXICON = {
    "good": 1.6, "great": 2.1, "excellent": 2.6, "amazing": 2.7, "awesome": 2.6,
    "fantastic": 2.7, "wonderful": 2.6, "superb": 2.7, "perfect": 2.8, "flawless": 2.8,
    "love": 2.4, "loved": 2.2, "best": 2.5, "solid": 1.5, "reliable": 1.7,
    "clean": 1.3, "cleanly": 1.3, "smooth": 1.5, "smoothly": 1.5, "crisp": 1.4,
    "comfortable": 1.6, "sturdy": 1.6, "durable": 1.7, "durability": 1.6,
    "responsive": 1.5, "accurate": 1.6, "helpful": 1.5, "recommend": 1.8,
    "recommended": 1.8, "satisfied": 2.0, "happy": 1.8, "impressive": 2.0,
    "outstanding": 2.5, "incredible": 2.5, "unbelievable": 2.3, "miracle": 2.4,
    "revolutionary": 2.3, "masterpiece": 2.6, "nice": 1.4, "worth": 1.5,
    "fast": 1.3, "easy": 1.4, "quiet": 1.3, "quietly": 1.3, "sharp": 1.3,
    "effective": 1.5, "effectively": 1.5, "neat": 1.3, "neatly": 1.3,
}

NEGATIVE_LEXICON = {
    "bad": -1.8, "worst": -2.8, "terrible": -2.7, "horrible": -2.7, "awful": -2.6,
    "poor": -1.9, "disappointed": -2.1, "disappointing": -2.1, "broken": -2.3,
    "trash": -2.7, "garbage": -2.8, "scam": -3.0, "scammer": -3.0, "fake": -2.7,
    "ripoff": -2.8, "junk": -2.6, "useless": -2.5, "defective": -2.3,
    "flimsy": -1.9, "weak": -1.6, "slow": -1.4, "crashes": -2.0, "leaked": -1.8,
    "frustrating": -2.0, "odor": -1.4, "smell": -1.2, "stiff": -0.9,
    "tight": -0.7, "warm": -0.4, "heavy": -0.5, "noisy": -1.2, "bulky": -1.1,
    "narrow": -0.8, "loose": -1.0, "missing": -1.7, "cracks": -1.8,
    "degradation": -1.9, "struggles": -1.5, "peeled": -1.5, "flaking": -1.7,
    "mushy": -1.3, "grain": -0.8, "pricey": -0.9, "expensive": -0.9,
}

# Patterns for suspicious indicators (used for explainability + engineered features,
# alongside TF-IDF n-grams in the ML pipeline)
PROMOTIONAL_PATTERNS: List[Tuple[str, str, str]] = [
    (r"\bmust\s+buy\b", "Promotional CTA", "High-pressure call-to-action urging immediate purchase"),
    (r"\bbuy\s+(?:it\s+)?(?:right\s+)?now\b", "Promotional CTA", "Urgency-driven call-to-action"),
    (r"\border\s+now\b", "Promotional CTA", "Urgency-driven marketing phrasing"),
    (r"\bclick\s+(?:my\s+)?(?:profile|link)\b", "Affiliate / Spam Link", "Directs users to external links or profile"),
    (r"\blink\s+in\s+bio\b", "Affiliate / Spam Link", "Common social/affiliate spam redirection"),
    (r"\b(?:promo|discount|vip)\s+code\b", "Promotional / Affiliate", "Mentions promotional or referral codes"),
    (r"\buse\s+code\b", "Promotional / Affiliate", "Includes referral or coupon solicitation"),
    (r"\b(?:free|complimentary)\s+(?:in\s+exchange|sample|gift)\b", "Incentivized Review", "Indicates product was received free for review"),
    (r"\bin\s+exchange\s+for\s+(?:an?\s+)?(?:honest|glowing|five\s+star)?\s*review\b", "Incentivized Review", "Discloses incentivized review exchange"),
    (r"\bsponsored\s+review\b", "Incentivized Review", "Explicitly marked as sponsored"),
    (r"\blimited\s+time\s+offer\b", "Promotional Urgency", "Marketing scarcity phrasing uncommon in authentic reviews"),
    (r"\bwhile\s+supplies\s+last\b", "Promotional Urgency", "Sales-copy urgency phrasing"),
    (r"\bmoney\s+back\b", "Promotional Guarantee", "Sales guarantee language typical of ad copy"),
    (r"\b100%\s+(?:recommended|satisfied|authentic|guaranteed|worth)\b", "Absolute Guarantee", "Unqualified 100% guarantee wording"),
    (r"\b1000%\b|\b100/10\b|\b10/10\b", "Exaggerated Rating", "Hyperbolic numerical rating claim"),
    (r"\bA\+{2,}\b", "Spam Rating Tag", "Auction-style spam rating shorthand (A+++)"),
]

HYPE_PATTERNS: List[Tuple[str, str, str]] = [
    (r"\bbest\s+(?:product|item|thing|purchase|deal|investment)\s+ever\b", "Extreme Superlative", "Sweeping absolute superlative without product specifics"),
    (r"\blife[\s-]+changing\b", "Hyperbolic Hype", "Overstated emotional hype disproportionate to typical usage"),
    (r"\bmiracle\s+(?:product|formula|cure|serum)\b", "Hyperbolic Hype", "Miracle-claim phrasing common in deceptive ads"),
    (r"\bin\s+the\s+(?:entire\s+)?(?:world|universe|galaxy|history)\b", "Hyperbolic Hype", "Universal exaggeration rarely seen in grounded feedback"),
    (r"\bzero\s+(?:flaws|downsides|complaints)\b", "Absolute Claim", "Unconditional perfection claim without nuance"),
    (r"\bguaranteed\s+(?:perfection|results|satisfaction)\b", "Absolute Claim", "Marketing guarantee language"),
    (r"\bblows\s+every\s+competitor\b", "Competitive Hype", "Ad-style comparative claim"),
    (r"\bexceeds\s+every\s+expectation\b", "Template Praise", "Generic boilerplate praise template"),
    (r"\bgame\s+changer\b", "Marketing Buzzword", "Common promotional buzzword"),
    (r"\bworth\s+every\s+(?:single\s+)?(?:penny|cent)\b", "Template Praise", "Overused boilerplate endorsement phrase"),
    (r"\bdo\s+not\s+think\s+twice\b|\bdon'?t\s+hesitate\b", "High-Pressure CTA", "Persuasive sales urgency"),
    (r"\bscam\s+alert\b|\btotal\s+scam\b|\bworst\s+garbage\b", "Extreme Attack", "All-caps or inflammatory smear phrasing"),
]

CONTRAST_AND_NUANCE_WORDS = {
    "however", "although", "though", "except", "minor", "slightly", "bit",
    "tradeoff", "downside", "wish", "whereas", "unless", "despite", "initially",
    "expected", "fair", "reasonable", "decent", "okay", "overall", "note",
}

SPECIFICITY_REGEXES = [
    r"\b\d+(?:\.\d+)?\s*(?:hours?|hrs?|minutes?|mins?|days?|weeks?|months?|years?|miles?|inches?|inch|cm|mm|oz|lbs?|pounds?|gb|mbps|hz|psi|w|watts?|l|liters?|degrees?|%)\b",
    r"\b(?:bought|ordered|purchased|installed|used|tested|washed|charged|paired|returned|replaced|exchanged)\b",
    r"\b(?:battery|zipper|stitching|hinge|cable|strap|cushion|screen|lid|seal|button|firmware|packaging|handle|fabric|sizing)\b",
]


def tokenize_words(text: str) -> List[str]:
    return re.findall(r"[A-Za-z0-9']+", text)


def split_sentences(text: str) -> List[str]:
    parts = [s.strip() for s in re.split(r"[.!?]+", text) if s.strip()]
    return parts if parts else ([text.strip()] if text.strip() else [])


def compute_sentiment(text: str) -> Dict[str, Any]:
    """Compute sentiment using NLTK VADER when available, else built-in lexicon."""
    if NLTK_AVAILABLE and _VADER_ANALYZER is not None:
        scores = _VADER_ANALYZER.polarity_scores(text)
        compound = float(scores["compound"])
        pos = float(scores["pos"])
        neg = float(scores["neg"])
    else:
        tokens = [t.lower() for t in tokenize_words(text)]
        pos_sum = 0.0
        neg_sum = 0.0
        negation_active = False
        for tok in tokens:
            if tok in {"not", "no", "never", "neither", "hardly", "barely", "didn't", "doesn't", "isn't", "wasn't", "couldn't", "wouldn't"}:
                negation_active = True
                continue
            val = POSITIVE_LEXICON.get(tok, 0.0) + NEGATIVE_LEXICON.get(tok, 0.0)
            if val != 0.0:
                if negation_active:
                    val *= -0.6
                    negation_active = False
                if val > 0:
                    pos_sum += val
                else:
                    neg_sum += abs(val)
            else:
                negation_active = False

        exclam_boost = min(text.count("!") * 0.15, 0.9)
        net = pos_sum - neg_sum
        if net > 0:
            net += exclam_boost
        elif net < 0:
            net -= exclam_boost
        denom = pos_sum + neg_sum + 4.0
        compound = max(-1.0, min(1.0, net / math.sqrt(denom * denom + 1.0)))
        total_em = pos_sum + neg_sum + 1e-6
        pos = pos_sum / (total_em + len(tokens) * 0.4)
        neg = neg_sum / (total_em + len(tokens) * 0.4)

    has_both = pos > 0.08 and neg > 0.08
    if has_both and abs(compound) < 0.45:
        label = "Mixed"
    elif compound >= 0.2:
        label = "Positive"
    elif compound <= -0.2:
        label = "Negative"
    else:
        label = "Neutral"

    extremity = abs(compound)
    polarity_percent = round((compound + 1.0) * 50.0, 1)

    return {
        "label": label,
        "score": round(compound, 3),
        "polarity_percent": polarity_percent,
        "extremity": round(extremity, 3),
        "has_mixed_signals": has_both,
    }


def extract_review_signals(text: str) -> Dict[str, Any]:
    """Extract comprehensive linguistic, structural, repetition, and suspicious keyword signals."""
    cleaned = text.strip()
    words = tokenize_words(cleaned)
    lower_words = [w.lower() for w in words]
    sentences = split_sentences(cleaned)

    word_count = len(words)
    char_count = len(cleaned)
    sentence_count = len(sentences)
    avg_word_length = round(sum(len(w) for w in words) / max(word_count, 1), 2)
    avg_sentence_length = round(word_count / max(sentence_count, 1), 2)

    # Lexical diversity & abnormal repetition
    content_words = [w for w in lower_words if w not in _STOPWORDS and len(w) > 2]
    unique_words = set(lower_words)
    lexical_diversity = round(len(unique_words) / max(word_count, 1), 3)

    content_counts = Counter(content_words)
    repeated_words: List[Tuple[str, int]] = [
        (w, c) for w, c in content_counts.items()
        if c >= 3 or (word_count <= 25 and c >= 2 and w in POSITIVE_LEXICON or w in NEGATIVE_LEXICON)
    ]
    # Also detect immediate consecutive word repetition ("great great great", "best best")
    consecutive_repeats = re.findall(r"\b([A-Za-z]{2,})\s+\1\b", cleaned, flags=re.IGNORECASE)
    consecutive_counter = Counter(w.lower() for w in consecutive_repeats)

    repetition_score = 0.0
    if word_count > 0:
        excess_repeats = sum(max(0, c - 1) for _, c in repeated_words) + len(consecutive_repeats) * 2
        repetition_score = min(1.0, excess_repeats / max(word_count * 0.35, 3.0))

    # Formatting anomalies
    alpha_chars = [c for c in cleaned if c.isalpha()]
    upper_chars = [c for c in alpha_chars if c.isupper()]
    uppercase_ratio = round(len(upper_chars) / max(len(alpha_chars), 1), 3)

    all_caps_tokens = [
        w for w in words
        if len(w) >= 3 and w.isupper() and w.isalpha() and w not in {"USB", "LED", "IPS", "CPU", "GPS", "ANC", "CAD", "PDF", "VIP", "DIY", "HD", "4K", "PSI", "ISO", "HEPA"}
    ]
    exclamation_count = cleaned.count("!")
    multi_exclam_count = len(re.findall(r"!{2,}", cleaned))
    exclamation_density = min(1.0, exclamation_count / max(sentence_count * 1.5, 2.0))

    # Promotional & Hype pattern matches
    suspicious_keywords: List[Dict[str, Any]] = []
    seen_phrases = set()

    for pattern, category, reason in PROMOTIONAL_PATTERNS:
        matches = re.findall(pattern, cleaned, flags=re.IGNORECASE)
        if matches:
            phrase = matches[0] if isinstance(matches[0], str) else str(matches[0])
            key = phrase.lower()
            if key not in seen_phrases:
                seen_phrases.add(key)
                suspicious_keywords.append({
                    "phrase": phrase,
                    "category": category,
                    "reason": reason,
                    "severity": "high",
                    "occurrences": len(matches),
                })

    for pattern, category, reason in HYPE_PATTERNS:
        matches = re.findall(pattern, cleaned, flags=re.IGNORECASE)
        if matches:
            phrase = matches[0] if isinstance(matches[0], str) else str(matches[0])
            key = phrase.lower()
            if key not in seen_phrases:
                seen_phrases.add(key)
                suspicious_keywords.append({
                    "phrase": phrase,
                    "category": category,
                    "reason": reason,
                    "severity": "medium" if "Template" in category or "Buzzword" in category else "high",
                    "occurrences": len(matches),
                })

    # Add repeated words as suspicious keywords
    for word_tok, cnt in repeated_words:
        if word_tok not in seen_phrases and (cnt >= 3 or word_tok in consecutive_counter):
            seen_phrases.add(word_tok)
            suspicious_keywords.append({
                "phrase": word_tok,
                "category": "Word Repetition",
                "reason": f"Repeated {cnt} times, indicating unnatural or padded phrasing",
                "severity": "high" if word_tok in consecutive_counter or cnt >= 4 else "medium",
                "occurrences": cnt,
            })

    for word_tok in all_caps_tokens[:5]:
        if word_tok.lower() not in seen_phrases and len(word_tok) >= 4:
            seen_phrases.add(word_tok.lower())
            suspicious_keywords.append({
                "phrase": word_tok,
                "category": "Formatting Anomaly",
                "reason": "Excessive ALL-CAPS emphasis often found in promotional or emotional spam",
                "severity": "medium",
                "occurrences": cleaned.count(word_tok),
            })

    # Specificity & balanced nuance score (higher = more grounded/authentic)
    specificity_hits = sum(
        len(re.findall(rx, cleaned, flags=re.IGNORECASE)) for rx in SPECIFICITY_REGEXES
    )
    nuance_hits = sum(1 for w in lower_words if w in CONTRAST_AND_NUANCE_WORDS)
    raw_specificity = min(1.0, (specificity_hits * 0.18 + nuance_hits * 0.22))
    # Very short reviews lack grounding
    if word_count < 12:
        raw_specificity *= 0.5
    specificity_score = round(raw_specificity, 3)

    sentiment = compute_sentiment(cleaned)

    # Numeric vector for ML pipeline
    promo_count = sum(1 for k in suspicious_keywords if "Promotional" in k["category"] or "Affiliate" in k["category"] or "Incentivized" in k["category"] or "Urgency" in k["category"])
    hype_count = sum(1 for k in suspicious_keywords if "Hype" in k["category"] or "Superlative" in k["category"] or "Absolute" in k["category"] or "Template" in k["category"] or "Attack" in k["category"])

    feature_vector = [
        min(word_count / 120.0, 1.5),
        lexical_diversity,
        repetition_score,
        uppercase_ratio,
        min(len(all_caps_tokens) / 5.0, 1.5),
        min(exclamation_count / 6.0, 1.5),
        min(multi_exclam_count / 3.0, 1.5),
        min(promo_count / 3.0, 1.5),
        min(hype_count / 3.0, 1.5),
        specificity_score,
        min(nuance_hits / 3.0, 1.0),
        sentiment["extremity"],
        1.0 if sentiment["has_mixed_signals"] else 0.0,
        1.0 if word_count < 15 else 0.0,
    ]

    return {
        "sentiment": sentiment,
        "structure": {
            "word_count": word_count,
            "char_count": char_count,
            "sentence_count": sentence_count,
            "avg_word_length": avg_word_length,
            "avg_sentence_length": avg_sentence_length,
            "lexical_diversity": lexical_diversity,
            "exclamation_count": exclamation_count,
            "uppercase_ratio": uppercase_ratio,
            "specificity_score": specificity_score,
        },
        "repetition_score": round(repetition_score, 3),
        "exclamation_density": round(exclamation_density, 3),
        "all_caps_count": len(all_caps_tokens),
        "promo_count": promo_count,
        "hype_count": hype_count,
        "nuance_hits": nuance_hits,
        "specificity_hits": specificity_hits,
        "suspicious_keywords": suspicious_keywords,
        "feature_vector": feature_vector,
    }
