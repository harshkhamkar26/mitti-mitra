# ML Limitations & Honesty Policy

1. **Crop Recommendation:** Uses an explainable deterministic rule-based suitability model in `packages/agri-core`. No ML model is shipped or enabled by default. Public crop datasets are often small or semi-synthetic and do not justify accuracy claims without held-out field validation.
2. **Pest & Disease Image Inference:** Off / `not_configured` until a validated external endpoint is provided via `PEST_INFERENCE_URL`. Note: Lab-background datasets (e.g., PlantVillage) generalize poorly to real Indian field photos with dust, shadows, and mixed symptoms. Prefer field-image benchmarks (e.g., PlantDoc, IP102) and publish held-out evaluation metrics before enabling.
3. **Chemical Safety:** The app never uses an LLM to generate pesticide product names or doses. Only curated CIB&RC-registered guidance with label/PPE reminders should be added after agronomist sign-off.
