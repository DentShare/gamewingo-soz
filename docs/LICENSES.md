# Реестр лицензий

Обязательная практика: по каждому форкнутому шаблону и каждому ассету — строка в таблице.
Реестр входит в поставку клиенту (снимает юридические вопросы). Заполнять ДО начала работы над игрой.

## Шпаргалка по лицензиям

| Лицензия | В закрытый коммерческий продукт | Условие |
|---|---|---|
| MIT / Apache 2.0 / BSD | ✅ Да | Сохранить файл лицензии и копирайт автора в коде |
| CC0 | ✅ Да | Без условий |
| CC-BY | ✅ Да | Указать автора (экран «Об игре») |
| CC-BY-NC | ❌ Нет | Запрет коммерческого использования |
| GPL / AGPL | ❌ Нет | Обязывает раскрыть исходники — исключаем полностью |
| CodeCanyon Regular | ✅ Да, 1 продукт | Конечный продукт бесплатен для пользователей |
| CodeCanyon Extended | ✅ Да, 1 продукт | Если доступ к продукту платный |

## Код и шаблоны

| Игра / модуль | Источник (URL) | Лицензия | Условия к исполнению | Дата проверки | Проверил |
|---|---|---|---|---|---|
| _(пример)_ match3 | github.com/.../phaser-match3 | MIT | сохранён LICENSE + копирайт в src | 2026-07-22 | — |
| tap-hoops (веб-прототип без наград) | github.com/phaserjs/template-vite-ts (через существующий каркас); физика и правила с нуля | MIT (каркас); собственный игровой код | сохранён `games/tap-hoops/LICENSE` и копирайт Phaser Studio; без кода и ассетов референсных игр | 2026-10-11 | Codex |
| tanks (веб-прототип без наград) | github.com/phaserjs/template-vite-ts (через существующий каркас); правила и арена с нуля | MIT (каркас); собственный код | сохранён `games/tanks/LICENSE` и копирайт Phaser Studio; без ассетов сторонних танковых игр | 2026-10-11 | Codex |
| soz | github.com/phaserjs/template-vite-ts | MIT | сохранён `games/soz/LICENSE` + копирайт Phaser Studio | 2026-07-24 | — |
| soz · confetti | github.com/catdad/canvas-confetti | MIT | сохранить копирайт в NOTICE | 2026-07-25 | — |
| soz · словарь RU (allowed) | github.com/danakt/russian-words | MIT | сохранить копирайт; отфильтровано до 5-букв, нормализовано | 2026-07-25 | — |
| soz · словарь RU (answers) | оригинальная курация: частые существительные, сверены со списком allowed | — (собственная) | без сторонних прав; факты-слова | 2026-11-16 | — |
| soz · словарь UZ | оригинальная курация (латиница, 5 юнитов) | — (собственная) | без сторонних прав; факты-слова | 2026-07-25 | — |
| pairs | github.com/phaserjs/template-vite-ts (через структуру soz) | MIT | сохранён `games/pairs/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| pairs · confetti | github.com/catdad/canvas-confetti | MIT | сохранить копирайт в NOTICE | 2026-07-28 | — |
| fifteen | github.com/phaserjs/template-vite-ts (через структуру pairs) | MIT | сохранён `games/fifteen/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| 2048 | github.com/phaserjs/template-vite-ts (через структуру pairs); механика 2048 — реализация с нуля | MIT | сохранён `games/2048/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| sudoku-kids | github.com/phaserjs/template-vite-ts (через структуру pairs); генератор судоку — собственный | MIT | сохранён `games/sudoku-kids/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| stack (аркада) | github.com/phaserjs/template-vite-ts (через структуру pairs); механика реализована с нуля | MIT | сохранён `games/stack/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| flyer (аркада) | github.com/phaserjs/template-vite-ts (через структуру pairs); механика реализована с нуля, чужие ассеты/названия не используются | MIT | сохранён `games/flyer/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| targets (аркада) | github.com/phaserjs/template-vite-ts (через структуру pairs); механика реализована с нуля | MIT | сохранён `games/targets/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| snake (аркада) | github.com/phaserjs/template-vite-ts (через структуру pairs); механика — публичная классика, реализация с нуля | MIT | сохранён `games/snake/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| sorting (детская) | github.com/phaserjs/template-vite-ts (через структуру pairs); фигурки и корзины — собственная векторная отрисовка | MIT | сохранён `games/sorting/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| counting (детская) | github.com/phaserjs/template-vite-ts (через структуру pairs); механика реализована с нуля | MIT | сохранён `games/counting/LICENSE` + копирайт Phaser Studio | 2026-07-28 | — |
| quiz (викторина) | github.com/phaserjs/template-vite-ts (через структуру counting); механика реализована с нуля | MIT | сохранён `games/quiz/LICENSE` + копирайт Phaser Studio | 2026-08-08 | — |
| quiz · банк вопросов и фактов | собственная курация (6 тем × 10 вопросов, RU/UZ) | — (собственная) | без сторонних прав; факты общеизвестные, формулировки оригинальные | 2026-08-08 | — |
| jigsaw (пазл) | github.com/phaserjs/template-vite-ts (через структуру counting); механика реализована с нуля | MIT | сохранён `games/jigsaw/LICENSE` + копирайт Phaser Studio | 2026-08-08 | — |
| sums (суммы) | github.com/phaserjs/template-vite-ts (через структуру sudoku-kids); правила — общеизвестная числовая головоломка, генератор и весь код написаны с нуля; механика вдохновлена игрой Sumplete (D. Tait, 2023), но ни кода, ни ассетов, ни текстов оттуда не взято | MIT | сохранён `games/sums/LICENSE` + копирайт Phaser Studio | 2026-08-18 | — |
| color-sort (головоломка) | github.com/phaserjs/template-vite-ts (через структуру sorting); механика и SVG-графика реализованы с нуля | MIT | сохранён `games/color-sort/LICENSE` + копирайт Phaser Studio | 2026-10-03 | — |
| block-drop (аркада) | github.com/phaserjs/template-vite-ts (через структуру color-sort); общеизвестная механика падающих фигур реализована с нуля, бренд и ассеты Tetris не используются | MIT | сохранён `games/block-drop/LICENSE` + копирайт Phaser Studio | 2026-10-03 | — |
| jigsaw · истории к картинкам | собственная курация (15 историй, RU/UZ) | — (собственная) | без сторонних прав | 2026-08-08 | — |
|  |  |  |  |  |  |

## Ассеты (графика, звук, шрифты)

| Ассет | Источник | Лицензия | Условия (атрибуция?) | Использован в | Дата | Проверил |
|---|---|---|---|---|---|---|
| _(пример)_ UI-кит | kenney.nl | CC0 | без условий | все игры | 2026-07-22 | — |
| Мяч, кольцо, сетка, щит, площадка и иконка баскетбола | собственная процедурная графика Phaser и SVG | — (собственная) | без внешних изображений, генераций и атрибуции | tap-hoops | 2026-10-12 | Codex |
| Танки, шеврон, ядро, стены, эффекты, значки сил и иконка каталога | собственная процедурная графика Phaser и SVG | — (собственная) | без сторонних ассетов и результатов Kling | tanks | 2026-10-11 | Codex |
| Системный шрифт (SF Pro / Roboto) | ОС устройства | — (не бандлится) | ничего не поставляем — рендер ОС | все игры каталога | 2026-07-30 | — |
| Иконки игр (изометрия) | собственная отрисовка, генератор `scripts/gen-icons.mjs` | — (собственная) | без сторонних прав | каталог и меню игр | 2026-07-30 | — |
| Запасные плоские значки | собственная векторная отрисовка (`packages/game-ui/src/glyphs.ts`) | — (собственная) | без сторонних прав | игры, фолбэк каталога | 2026-07-29 | — |
| Картинки пазла (временные) | собственная векторная отрисовка (`games/jigsaw/src/game/painters.ts`) | — (собственная) | без сторонних прав; плейсхолдер до покупки набора | jigsaw | 2026-08-08 | — |
| Картинки пазла (набор) | **не выбран** — ждёт покупки, см. `games/jigsaw/SPEC.md` §3 | — | ДО подключения: проверить запрет на редистрибуцию, число проектов, атрибуцию; записать строкой сюда | jigsaw | — | — |
| Звуки интерфейса (8 эффектов) | kenney.nl/assets/interface-sounds, пак «Interface Sounds 1.0»; мастер-копия и файл лицензии — `packages/game-ui/audio/` | CC0 1.0 | без условий, атрибуция не требуется; перекодированы в моно mp3 (`ffmpeg -ac 1 -ar 44100 -b:a 96k -c:a libmp3lame`) и зашиты в бандл base64 (`scripts/build-audio.mjs`) | все игры каталога | 2026-08-08 | — |
| Объёмные обложки каталога (`hub/covers/*.webp`) | собственная отрисовка | — (собственная) | без сторонних прав и атрибуции | хаб каталога | 2026-11-17 | — |
| Графика 8 веб-прототипов (`prebuilt/<slug>`: paths, penalties, spiral, meteor-cannon, knife-throw, token-football, sheep-lanes, rope-swing) | собственная отрисовка; движок Phaser (MIT) в сборке | — (собственная) / MIT | без сторонних ассетов; исходники пока не в репозитории — при переносе в `games/<slug>` сверить, что внешних ассетов нет | прототипы без наград | 2026-11-17 | — |
|  |  |  |  |  |  |  |

## Food Truck · подготовка серии 29 ноября 2026

| Материал | Источник | Условия | Используется |
|---|---|---|---|
| Каталог игровых рецептов, правила сборки и проверки заказов | Собственный код `packages/food-truck`, дизайн `docs/FOOD-TRUCK-SERIES.md` | Собственная разработка | food-burger, будущие food-pizza, food-plov, food-lagman |
| Еда Food Truck: ингредиенты и готовые блюда | Kling Image 4.0, пользовательский аккаунт; удаление фона/коррекция через image_gen, записи в `output/food-truck-2026-11-30/` | AI-generated; условия сервисов, не сторонний шаблон; исходники и происхождение сохранены | food-burger, будущие темы серии |
| Бургерная: лица эмоций (повар «ой»/вздох, Анна и Макс — нетерпение/недовольство) | Kling Image 4.0, задача `AR94t2pXwHOU0JPdRdehimwCXTnvgrCRykhbd30OtimAeyhi5RnbdmJ2F12U02Y05kB0g05s`, работа 0, референс — прежний лист портретов; пользователь одобрил генерацию 2026-12-09 | AI-generated; условия Kling и аккаунта, не OSS. Исходный лист `output/food-truck-2026-12-10/`; нарезка и WebP — `scripts/prepare-burger-moods.py` | food-burger |
| Бургерная: новые клиенты — школьник, бабушка, курьер (спокойный, внимательный, довольный) | Kling Image 4.0, задача `Aag1JgIXynHGtol3V7TZNsEstQ1ADMY1LK9N6CgjyrllfYNyOPhSW2HmAKKoUPfEb9uDAc7j` и правка согласованности `AfcFKISskhVaQzrZCi1CWQalzfbxonyj9O_1UCWocf4wNecIWQnuPVy5eCQSUX6pKGA-huAo`, работа 0; пользователь одобрил обе 2026-12-09 | AI-generated; условия Kling и аккаунта, не OSS. Исходники `output/food-truck-2026-12-10/`; нарезка и WebP — `scripts/prepare-burger-moods.py` | food-burger |
| Бургерная: нетерпение и недовольство новых клиентов (школьник, бабушка, курьер) | Kling Image 4.0, задача `AfBRPslES3HvoFexbT2_f2W_KcBttktoMmnnLAeeMCjsZRPSaIzviSpvGpN6wNBjK0zDR5Db` и правка `ASOEr6PNyFMfRN3HdZdLaFenI3svaG7MXYxEPY2NIX7IuhsvgBBWYCGv4AQnaNGYdph859uc` (недовольные бабушка и курьер), работа 0; пользователь одобрил 2026-12-09 | AI-generated; условия Kling и аккаунта, не OSS. Исходник `output/food-truck-2026-12-10/`; нарезка — `scripts/prepare-burger-moods.py` | food-burger |

## Запрещено к использованию

Не включать в продукт ничего под **GPL / AGPL / CC-BY-NC** и любыми «non-commercial» условиями.
Если сомнение в лицензии — не использовать до выяснения.
