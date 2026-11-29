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

INPUT_FILE = "dojo_findings.json"
OUTPUT_FILE = "ai_results.json"


def risk_label(score):
    if score >= 9:
        return "CRITICAL"
    elif score >= 7:
        return "HIGH"
    elif score >= 4:
        return "MEDIUM"
    else:
        return "LOW"


def calculate_risk(data):

    score = (
        data["severity_score"] * 0.30 +
        data["exploitability_score"] * 0.30 +
        data["business_impact_score"] * 0.25 +
        data["urgency_score"] * 0.15
    )

    return round(score, 2)


with open(INPUT_FILE) as f:
    findings = json.load(f)


print(f"[+] Sending findings to Gemini: {len(findings)}")


prompt = f"""
You are a senior cybersecurity analyst in a Security Operations Center
for a financial institution.

Analyze these DefectDojo vulnerabilities.

For each vulnerability return ONLY JSON.

Fields required:

vulnerability
severity_score (0-10)
exploitability_score (0-10)
business_impact_score (0-10)
urgency_score (0-10)
risk_summary
attack_scenarios
remediation

Vulnerabilities:

{json.dumps(findings, indent=2)}
"""


try:

    response = client.models.generate_content(
        model="gemini-flash-latest",
        contents=prompt
    )

    text = response.text.replace("```json","").replace("```","").strip()

    results = json.loads(text)


    for item in results:

        risk = calculate_risk(item)

        item["final_risk_score"] = risk
        item["final_risk_level"] = risk_label(risk)


    with open(OUTPUT_FILE,"w") as f:
        json.dump(results,f,indent=4)


    print("[+] AI analysis completed")
    print("[+] Results saved:", OUTPUT_FILE)


except Exception as e:
    print("[!] Gemini error:")
    print(e)
