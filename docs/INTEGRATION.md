# Future integration design — not implemented

Currently all directories come from `HOSPITALS` fixtures; no hospital backend is connected.

Start with reviewed support directories, not employee medical records. Required fields already appear in `Resource`: stable ID, hospital ID, bilingual name/description, topic, access conditions, hours, reviewed source/update date.

```text
Employee browser → authenticated app backend → read-only approved hospital API
                                            → booking service after explicit choice
```

Do not put database credentials or administrator secrets into frontend `VITE_*` variables. A hospital dropdown is not a security boundary. Enforce hospital and role authorization server-side.

Before a real pilot: staff/occupational-health interviews; hospital SSO and least privilege; consent/retention/deletion policies; encryption/audit/incident handling; a reviewed human safety pathway; independent multilingual evaluation; protection against aggregate differencing; genuine booking receipt/confirmation/failure states; institutional security/privacy and applicable legal review.

Pilot metrics can include service-finding success, time to find a resource, comprehension of confidentiality and confusion. App engagement alone does not demonstrate improved mental health.
