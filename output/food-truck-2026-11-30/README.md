# Food Truck · remaining ingredient sheets

User approved all three final settings on 30 November 2026. See `next-batch.json`
for exact objects, composition and reference role. Kling Image 4.0, image-to-image,
2K, 1:1, imageCount 1, story_mode false. Reference is the approved burger original,
used for food styling, materials, camera and lighting only. One submission per theme,
no automatic retries. Files named `*-attempt.json`, `*-submission.json` and
`*-result.json` preserve the actual prompt, task IDs, charges and work URLs.

## Pizza: inspected

All eight subjects appear in the requested order. Clear volumes and textures match
the burger food style. White background, shadows and cell dividers remain.
The mozzarella appears on an additional pale base rather than as a clean independent
cheese-only overlay; it needs separation/correction before layering on pizza_base.
The water bottle has a blank blue label band. The primary image watermark overlaps
the lower right board. No transparent or production-ready sprites claimed.

## Plov: inspected, incomplete object coverage

Eight subjects returned rather than the requested ten. Present: rice with carrot,
meat, chickpeas, onion rings, purple basil, empty ceramic bowl, filled tea piyola,
lemon. Missing: chopped green herbs and the separate shallow Uzbek lagan plate.
The empty bowl can represent salad_bowl; it must not silently replace the missing
plate as well. Actual layout is two columns by four rows, not the requested five.
No internal dividers; soft shadows and white background remain. The primary image
watermark touches the lemon area. Keep missing assets explicitly ungenerated;
do not retry this paid generation without new authorization.

## Lagman: inspected

All six subjects appear: noodles, gravy, one grilled skewer, non flatbread,
compote glass and empty patterned bowl. The gravy is incorrectly inside a brown
bowl instead of a separate food layer; extract/correct it before assembly.
The skewer has no distinct handle. White background, shadows and dividers remain;
primary watermark overlaps the empty bowl. No ready-to-use alpha sprites claimed.

## Completion and billing

Three tasks and three image works completed, work index 0 each. Each submission
explicitly returned 4 credits consumed: total 12 credits. No resubmissions.
22 of 24 requested subjects are present; herbs and shallow plov plate are missing.
The cheese and gravy layers require correction. All originals saved locally.

SHA256 originals:
- pizza: `de9baae6f9f4669a66a46ab871cb07e2461e3ac2c44af6c977aee6fe5626956d`
- plov: `9c5adec9b0a926d8dc8ef72bdf674003373a7d9b37e94804fdd741f047faf3d7`
- lagman: `55ddba66c89c834fa88fb21647e4cc6d84bc7bacbb51b30f6c50c260c53c48cf`

This batch generates source art only; no runtime or deployment is included.
Recover links through the original task ID and work index 0, never by resubmitting.
