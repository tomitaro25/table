# Table

Joci table contra calculatorului sau în doi, pe același telefon, apoi vezi unde ai greșit și cât au contat zarurile. Merge și fără internet și se poate instala ca aplicație.

**https://tomitaro25.github.io/table/**

## Ce are

- **Joacă**: cinci adversari, de la Nepotul la Campioana, sau doi oameni pe același ecran. O partidă ori meci până la 3, 5 sau 7. Linia face 1 punct, marțul 2. Cubul de dublare e opțional.
- **Zaruri cinstite**: vin din `crypto.getRandomValues` și se salvează imediat ce cad, deci reîncărcarea paginii nu le schimbă. În Progres vezi media și dublele, ale tale și ale calculatorului.
- **După meci**: fiecare mutare e verificată; vezi greșelile, mutarea mai bună, de ce era mai bună și cine a avut noroc.
- **Învață**: 16 lecții jucate pe tablă și cele 15 aruncări de început, cu repetare la intervale.
- **Progres**: scorul cu fiecare adversar, meciurile salvate, copie de siguranță într-un fișier.

Progresul rămâne pe dispozitiv. Nu există cont sau urmărire. Doar partidele online trec printr-un server, care ține numele scris de jucători și mutările și le șterge după 30 de zile fără activitate.

## Cum e făcut

HTML, CSS și JavaScript simplu, fără pas de construire.

| Fișier | Rol |
| --- | --- |
| `js/rules.js` | regulile: pozițiile și mutările legale |
| `js/match.js` | meciul, ca șir de evenimente scurte (`o31`, `m7.3,5.1`, `r64`, `d`, `t`…) |
| `js/engine.js`, `js/net.js` | calculatorul: o rețea neuronală mică și ponderile ei |
| `js/explain.js` | de ce o mutare e mai bună decât alta, în cuvinte |
| `js/board.js` | tabla: desen, atingeri, tragere, tastatură |
| `js/play.js`, `review.js`, `learn.js`, `progress.js`, `app.js` | ecranele |
| `js/online.js` | legătura cu serverul jocului online |
| `server/worker.js`, `wrangler.toml` | serverul: camere, zaruri, verificarea mutărilor (Cloudflare Workers) |
| `js/store.js` | ce se salvează (`localStorage`, prefix `table_`), verificat la fiecare citire |
| `sw.js` | funcționarea fără internet |

`rules.js` și `match.js` nu știu nimic despre ecran. Orice meci se reface din lista lui de evenimente. Jocul online trimite aceleași evenimente între două telefoane, iar serverul aruncă zarurile și verifică fiecare mutare cu aceleași reguli.

### Online

Serverul se publică separat de pagină: în Cloudflare, Workers & Pages → Create → Import a repository, cu comanda `npx wrangler deploy`. Adresa lui se scrie în `ONLINE_URL` din `js/online.js` și în Content-Security-Policy din `index.html`; cât timp e goală, varianta online nu apare în aplicație.

### Calculatorul

Rețeaua (200 de intrări, 96 de neuroni, 3 ieșiri: câștig, marț dat, marț primit) a învățat jucând contra ei însăși:

```bash
gcc -O3 -march=native -ffast-math -o td tools/antrenare.c -lm -lpthread
```

```bash
./td 900000 ponderi.bin
```

```bash
python3 tools/exporta.py ponderi.bin
```

Fiecare adversar ordonează mutările cu răspunsul celuilalt inclus. Cei trei mai slabi aleg uneori alta, dar numai dintre cele apropiate de cea mai bună (`soft` și `cap` în `js/engine.js`), iar în cursă nu greșesc intenționat. Campioana verifică primele variante cu încă un pas înainte.

Pierderea medie pe mutare, în miimi de punct, pe 1.600 de poziții judecate cu GNU Backgammon: Nepotul 22, Vecina 12, Nea Vasile 7, Bunicul 5, Campioana 4.

## Teste

```bash
node tools/test.js
```

```bash
python3 -m http.server 8300
```

```bash
node tools/e2e.js
```

Primul verifică regulile, meciurile, lecțiile și deschiderile. Ultimul cere Playwright și serverul pornit (pentru grupul `online` și `npx wrangler dev --port 8787`); joacă meciuri întregi prin atingeri și verifică așezarea pe cinci mărimi de ecran, în ambele teme.

## Publicare

GitHub Pages servește ramura `main`. La fiecare schimbare crește `VERSION` din `sw.js`, altfel telefoanele rămân pe versiunea veche.

## Licențe

Fontul Gabarito e sub SIL Open Font License (`assets/gabarito-LICENSE.txt`). Rețeaua și restul codului sunt scrise pentru acest proiect.
