# Open Questions Requiring Owner / Expert Sign-off

1. **Legacy Gemini API Key:** Confirm the key originally reported in `1.html` has been revoked/rotated in Google AI Studio / Cloud Console.
2. **Agronomist Review:** All files in `reference-data/` carry `reviewStatus: "needs_agronomist_review"`. Need sign-off on SHC bands, crop tables, FAO-56 defaults, and MPKV/PDKV fertilizer rules.
3. **Cotton Kharif 2026-27 MSP:** Search returned the official `+₹557/quintal` increase note but not the exact verified final rupee figure table; `reference-data/msp.json` currently keeps the verified Kharif 2025-26 medium-staple value (`₹7,710`) with a note. Confirm from official PIB table.
4. **Native-Speaker Translation Review:** Marathi (`mr`) and Hindi (`hi`) strings need native farmer/agronomist review; 6 additional Indic scripts are scaffolded (see `TRANSLATION_REVIEW.md`).
5. **DPDP Legal Review:** Have legal counsel review `docs/privacy.md` and onboarding consent wording before public launch.
6. **External Credentials:** Provision rotated `GEMINI_API_KEY`, `DATA_GOV_API_KEY`, `BHASHINI_*`, `SMS_*`, `OCR_*`, `PEST_INFERENCE_*`, and `DATABASE_URL` / S3 bucket for production.
