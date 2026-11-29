import json


def calculate_risk(ai_result, cvss):

    score = (
        cvss * 0.30 +
        ai_result["exploitability_score"] * 0.30 +
        ai_result["business_impact_score"] * 0.25 +
        ai_result["urgency_score"] * 0.15
    )

    return round(score,2)



with open("ai_results.json") as f:
    results=json.load(f)


for r in results:

    r["final_risk_score"] = calculate_risk(
        r,
        0
    )


with open("ai_results_scored.json","w") as f:
    json.dump(results,f,indent=4)


print("[+] Risk scores generated")
