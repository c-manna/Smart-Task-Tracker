import re

def _clean_whitespace(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip()

def suggest_title(text: str) -> str:
    """
    Deterministic fake title:
    - take first sentence (up to . ! ? or newline)
    - fallback to first 8 words
    - cap length
    """
    t = _clean_whitespace(text)
    # First "sentence-ish" chunk
    m = re.split(r"[.!?\n]", t, maxsplit=1)
    candidate = _clean_whitespace(m[0]) if m else t
    if not candidate:
        candidate = t

    words = candidate.split(" ")
    if len(words) > 10:
        candidate = " ".join(words[:10])
    if len(candidate) > 80:
        candidate = candidate[:80].rstrip()
    return candidate or "New Task"

def suggest_priority(text: str) -> int:
    """
    Deterministic fake priority:
    - High (1): urgent / asap / immediately / today / production / down / outage / error
    - Medium (2): default
    - Low (3): later / someday / optional / nice to have
    """
    t = _clean_whitespace(text).lower()

    high_terms = ["urgent", "asap", "immediately", "today", "prod", "production", "down", "outage", "error", "fail", "blocked"]
    low_terms = ["later", "someday", "optional", "nice to have", "when possible"]

    if any(term in t for term in high_terms):
        return 1
    if any(term in t for term in low_terms):
        return 3
    return 2
