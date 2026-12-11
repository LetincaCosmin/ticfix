# TicFix — Etapa 2/4: homepage și explorare

Verificare: 11 decembrie 2026.

## Modificări

- O singură componentă de căutare, `ExploreSearch`, reutilizată pe homepage și `/cautare`: categorie, localitate cu căutare, dată opțională, Caută. Eliminat panoul lateral și câmpul text din bara principală.
- Categoriile și localitățile provin din catalogul bazei de date. Toate cele 12 categorii sunt vizibile: șase coloane pe desktop, patru pe tabletă, trei pe mobil și două pe ecrane foarte înguste. Apăsarea aplică filtrul imediat; reapăsarea deselectează.
- Localitatea este păstrată prin mecanismul existent cookie/localStorage, validată împotriva catalogului real. Parametrii expliciți din URL au prioritate.
- Rezultatele ocupă întreaga lățime, în maximum patru coloane, trei pe laptop, două pe tabletă, una pe mobil. Un singur card ocupă un singur loc în grilă.
- Păstrate filtrele în URL, inclusiv data și sortarea. Resetarea elimină categoria, data și filtrele avansate, păstrând localitatea. Eliminarea datei din bară se aplică prin Caută.
- Sortare după relevanță, evaluare și preț. Nu se afișează sortare după distanță: căutarea nu are o origine geografică verificată a utilizatorului.
- Navbar comun cu Acasă, Explorează, Despre TicFix; Pentru afaceri rămâne în footer și meniul mobil. Meniu de cont pe roluri; furnizorul păstrează butonul global Programare nouă și identitatea comercială.
- Feedback în timpul căutării, skeleton pentru încărcare, focus vizibil, tranziții scurte și respectarea reduced-motion. Corectată suprapunerea containerelor pentru calendar, fără editarea componentei aprobate.

## Rute consolidate

| Rută veche | Destinație |
| --- | --- |
| `/categorii` | `/cautare`, redirecționare permanentă 308, cu filtrele cunoscute păstrate |
| `/categorii/[slug]` | `/cautare?category=[slug]`, 308, numai pentru o categorie activă existentă |
| categorie inexistentă | 404 |

Homepage-ul și rezultatele folosesc aceeași componentă Discover, aceeași bară și același repository. Componenta veche de director de categorii, rămasă fără utilizatori, a fost eliminată. Profilurile `/afaceri/[id]`, rutele locațiilor, rezervarea și pagina comercială nu au fost eliminate.

## Protejarea etapei 1

Comparație cu backup-ul `.backups/2026-12-11T16-10-46-056Z`:

- BusinessCard: sursă identică.
- Calendarul DatePicker, formularul manual, logo-ul și panorama: identice octet cu octet.
- Niciun fișier de dashboard, serviciu de rezervări, disponibilitate, autentificare, facturare, beneficiu de bun venit sau publicare nu a fost modificat.
- Fără migrare, resetare, conturi noi sau programări noi în baza reală. Testele cu date sintetice rulează exclusiv în baze SQLite temporare izolate.

## Verificări

- TypeScript, ESLint, build producție: trecute.
- Suită completă: **120 teste, 119 trecute, 1 omis, 0 eșecuri**. Testul omis cere o bază PostgreSQL separată prin `TICFIX_PG_TEST_URL`; nu se rulează teste destructive pe baza reală.
- Test nou de integrare izolat: toate cele 12 categorii, localități distincte, aceeași disponibilitate ca BookingService; blocarea integrală a zilei exclude rezultatul cu dată, nu și rezultatul fără dată. Capacitatea, suprapunerile, pauzele, duratele și programările existente sunt acoperite de testele motorului existente.
- Teste URL: redirecționări, păstrarea filtrelor, eliminarea datei/categoriei, validarea datelor și destinații pe roluri.
- `scripts/audit-public-exploration.mjs`: audit real Let Digital / Reșița, 12 categorii, 42 localități; pentru 14.12.2026 există o locație disponibilă fără filtru de categorie. Rezultatele corespund serviciilor și intervalelor BookingService. Numărul utilizatorilor, afacerilor și programărilor a rămas identic înainte/după audit.
- HTTP anonim pentru homepage și rezultate: 200. Redirecționări: 308; categorie necunoscută: 404. Salvarea unui favorit fără autentificare: refuzată cu 403.
- Chrome: homepage anonim pe localhost și sesiunea reală de furnizor pe LAN; Light/Dark, desktop, laptop 1366×768, tabletă 768×844, mobil 390×844; căutare localitate fără diacritice, categorie directă, dată, rezultate goale, profil real, meniu cont și deschiderea/închiderea formularului global fără salvare.
- Înapoi/Înainte verificat în browser: Reșița ↔ Timișoara cu filtrele păstrate în URL și selectoare.
- Serverul ascultă pe `0.0.0.0:3000`; homepage și căutare au răspuns 200 și prin `192.168.178.22`.

## Limite ale verificării

- Nu a fost disponibilă o sesiune reală de client sau administrator pentru verificare vizuală autentificată. Destinațiile meniurilor lor sunt testate automat, dar salvarea/eliminarea unui favorit într-un cont real de client nu a fost exercitată. Nu au fost create conturi și nu a fost schimbată sesiunea furnizorului pentru a simula aceste roluri.
- Responsive verificat prin emularea Chrome; testarea pe un telefon fizic rămâne posibilă la adresa LAN, în aceeași rețea Wi-Fi.
- Avertismentul Node despre module fără `type: module` este preexistent; nu a fost schimbat modul întregului proiect pentru a-l elimina.

Etapa 3 nu a fost începută.
