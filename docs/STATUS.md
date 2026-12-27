# Stav projektu

_Aktualizuj po každém kroku._

Živě: https://bacilek.github.io/rymy-sprymy/ · Repo: https://github.com/Bacilek/rymy-sprymy

## Hotovo
- Fáze 1: scaffold (Vite + React + TS), CLAUDE.md, docs, GitHub repo + Pages workflow (deploy funguje).
- Fáze 2: audio engine (`src/audio/engine.ts`) s lookahead schedulerem, 13 syntetizovaných beatů 72–170 BPM (`src/audio/beats.ts`), náhled beatu.
- Fáze 3: herní deska `src/components/LiveBoard.tsx` – 4 políčka, míček řízený audio časem, count-in, další takty.
- Fáze 4: balíčky basic, party, hard, politics (výchozí vypnuto), slavkov (jména + inside jokes, výchozí vypnuto), adult (18+, výchozí vypnuto); pročištěno podle pravidel uživatele (stejný počet slabik, jména v 1. pádě, skupiny min. 2 slova – dvojice jen pro AABB/ABAB/ABBA); schémata AABB/ABAB/AAAA/ABBA; zobrazení slov všechna/první/žádná; délky 8–64.
- Fáze 5: UI (tmavé studio), nastavení (modal), bedna s beaty, statistiky, sdílení přes URL (`?s=&p=&sch=&len=&beat=&show=`).
- Fáze 6: Párty režim (jména, střídání po N taktech, upozornění takt předem), velký režim pro projektor, fullscreen, klávesy (mezerník/N/F/S).
- Úpravy po testu: konec hry už neopakuje poslední slovo (míček zaparkuje na 4), další takty jako dlaždice ve stejné mřížce jako aktivní řada, +5 pomalých beatů (72, 80, 82, 88, 90 BPM), bedna seřazená podle tempa (celkem 13 beatů).
- Nastavení jen na jednom místě: tlačítko ⚙ Nastavení v hlavičce (odstraněno „⚙ Upravit“ pod deskou a „Celé nastavení →“ v kartě; karta je jen přehled „Aktuální hra“).
- Beaty v2: harmonie po stupních stupnice (vše v tónině, akordy diatonické), patterny se mění po taktech, aranžmá (melodie jen ve 2. půlce každých 8 taktů, fill v 8. taktu, drop v 16., crash na začátku fráze, riser u rychlých), nové nástroje (zvonek, flétna, G-funk synth, žestě, piano, rim, shaker, kravský zvonec, 808 se sklouznutím), reverb, tónový filtr, vinyl, déšť (Deštivá Praha).
- Fáze 7: nahrávání (`src/audio/recorder.ts`, `src/components/MicSetup.tsx`) – výběr mikrofonu, měřák hlasitosti, zesílení, mix hlas+beat → webm/m4a, přehrání a stažení v kartě Nahrávky (jen v paměti, po reloadu zmizí).
- Logika generování otestovaná přes Vite SSR (deterministická, žádná chybějící slova).

- Ovládání a opravy (2026-12-27): nastavení v záložkách (Slova/Beat/Hráči/Zvuk), beat se přehraje klikem; Start/Stop vždy na obrazovce; posuvník hlasitosti; ukazatel průběhu; odpočet 1–4; dlouhá slova se zmenší; displej během kola nezhasne; Esc stop/zavřít.
- Opravené chyby: S/změna režimu během hry, dvojité spuštění mezerníkem, Ctrl+F/N/S spouštělo zkratky, posuvník zesílení znovu otevíral mikrofon, možné „—“ místo slova při překryvu balíčků, pád při zablokovaném localStorage.
- Vizuálně ověřeno v headless Chrome (desktop 1280×800, mobil 390×780), bez chyb v konzoli.

- Vlastní slova v apce (Nastavení → Slova): řádek = skupina rýmů, ukládá se v prohlížeči, přenáší se v odkazu (`w=`); slova z cizího odkazu nepřepíšou uložená (`src/game/custom.ts`, `CustomWords.tsx`).

## Rozpracováno
- (nic – fáze 7 hotová, Open Mic hodnocení timingu jen na přání)

## Další kroky
- Uživatel má otestovat zvuk a mikrofon na skutečném zařízení (hlavně mobil).
- Návrhy k rozhodnutí: PWA (offline + ikona na plochu), bodování hlasováním v Párty, tap tempo / posun BPM.
- Uživatel projde slova a nová přání píše do `src/game/words/include.md` (Claude je zapracuje, nenalezené nechá zakomentované).
- V include.md zůstaly bez rýmu: rododendron, mrskůt, Vojta, Malý pívo.
- Fáze 8: PWA / mobil.

## Známé problémy / poznámky
- Na iPhonu nejde celá obrazovka (tlačítko se skryje).
