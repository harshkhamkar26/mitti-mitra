# AI/ML Evaluation Methodology

- **Baburao RAG (`docs/eval/baburao-questions.jsonl`):** 30 multi-language queries testing source attribution and abstention (30/30 retrieval pass; status: `unreviewed` — requires agronomist validation).
- **Planned expansion:** Add faithfulness scoring, unsupported-claim detection, prompt-injection tests, and multilingual parity checks across Marathi, Hindi, and English.
- **Crop Health Computer Vision:** Off / `not_configured` until a model trained & evaluated on field-background datasets (e.g., PlantDoc / IP102) reports held-out Precision, Recall, F1, confusion matrix, calibration (ECE), and out-of-distribution abstention metrics. Lab-background datasets (PlantVillage) are explicitly not treated as field truth.
