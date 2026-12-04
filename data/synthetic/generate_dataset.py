"""Generate the synthetic labeled matching dataset (Section 25). Deterministic, seed 42.
Run from backend/:  python ../data/synthetic/generate_dataset.py
Writes data/synthetic/pairs.json. Synthetic data only — never real persons."""
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "backend"))
from app.matching.evaluation import generate_pairs

def _ser(d):
    out = {}
    for k, v in d.items():
        out[k] = v.isoformat() if hasattr(v, "isoformat") else v
    return out

if __name__ == "__main__":
    pairs = generate_pairs()
    out = [{"missing": _ser(p["missing"]), "found": _ser(p["found"]), "label": p["label"]} for p in pairs]
    path = os.path.join(os.path.dirname(__file__), "pairs.json")
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(f"Wrote {len(out)} pairs ({sum(p['label'] for p in out)} positive) to {path}")
