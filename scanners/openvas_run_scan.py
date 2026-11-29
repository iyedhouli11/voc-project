#!/usr/bin/env python3
"""
Lance un scan OpenVAS via GMP (python-gvm), attend la fin, exporte le rapport en XML.
À exécuter à l'intérieur du conteneur gvm-tools (accès au socket gvmd).
"""
import os
_envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.env')
if os.path.exists(_envf):
    for _l in open(_envf):
        if '=' in _l and not _l.startswith('#'):
            _k, _v = _l.rstrip('\n').split('=', 1); os.environ.setdefault(_k, _v)

import sys
import time
from gvm.connections import UnixSocketConnection
from gvm.protocols.gmp import Gmp
from gvm.transforms import EtreeCheckCommandTransform

SOCKET_PATH = "/run/gvmd/gvmd.sock"
USERNAME = "admin"
PASSWORD = os.getenv("GVM_PASSWORD") or os.getenv("OPENVAS_PASSWORD", "")  # doit correspondre au mot de passe défini plus tôt

# UUIDs standards Greenbone (stables sur toutes les installations Community Edition)
SCAN_CONFIG_FULL_AND_FAST = "daba56c8-73ec-11df-a475-002264764cea"
REPORT_FORMAT_XML = "a994b278-1f62-11e1-96ac-406186ea4fc5"

if len(sys.argv) < 3:
    print("Usage: python3 openvas_run_scan.py <target_name> <output_xml_filename>")
    sys.exit(1)

target_name = sys.argv[1]
output_file = f"/reports/{sys.argv[2]}"

connection = UnixSocketConnection(path=SOCKET_PATH)
transform = EtreeCheckCommandTransform()

with Gmp(connection=connection, transform=transform) as gmp:
    gmp.authenticate(USERNAME, PASSWORD)

    # --- Retrouver la cible par son nom ---
    targets = gmp.get_targets(filter_string=f"name={target_name}")
    target_elem = targets.find(".//target")
    if target_elem is None:
        print(f"[!] Cible '{target_name}' introuvable. Créez-la dans GSA d'abord.")
        sys.exit(1)
    target_id = target_elem.get("id")
    print(f"[*] Cible trouvée: {target_name} (ID {target_id})")

    # --- Créer la tâche ---
    task_name = f"AutoScan-{target_name}-{int(time.time())}"
    task_resp = gmp.create_task(
        name=task_name,
        config_id=SCAN_CONFIG_FULL_AND_FAST,
        target_id=target_id,
        scanner_id="08b69003-5fc2-4037-a479-93b440211c73"  # OpenVAS Default scanner
    )
    task_id = task_resp.get("id")
    print(f"[*] Tâche créée: {task_name} (ID {task_id})")

    # --- Démarrer le scan ---
    gmp.start_task(task_id)
    print("[*] Scan démarré, attente de la fin...")

    # --- Attendre la fin du scan ---
    while True:
        time.sleep(15)
        status_resp = gmp.get_task(task_id)
        status = status_resp.find(".//status").text
        progress_elem = status_resp.find(".//progress")
        progress = progress_elem.text if progress_elem is not None else "?"
        print(f"    Statut: {status} ({progress}%)")
        if status == "Done":
            break
        if status in ("Stopped", "Interrupted"):
            print(f"[!] Scan interrompu de manière inattendue: {status}")
            sys.exit(1)

    print("[*] Scan terminé.")

    # --- Récupérer l'ID du rapport ---
    task_final = gmp.get_task(task_id)
    report_id = task_final.find(".//last_report/report").get("id")
    print(f"[*] Rapport disponible: {report_id}")

    # --- Exporter le rapport en XML ---
    report = gmp.get_report(
        report_id,
        report_format_id=REPORT_FORMAT_XML,
        ignore_pagination=True,
        details=True
    )

    import lxml.etree as ET

    real_report = report.find(".//report/report")

    if real_report is None:
        print("[!] Structure XML inattendue")
        exit(1)

    root = ET.Element("get_reports_response")
    root.append(real_report)

    xml_bytes = ET.tostring(root, pretty_print=True)

    with open(output_file, "wb") as f:
        f.write(xml_bytes)

    print(f"[✔] Rapport exporté: {output_file}")
