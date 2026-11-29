import os
_envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
if os.path.exists(_envf):
    for _l in open(_envf):
        if '=' in _l and not _l.startswith('#'):
            _k, _v = _l.rstrip('\n').split('=', 1); os.environ.setdefault(_k, _v)

import requests
import json
from datetime import date

# --- Configuration ---
DOJO_URL = "http://localhost:8080"
API_KEY = os.getenv("API_KEY", "")
ENGAGEMENT_ID = 1  # <-- À REMPLACER avec ton vrai ID d'engagement

HEADERS = {
    "Authorization": f"Token {API_KEY}",
    "Content-Type": "application/json"
}

# --- Étape 1 : Créer un Test dans l'Engagement ---
test_payload = {
    "engagement": ENGAGEMENT_ID,
    "title": "Redis Vulners Scan - API Import",
    "test_type": 1,  # 1 = "Generic Findings Import" en général, sinon on ajuste après vérif
    "environment": 1,  # 1 = "Development" en général
    "target_start": str(date.today()),
    "target_end": str(date.today())
}

# On récupère dynamiquement les bons IDs de test_type et environment pour éviter les erreurs
test_types = requests.get(f"{DOJO_URL}/api/v2/test_types/?name=Generic Findings Import", headers=HEADERS).json()
envs = requests.get(f"{DOJO_URL}/api/v2/development_environments/?name=Development", headers=HEADERS).json()

if test_types["count"] > 0:
    test_payload["test_type"] = test_types["results"][0]["id"]
if envs["count"] > 0:
    test_payload["environment"] = envs["results"][0]["id"]

resp = requests.post(f"{DOJO_URL}/api/v2/tests/", headers=HEADERS, json=test_payload)
print("Création du Test:", resp.status_code)
if resp.status_code != 201:
    print(resp.text)
    exit(1)

test_id = resp.json()["id"]
print(f"Test créé avec ID: {test_id}")

# --- Étape 2 : Findings à importer ---
findings = [
    {"title": "Redis 4.0.14 - CVE-2021-21309 (Integer Overflow)", "severity": "High", "cve": "CVE-2021-21309", "cwe": 190,
     "description": "Redis 4.0.14 detected via Nmap on port 6379. Vulnerable to CVE-2021-21309, an integer overflow vulnerability.",
     "mitigation": "Upgrade Redis to the latest patched version and enable authentication (requirepass)."},
    {"title": "Redis 4.0.14 - CVE-2020-14147 (Lua Sandbox Escape)", "severity": "High", "cve": "CVE-2020-14147", "cwe": 94,
     "description": "Redis 4.0.14 vulnerable to CVE-2020-14147, a Lua sandbox escape vulnerability.",
     "mitigation": "Upgrade Redis and restrict Lua scripting access."},
    {"title": "Redis 4.0.14 - CVE-2021-32761 (Integer Overflow BITFIELD)", "severity": "High", "cve": "CVE-2021-32761", "cwe": 190,
     "description": "Redis 4.0.14 vulnerable to CVE-2021-32761, integer overflow on 32-bit systems via BITFIELD command.",
     "mitigation": "Upgrade Redis to a patched version."},
    {"title": "Redis 4.0.14 - CVE-2018-12453 (Denial of Service)", "severity": "High", "cve": "CVE-2018-12453", "cwe": 674,
     "description": "Redis 4.0.14 vulnerable to CVE-2018-12453, a stack-based buffer overflow / DoS vulnerability.",
     "mitigation": "Upgrade Redis to a patched version."},
    {"title": "Redis 4.0.14 - EDB-ID:44908 (Known Exploit Available)", "severity": "High", "cwe": 94,
     "description": "Public exploit available on Exploit-DB for Redis 4.0.14. Exploit code exists in the wild.",
     "mitigation": "Upgrade Redis and restrict network access to trusted hosts only."},
    {"title": "Redis 4.0.14 - CVE-2021-3470 (Lua Library Integer Overflow)", "severity": "Medium", "cve": "CVE-2021-3470", "cwe": 94,
     "description": "Redis 4.0.14 vulnerable to CVE-2021-3470, Lua cjson library integer overflow.",
     "mitigation": "Upgrade Redis and restrict Lua scripting access."},
    {"title": "Redis 4.0.14 - No Authentication Required (Unauthenticated Access)", "severity": "Critical", "cwe": 306,
     "description": "Redis instance on port 6379 is accessible without any authentication (requirepass not set). Anyone with network access can read/write all data, execute Lua scripts, or use CONFIG to write arbitrary files.",
     "mitigation": "Enable 'requirepass' in redis.conf, bind Redis to localhost or a trusted internal network only, and restrict port 6379 with a firewall."}
]

# --- Étape 3 : Pousser chaque Finding ---
created = 0
for f in findings:
    payload = {
        "title": f["title"],
        "description": f["description"],
        "severity": f["severity"],
        "mitigation": f["mitigation"],
        "cwe": f.get("cwe"),
        "test": test_id,
        "found_by": [],
        "active": True,
        "verified": True,
        "date": str(date.today()),
        "numerical_severity": {"Critical": "S0", "High": "S1", "Medium": "S2", "Low": "S3", "Info": "S4"}[f["severity"]]
    }
    if f.get("cve"):
        payload["cve"] = f["cve"]

    r = requests.post(f"{DOJO_URL}/api/v2/findings/", headers=HEADERS, json=payload)
    if r.status_code == 201:
        created += 1
        print(f"✔ Finding créé: {f['title']}")
    else:
        print(f"✘ Échec pour {f['title']}: {r.status_code} - {r.text}")

print(f"\n{created}/{len(findings)} findings créés avec succès.")
