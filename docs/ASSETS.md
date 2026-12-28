# Асети: точен списък

Портретите на 20-те политици са финални. Фигурите и sprite-овете още са временни векторни рисунки. Замяната е **презаписване на файла със същото име**; код не се пипа.
Стилът е глиненият stop-motion от `na-peykata`.

| Папка | Размер | Брой | Състояние |
| --- | --- | --- | --- |
| `public/characters/<id>.webp` | 900 × 900, WebP | 21 | финални |
| `public/figures/<id>.webp` | 600 × 900, WebP с прозрачен фон | 20 | за рисуване |
| `public/scenes/stalbi.webp` | 1600 × 900, WebP | 1 | финален |
| `public/sprites/<id>.webp` | 1536 × 1152 (8 кадъра по 384 × 576), прозрачен фон | 18 | готови в глинен стил за всичките 18; без `chervenata-dama`, `madam-dondukov`, `barikadata` (не са в боя). Всичките 18 са в играта |
| `public/arenas/pavetata/*.webp` | виж „Арена“ | 2 | финални |

## Ред на работа

1. Един герой докрай: **Гражданинът**. Лицето му вече е финално, така че тестваме само стила в движение.
2. Проверка в играта.
3. Един политик: портрет + фигура + 8 пози. Проверка.
4. Останалите.

## Правила за всички

- Без букви и цифри по дрехи и предмети: фигурите вдясно се обръщат огледално.
- Без лице, име или снимка на реален човек в prompt-а. Героят се познава по реквизита и осанката.
- Без оранжево, бежово и златно като акцент.

### Портрет
Лицето е в горните две трети, реквизитът е долу вдясно. Важното да е на поне 60 px от ръба.

### Фигура за началната сцена
Цял ръст, гледа надясно, предметът е в дясната част. Мерките важат, за да стъпват всички на една линия:
- стъпалата на **96%** от височината (y = 864);
- тялото на **41%** от ширината (x = 244);
- нищо по-високо от y = 45. Балончето само намира къде започва главата.

### Фон на началната сцена
Народното събрание отпред, в слънчев ден. Източникът е `art/igra/fon.jpeg` (не влиза в git):
- краката на героите стъпват на y = 765 (0.85 от височината), изцяло върху паважа;
- надписът „СЪЕДИНЕНИЕТО ПРАВИ СИЛАТА“ е добавен със скрипт, не от генератора;
- **без табели и протестни надписи**: те са отделен слой в кода.

### Sprite sheet за арената
Мрежа 4 × 2 в този ред: `idle, step, punch, kick` / `block, special, hit, victory`.
Гледа надясно. Точката между стъпалата е на x = 160, y = 540 във всеки кадър, мащабът е еднакъв. Без сянка: играта я рисува сама.
Скокът ползва `step`, а падането ползва `hit`, завъртян. `victory` е с вдигната ръка.

### Арена
`fasada.webp` (3980 × 810: сградата нощем, с дървета и площад встрани) и `pod.webp` (нощните жълти павета, нарисувани в перспективата на играта). Правят се със скрипт от дневната картинка.
Размерите и скоростта са в `src/data/arenas.ts`. Светкавиците не са в картинката, играта ги движи.

## Готов prompt за първия тест: Гражданинът, поза idle

```
Full-body character for a 2D side-view fighting game, stop-motion claymation look with handmade clay texture and visible fingerprints, soft studio light from the upper left, warm friendly comedy, no violence, no weapons.
Character: a Bulgarian man in his mid thirties, athletic build, slightly oversized cartoon head, thick dark brown hair styled up in a short textured quiff with neat short sides, thick dark eyebrows, short dark stubble beard, brown eyes, light tan skin. He wears a plain black chunky knit crew-neck sweater with the sleeves pushed up, dark blue jeans, clean white sneakers and a black smartwatch on his left wrist. He holds an open silver laptop in his front hand like a shield.
Pose: comic fighting stance, side view turned to the right, knees slightly bent, weight on both feet, back fist raised in guard near the chin, laptop held forward at chest height, confident half smile, one eyebrow raised.
Framing: the whole body is visible with free space on every side, both feet flat on the same horizontal line, camera at chest height, no perspective distortion.
Background: fully transparent. No ground, no shadow, no text, no letters, no logo on the laptop, no frame.
Output: one single character, vertical 2:3 image.
```

След като тази поза ти хареса, давам и останалите 7 като отделни готови prompt-а.

## 20-те политици

| id | Име | Какво се вижда сега |
| --- | --- | --- |
| `pilota` | Пилота | с тъмнозелено пилотско яке и скръстени ръце на авиобаза |
| `batse` | Баце | с кожено яке, ножица и червена лента |
| `fenomena` | Феномена | едър, с тъмен костюм и телефон в ръка |
| `harvardskiya` | Харвардския | със сако без вратовръзка, чаша кафе и лаптоп пред табела HARVARD |
| `kokorcho` | Кокорчо | с разрошена коса, калкулатор и огромен тефтер с таблици |
| `megafona` | Мегафона | с тъмна риза и мегафон |
| `dalgiya` | Дългия | едър и плешив, с тениска с череп, на лилав диван в телевизионно студио |
| `chervenata-dama` | Червената дама | с яркочервено сако и дебела папка |
| `kapitana` | Капитана с лодката | със синя риза, капитанска шапка и книга |
| `sokola` | Сокола | с очила и чаша чай |
| `madam-dondukov` | Мадам „Дондуков“ | с буйна руса коса и син костюм пред мраморно стълбище |
| `akademika` | Академика | с очила, бяла престилка и тебешир пред черна дъска |
| `zhelezniya` | Железния | с безупречен костюм пред планински хотел с водопад |
| `barikadata` | Барикадата | с ярко сако и дълга касова бележка |
| `fb-boetsa` | Фейсбук-боеца | с тъмносин костюм в телевизионно студио |
| `stsenarista` | Сценариста | с къдрава прошарена коса, кожено яке, свит сценарий и микрофон |
| `voyvodata` | Войводата | набит, с елек с шевица пред голяма стенна карта |
| `atakata` | Атаката | с разрошена бяла коса и мегафон на митинг |
| `startap-kmeta` | Стартъп кмета | със зелено сако и разперени ръце пред разкопана заснежена улица |
| `sluzhebniya` | Служебния | с тъмносин костюм зад трибуна на предизборен дебат |
