# 🎤 Rýmy-Šprýmy

Česká freestyle rýmovačka na party. Hraje beat, míček skáče po čtyřech dobách.
Během dob 1–3 skládáš verš, **na dobu 4 trefíš rým** na zvýrazněné slovo.

▶️ **Hrát:** https://bacilek.github.io/rymy-sprymy/

## Funkce
- Syntetizované beaty (boom bap, lo-fi, funk, trap, drill…) 75–170 BPM
- Balíčky slov: Základní, Silvestr/party, Těžký, 18+ (zapínatelné)
- Rýmová schémata AABB, ABAB, AAAA, ABBA; délka 8–64 taktů
- Party režim: střídání hráčů podle jmen, velké písmo na projektor
- Sdílení: odkaz vytvoří přesně stejnou hru (stejná slova, beat, schéma)

## Vývoj
```bash
npm install
npm run dev     # http://localhost:5173/rymy-sprymy/
npm run build
```

Slova přidáš v `src/game/words/` – viz [docs/WORDS.md](docs/WORDS.md).
