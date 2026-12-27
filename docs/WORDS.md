# Balíčky slov

Balíčky jsou v `src/game/words/<id>.json` a registrují se v `src/game/packs.ts`.

## Formát
```json
{
  "id": "basic",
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
- **Skupina má aspoň 2 slova.** Dvojice se použijí jen ve schématech AABB/ABAB/ABBA, AAAA bere jen skupiny se 4+ slovy. Ideál je 4–6.
- Do jedné skupiny nedávej dvě různé dvojice (např. „kozy, pózy“ + „nosy, vosy“) – rozděl je na dvě skupiny.
- Žádné slovo se v balíčku nesmí opakovat.
- `adult: true` = balíček 18+, ve výchozím stavu vypnutý.
- Validace: `npm run check` (běží i v CI, rozbitý balíček zastaví deploy).

## Pravidla pro rýmy
- **Stejný počet slabik** ve skupině (most/kost ≠ radost/mladost → dvě skupiny).
- **Jména jen v 1. pádě** (Hanka ano, Hanky ne). Žádné fráze („ve dveřích“) ani nesmysly.
- **Jméno nerýmuj s jiným jménem**, pokud to jde – patří k němu běžná slova (Terka → dcerka). Jiná jména jen ta, která uživatel sám napsal (Mája, Pája, Kája).
- Hlídej, aby po mazání nezůstala skupina s jedním slovem (`npm run check` to zastaví).
- Víc zapnutých balíčků = skupiny ze všech se zamíchají dohromady.
- Rýmuje se konec slova od poslední přízvučné části: obvykle poslední 1–2 slabiky (-ost, -ání, -ička, -ovat).
- Preferuj podstatná jména a slovesa v základním tvaru, která se dají snadno použít ve větě.
- Vyhni se slovům, která se rýmují jen „na oko“ (stejný pravopis, jiná výslovnost), a pozor na i/y: rýmuje se zvuk, ne písmeno.

## Přání uživatele
Do `src/game/words/include.md` uživatel píše slova, která chce ve hře. Claude k nim najde rýmy a zařadí je (případně do nového balíčku). Varianta „A/B“ = zkus rýmy na A, když to nejde, použij B (ne obě). Co nejde, zůstane v souboru zakomentované.

## Přidání nového balíčku
1. Vytvoř `src/game/words/<id>.json` podle formátu.
2. Přidej import do `src/game/packs.ts`.
3. `npm run check`, commit, push.

## Vlastní slova od hráče
Píšou se přímo v apce (Nastavení → Slova), jeden řádek = skupina, slova oddělená čárkou. Do JSON balíčků se neukládají.
