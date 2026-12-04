"""Run Section 25 evaluation; writes docs/EVALUATION_REPORT.md + data/synthetic/evaluation_results.json.
Run from backend/:  python ../scripts/evaluate_matching.py"""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
from app.matching.evaluation import evaluate, performance_check

ROOT = os.path.join(os.path.dirname(__file__), "..")

def _row(name, m):
    return f"| {name} | {m['precision']:.3f} | {m['recall']:.3f} | {m['f1']:.3f} | {m['false_positive_rate']:.3f} | {m['false_negative_rate']:.3f} | TP {m['tp']} FP {m['fp']} FN {m['fn']} TN {m['tn']} |"

if __name__ == "__main__":
    res = evaluate()
    perf = performance_check(200)
    res["performance_200x200"] = perf
    os.makedirs(os.path.join(ROOT, "data", "synthetic"), exist_ok=True)
    with open(os.path.join(ROOT, "data", "synthetic", "evaluation_results.json"), "w", encoding="utf-8") as fh:
        json.dump(res, fh, indent=1)
    d = res["dataset"]
    lines = [
        "# FindBack Pakistan — Matching Evaluation Report (Section 25)", "",
        "Rule-based weighted similarity scoring evaluated on **synthetic labeled data**. This is not trained machine learning and no real persons' data was used.", "",
        f"Dataset: {d['total_pairs']} pairs ({d['positive']} known matching, {d['negative']} non-matching), seed {d['seed']}. "
        "Positives include Urdu/English name variants, spelling variations, missing values, age/location variations. "
        "Negatives include hard negatives sharing city/gender with different identities.", "",
        "## Model comparison", "",
        "| Model | Precision | Recall | F1 | FPR | FNR | Confusion (TN/FP/FN/TP in cells) |",
        "|---|---|---|---|---|---|---|",
        _row("Exact matching baseline", res["exact_baseline"]),
        _row("Fuzzy only (name+father)", res["fuzzy_only"]),
        _row("Weighted model @ threshold 50", res["weighted_at_50"]),
        _row(f"Weighted model @ best threshold {res['weighted_best']['threshold']}", res["weighted_best"]), "",
        "## Threshold sweep (weighted model)", "",
        "| Threshold | Precision | Recall | F1 | FPR | FNR |", "|---|---|---|---|---|---|",
    ]
    for s in res["weighted_threshold_sweep"]:
        lines.append(f"| {s['threshold']} | {s['precision']:.3f} | {s['recall']:.3f} | {s['f1']:.3f} | {s['false_positive_rate']:.3f} | {s['false_negative_rate']:.3f} |")
    lines += ["", f"Best F1 threshold on synthetic data: **{res['weighted_best']['threshold']}** (F1 {res['weighted_best']['f1']:.3f}). "
              "The shipped default threshold is 50 (configurable via MATCH_THRESHOLD); the sweep above lets operators retune with real labeled data.", "",
              "## Performance", "",
              f"200 missing x 200 found = {perf['pairs_compared']} pair comparisons completed in **{perf['seconds']} seconds** on the build VM (batch TF-IDF).", "",
              "## Honest limits", "",
              "- Synthetic data cannot prove real-world accuracy; pilot deployment needs labeled, consented operational data and legal/privacy review.",
              "- Scores are similarity evidence for human reviewers, never identity confirmation.",
              "- Weights are the master prompt's initial assumptions (Section 13) and should be re-evaluated as labeled data grows.", ""]
    with open(os.path.join(ROOT, "docs", "EVALUATION_REPORT.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))
    print(json.dumps({"weighted_at_50": res["weighted_at_50"], "best": res["weighted_best"], "perf": perf}, indent=1))
