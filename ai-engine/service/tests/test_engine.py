import json

import pytest

from app import features as feat, llm, notes, scoring

OPENVAS_REDIS = {
    "id": 186, "severity": "High", "test": 49, "known_exploited": False, "epss_score": None,
    "title": "Redis Server No Password (TCP)_192.168.100.21_6379/tcp",
    "description": "**Name**: Redis Server No Password (TCP)\n**Host**: 192.168.100.21\n**Port**: 6379/tcp\n"
                   "**Threat**: High\n**Severity**: 7.5\n**Description**: Redis Server is not protected with a password.",
    "vulnerability_ids": [],
}
NMAP_CVE = {
    "id": 300, "severity": "High", "known_exploited": False, "epss_score": None,
    "title": "Redis key-value store 4.0.14 - CVE-2021-21309 (port 6379)",
    "description": "Detected via Nmap+vulners on port 6379. Service: Redis key-value store 4.0.14. "
                   "Reference: https://vulners.com/cve/CVE-2021-21309",
    "vulnerability_ids": [{"vulnerability_id": "CVE-2021-21309"}],
}
INFO = {"id": 1, "severity": "Info", "title": "OS Detection Consolidation and Reporting_192.168.100.21_general/tcp",
        "description": "**Host**: 192.168.100.21\n**Port**: general/tcp\n**Severity**: 0.0"}


def test_openvas_features():
    x = feat.build_features(OPENVAS_REDIS)
    assert x["cvss"] == 7.5 and x["sources"]["cvss"] == "openvas_severity"
    assert x["port"] == 6379 and x["host"] == "192.168.100.21"
    assert x["exploitability"] == 9.0  # no password = trivially exploitable
    assert x["exposure"] == 9.0


def test_nmap_features_cve_and_severity_fallback():
    x = feat.build_features(NMAP_CVE)
    assert x["cves"] == ["CVE-2021-21309"]
    assert x["sources"]["cvss"] == "severity_label" and x["cvss"] == 8.0
    assert x["exploitability"] == 4.0


def test_kev_wins():
    x = feat.build_features({**NMAP_CVE, "known_exploited": True})
    assert x["exploitability"] == 10.0


def test_asset_override_and_product():
    assert feat.asset_criticality(OPENVAS_REDIS, None, {"192.168.100.21": "very high"})[0] == 10.0
    assert feat.asset_criticality(OPENVAS_REDIS, "low", {})[0] == 3.0
    assert feat.asset_criticality(OPENVAS_REDIS, None, {})[0] == 5.0


def test_rules_score_and_priority():
    s = scoring.score_finding(feat.build_features(OPENVAS_REDIS))
    # 7.5*.40 + 9*.25 + 5*.20 + 9*.15 = 3 + 2.25 + 1 + 1.35 = 7.6
    assert s["risk_score"] == 7.6 and s["priority"] == "P1" and s["rules_priority"] == "P1" and s["method"] == scoring.RULES_VERSION


def test_info_is_capped():
    s = scoring.score_finding(feat.build_features(INFO))
    assert s["risk_score"] <= 3.9 and s["priority"] == "P4"


def test_note_roundtrip():
    x = feat.build_features(OPENVAS_REDIS)
    s = scoring.score_finding(x)
    rem = {"text": "1. Set requirepass\n2. Bind 127.0.0.1", "source": "ollama:mistral", "seconds": 12.3, "fallback": False}
    entry = notes.build_note(OPENVAS_REDIS, s, rem)
    parsed = notes.parse_note(entry)
    assert parsed["risk_score"] == 7.6 and parsed["priority"] == "P1"
    assert parsed["remediation"].startswith("1. Set requirepass")
    latest = notes.latest_ai_note([{"id": 1, "entry": "human note", "date": "2026-11-29T10:00"},
                                   {"id": 2, "entry": entry, "date": "2026-11-29T11:00"}])
    assert latest["note_id"] == 2


def test_llm_fallback_template(monkeypatch):
    monkeypatch.setattr(llm.config, "OLLAMA_URL", "http://127.0.0.1:9")  # nothing listens there
    x = feat.build_features(OPENVAS_REDIS)
    out = llm.generate_remediation(OPENVAS_REDIS, x, scoring.score_finding(x))
    assert out["fallback"] is True and "requirepass" in out["text"]


def test_prompt_contains_context():
    x = feat.build_features(NMAP_CVE)
    p = llm.build_prompt(NMAP_CVE, x, scoring.score_finding(x))
    assert "CVE-2021-21309" in p and "6379" in p and "Reference fix:" in p


def test_api_analyze_writes_note(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main

    written = []
    monkeypatch.setattr(main.dojo, "finding", lambda fid: OPENVAS_REDIS)
    monkeypatch.setattr(main.dojo, "product_criticality", lambda f: None)
    monkeypatch.setattr(main.dojo, "notes", lambda fid: [])
    monkeypatch.setattr(main.dojo, "add_note", lambda fid, entry: written.append(entry) or {"id": 99})
    monkeypatch.setattr(main.llm, "generate_remediation",
                        lambda f, x, s: {"text": "patch", "source": "ollama:mistral", "seconds": 1.0, "fallback": False})
    client = TestClient(main.app)
    r = client.post("/findings/186/analyze")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["note_id"] == 99 and body["priority"] == "P1" and body["llm"]["source"] == "ollama:mistral"
    assert "[VOC-AI]" in written[0]
    # second call is skipped because a note already exists
    monkeypatch.setattr(main.dojo, "notes", lambda fid: [{"id": 99, "entry": written[0], "date": "x"}])
    assert client.post("/findings/186/analyze").json()["status"].startswith("skipped")


def test_api_key(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main
    monkeypatch.setattr(main.config, "API_KEY", "s3cret")
    monkeypatch.setattr(main.dojo, "finding", lambda fid: OPENVAS_REDIS)
    monkeypatch.setattr(main.dojo, "product_criticality", lambda f: None)
    client = TestClient(main.app)
    assert client.get("/findings/186/score").status_code == 401
    assert client.get("/findings/186/score", headers={"X-API-Key": "s3cret"}).status_code == 200


def test_train_model(tmp_path):
    import csv, random
    from tools import train_model
    random.seed(1)
    path = tmp_path / "d.csv"
    with open(path, "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["cvss", "exploitability", "asset_criticality", "exposure",
                                           "severity_num", "rules_priority", "manual_priority"])
        w.writeheader()
        for _ in range(60):
            x = {"cvss": round(random.uniform(0, 10), 1), "exploitability": random.choice([2, 4, 8.5, 9, 10]),
                 "asset_criticality": random.choice([3, 5, 8]), "exposure": random.choice([3, 6, 9])}
            x["severity_num"] = 4 if x["cvss"] >= 9 else 3 if x["cvss"] >= 7 else 2 if x["cvss"] >= 4 else 1
            p = scoring.priority_from_score(scoring.rules_score(x))
            w.writerow({**x, "rules_priority": p, "manual_priority": p})
    model_path = str(tmp_path / "m.joblib")
    train_model.main(str(path), model_path)
    report = json.load(open(model_path.replace(".joblib", "_report.json")))
    assert report["rules_accuracy"] == 1.0 and 0 <= report["rf_accuracy"] <= 1


def test_default_credentials_count_as_trivially_exploitable():
    f = {"title": "Apache ActiveMQ Web Console Default / No Credentials", "severity": "Critical",
         "description": "**Severity**: 10.0\nThe web console uses default credentials admin:admin.", "file_path": "10.0.2.15:8161"}
    score, src = feat.exploitability(f)
    assert score == 9.0 and "no authentication" in src


def test_llm_uses_fallback_model(monkeypatch):
    calls = []

    def fake(model, prompt, timeout):
        calls.append(model)
        if model == "mistral":
            raise llm.requests.Timeout("read timeout")
        return "1. Upgrade"
    monkeypatch.setattr(llm, "_ollama", fake)
    monkeypatch.setattr(llm.config, "OLLAMA_MODEL", "mistral")
    monkeypatch.setattr(llm.config, "OLLAMA_FALLBACK_MODEL", "phi3:mini")
    x = feat.build_features(OPENVAS_REDIS)
    out = llm.generate_remediation(OPENVAS_REDIS, x, scoring.score_finding(x))
    assert calls == ["mistral", "phi3:mini"] and out["source"] == "ollama:phi3:mini" and out["fallback"] is True


def test_label_sheet_roundtrip(tmp_path):
    from tools import label_sheet
    ds = tmp_path / "dataset.csv"
    ds.write_text("finding_id,title,severity,host,port,cves,cvss,rules_score,manual_priority\n"
                  "1,Redis,High,h,6379,,7.5,7.6,\n2,ICMP,Info,h,,,0,2.8,\n", encoding="utf-8")
    sheet = tmp_path / "sheet.csv"
    label_sheet.make(str(ds), str(sheet))
    text = sheet.read_text(encoding="utf-8")
    assert "rules_score" not in text and "cvss" not in text
    sheet.write_text(text.replace("Redis,High,h,6379,,", "Redis,High,h,6379,,p2").replace(",h,,,\n", ",h,,,P4\n"), encoding="utf-8")
    out = tmp_path / "out.csv"
    label_sheet.merge(str(ds), str(sheet), str(out))
    assert "P2" in out.read_text() and "P4" in out.read_text() and "7.6" in out.read_text()


def test_label_cli_groups_and_saves(tmp_path, monkeypatch):
    from tools import label_cli
    src = tmp_path / "sheet.csv"
    src.write_text("finding_id,title,severity,host,port,cves,manual_priority\n"
                   "1,TCP Timestamps_10.0.2.15_general/tcp,Info,10.0.2.15,,,\n"
                   "2,TCP Timestamps_10.0.2.16_general/tcp,Info,10.0.2.16,,,\n"
                   "3,Redis Server No Password,High,10.0.2.15,6379,,\n", encoding="utf-8")
    answers = iter(["4", "1"])
    monkeypatch.setattr("builtins.input", lambda _: next(answers))
    dst = tmp_path / "done.csv"
    label_cli.main(str(src), str(dst))
    out = dst.read_text()
    assert out.count("P4") == 2 and "P1" in out


def test_rules_v2_escalation():
    base = {"cvss": 7.5, "exploitability": 9.0, "asset_criticality": 5.0, "exposure": 9.0, "severity_num": 3}
    assert scoring.rules_priority(base, scoring.rules_score(base)) == "P1"          # no auth on exposed redis
    cve = {**base, "cvss": 8.0, "exploitability": 4.0}
    assert scoring.rules_priority(cve, scoring.rules_score(cve)) == "P2"            # high CVE on exposed port
    info = {**base, "severity_num": 0}
    assert scoring.rules_priority(info, scoring.rules_score(info)) == "P4"          # info never escalated


def test_prompt_is_grounded_on_reference_fix():
    x = feat.build_features(OPENVAS_REDIS)
    p = llm.build_prompt(OPENVAS_REDIS, x, scoring.score_finding(x))
    assert "Reference fix: Set `requirepass`" in p and "Do not invent versions" in p


def test_truncated_llm_plan_is_completed_from_template():
    cut = "Risk: Redis 4.0.14 is reachable without a password.\n\nFix:\n1. Update Redis to\n2."
    text, completed = llm.complete_sections(cut, OPENVAS_REDIS, truncated=True)
    assert completed is True
    assert text.startswith("Risk: Redis 4.0.14 is reachable without a password.")
    assert "requirepass" in text and "Verify: Re-scan" in text


def test_complete_llm_plan_is_kept():
    full = ("**Risk:** Unauthenticated Redis lets attackers run commands.\n"
            "**Fix:** Set requirepass and bind Redis to the internal interface only.\n"
            "**Verify:** redis-cli -h host ping must return NOAUTH.")
    text, completed = llm.complete_sections(full, OPENVAS_REDIS)
    assert completed is False and "bind Redis" in text and "Verify: Re-scan" in text


def test_default_credentials_template_wins_over_product_template():
    from app.llm import template_remediation
    text = template_remediation({"title": "Apache ActiveMQ Web Console Default / No Credentials (HTTP)_10.0.2.15_8161/tcp"})
    assert "default account passwords" in text and "Upgrade" not in text


def test_unfinished_fix_sentence_is_replaced_by_template():
    from app.llm import complete_sections
    finding = {"title": "Apache ActiveMQ Web Console Default / No Credentials (HTTP)"}
    text, completed = complete_sections("Risk: Default credentials give full console access.\nFix: Upgrade and block access to port", finding)
    assert completed and "default account passwords" in text and "to port\n" not in text
