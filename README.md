# WINDLAB · GB 50009-2012 Wind Load Studio

Interactive web studio for calculating structural and cladding wind loads per **GB 50009-2012** (*Load Code for the Design of Building Structures*), featuring a Three.js **Architectural Maquette (Swiss Daylight)** 3D viewport with real-time planar water reflections, 43 parametric shape factor templates (Tables 8.3.1 & 8.3.3), expandable step-by-step calculation derivations, and Word / 16:9 Slide / Markdown export.

## Features

- **Basic Wind Pressure `w₀`** — City table lookup (Table E.5), arbitrary return period conversion (Eq. E.3.4), and Clause 8.1.2 minimum floor (`≥ 0.30 kN/m²`).
- **Exposure & Topography (`μ_z`, `η`)** — Table 8.2.1 interpolation across roughness classes A–D plus Clause 8.2.2–8.2.3 peak, slope, basin, gorge, and offshore island corrections.
- **Along-Wind Dynamic & Gust Factors (`β_z`, `β_gz`)** — Full Section 8.4 along-wind response calculation (Eqs. 8.4.3–8.4.6, Appendix F & G) and Table 8.6.1 cladding gust factor.
- **43 Parametric Shape Factor Items** — Full Table 8.3.1 (Items 1–39) and Table 8.3.3 / Clause 8.3.3(2) cladding zones, with live SVG diagrams, Clause 8.3.4 tributary area reduction, and Clause 8.3.5 internal pressure.
- **Transparent Step-by-Step Procedure** — Expandable 6-step calculation breakdown for every row in the Output schedule and exported reports (`ZH` / `EN`).

## Running Locally

Serve the repository root with any static HTTP server:

```bash
python -m http.server 8765 --bind 127.0.0.1
or 
py -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/`.

## Verification Tests

Run the GB 50009-2012 calculation kernel test suite with Node.js:

```bash
node tests/verify_gb50009.cjs
```
