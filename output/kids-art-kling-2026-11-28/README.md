# Preschool characters · Kling

Generated once with user approval: Kling Image 4.0, 2K, 1:1, one sprite-sheet image.

- Task: `AdvoEYtuhOAJk5xsam-MGLsvEWRwLiiZqNoYEuw8MY_doZhqFF_UNb5aCVgf3aqCWGPpwLvT`
- Work index: 0. Terminal task and work status: COMPLETED. Content type: image.
- Actual charge returned at submission: 4 credits.
- Original: `characters-original.png`, 2048 × 2048, 4,017,482 bytes.
- SHA-256: `cb11945ba666f4a87f790552b2203c0477fee63f97518242030075337385d40b`.
- Region: global. CLI: @klingai/plugin-global 1.0.8. No second generation submitted.

Visual inspection: all six requested subjects present and fully visible, arranged
three across and two down: dog, rabbit, bird; fish, bee, frog. Rounded toy forms,
consistent materials, friendly faces. White background, soft ground shadows;
the downloaded primary work has a KlingAI watermark in the lower-right white margin.
This is a source sheet, not a transparent sprite atlas ready to deploy. No game
code or published game assets changed in this generation task.

## Transparent sprites and integration

Follow-up approved by user: split characters and integrate in the children's games.
Background extraction used built-in imagegen with the original sheet as edit target;
selected first extraction, archived as `characters-cutout.png`. Generated alpha was
normalized and packed with `scripts/prepare-kids-sprites.mjs`. Six independent PNG
masters in `sprites/`; game WebP assets in `packages/kids-discovery/assets/characters`.
The source PNG and generation response remain unmodified. Exact extraction prompt
and provenance are documented in that asset folder's README.

`shadow-match` and `animal-homes` preload the six image assets. Menus, play, albums,
results and corresponding shadows share the loaded textures. Other games use the
existing vector art. Each changed build remains ~1.83MiB. Sprite QA checks all six
transparent borders and compares every alpha pixel with the shadow texture.

Full primary URL and the service-returned alternative are preserved verbatim in
`result.json`. Links can expire; refresh only the original task and work index.
