import os
_envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
if os.path.exists(_envf):
    for _l in open(_envf):
        if '=' in _l and not _l.startswith('#'):
            _k, _v = _l.rstrip('\n').split('=', 1); os.environ.setdefault(_k, _v)

import requests
import json


DOJO_URL = "http://localhost:8080"

API_KEY = os.getenv("API_KEY", "")


headers = {
    "Authorization": f"Token {API_KEY}"
}


def get_findings():

    url = f"{DOJO_URL}/api/v2/findings/"

    findings = []

    while url:

        r = requests.get(url, headers=headers)

        data = r.json()

        findings.extend(data["results"])

        url = data["next"]


    return findings



if __name__ == "__main__":

    findings = get_findings()

    print(f"[+] Findings fetched: {len(findings)}")


    with open("dojo_findings.json","w") as f:
        json.dump(findings,f,indent=4)


    print("[+] Saved dojo_findings.json")
