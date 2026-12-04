# FindBack Pakistan — Real-World Pilot Checklist

**Do not launch a public pilot until every item below is addressed.**

## Legal and privacy
- [ ] Legal review under Pakistani law (data protection, child protection,
      defamation/false-report risk, consent for minors).
- [ ] Written privacy policy and data-retention schedule approved by a lawyer.
- [ ] Consent process for guardians reporting children; safeguarding protocol
      for child cases (exact locations never public).
- [ ] False-report and impersonation handling procedure.

## Institutional partnerships
- [ ] MoUs or written agreements with police, hospitals, Edhi Foundation,
      Child Protection Bureau, and shelter homes before using their data.
- [ ] Trained, named authorized reviewers; verification SOP outside the
      software (documents, in-person checks) documented.
- [ ] Escalation path for trafficking/exploitation indicators to authorities.

## Data protection operations
- [ ] Production `ENCRYPTION_KEY` generated, stored in a secrets manager, and
      backed up separately from the database.
- [ ] Daily encrypted PostgreSQL backups + tested restore.
- [ ] HTTPS everywhere; strong admin passwords; admin accounts limited.
- [ ] Audit-log review routine; access reviews for organization staff.
- [ ] Data correction/deletion requests process with response timelines.

## Data rules
- [ ] Demo/training data is synthetic only — never scrape real missing-person
      photos or records.
- [ ] Photos used only with lawful authorization; never for matching.
- [ ] Retention: closed cases reviewed and purged per policy (admin purge is
      audited).

## Readiness
- [ ] Urdu/English user support channel staffed.
- [ ] Pilot limited to one district first; measure false-positive workload on
      reviewers before scaling.
- [ ] Incident-response plan (breach, wrong match, media inquiry).
