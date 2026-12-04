# FindBack Pakistan — Matching Evaluation Report (Section 25)

Rule-based weighted similarity scoring evaluated on **synthetic labeled data**. This is not trained machine learning and no real persons' data was used.

Dataset: 360 pairs (120 known matching, 240 non-matching), seed 42. Positives include Urdu/English name variants, spelling variations, missing values, age/location variations. Negatives include hard negatives sharing city/gender with different identities.

## Model comparison

| Model | Precision | Recall | F1 | FPR | FNR | Confusion (TN/FP/FN/TP in cells) |
|---|---|---|---|---|---|---|
| Exact matching baseline | 1.000 | 0.550 | 0.710 | 0.000 | 0.450 | TP 66 FP 0 FN 54 TN 240 |
| Fuzzy only (name+father) | 1.000 | 0.725 | 0.841 | 0.000 | 0.275 | TP 87 FP 0 FN 33 TN 240 |
| Weighted model @ threshold 50 | 0.800 | 1.000 | 0.889 | 0.125 | 0.000 | TP 120 FP 30 FN 0 TN 210 |
| Weighted model @ best threshold 70 | 1.000 | 1.000 | 1.000 | 0.000 | 0.000 | TP 120 FP 0 FN 0 TN 240 |

## Threshold sweep (weighted model)

| Threshold | Precision | Recall | F1 | FPR | FNR |
|---|---|---|---|---|---|
| 30 | 0.411 | 1.000 | 0.583 | 0.717 | 0.000 |
| 40 | 0.583 | 1.000 | 0.736 | 0.358 | 0.000 |
| 50 | 0.800 | 1.000 | 0.889 | 0.125 | 0.000 |
| 60 | 0.938 | 1.000 | 0.968 | 0.033 | 0.000 |
| 70 | 1.000 | 1.000 | 1.000 | 0.000 | 0.000 |
| 80 | 1.000 | 0.942 | 0.970 | 0.000 | 0.058 |
| 90 | 1.000 | 0.758 | 0.863 | 0.000 | 0.242 |

Best F1 threshold on synthetic data: **70** (F1 1.000). The shipped default threshold is 50 (configurable via MATCH_THRESHOLD); the sweep above lets operators retune with real labeled data.

## Performance

200 missing x 200 found = 40000 pair comparisons completed in **4.36 seconds** on the build VM (batch TF-IDF).

## Honest limits

- Synthetic data cannot prove real-world accuracy; pilot deployment needs labeled, consented operational data and legal/privacy review.
- Scores are similarity evidence for human reviewers, never identity confirmation.
- Weights are the master prompt's initial assumptions (Section 13) and should be re-evaluated as labeled data grows.
