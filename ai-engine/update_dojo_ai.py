import os
_envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
if os.path.exists(_envf):
    for _l in open(_envf):
        if '=' in _l and not _l.startswith('#'):
            _k, _v = _l.rstrip('\n').split('=', 1); os.environ.setdefault(_k, _v)

import json
import requests


DOJO_URL = "http://localhost:8080"
API_KEY = os.getenv("API_KEY", "")

headers = {
    "Authorization": f"Token {API_KEY}",
    "Content-Type": "application/json"
}


with open("ai_results.json") as f:
    ai_results = json.load(f)


# Get all findings
url = f"{DOJO_URL}/api/v2/findings/"

findings = []

while url:
    r = requests.get(url, headers=headers)
    data = r.json()

    findings.extend(data["results"])
    url = data["next"]


print(f"[+] Findings loaded: {len(findings)}")


for finding in findings:

    title = finding["title"]

    ai = None

    for result in ai_results:
        if result["vulnerability"] == title:
            ai = result
            break


    if not ai:
        continue


    old_description = finding.get("description", "")


    ai_block = f"""



================ AI SECURITY ANALYSIS ================

AI Risk Score:
{ai.get('final_risk_score','N/A')}/10

AI Risk Level:
{ai.get('final_risk_level','N/A')}

Severity Score:
{ai.get('severity_score')}/10

Exploitability Score:
{ai.get('exploitability_score')}/10

Business Impact:
{ai.get('business_impact_score')}/10

Urgency:
{ai.get('urgency_score')}/10


Risk Summary:
{ai.get('risk_summary')}


Recommended Remediation:
{ai.get('remediation')}


======================================================

"""


    new_description = old_description + ai_block


    payload = {
        "description": new_description
    }


    r = requests.patch(
        f"{DOJO_URL}/api/v2/findings/{finding['id']}/",
        headers=headers,
        json=payload
    )


    if r.status_code == 200:
        print(f"[+] Updated {finding['id']} - {title}")

    else:
        print(f"[!] Failed {finding['id']}")
        print(r.text)



print("[+] Finished")
