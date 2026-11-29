"""Risk scoring: interpretable weighted rules (always available, CDC section 6 fallback)
plus an optional Random Forest classifier trained on manually labelled findings."""
import os

WEIGHTS = {"cvss": 0.40, "exploitability": 0.25, "asset_criticality": 0.20, "exposure": 0.15}
FEATURE_ORDER = ["cvss", "exploitability", "asset_criticality", "exposure", "severity_num"]
RULES_VERSION = "rules-v1"


def rules_score(features: dict) -> float:
    score = sum(features[name] * weight for name, weight in WEIGHTS.items())
    # A finding with no severity at all (informational) is capped so it never outranks real issues.
    if features.get("severity_num", 0) == 0:
        score = min(score, 3.9)
    return round(min(max(score, 0.0), 10.0), 2)


def priority_from_score(score: float) -> str:
    if score >= 8.5:
        return "P1"
    if score >= 7.0:
        return "P2"
    if score >= 4.0:
        return "P3"
    return "P4"


PRIORITY_LABEL = {"P1": "Immediate (< 7 days)", "P2": "High (< 30 days)", "P3": "Planned (< 90 days)", "P4": "Monitor"}


def level_from_score(score: float) -> str:
    if score >= 9:
        return "CRITICAL"
    if score >= 7:
        return "HIGH"
    if score >= 4:
        return "MEDIUM"
    return "LOW"


class RiskModel:
    """Wraps the optional scikit-learn model. Falls back to rules when absent or failing."""

    def __init__(self, path: str):
        self.path = path
        self.model = None
        self.error = None
        if path and os.path.exists(path):
            try:
                import joblib
                self.model = joblib.load(path)
            except Exception as exc:  # corrupted file, sklearn version mismatch...
                self.error = str(exc)

    @property
    def loaded(self) -> bool:
        return self.model is not None

    def predict(self, features: dict) -> str | None:
        if not self.model:
            return None
        try:
            row = [[features[name] for name in FEATURE_ORDER]]
            return str(self.model.predict(row)[0])
        except Exception as exc:
            self.error = str(exc)
            return None


def score_finding(features: dict, model: RiskModel | None = None) -> dict:
    score = rules_score(features)
    rules_priority = priority_from_score(score)
    ml_priority = model.predict(features) if model else None
    return {
        "risk_score": score,
        "risk_level": level_from_score(score),
        "priority": ml_priority or rules_priority,
        "priority_label": PRIORITY_LABEL[ml_priority or rules_priority],
        "rules_priority": rules_priority,
        "ml_priority": ml_priority,
        "method": "random-forest" if ml_priority else RULES_VERSION,
        "weights": WEIGHTS,
        "factors": {k: features[k] for k in ("cvss", "exploitability", "asset_criticality", "exposure")},
        "factor_sources": features["sources"],
    }
