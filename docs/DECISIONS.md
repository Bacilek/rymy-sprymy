# Rozhodnutí

- **2026-12-02 – Stack:** Vite + React + TypeScript, statický web bez backendu. Důvod: jednoduchý hosting na GitHub Pages, později snadný převod na PWA/Capacitor.
- **2026-12-02 – Beaty syntézou (Web Audio):** beaty z originálu nelze převzít, syntéza = žádné licence, nulová velikost assetů, přesné časování.
- **2026-12-02 – Časování:** pozice míčku se počítá z `AudioContext.currentTime`, ne z `setInterval` – jinak by se animace rozjela s beatem.
- **2026-12-02 – Slova ručně:** automatické rýmování v češtině je nespolehlivé, balíčky jsou ručně psané rýmové skupiny (min. 4 slova/skupina kvůli AAAA).
- **2026-12-02 – Repo:** veřejné `Bacilek/rymy-sprymy`, název hry „Rýmy-Šprýmy“, hosting GitHub Pages.
- **2026-12-02 – Balíčky:** Základní, Silvestr/party, 18+ (výchozí vypnuto), Těžký; všechny zapínatelné, formát připravený na další balíčky.
- **2026-12-02 – Party místo Open Mic:** prioritou je střídání hráčů a velké písmo na projektor; měření timingu z mikrofonu jen jako případný bonus.

## 2026-12-02 – Deska a beaty po prvním testu
- Další takty se kreslí jako dlaždice ve stejné mřížce (`--lane-cols`) jako aktivní řada → slova jsou zarovnaná pod sebou.
- Po posledním taktu (doznívání crashe) se deska už neaktualizuje – dřív přetekla na takt N+1 a ukázala stejné slovo znovu.
- Přidáno 5 beatů v pásmu 72–90 BPM (uživatel chce víc pomalých); `BEATS` je řazený podle BPM.

## 2026-12-02 – Anglické názvy v kódu
- Soubory, id balíčků a identifikátory jsou anglicky (`basic`, `party`, `hard`, `adult`; energie beatu `low/medium/high` + české popisky v `ENERGY_LABEL`). Česky zůstává jen obsah pro hráče.
- Staré id balíčků (`zakladni`, …) se mapují přes `normalizePackId`, takže uložené nastavení i staré odkazy fungují.

## 2026-12-02 – Pravidla slov od uživatele
- Skupina = jeden společný rým se stejným počtem slabik; jména jen v 1. pádě; žádné fráze.
- Minimum skupiny sníženo na 2 slova; generátor vybírá pro písmeno schématu skupinu s dostatkem slov (AAAA → 4+).
- Nový balíček `slavkov` (jména a inside jokes), výchozí vypnutý – kvůli veřejnému webu.

## 2026-12-02 – Jména
- Jména se rýmují s běžnými slovy, ne s dalšími jmény (kromě jmen, která uživatel sám zadal). Nový balíček `politics` (Okamura, Trump, Biden).

## 2026-12-02 – Nastavení jen na jednom místě
Uživateli vadilo, že nastavení šlo otevřít ze 3 míst. Zůstává jen tlačítko ⚙ Nastavení v hlavičce (+ klávesa S). Karta v boku je jen přehled aktuální hry, není klikací.

## 2026-12-02 – Beaty v2
Uživatel: beaty zněly odbytě, každý takt stejný, Deštivá Praha nesedí. Příčina: basa/akordy v pevných půltónech (tóny mimo stupnici, VI. stupeň jako moll). Nově: `scale` + akordy a basa jako stupně stupnice; patterny mohou být pole (takt N = arr[N % len]); engine dělá aranžmá (A/B půlky, fill, drop, crash). Id beatů zachována kvůli sdíleným URL.

## 2026-12-27 – Nastavení v záložkách
Jeden modal se záložkami místo dlouhého seznamu. Start/Stop je přilepený dole na všech šířkách (na notebooku 1280×800 byl pod okrajem).

## 2026-12-27 – Vlastní slova
Uloženo jako text v nastavení, bez backendu. Slova z odkazu žijí v `sharedWords` (neukládá se), aby nepřepsala vlastní. Limit 1500 znaků kvůli délce URL.
