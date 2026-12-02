# CLAUDE.md – Rýmy-Šprýmy

Česká freestyle rýmovačka pro party (inspirováno hrou Rhyme Game / rhymegame.net, ale vlastní kód, beaty i slova – nic z originálu nekopírovat).
Hraje beat, míček skáče po 4 políčkách (doby 1–4), každý takt má cílové slovo a na dobu 4 hráč řekne rým.

**Po `/clear` si nejdřív přečti `docs/STATUS.md`** – tam je aktuální stav a další kroky.

## Pracovní postup (DŮLEŽITÉ – přání uživatele)
- **Každou změnu hned commitni a pushni** (`git add -A && git commit -m "..." && git push`). Malé logické commity, zprávy česky nebo anglicky, stručně.
- Commit zprávy končí řádkem: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`
- Po každém kroku aktualizuj `docs/STATUS.md` (hotovo / rozpracováno / další kroky). Rozhodnutí zapisuj do `docs/DECISIONS.md`.
- Uživatel komunikuje česky, odpovídej česky. Neboj se ptát (AskUserQuestion).
- **Kód, názvy souborů, id a identifikátory vždy anglicky** (např. `basic.json`, `energy: 'low'`). Česky jsou jen texty pro hráče (slova, popisky v UI) a dokumentace v `docs/`.
- Primární cíl: web. Mobilní apka (PWA/Capacitor) je bonus na konec. Nahrávání mic+beat je bonus.

## Příkazy
- `npm run dev` – lokální server (http://localhost:5173/rymy-sprymy/)
- `npm run build` – typecheck + produkční build do `dist/`
- `npm run check` – typecheck + validace balíčků slov (`scripts/check-words.mjs`)
- Deploy: automaticky GitHub Actions (`.github/workflows/deploy.yml`) při pushi na `main` → https://bacilek.github.io/rymy-sprymy/
- Stav deploye: `gh run list --limit 3`

## Architektura
- Vite + React 19 + TypeScript, čistě statický web, žádný backend. `base: '/rymy-sprymy/'` ve `vite.config.ts`.
- `src/audio/engine.ts` – Web Audio engine: lookahead scheduler, syntéza bicích/basu, `getPosition()` vrací přesnou pozici (takt, doba, fáze) podle `audioContext.currentTime`. Animace míčku se odvozuje z toho (requestAnimationFrame), NE z timerů.
- `src/audio/beats.ts` – definice beatů jako 16krokové patterny (kick/snare/hat/bass), BPM, swing. Beaty jsou syntetizované → žádné licence.
- `src/audio/recorder.ts` – (bonus) mix mikrofonu + beatu → MediaRecorder.
- `src/game/words/*.json` – balíčky slov, viz `docs/WORDS.md`. Registrují se v `src/game/packs.ts`.
- `src/game/scheme.ts` – rýmová schémata (AABB, ABAB, AAAA, ABBA) → seznam slov na takty.
- `src/game/rng.ts` – seedovaný RNG; `src/game/share.ts` – nastavení + seed v URL (sdílení stejné hry).
- `src/components/` – UI komponenty; `src/styles/app.css` – tmavé „studio“ téma.

## Dokumentace
- `docs/STATUS.md` – aktuální stav, co dál
- `docs/ROADMAP.md` – fáze a checklist
- `docs/DECISIONS.md` – log rozhodnutí
- `docs/WORDS.md` – formát balíčků slov a pravidla rýmů
