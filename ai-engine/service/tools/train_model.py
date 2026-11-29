"""Train and evaluate the Random Forest risk classifier on the manually labelled CSV.

Reports, on a held-out test split:
  - accuracy of the Random Forest vs the manual classification
  - accuracy of the weighted rules vs the manual classification
  - confusion matrices
Saves the model only if it beats or matches the rules (otherwise rules stay in use: CDC section 6).

Usage:
    python -m tools.train_model /data/dataset_labelled.csv /data/risk_model.joblib
"""
import csv
import json
import sys

import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import train_test_split

from app.scoring import FEATURE_ORDER

LABELS = ["P1", "P2", "P3", "P4"]


def load(path: str):
    X, y, rules = [], [], []
    with open(path, encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            label = (row.get("manual_priority") or "").strip().upper()
            if label not in LABELS:
                continue
            X.append([float(row[c]) for c in FEATURE_ORDER])
            y.append(label)
            rules.append(row["rules_priority"])
    return X, y, rules


def main(csv_path: str, model_path: str, test_size: float = 0.3):
    X, y, rules = load(csv_path)
    if len(y) < 20:
        sys.exit(f"[!] Only {len(y)} labelled rows: label at least 20 findings (50+ recommended).")
    stratify = y if min(y.count(c) for c in set(y)) >= 2 else None
    X_tr, X_te, y_tr, y_te, _, r_te = train_test_split(X, y, rules, test_size=test_size,
                                                       random_state=42, stratify=stratify)
    clf = RandomForestClassifier(n_estimators=200, max_depth=6, random_state=42, class_weight="balanced")
    clf.fit(X_tr, y_tr)
    pred = clf.predict(X_te)
    labels = [l for l in LABELS if l in set(y)]
    report = {
        "rows_labelled": len(y), "train": len(y_tr), "test": len(y_te),
        "rf_accuracy": round(accuracy_score(y_te, pred), 3),
        "rules_accuracy": round(accuracy_score(y_te, r_te), 3),
        "rules_accuracy_all_rows": round(accuracy_score(y, rules), 3),
        "labels": labels,
        "rf_confusion_matrix": confusion_matrix(y_te, pred, labels=labels).tolist(),
        "rules_confusion_matrix": confusion_matrix(y_te, r_te, labels=labels).tolist(),
        "feature_importance": dict(zip(FEATURE_ORDER, [round(v, 3) for v in clf.feature_importances_])),
    }
    print(json.dumps(report, indent=2))
    print(classification_report(y_te, pred, labels=labels, zero_division=0))
    if report["rf_accuracy"] >= report["rules_accuracy"]:
        clf.fit(X, y)  # final model on all labelled data
        joblib.dump(clf, model_path)
        print(f"[+] Model saved to {model_path} (restart the ai-engine to load it).")
    else:
        print("[!] Random Forest is worse than the rules on this sample: model NOT saved, rules stay active.")
    with open(model_path.replace(".joblib", "_report.json"), "w") as fh:
        json.dump(report, fh, indent=2)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/data/dataset_labelled.csv",
         sys.argv[2] if len(sys.argv) > 2 else "/data/risk_model.joblib")
