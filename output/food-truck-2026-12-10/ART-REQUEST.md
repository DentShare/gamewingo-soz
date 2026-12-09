# Бургерная · недостающий арт эмоций и ролей (на утверждение)

Статус: **листы 1 и 2 сгенерированы и подключены** (9 декабря; лист 1 — 2 кредита, лист 2 — 2 кредита + правка согласованности одежды 2 кредита). Лист 3 — только после вашего «да»; его референс — исправленный `burger_new_customers_calm-fixed.png`.

- Модель: Kling `kling-image-v4_0`, image-to-image, 2K, 1 картинка, без story mode.
- Стоимость: прошлые 2K-задачи стоили по 4 кредита, итого ≈12 за три листа (не гарантия; баланс проверяю перед каждой). Без автоповторов.
- Референс: `output/food-truck-2026-11-30/burger_character_portraits-original.png` (тот же лист, из которого вырезаны нынешние лица).
- Лист 3 запускается только после утверждения результата листа 2.
- Нарезка: как `characters-v2`, 384×384 webp, ≈20 КБ на портрет; ≈21 портрет ≈ +0,4 МБ к билду (сейчас ≈2,3 МБ).

Что даёт в игре: вместо красного тинта и пузырей 💦/💢 — настоящие лица нетерпения и злости; повар «ой!» при подгорании и «эх» при ушедшем клиенте; три новые роли (школьник, бабушка, курьер) по очереди у стойки. Полноростовые позы ходьбы не прошу: клиенты сидят в карточках-окошках, шаг и подскок уже сделаны кодом.

## Лист 1 · эмоции текущих героев (6 портретов)

`burger_emotions_moods` · соотношение 3:2 · порядок нарезки: `chef_oops`, `anna_impatient`, `max_impatient`, `chef_sad`, `anna_angry`, `max_angry`

```text
Create a production CHARACTER PORTRAIT sheet of the SAME three characters as in 图片1, NOT a game scene. Exactly SIX separate bust portraits in THREE columns and TWO rows on a pure uniform white background, no divider lines or lettering, generous white margins, portraits never touching. Each portrait: full head, all hair or cap, neck and shoulders, ending below upper chest. Column 1: the moustached CHEF in orange cap, cream shirt and orange apron straps. Column 2: the brown-haired WOMAN customer in teal. Column 3: the older bearded MAN customer in blue jacket with short greying hair and NO cap. Row 1 — chef: a startled 'oops' look, eyebrows up, small round mouth, as if food just burned; woman and man: IMPATIENT waiting, slight frown, lips pressed, eyes glancing sideways, a small bead of sweat on the temple. Row 2 — chef: mildly disappointed sigh, eyebrows tilted, small downturned mouth; woman and man: UPSET and annoyed customer about to leave, clear frown, lowered brows, pouting mouth, slightly flushed cheeks, eyes toward viewer. Keep EACH character's head size, face geometry, camera, shoulders and costume IDENTICAL to the matching portrait in 图片1 so the new expressions can be swapped in without any jump. Front-facing with a very slight natural three-quarter turn. High-quality friendly rounded 3D mobile game style, readable faces at 48px, soft warm light, clean silhouettes. Emotions must stay friendly and family-safe: no tears, no shouting, no aggressive gestures, no caricature. NO background scenery, food, text, emoji, speech or order bubbles, UI, whole bodies, hands, props or duplicate faces. Pure uniform white background for later alpha extraction, do not paint a checkerboard.
```

## Лист 2 · новые клиенты: спокойный, внимательный, довольный (9 портретов)

`burger_new_customers_calm` · соотношение 1:1 · порядок нарезки: `kid_wait`, `granny_wait`, `courier_wait`, `kid_attentive`, `granny_attentive`, `courier_attentive`, `kid_happy`, `granny_happy`, `courier_happy`

```text
Create a production CHARACTER PORTRAIT sheet introducing THREE NEW customers drawn in EXACTLY the same 3D style, camera, lighting, bust framing and head size as the portraits in 图片1, NOT a game scene. Exactly NINE separate bust portraits in THREE columns and THREE rows on a pure uniform white background, no divider lines or lettering, generous margins. Column 1 in ALL rows: a cheerful SCHOOLBOY about 10 years old, short dark hair, yellow hoodie, small backpack straps on shoulders. Column 2 in ALL rows: a kind GRANDMOTHER about 65, grey hair in a neat bun, round glasses, lilac cardigan over a white blouse, small floral headscarf tied at the back is acceptable. Column 3 in ALL rows: a young DELIVERY COURIER about 25, short hair, plain green zip jacket, plain green cap worn forward, NO logos or text. Row 1: calm welcoming neutral expressions, closed relaxed mouths. Row 2: attentive interested expressions, slightly raised brows, mild pleasant smile. Row 3: joyful grateful smiles after a successful order, no extreme open mouths. Keep EACH character's head size, face geometry, camera, shoulders and costume consistent between rows so the new expressions can be swapped in without any jump. Front-facing with a very slight natural three-quarter turn. High-quality friendly rounded 3D mobile game style, readable faces at 48px, soft warm light, clean silhouettes. Emotions must stay friendly and family-safe: no tears, no shouting, no aggressive gestures, no caricature. NO background scenery, food, text, emoji, speech or order bubbles, UI, whole bodies, hands, props or duplicate faces. Pure uniform white background for later alpha extraction, do not paint a checkerboard.
```

## Лист 3 · новые клиенты: нетерпение и недовольство (6 портретов)

`burger_new_customers_moods` · соотношение 3:2 · порядок нарезки: `kid_impatient`, `granny_impatient`, `courier_impatient`, `kid_angry`, `granny_angry`, `courier_angry`

```text
Create a production CHARACTER PORTRAIT sheet of the SAME three customers as in 图片2 (schoolboy in yellow hoodie, grandmother with glasses and lilac cardigan, courier in green jacket and cap), in the 3D style of 图片1, NOT a game scene. Exactly SIX separate bust portraits in THREE columns and TWO rows on a pure uniform white background, no lettering, generous margins. Row 1: IMPATIENT waiting — slight frown, lips pressed, eyes glancing sideways, small bead of sweat on the temple (the courier looks hurried, the grandmother politely tired). Row 2: UPSET customer about to leave — clear frown, lowered brows, pouting mouth, slightly flushed cheeks, eyes toward viewer; the schoolboy sulks, never cries. Keep EACH character's head size, face geometry, camera, shoulders and costume IDENTICAL to the matching portrait in 图片2 so the new expressions can be swapped in without any jump. Front-facing with a very slight natural three-quarter turn. High-quality friendly rounded 3D mobile game style, readable faces at 48px, soft warm light, clean silhouettes. Emotions must stay friendly and family-safe: no tears, no shouting, no aggressive gestures, no caricature. NO background scenery, food, text, emoji, speech or order bubbles, UI, whole bodies, hands, props or duplicate faces. Pure uniform white background for later alpha extraction, do not paint a checkerboard.
```
