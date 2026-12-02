# Balíčky slov

Balíčky jsou v `src/game/words/<id>.json` a registrují se v `src/game/packs.ts`.

## Formát
```json
{
  "id": "zakladni",
  "name": "Základní",
  "description": "Běžná slova, snadné rýmy",
  "emoji": "🎤",
  "adult": false,
  "defaultOn": true,
  "groups": [
    { "words": ["most", "kost", "host", "radost", "zlost"] },
    { "words": ["kočka", "očka", "počkat", "loučka"] }
  ]
}
```

- `groups` = rýmové skupiny. Všechna slova ve skupině se musí navzájem rýmovat.
- **Každá skupina má aspoň 4 slova** (kvůli schématu AAAA). Lepší je 5–8.
- Žádné slovo se v balíčku nesmí opakovat.
- `adult: true` = balíček 18+, ve výchozím stavu vypnutý.
- Validace: `npm run check` (běží i v CI, rozbitý balíček zastaví deploy).

## Pravidla pro rýmy
- Rýmuje se konec slova od poslední přízvučné části: obvykle poslední 1–2 slabiky (-ost, -ání, -ička, -ovat).
- Preferuj podstatná jména a slovesa v základním tvaru, která se dají snadno použít ve větě.
- Vyhni se slovům, která se rýmují jen „na oko“ (stejný pravopis, jiná výslovnost), a pozor na i/y: rýmuje se zvuk, ne písmeno.

## Přidání nového balíčku
1. Vytvoř `src/game/words/<id>.json` podle formátu.
2. Přidej import do `src/game/packs.ts`.
3. `npm run check`, commit, push.
