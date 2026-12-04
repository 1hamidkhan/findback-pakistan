# FindBack Pakistan — Presentation Outline

1. **Title** — FindBack Pakistan: AI-powered data-based missing & found
   persons matching platform for Pakistan.
2. **Problem** — scattered reports, Urdu/English spelling gaps, families and
   institutions searching separately.
3. **Idea** — one platform: structured reports + automatic explainable
   matching on personal data/descriptions only.
4. **Safety by design** — no photo matching, no facial recognition, no OTP;
   human-only confirmation; private contact data.
5. **Users & roles** — family, finder, organization (approved), admin verifier.
6. **How reporting works** — missing/found forms, unknown information, case
   IDs FB-M/FB-F, Urdu + English.
7. **Matching engine** — weights (Name 20, Father 25, Location 25, Age 10,
   Gender 5, Date 10, Description 5), normalization, TF-IDF, conflicts.
8. **Explainability demo** — score breakdown bars, conflicting/missing info,
   exact no-match message.
9. **Admin review** — approve/request-info/reject with audit trail.
10. **Manual verification** — masked numbers, administrator workflow.
11. **Dashboard & notifications** — real database statistics and charts.
12. **Evaluation** — synthetic benchmark: precision 0.80, recall 1.00, F1
    0.889 at threshold 50; 40,000 pairs in 4.36 s.
13. **Technology** — FastAPI, PostgreSQL, React, PKR 0, runs on a student
    laptop (Windows 11, 8 GB).
14. **Live demo** — seed data journey: report → match → review → notify.
15. **Limitations & pilot plan** — legal review, institutional partnerships,
    district pilot (PILOT_CHECKLIST).
16. **Future work & Q&A**.
