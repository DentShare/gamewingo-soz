# Transparent animal homes · 28 November 2026

Six 384×384 transparent WebP assets: kennel, nest, hive, aquarium, pond, burrow.
PNG masters: `output/kids-homes-kling-2026-11-28/sprites/`, 512×512 each.
Original approved Kling task and work 0 are recorded in that output folder.

Background and cell-divider removal used built-in imagegen, preserving all objects,
glass edges, water, plants, nest eggs, doorway interiors and reeds. The generated
RGBA sheet is archived as `homes-cutout.png`; the exact prompt is saved in
`sprite-preparation.json`. Packing uses `scripts/prepare-kids-sprites.mjs --homes`.
Transparent padding is 24px in the PNG masters and 18px in the game WebP files.
Nearly invisible matte residue is discarded; pale subject details are retained.

Only `animal-homes` imports this module. Loading and procedural fallback reuse the
existing shared runtime; no changes to matching rules, levels or currency.
See `docs/LICENSES.md` for provenance and generation-service terms.
