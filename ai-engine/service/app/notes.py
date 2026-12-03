"""Format the AI analysis as a DefectDojo note, and parse it back (used by the dashboard)."""
import json
import re

from . import config

DATA_PREFIX = "VOC-AI-DATA: "


def build_note(finding: dict, score: dict, remediation: dict | None, features: dict | None = None) -> str:
    f = score["factors"]
    w = score["weights"]
    lines = [
        f"{config.NOTE_MARKER} Risk score {score['risk_score']}/10 - {score['risk_level']} - "
        f"Priority {score['priority']} ({score['priority_label']})",
        "",
        f"Method: {score['method']} (rules priority {score['rules_priority']}"
        + (f", ML priority {score['ml_priority']})" if score.get("ml_priority") else ")"),
        "Factors:",
        f"- CVSS {f['cvss']} x {w['cvss']} ({score['factor_sources']['cvss']})",
        f"- Exploitability {f['exploitability']} x {w['exploitability']} ({score['factor_sources']['exploitability']})",
        f"- Asset criticality {f['asset_criticality']} x {w['asset_criticality']} ({score['factor_sources']['asset_criticality']})",
        f"- Network exposure {f['exposure']} x {w['exposure']} ({score['factor_sources']['exposure']})",
    ]
    if remediation:
        lines += ["", f"Remediation ({remediation['source']}, {remediation['seconds']} s):", remediation["text"]]
    else:
        lines += ["", f"No LLM remediation: score below threshold {config.LLM_MIN_SCORE}."]
    data = {
        "finding_id": finding.get("id"),
        "risk_score": score["risk_score"],
        "risk_level": score["risk_level"],
        "priority": score["priority"],
        "method": score["method"],
        "host": (features or {}).get("host"),
        "port": (features or {}).get("port"),
        "factors": f,
        "llm_source": remediation["source"] if remediation else None,
        "llm_seconds": remediation["seconds"] if remediation else None,
    }
    lines += ["", DATA_PREFIX + json.dumps(data, separators=(",", ":"))]
    return "\n".join(lines)


def parse_note(entry: str) -> dict | None:
    if not entry or config.NOTE_MARKER not in entry:
        return None
    m = re.search(re.escape(DATA_PREFIX) + r"(\{.*\})", entry)
    if not m:
        return None
    try:
        data = json.loads(m.group(1))
    except json.JSONDecodeError:
        return None
    rem = re.search(r"Remediation \(([^,]+), [^)]*\):\n([\s\S]*?)\n\n" + re.escape(DATA_PREFIX), entry)
    data["remediation"] = rem.group(2).strip() if rem else None
    return data


def latest_ai_note(notes: list[dict]) -> dict | None:
    for note in sorted(notes, key=lambda n: n.get("date") or "", reverse=True):
        parsed = parse_note(note.get("entry", ""))
        if parsed:
            parsed["note_id"] = note.get("id")
            parsed["date"] = note.get("date")
            return parsed
    return None
