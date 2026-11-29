"""Remediation suggestions from a local LLM served by Ollama (CDC 3.3, Phase 4).
Never calls a cloud API. Falls back to static templates when Ollama is unavailable."""
import time

import requests

from . import config

PROMPT = """You are a vulnerability management analyst in a bank's security operations team.
Write a remediation plan for ONE vulnerability. Be concrete and short (max 8 bullet points).
Use exactly these sections:
Summary: one sentence on the risk.
Remediation: numbered steps (configuration changes, patch/upgrade version, commands).
Compensating controls: what to do if patching must wait.
Verification: how to confirm the fix.

Vulnerability: {title}
Severity: {severity} | CVSS: {cvss} | Risk score: {risk_score}/10 ({priority})
CVE: {cves}
Host: {host} | Port/service: {port} {service}
Exploitability: {exploit_src}
Scanner details:
{details}
"""

TEMPLATES = [
    (("redis",), "Set `requirepass` (or ACL users) in redis.conf, bind to 127.0.0.1 or an internal interface, "
                 "enable protected-mode, upgrade Redis to a supported version, and restrict port 6379 with a firewall."),
    (("activemq", "openwire"), "Upgrade Apache ActiveMQ to 5.15.16 / 5.16.7 / 5.17.6 / 5.18.3 or later, block port 61616 "
                              "from untrusted networks, and enable authentication on the OpenWire connector."),
    (("http", "header", "cleartext"), "Serve the application over HTTPS only, add HSTS and the missing security headers, "
                                       "and disable unused HTTP methods."),
    (("tcp timestamp", "icmp timestamp"), "Disable TCP/ICMP timestamps on the host (sysctl net.ipv4.tcp_timestamps=0) "
                                          "or filter them at the firewall."),
]
DEFAULT_TEMPLATE = ("Apply the vendor patch or upgrade the affected component, restrict network access to the service "
                    "to trusted hosts, and re-scan to confirm the finding is closed.")


def build_prompt(finding: dict, features: dict, score: dict) -> str:
    details = (finding.get("description") or "")
    details = details.split("================ AI SECURITY ANALYSIS")[0].strip()[:1200]
    return PROMPT.format(
        title=finding.get("title", ""),
        severity=finding.get("severity", ""),
        cvss=features["cvss"],
        risk_score=score["risk_score"],
        priority=score["priority"],
        cves=", ".join(features["cves"]) or "none",
        host=features.get("host") or "unknown",
        port=features.get("port") or "n/a",
        service=finding.get("component_name") or "",
        exploit_src=features["sources"]["exploitability"],
        details=details,
    )


def template_remediation(finding: dict) -> str:
    title = (finding.get("title") or "").lower() + " " + (finding.get("description") or "").lower()[:400]
    for keywords, text in TEMPLATES:
        if any(k in title for k in keywords):
            return text
    return DEFAULT_TEMPLATE


def ollama_available() -> bool:
    try:
        r = requests.get(f"{config.OLLAMA_URL}/api/tags", timeout=3)
        return r.ok
    except requests.RequestException:
        return False


def generate_remediation(finding: dict, features: dict, score: dict) -> dict:
    prompt = build_prompt(finding, features, score)
    started = time.perf_counter()
    try:
        r = requests.post(
            f"{config.OLLAMA_URL}/api/generate",
            json={"model": config.OLLAMA_MODEL, "prompt": prompt, "stream": False,
                  "options": {"temperature": 0.2, "num_predict": config.OLLAMA_NUM_PREDICT}},
            timeout=config.OLLAMA_TIMEOUT,
        )
        r.raise_for_status()
        text = (r.json().get("response") or "").strip()
        if not text:
            raise ValueError("empty LLM response")
        return {"text": text, "source": f"ollama:{config.OLLAMA_MODEL}",
                "seconds": round(time.perf_counter() - started, 2), "fallback": False}
    except (requests.RequestException, ValueError) as exc:
        return {"text": template_remediation(finding), "source": "static-template",
                "seconds": round(time.perf_counter() - started, 2), "fallback": True,
                "error": str(exc)[:200]}
