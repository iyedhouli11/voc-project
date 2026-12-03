#!/usr/bin/env python3
"""Delete the obsolete DefectDojo tests listed in PLAN (and their findings/notes).

Dry run by default: it only prints what would be deleted. Add --apply to delete.
Safety: each test must still have the expected number of findings; any mismatch
stops the script before anything is deleted. Take a pg_dump backup first.

Usage (from the repo root):
    python3 scripts/dojo_cleanup.py            # dry run
    python3 scripts/dojo_cleanup.py --apply    # really delete
"""
import json
import sys
import urllib.error
import urllib.request

sys.path.insert(0, __import__("os").path.dirname(__file__))
from dojo_inventory import API, TOKEN  # noqa: E402  (reads dashboard/backend/.env)

# test id -> (expected findings, reason)
PLAN = {
    49: (21, "old lab 192.168.100.21 (Jul 2026), host no longer exists"),
    50: (21, "old lab 192.168.100.21 (Jul 2026), duplicate import of test 49"),
    58: (35, "old lab 192.168.100.21 (Jul 2026)"),
    51: (0, "empty OpenVAS import"), 52: (0, "empty OpenVAS import"), 53: (0, "empty OpenVAS import"),
    54: (0, "empty OpenVAS import"), 55: (0, "empty OpenVAS import"), 56: (0, "empty OpenVAS import"),
    57: (0, "empty OpenVAS import"), 60: (0, "empty OpenVAS import"), 61: (0, "empty OpenVAS import"),
    62: (0, "empty OpenVAS import"), 63: (0, "empty OpenVAS import"),
    59: (9, "manual Nmap import without host, replaced by the dashboard scan (test 66)"),
    68: (9, "second dashboard Nmap scan of 172.17.0.1, duplicate of test 66"),
}


def call(method, endpoint):
    req = urllib.request.Request(f"{API}{endpoint}", method=method,
                                 headers={"Authorization": f"Token {TOKEN}", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as resp:
        body = resp.read()
        return json.loads(body) if body else None


def main():
    apply = "--apply" in sys.argv
    problems = []
    for test_id, (expected, reason) in PLAN.items():
        try:
            call("GET", f"/tests/{test_id}/")
        except urllib.error.HTTPError as error:
            problems.append(f"test {test_id}: {error.code} (already deleted?)")
            continue
        count = call("GET", f"/findings/?test={test_id}&limit=1")["count"]
        flag = "" if count == expected else f"  <-- expected {expected}"
        if flag:
            problems.append(f"test {test_id}: {count} findings, expected {expected}")
        print(f"test {test_id:>3}: {count:>3} findings  {reason}{flag}")

    total = sum(expected for expected, _ in PLAN.values())
    print(f"\n{len(PLAN)} tests, {total} findings to delete.")
    if problems:
        sys.exit("STOP, nothing deleted:\n  " + "\n  ".join(problems))
    if not apply:
        print("Dry run only. Re-run with --apply to delete.")
        return
    for test_id in PLAN:
        call("DELETE", f"/tests/{test_id}/")
        print(f"deleted test {test_id}")
    print("Done.")


if __name__ == "__main__":
    main()
