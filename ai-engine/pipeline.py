from dojo_client import get_findings
from ai_analyzer import analyze_vulnerability


findings = get_findings()

print(f"[+] Total findings: {len(findings)}")


for finding in findings:

    severity = finding.get("severity")

    if severity not in ["High", "Critical", "Medium"]:
        continue

    print("\n====================")
    print("Finding:", finding["title"])

    result = analyze_vulnerability(finding)

    print(result)
