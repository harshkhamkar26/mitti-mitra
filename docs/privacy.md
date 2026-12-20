# Privacy & DPDP Act 2023 Alignment Notes

*Note: Legal counsel must review before public launch. Do not claim formal legal compliance in the UI.*

- **Purpose limitation & minimization:** Collects only what the farmer enters (farm name, state/district, optional village/GPS, field size, soil data, tasks, expenses). No passwords, no ads, no third-party tracking analytics.
- **Guest / device-first mode:** Works fully offline inside browser IndexedDB without creating an account.
- **Location sensitivity:** Defaults to state/district centroid precision; exact field GPS is opt-in only.
- **Consent:** Explicit plain-language consent step during onboarding with timestamp stored (`consentAcceptedAt`).
- **Export & Erasure:** One-tap full JSON data export and permanent "Erase All Local Data" button in Settings.
- **LLM logging:** Logs token counts, model name, and language code only — never personal prompt or response text.
- **Browser voice disclosure:** Clearly displays that Web Speech API may send audio to the browser vendor.
