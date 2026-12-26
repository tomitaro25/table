/**
 * Table — lecțiile. Pozițiile sunt scrise „punct:piese”, fiecare jucător din partea lui (25 = bara).
 * Pas: { t: textul, me, op, dice?, want?: mutările bune (punct.zar), any?: orice mutare legală, q/opts/right?: întrebare, ok: explicația, marks? }
 */
(function (root) {
  'use strict';
  const S = '6:5 8:3 13:5 24:2';
  root.LESSONS = [
    { title: 'Regulile', sub: 'De la prima mutare până la marț', lessons: [
      { id: 'drum', title: 'Încotro mergi', steps: [
        { t: 'Piesele albe sunt ale tale. Merg de la 24 spre 1, în forma unei potcoave: sus de la dreapta la stânga, apoi jos de la stânga la dreapta. Celălalt merge exact invers.', me: S, op: S, arrows: [[0, 23, 12], [0, 11, 0]] },
        { t: 'Casa ta e colțul din dreapta jos, punctele 1–6. Întâi aduci acolo toate cele 15 piese, apoi le scoți. Câștigă cine le scoate primul pe toate.', me: '6:5 5:3 4:3 3:2 2:2', op: '6:4 5:3 4:4 3:2 1:2' }] },
      { id: 'zaruri', title: 'Zarurile', steps: [
        { t: 'Ai dat 6 și 5. Fiecare zar e o mutare: poți muta două piese sau aceeași piesă de două ori. Mută piesa din fundul tablei, de pe 24, cu ambele zaruri.', me: S, op: S, dice: [6, 5], want: ['24.6 18.5'], ok: 'Ai ajuns pe 13, la adăpost lângă celelalte. Se cheamă „fuga”.' },
        { t: 'La dublă muți de patru ori. Ai dat 1-1: fă două porți noi, pe 7 și pe 5, cu piese de pe 8 și de pe 6.', me: S, op: S, dice: [1, 1], want: ['8.1 8.1 6.1 6.1'], ok: 'Una dintre cele mai bune aruncări de început.' },
        { t: 'Zarurile sunt obligatorii: dacă poți muta, muți. Dacă se poate juca doar unul dintre ele, îl joci pe cel mare. Dacă nu se poate niciunul, pierzi rândul.', me: S, op: S }] },
      { id: 'porti', title: 'Poarta', steps: [
        { t: 'Două piese pe același punct fac o poartă. Acolo celălalt nu are voie să pună nimic. Fă poarta de pe 5, cu 3-1.', me: S, op: S, dice: [3, 1], want: ['8.3 6.1'], ok: 'Punctul 5 e cel mai valoros din casa ta. Toată lumea îl vrea.' },
        { t: 'Celălalt stă pe bară și toată casa ta e închisă. Ce poate face?', me: '6:3 5:3 4:3 3:2 2:2 1:2', op: '25:1 6:5 5:5 4:4', q: ['Intră cu 6-6', 'Nimic, până deschizi o poartă', 'Aruncă de două ori'], right: 1, ok: 'Cu șase porți închise nu intră nimeni. Tu joci liniștit mai departe.' }] },
      { id: 'lovit', title: 'Lovirea și bara', steps: [
        { t: 'O piesă singură se poate lovi. Celălalt a lăsat una pe punctul 4 din casa ta. Lovește-o cu 4-2.', me: S, op: '6:5 8:3 13:5 21:1 24:1', dice: [4, 2], want: ['8.4 6.2'], ok: 'Ai lovit și ai făcut și poartă. Piesa lui stă pe bară și o ia de la capăt.' },
        { t: 'Acum ești tu pe bară. Întâi intri în casa lui: zarul 3 înseamnă punctul 22, zarul 6 punctul 19. Pe 19 are poartă, deci intră doar cu 3.', me: '25:1 6:5 8:3 13:5 24:1', op: S, dice: [6, 3], any: 1, ok: 'Cât timp ai o piesă pe bară, nu muți nimic altceva.' }] },
      { id: 'scos', title: 'Scoaterea pieselor', steps: [
        { t: 'Toate piesele sunt în casă, deci poți scoate. Cu 5 scoți de pe 5, cu 2 scoți de pe 2.', me: '5:3 3:2 2:2', op: '4:5 2:3', dice: [5, 2], want: ['5.5 2.2'], ok: 'Două piese afară cu o singură aruncare.' },
        { t: 'Ai dat 6-4, dar pe 6 nu mai ai nimic. Zarul prea mare scoate piesa cea mai din spate.', me: '4:2 3:2 1:3', op: '3:4 2:3', dice: [6, 4], want: ['4.6 4.4'], ok: 'Exact: ambele piese de pe 4 au ieșit.' },
        { t: 'Dacă ești lovit în timp ce scoți, piesa trebuie să facă iar turul tablei înainte să continui. Fii atent cât timp celălalt mai are piese în casa ta sau pe bară.', me: '6:2 5:2 4:2 2:3', op: '24:2 6:4 5:4 4:3 3:2' }] },
      { id: 'mart', title: 'Linie și marț', steps: [
        { t: 'Ai scos tot, iar celălalt a scos deja câteva piese. Câte puncte iei?', me: '', op: '3:4 2:3', q: ['1 punct: linie', '2 puncte: marț'], right: 0, ok: 'Dacă a apucat să scoată măcar una, e linie.' },
        { t: 'Aici celălalt n-a scos nicio piesă. Câte puncte iei?', me: '', op: '14:1 6:6 5:4 4:4', q: ['1 punct: linie', '2 puncte: marț'], right: 1, ok: 'Marț! De aceea cel care pierde se grăbește să scoată măcar o piesă.' }] },
      { id: 'cub', title: 'Cubul de dublare', steps: [
        { t: 'Cubul se poate porni la meciurile de mai multe puncte. Când stai mai bine, înainte să arunci poți propune: „jucăm pe 2”. Celălalt primește sau pierde pe loc 1 punct. Cine primește ține cubul și doar el poate dubla mai departe.', me: '6:3 5:3 4:3 3:2 8:2 13:2', op: S },
        { t: 'Ți se oferă cubul. Regula simplă: primește dacă ai cel puțin o șansă din patru. De ce nu trebuie o jumătate?', me: S, op: S, q: ['Pentru că refuzul costă sigur un punct', 'Pentru că zarurile se întorc mereu'], right: 0, ok: 'Din patru partide refuzate pierzi 4 puncte. Dacă le primești și câștigi una, pierzi 3 × 2 și iei 2: tot 4.' }] }] },
    { title: 'Tactica', sub: 'Ce face diferența dintre noroc și joc', lessons: [
      { id: 'sanse', title: 'Cât de des ești lovit', steps: [
        { t: 'Sunt 36 de aruncări posibile. O piesă aflată la 6 pași în fața celuilalt e lovită de 17 din 36. Piesa ta de pe 8 e la 7 pași de ale lui de pe 1. De câte ori e lovită?', me: '13:5 8:1 6:6 5:3', op: S, q: ['20 din 36', '6 din 36', '12 din 36'], right: 1, ok: 'Peste 6 pași e nevoie de ambele zaruri: 6-1, 5-2, 4-3, fiecare în două feluri. Dacă trebuie să lași o piesă singură, las-o la 7 pași sau mai mult.' },
        { t: 'Când ești atât de aproape încât un singur zar te lovește, mai departe înseamnă de obicei mai periculos. Care e distanța cea mai sigură?', me: '13:4 6:5 8:3 24:2 4:1', op: S, q: ['1 pas', '4 pași', '6 pași'], right: 0, ok: 'La 1 pas te lovesc 11 aruncări din 36, la 4 pași 15, iar la 6 pași 17.' }] },
      { id: 'sase', title: 'Zidul de șase', steps: [
        { t: 'Șase porți la rând nu se pot sări cu niciun zar. Ai cinci, de la 5 la 9. Fă-o pe a șasea, cu 6-3.', me: '16:1 13:2 10:1 9:2 8:2 7:2 6:3 5:2', op: S, dice: [6, 3], want: ['16.6 13.3', '16.6 6.3'], ok: 'Zid complet de la 5 la 10. Piesele lui de pe 1 nu mai ies până nu-l strici tu. De acum aduci zidul acasă, pas cu pas.' }] },
      { id: 'ancora', title: 'Ancora', steps: [
        { t: 'O poartă în casa celuilalt se cheamă ancoră: ai mereu unde să intri, deci nu mai poți fi închis. Fă ancora de pe 20, cu 4-4, și adu și două piese de pe 13 pe 9.', me: S, op: '6:4 8:3 13:5 24:2 4:1', dice: [4, 4], want: ['24.4 24.4 13.4 13.4'], ok: 'Ancora de pe 20 e cea mai bună: de acolo ieși ușor și ții tabla sub ochi.' }] },
      { id: 'pasi', title: 'Numără pașii', steps: [
        { t: 'Sub fiecare nume vezi câți pași mai are până la capăt. Tu ai mult mai puțini decât celălalt. Care e planul?', me: '6:5 5:4 4:3 8:2 9:1', op: S, q: ['Fug acasă și scot', 'Stau pe loc și aștept să lovesc'], right: 0, ok: 'Când conduci în cursă, evită contactul și grăbește-te. Când ești în urmă, ține poarta din casa lui și așteaptă să lovești.' }] }] },
  ];
  /** Prima mutare: ce se joacă la fiecare dintre cele 15 aruncări. */
  root.OPENINGS = [
    { r: [2, 1], ok: ['13.2 24.1', '13.2 6.1'], why: 'Cobori un constructor de pe 13. Cu 1 ori pornești din spate, ori riști pe 5 ca să iei punctul.' },
    { r: [3, 1], ok: ['8.3 6.1'], why: 'Poarta de pe 5: cea mai bună aruncare de început fără dublă.' },
    { r: [3, 2], ok: ['24.3 13.2', '13.3 13.2', '13.3 24.2'], why: 'O piesă pornește din spate, alta coboară să pregătească o poartă. Merg bine și două coborâte.' },
    { r: [4, 1], ok: ['13.4 24.1'], why: 'Cobori un constructor și desparți puțin piesele din spate.' },
    { r: [4, 2], ok: ['8.4 6.2'], why: 'Poarta de pe 4, a doua cea mai bună din casă la început.' },
    { r: [4, 3], ok: ['13.4 13.3', '13.4 24.3', '24.4 13.3'], why: 'Trei variante la fel de bune: doi constructori, sau unul coborât și unul pornit din spate.' },
    { r: [5, 1], ok: ['13.5 24.1'], why: 'Piesa de pe 13 ajunge sigur pe 8, iar 1 desparte piesele din spate.' },
    { r: [5, 2], ok: ['13.5 24.2', '13.5 13.2'], why: 'Cu 5 mergi sigur pe 8. Cu 2 pornești din spate sau aduci un constructor.' },
    { r: [5, 3], ok: ['8.5 6.3'], why: 'Poarta de pe 3. E mai adânc în casă, dar închide un punct pentru totdeauna.' },
    { r: [5, 4], ok: ['13.5 24.4', '13.5 13.4'], why: 'Sigur pe 8 cu 5, iar cu 4 cauți ancora de pe 20 sau cobori un constructor.' },
    { r: [6, 1], ok: ['13.6 8.1'], why: 'Poarta de pe 7. Împreună cu 6 și 8 face un zid de trei, care blochează șesarii lui.' },
    { r: [6, 2], ok: ['24.6 13.2'], why: 'Piesa din spate urcă pe 18, de unde cere să fie lovită acum, cât ai puțin de pierdut.' },
    { r: [6, 3], ok: ['24.6 13.3', '24.6 18.3'], why: 'La fel ca la 6-2: urci pe 18 și cobori un constructor, sau fugi până pe 15.' },
    { r: [6, 4], ok: ['24.6 13.4', '8.6 6.4', '24.6 18.4'], why: 'Trei variante aproape egale: urci pe 18, fugi până pe 14 sau faci poarta de pe 2.' },
    { r: [6, 5], ok: ['24.6 18.5'], why: 'Fuga: o piesă din spate ajunge direct pe 13, la adăpost.' },
  ];
})(typeof module !== 'undefined' ? module.exports : window);
