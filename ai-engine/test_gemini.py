import os
import json
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("ERROR: API key missing")
    exit(1)

client = genai.Client(api_key=api_key)


def calculate_final_score(cvss, ai_result):
    score = (
        (cvss * 0.5) +
        (ai_result["exploitability_score"] * 0.2) +
        (ai_result["business_impact_score"] * 0.2) +
        (ai_result["urgency_score"] * 0.1)
    )

    return round(score, 2)


def risk_label(score):
    if score >= 9:
        return "CRITICAL"
    elif score >= 7:
        return "HIGH"
    elif score >= 4:
        return "MEDIUM"
    else:
        return "LOW"


# Example vulnerability from OpenVAS
vulnerability = {
    "name": "Redis exposed without authentication",
    "cvss": 8.1,
    "asset": "Database Server",
    "port": 6379,
    "description": """
Redis service is accessible without authentication.
An attacker can connect remotely and execute administrative commands.
"""
}


prompt = f"""
You are a senior cybersecurity analyst working in a Security Operations Center (SOC)
for a financial institution.

Your task is to analyze a vulnerability detected by a vulnerability scanner
(OpenVAS/GVM) and provide a professional risk assessment.

Analyze the vulnerability using:

1. Technical Severity:
- CVSS score
- Vulnerability complexity
- Attack vector
- Required privileges
- Exploit difficulty

2. Exploitability:
Evaluate how realistic it is for attackers to exploit this vulnerability.

3. Business Impact:
Consider:
- Confidentiality impact
- Integrity impact
- Availability impact
- Critical infrastructure impact
- Financial organization risks

4. Urgency:
Determine how quickly security teams should react.

Return ONLY valid JSON.
Do not add markdown.
Do not add explanations outside JSON.

The JSON format must be:

{{
    "severity_score": number between 0 and 10,
    "exploitability_score": number between 0 and 10,
    "business_impact_score": number between 0 and 10,
    "urgency_score": number between 0 and 10,

    "risk_summary": "short professional summary",

    "possible_attack_scenarios": [
        "scenario 1",
        "scenario 2"
    ],

    "recommended_remediation": [
        "remediation step 1",
        "remediation step 2"
    ],

    "security_priority": "LOW|MEDIUM|HIGH|CRITICAL"
}}

Vulnerability information:

Name:
{vulnerability["name"]}

CVSS:
{vulnerability["cvss"]}

Affected Asset:
{vulnerability["asset"]}

Port:
{vulnerability["port"]}

Description:
{vulnerability["description"]}
"""


response = client.models.generate_content(
    model="gemini-flash-latest",
    contents=prompt
)


try:
    ai_result = json.loads(response.text)

    final_score = calculate_final_score(
        vulnerability["cvss"],
        ai_result
    )

    final_result = {
        "vulnerability": vulnerability["name"],
        "cvss_score": vulnerability["cvss"],
        "ai_analysis": ai_result,
        "final_risk_score": final_score,
        "final_risk_level": risk_label(final_score)
    }

    print(json.dumps(final_result, indent=4))

except json.JSONDecodeError:
    print("AI returned invalid JSON:")
    print(response.text)
