import os
import json
import time
from dotenv import load_dotenv
from google import genai
from google.genai.errors import ServerError, ClientError


load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("ERROR: Missing GEMINI_API_KEY")
    exit(1)


client = genai.Client(api_key=api_key)


INPUT_FILE = "dojo_findings.json"
OUTPUT_FILE = "ai_results.json"


def ask_gemini(prompt, retries=5):

    for attempt in range(retries):

        try:

            response = client.models.generate_content(
                model="gemini-flash-latest",
                contents=prompt
            )

            return response.text


        except ServerError as e:

            print(
                f"[!] Gemini unavailable. Retry {attempt+1}/{retries}"
            )

            time.sleep(20)


        except ClientError as e:

            print("[!] Gemini quota exceeded")
            return None


    return None



def risk_score(cvss, ai):

    score = (
        cvss * 0.5 +
        ai["exploitability_score"] * 0.2 +
        ai["business_impact_score"] * 0.2 +
        ai["urgency_score"] * 0.1
    )

    return round(score,2)



with open(INPUT_FILE) as f:
    findings=json.load(f)


print(
    "[+] Sending findings to Gemini:",
    len(findings)
)


results=[]


for index,finding in enumerate(findings,1):


    title = finding.get("title","")
    description = finding.get("description","")
    severity = finding.get("severity","")


    prompt=f"""

You are a SOC cybersecurity analyst.

Analyze this vulnerability.

Return ONLY JSON.

Format:

{{
"severity_score":0,
"exploitability_score":0,
"business_impact_score":0,
"urgency_score":0,
"risk_summary":"",
"possible_attack_scenarios":[],
"recommended_remediation":[],
"security_priority":""
}}


Vulnerability:
{title}


Severity:
{severity}


Description:
{description}

"""


    print(
        f"[+] Analyzing {index}/{len(findings)} : {title}"
    )


    answer=ask_gemini(prompt)


    if answer is None:
        continue


    try:

        clean = answer.strip()

        # Remove markdown formatting if Gemini returns it
        if "```json" in clean:
            clean = clean.replace("```json", "")
            clean = clean.replace("```", "")

        elif "```" in clean:
            clean = clean.replace("```", "")

        # Extract JSON object only
        start = clean.find("{")
        end = clean.rfind("}")

        if start != -1 and end != -1:
            clean = clean[start:end+1]

        ai = json.loads(clean)


        result={

            "title":title,

            "severity":severity,

            "ai_analysis":ai,

            "final_score":
            risk_score(
                float(severity) if severity else 0,
                ai
            )

        }


        results.append(result)


    except Exception:

        print("[!] Invalid JSON from Gemini")
        print(answer[:500])


    # حماية من rate limit
    time.sleep(3)



with open(OUTPUT_FILE,"w") as f:

    json.dump(
        results,
        f,
        indent=4
    )


print(
    "[+] AI analysis completed"
)

print(
    "[+] Results saved:",
    OUTPUT_FILE
)
