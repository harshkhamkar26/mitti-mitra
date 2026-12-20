# Data Sources Registry

Every row in `reference-data/` records its source, retrieval date, and human review status.

| File | Source | URL | Retrieved | Review Status |
|---|---|---|---|---|
| `land-units.json` | SI/Imperial definitions; state bigha references | https://achalsampada.in, https://housing.com, https://squareyards.com | 2026-12-20 | `needs_agronomist_review` |
| `soil-bands.json` | GoI Soil Health Card / ICAR-IISS critical limits | https://iiss.res.in, https://soilhealth.dac.gov.in, https://tnau.ac.in | 2026-12-20 | `needs_agronomist_review` |
| `soil-water-fao56.json` | FAO-56 Table 19 & IMD rainfall/heat classifications | https://www.fao.org, https://imd.gov.in | 2026-12-20 | `needs_agronomist_review` |
| `crops.json` | FAO-56 Table 12 & 22; MPKV Rahuri & PDKV Akola | https://www.fao.org, https://mpkv.ac.in, https://pdkv.ac.in | 2026-12-20 | `needs_agronomist_review` |
| `fertilizer-rules.json` | MPKV Rahuri & PDKV Akola RDF guidelines | https://mpkv.ac.in, https://pdkv.ac.in | 2026-12-20 | `needs_agronomist_review` |
| `msp.json` | Press Information Bureau (PIB) Kharif 2025-26/2026-27 & Rabi 2027-28 releases | https://pib.gov.in | 2026-12-20 | `needs_agronomist_review` |
| `schemes.json` | PM-KISAN, PMFBY, SHC, Kisan Call Centre (1800-180-1551) | https://pmkisan.gov.in, https://pmfby.gov.in, https://soilhealth.dac.gov.in | 2026-12-20 | `needs_agronomist_review` |
| `rag-corpus.json` | Concise summaries of official GoI / FAO / IMD guidance | Multiple official `.gov.in` / `fao.org` | 2026-12-20 | `needs_agronomist_review` |
