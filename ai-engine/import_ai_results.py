import os
_envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
if os.path.exists(_envf):
    for _l in open(_envf):
        if '=' in _l and not _l.startswith('#'):
            _k, _v = _l.rstrip('\n').split('=', 1); os.environ.setdefault(_k, _v)

import json
import psycopg2


conn = psycopg2.connect(
    host="localhost",
    database="voc_db",
    user=os.getenv("DB_USER", "voc_user"),
    password=os.getenv("DB_PASSWORD", "")
)

cur = conn.cursor()

with open("ai_results.json") as f:
    data = json.load(f)


for vuln in data:
    cur.execute("""
        INSERT INTO vulnerabilities
        (
            vulnerability,
            severity_score,
            exploitability_score,
            business_impact_score,
            urgency_score,
            priority,
            risk_summary,
            remediation
        )
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
    """,
    (
        vuln.get("vulnerability"),
        vuln.get("severity_score"),
        vuln.get("exploitability_score"),
        vuln.get("business_impact_score"),
        vuln.get("urgency_score"),
        vuln.get("priority"),
        vuln.get("risk_summary"),
        "\n".join(vuln.get("remediation", []))
    ))


conn.commit()

cur.close()
conn.close()

print("[+] AI results imported successfully")

