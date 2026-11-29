import os
_envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
if os.path.exists(_envf):
    for _l in open(_envf):
        if '=' in _l and not _l.startswith('#'):
            _k, _v = _l.rstrip('\n').split('=', 1); os.environ.setdefault(_k, _v)

import requests

DOJO_URL = "http://localhost:8080"
API_KEY = os.getenv("API_KEY", "")

headers = {
    "Authorization": f"Token {API_KEY}"
}

r = requests.get(
    f"{DOJO_URL}/api/v2/findings/",
    headers=headers
)

print("Status:", r.status_code)

data = r.json()

print("Total findings:", data["count"])

for f in data["results"][:3]:
    print("\n---")
    print("ID:", f["id"])
    print("Title:", f["title"])
    print("Severity:", f["severity"])
