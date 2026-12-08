# Preschool animal sprites

Six transparent 512×512 WebP sprites: dog, rabbit, bird, fish, bee, frog.
Originals: `output/kids-art-kling-2026-11-28/sprites/*.png`.

Source: user-approved Kling Image 4.0 generation, work 0 of task
`AdvoEYtuhOAJk5xsam-MGLsvEWRwLiiZqNoYEuw8MY_doZhqFF_UNb5aCVgf3aqCWGPpwLvT`.
Background extraction: built-in imagegen, selected first cutout
`exec-9bb6ecda-0f08-4697-8f4e-b1704e77c12a.png`.
Prompt: extract the exact six characters on transparent RGBA, preserve identities,
poses, expressions, colours and all body parts; remove backdrop, ground shadows
and blank-margin lettering; preserve pale subject details and bee wings.
The second extraction was discarded; it had more background matte residue.

Packing: `scripts/prepare-kids-sprites.mjs`, crop isolated subjects, discard
near-invisible disconnected matte residue, 24px transparent margin, WebP quality85.
Generated alpha is retained; no white chroma key removes eye whites or bell detail.
Shadow textures use these same alpha silhouettes. Loader falls back to original
procedural artwork if a file cannot load. No gameplay or reward rules are changed.

See `docs/LICENSES.md` for provenance and applicable generation-service terms.
