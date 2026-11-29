#!/usr/bin/env python3
import os
_envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
if os.path.exists(_envf):
    for _l in open(_envf):
        if '=' in _l and not _l.startswith('#'):
            _k, _v = _l.rstrip('\n').split('=', 1); os.environ.setdefault(_k, _v)

import requests
import sys

DOJO_URL = "http://localhost:8080"
API_KEY = os.getenv("API_KEY", "")
ENGAGEMENT_NAME = "Sprint1-Infrastructure-Setup"
HEADERS = {"Authorization": f"Token {API_KEY}"}

if len(sys.argv) != 2:
    print("Usage: python3 import_openvas_to_dojo.py <fichier.xml>")
    sys.exit(1)

xml_path = sys.argv[1]

r = requests.get(f"{DOJO_URL}/api/v2/engagements/?name={ENGAGEMENT_NAME}", headers=HEADERS)
results = r.json()["results"]
if not results:
    print(f"Engagement '{ENGAGEMENT_NAME}' introuvable.")
    sys.exit(1)
engagement_id = results[0]["id"]

with open(xml_path, "rb") as f:
    files = {"file": f}
    data = {
        "engagement": engagement_id,
        "scan_type": "OpenVAS Parser",
        "active": True,
        "verified": True
    }
    resp = requests.post(f"{DOJO_URL}/api/v2/import-scan/", headers=HEADERS, data=data, files=files)

print(f"Status: {resp.status_code}")
print(resp.text[:1000])
