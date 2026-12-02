# Stav projektu

_Aktualizuj po každém kroku._

Živě: https://bacilek.github.io/rymy-sprymy/ · Repo: https://github.com/Bacilek/rymy-sprymy

## Hotovo
- Fáze 1: scaffold (Vite + React + TS), CLAUDE.md, docs, GitHub repo + Pages workflow (deploy funguje).
- Fáze 2: audio engine (`src/audio/engine.ts`) s lookahead schedulerem, 8 syntetizovaných beatů 78–170 BPM (`src/audio/beats.ts`), náhled beatu.
- Fáze 3: herní deska `src/components/LiveBoard.tsx` – 4 políčka, míček řízený audio časem, count-in, další takty.
- Fáze 4: balíčky Základní (70 skupin), Silvestr (30), Těžký (26), 18+ (19, výchozí vypnuto); schémata AABB/ABAB/AAAA/ABBA; zobrazení slov všechna/první/žádná; délky 8–64.
- Fáze 5: UI (tmavé studio), nastavení (modal), bedna s beaty, statistiky, sdílení přes URL (`?s=&p=&sch=&len=&beat=&show=`).
- Fáze 6: Párty režim (jména, střídání po N taktech, upozornění takt předem), velký režim pro projektor, fullscreen, klávesy (mezerník/N/F/S).
- Logika generování otestovaná přes Vite SSR (deterministická, žádná chybějící slova).

## Rozpracováno
- Fáze 7: výběr mikrofonu + nahrávání hlasu a beatu.

## Další kroky
- Uživatel má otestovat vizuál a zvuk v prohlížeči (Claude in Chrome nebyl připojený, port 5173 byl obsazený jiným procesem).
- Uživatel projde a doplní slova (`src/game/words/*.json`).
- Fáze 8: PWA / mobil.

## Známé problémy / poznámky
- Vizuální test v prohlížeči zatím neproběhl.
