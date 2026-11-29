import xml.etree.ElementTree as ET
import json


XML_FILE = "../openvas/full_openvas_report.xml"
OUTPUT_FILE = "parsed_vulnerabilities.json"


print("[+] Parsing OpenVAS report")


tree = ET.parse(XML_FILE)
root = tree.getroot()


reports = root.findall(".//report")

if not reports:
    print("[-] No report found")
    exit()


report = reports[-1]


task = report.find(".//task/name")

scan_name = task.text if task is not None else "Unknown"


results = report.findall(".//result")


vulnerabilities = []

seen = set()


for r in results:

    name = r.find("name")
    severity = r.find("severity")
    host = r.find("host")
    description = r.find("description")


    if name is None or severity is None:
        continue


    score = float(severity.text)


    if score == 0:
        continue


    vuln_name = name.text.strip()


    if vuln_name in seen:
        continue


    seen.add(vuln_name)


    if score >= 9:
        risk = "Critical"
    elif score >= 7:
        risk = "High"
    elif score >= 4:
        risk = "Medium"
    else:
        risk = "Low"



    vulnerabilities.append({

        "name": vuln_name,

        "severity": score,

        "risk": risk,

        "host": host.text if host is not None else "",

        "description": description.text.strip()
        if description is not None else ""

    })



data = {

    "scan": scan_name,

    "total_vulnerabilities": len(vulnerabilities),

    "vulnerabilities": vulnerabilities

}



with open(OUTPUT_FILE,"w") as f:
    json.dump(data,f,indent=4)



print("[+] JSON generated:", OUTPUT_FILE)

print("[+] Vulnerabilities:", len(vulnerabilities))

print("[+] Done")
