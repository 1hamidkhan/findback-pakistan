"""Section 25 scientific evaluation on synthetic labeled data.

Rule-based similarity scoring is evaluated honestly: exact-matching baseline vs
fuzzy-only vs the weighted model, with precision/recall/F1/confusion matrix and
a threshold sweep. No accuracy is invented; every number comes from running
the engine on the generated dataset. This is NOT trained machine learning.
"""
import random, time
from datetime import date, timedelta
from types import SimpleNamespace
from .engine import score_pair, description_matrix, _desc_text
from .normalization import normalize_text
from rapidfuzz import fuzz

FIRST = [("Ahmad","احمد"),("Muhammad","محمد"),("Ali","علی"),("Fatima","فاطمہ"),("Hassan","حسن"),("Hussain","حسین"),
         ("Umar","عمر"),("Usman","عثمان"),("Bilal","بلال"),("Hamza","حمزہ"),("Zainab","زینب"),("Maryam","مریم"),
         ("Aisha","عائشہ"),("Khalid","خالد"),("Tariq","طارق"),("Imran","عمران"),("Asad","اسد"),("Salman","سلمان"),
         ("Faisal","فیصل"),("Haider","حیدر")]
LAST = [("Khan","خان"),("Ahmed","احمد"),("Ali","علی"),("Shah","شاہ"),("Malik","ملک"),("Butt","بٹ"),("Chaudhry","چوہدری"),("Raza","رضا")]
PLACES = [("Khyber Pakhtunkhwa","Peshawar","Peshawar","Hayatabad"),("Punjab","Lahore","Lahore","Model Town"),
          ("Sindh","Karachi","Karachi","Gulshan"),("Khyber Pakhtunkhwa","Swat","Mingora","Mingora City"),
          ("Punjab","Multan","Multan","Cantt"),("Balochistan","Quetta","Quetta","Satellite Town")]
CLOTHES = ["blue shirt black trousers", "white shalwar kameez", "red frock white shoes", "green sweater jeans",
           "black burqa", "yellow t-shirt shorts", "brown coat grey pants"]
DESCS = ["slim build short black hair", "medium height wheatish complexion", "tall boy mole on left cheek",
         "young girl long hair", "elderly man white beard", "child scar on right hand"]

def _person(rng, idx):
    f = FIRST[idx % len(FIRST)]; l = LAST[(idx * 3) % len(LAST)]
    place = PLACES[idx % len(PLACES)]
    gender = "female" if f[0] in ("Fatima","Zainab","Maryam","Aisha") else "male"
    return {"full_name": f"{f[0]} {l[0]}", "father_name": f"{FIRST[(idx+5) % len(FIRST)][0]} {l[0]}",
            "mother_name": f"{FIRST[(idx+7) % len(FIRST)][0]} Bibi", "gender": gender,
            "estimated_age": 5 + (idx * 7) % 60, "province": place[0], "district": place[1], "tehsil": place[1],
            "city": place[2], "town": place[3], "village": None,
            "event_date": date(2026, 1, 1) + timedelta(days=(idx * 11) % 300),
            "clothing": CLOTHES[idx % len(CLOTHES)], "description": DESCS[idx % len(DESCS)],
            "other_physical": "", "identifying_marks": "", "hair_description": "", "field_status": {}}

def _variant_name(rng, name):
    parts = name.split()
    out = []
    urdu = {e: u for e, u in FIRST + LAST}
    variants = {"Ahmad": "Ahmed", "Muhammad": "Mohammad", "Hussain": "Hussein", "Fatima": "Fatimah", "Aisha": "Ayesha"}
    for p in parts:
        r = rng.random()
        if r < 0.35 and p in urdu: out.append(urdu[p])
        elif r < 0.55 and p in variants: out.append(variants[p])
        else: out.append(p)
    return " ".join(out)

def generate_pairs(seed=42, n_positive=120, n_negative=240):
    rng = random.Random(seed)
    bases = [_person(rng, i) for i in range(60)]
    pairs = []
    for i in range(n_positive):
        base = dict(bases[i % len(bases)])
        found = dict(base)
        found["full_name"] = _variant_name(rng, base["full_name"])
        found["father_name"] = _variant_name(rng, base["father_name"])
        found["estimated_age"] = max(0, base["estimated_age"] + rng.choice([-3,-2,-1,0,0,1,2,4]))
        found["event_date"] = base["event_date"] + timedelta(days=rng.choice([0,1,3,7,14,30]))
        words = (base["clothing"] + " " + base["description"]).split()
        rng.shuffle(words)
        found["clothing"] = " ".join(words[:4]); found["description"] = " ".join(words[4:])
        fs = {}
        if rng.random() < 0.2: found["father_name"] = None; fs["father_name"] = "unknown"
        if rng.random() < 0.15: found["town"] = None; fs["town"] = "not_available"
        if rng.random() < 0.1: found["estimated_age"] = None; fs["estimated_age"] = "unknown"
        found["field_status"] = fs
        pairs.append({"missing": base, "found": found, "label": 1})
    for i in range(n_negative):
        a = dict(bases[rng.randrange(len(bases))]); b = dict(bases[rng.randrange(len(bases))])
        if a["full_name"] == b["full_name"] and a["father_name"] == b["father_name"]:
            b = dict(bases[(bases.index(b) + 7) % len(bases)]) if b in bases else b
        if i % 3 == 0:  # hard negative: same city/gender, different identity
            b["province"], b["district"], b["city"], b["gender"] = a["province"], a["district"], a["city"], a["gender"]
        pairs.append({"missing": a, "found": b, "label": 0})
    rng.shuffle(pairs)
    return pairs

def _ns(d): return SimpleNamespace(**d)

def predict_exact(m, f):
    return bool(m.full_name and f.full_name and m.father_name and f.father_name and m.city and f.city
                and normalize_text(m.full_name) == normalize_text(f.full_name)
                and normalize_text(m.father_name) == normalize_text(f.father_name)
                and normalize_text(m.city) == normalize_text(f.city))

def predict_fuzzy(m, f):
    if not m.full_name or not f.full_name: return False
    ns = fuzz.token_sort_ratio(normalize_text(m.full_name), normalize_text(f.full_name))
    if m.father_name and f.father_name:
        fs = fuzz.token_sort_ratio(normalize_text(m.father_name), normalize_text(f.father_name))
        return ns >= 85 and fs >= 85
    return ns >= 92

def _metrics(y_true, y_pred):
    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)
    tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {"tp": tp, "fp": fp, "fn": fn, "tn": tn, "precision": round(precision, 4), "recall": round(recall, 4),
            "f1": round(f1, 4), "false_positive_rate": round(fp / (fp + tn), 4) if fp + tn else 0.0,
            "false_negative_rate": round(fn / (fn + tp), 4) if fn + tp else 0.0,
            "confusion_matrix": [[tn, fp], [fn, tp]]}

def evaluate(pairs=None, thresholds=(30,40,50,60,70,80,90)):
    pairs = pairs if pairs is not None else generate_pairs()
    ms = [_ns(p["missing"]) for p in pairs]; fs = [_ns(p["found"]) for p in pairs]
    y = [p["label"] for p in pairs]
    matrix = description_matrix([_desc_text(m) for m in ms], [_desc_text(f) for f in fs])
    scores = [score_pair(ms[i], fs[i], desc_cosine=float(matrix[i][i]))["final_score"] for i in range(len(pairs))]
    sweep = []
    for t in thresholds:
        sweep.append({"threshold": t, **_metrics(y, [1 if s >= t else 0 for s in scores])})
    best = max(sweep, key=lambda x: x["f1"])
    return {
        "dataset": {"total_pairs": len(pairs), "positive": sum(y), "negative": len(y) - sum(y), "seed": 42, "synthetic": True},
        "exact_baseline": _metrics(y, [1 if predict_exact(ms[i], fs[i]) else 0 for i in range(len(pairs))]),
        "fuzzy_only": _metrics(y, [1 if predict_fuzzy(ms[i], fs[i]) else 0 for i in range(len(pairs))]),
        "weighted_threshold_sweep": sweep,
        "weighted_best": best,
        "weighted_at_50": [s for s in sweep if s["threshold"] == 50][0],
        "note": "Rule-based weighted similarity scoring evaluated on synthetic labeled data. Not trained machine learning.",
    }

def performance_check(n=200):
    rng = random.Random(7)
    ms = [_ns(_person(rng, i)) for i in range(n)]
    fs = [_ns(_person(rng, i + 3)) for i in range(n)]
    start = time.time()
    matrix = description_matrix([_desc_text(m) for m in ms], [_desc_text(f) for f in fs])
    count = 0
    for i in range(n):
        for j in range(n):
            score_pair(ms[i], fs[j], desc_cosine=float(matrix[i][j])); count += 1
    return {"pairs_compared": count, "seconds": round(time.time() - start, 3)}
