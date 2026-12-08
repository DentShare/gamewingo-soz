# Animal homes · Kling

User-approved single image-to-image task: Kling Image 4.0, 2K, square, one sheet.
Six subjects, row-major: kennel, nest, hive; aquarium, pond, burrow.
Reference image_1: existing animal sheet, style/materials/light/palette only.
Full approved prompt and local reference path are in `request.json`.

- Task: `ARnlO3BfYTXJIWy7SmBoQFLaV045c4TkPgoZdEMsyNZ7vOgptq7aqTnaMcDupNtZGlEhq9Mn`
- Actual charge returned by submission: 4 credits.
- Region global; @klingai/plugin-global 1.0.8.
- Only one submission. Original response is preserved in `submission.json`.

`result.json` records the original task's latest queried status and work URLs.
Do not regenerate to recover an expired URL: query the same task/work index.
This task generates the source artwork only; it does not replace game assets or
publish a game update. Transparency and sprite packing are a separate asset step.

## Completed result and inspection

Task and work 0 are COMPLETED; one image returned, saved as `homes-original.png`.
Dimensions: 2048 × 2048. Bytes: 4,410,385.
SHA-256: `39644ffb544211a7e230f65081e1ea6b5e19dac5e0f9739411a678752a3cf9e2`.

Visually inspected: all six distinct homes present in the requested order, fully
visible and separated. No animals inside; nest has three eggs. Rounded volume,
warm wood/wax, teal water and green grass suit the existing toy characters.
Deviations from the prompt: faint cell-dividing lines, soft contact shadows and
the service watermark in the primary image's blank lower margin. Background is
white, not transparent. Prepare clean individual alpha sprites before integration;
do not use this sheet as an already-ready transparent atlas. No retry submitted.

## Transparent sprites and main release

User approved removal of background/dividers, six sprites and main-link integration.
Selected built-in imagegen extraction: `exec-0a35f8e6-b927-455b-b2cf-3d2adc286d75.png`.
Archived cutout: `homes-cutout.png`; exact edit prompt: `sprite-preparation.json`.
Six PNG masters in `sprites/`, archive `homes-transparent-png.zip`.
WebP game assets: `packages/kids-discovery/assets/homes/`, 384×384 with alpha.
Final animal-homes build: 1.97MiB raw, ~0.70MiB compressed.

Published to https://gamewingo-soz.vercel.app/animal-homes/?lang=ru .
Deployment: `dpl_6fpFpVaoeLSF4kkme7iSWxEA8Vay`,
https://gamewingo-3dmwfthii-eldorshermatow-6476s-projects.vercel.app .
Only animal-homes and its cover replaced. Production baseline verified before stage;
all 28 other game builds preserved. Main hub still has 29 games.

Passed: 61 game content tests, typecheck, localization/audio checks, size budget,
six loaded home textures with clear margins, real-touch completion of six animal/home
pairs, RU screenshots and UZ narrow last board. Built release verified in RU/UZ;
after promotion all 29 asset versions match, images decode, no page errors or
horizontal overflow at 320/390/1024. No new Kling generation submitted for this step.
