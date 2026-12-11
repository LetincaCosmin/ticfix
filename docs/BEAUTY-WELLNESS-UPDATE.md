# TicFix — Beauty & Wellness și dashboarduri operaționale

Actualizare: 4 decembrie 2026. Acest raport completează și, pentru onboarding/publicare/gratuități, înlocuiește descrierea fluxului anterior din BILLING-SETUP.md.

## Ce s-a implementat

- Catalogul public este Beauty & Wellness, cu cele 12 categorii cerute, în ordinea din brief. „Alte servicii” rămâne ultima. Datele sunt citite din Category; JSON-ul din Prisma este numai sursa de inițializare/migrare, nu o listă paralelă folosită de componente. Seed-ul este idempotent și nu reactivează categoriile dezactivate ulterior de administrator.
- Categoriile vechi sunt dezactivate, nu șterse. Afacerile cu o categorie veche primesc marcaj de reclasificare și nu sunt reasociate automat. Administratorul le poate filtra explicit.
- Selectoarele permit căutare fără diacritice și alegerea categoriilor fără afaceri asociate. Profilul poate avea o categorie principală și mai multe categorii suplimentare. Pagina `/categorii` oferă directorul complet. Homepage-ul păstrează structura și arată categorii reprezentative plus acces la toate.
- Header dedicat dashboardurilor, cu logo aprobat, temă, notificări, profil și site public. Navbarul public nu este dublat în dashboarduri. Sidebarul furnizorului are șase secțiuni principale, mod restrâns de 72 px, preferință locală și tooltipuri. Rutele vechi rămân accesibile prin taburi sau redirecționări existente.
- „Afacerea mea” grupează Profil, Locații, Servicii, Program și Galerie. Datele fiscale rămân în Facturare și plăți. Contactele și galeria pot fi configurate pe locație; limita este de 10 fotografii pentru fiecare locație. Fotografiile vechi neasociate unei locații sunt păstrate și accesibile separat.
- „Programare nouă” este disponibil în header și în calendar. Drawerul reutilizează formularul existent și motorul real de disponibilitate; serviciul, data, locația, numele, telefonul și observațiile sunt validate. Data selectată în calendar este precompletată. Nu este necesar un cont de client pentru rezervarea telefonică. Cheia cererii este păstrată pentru retry, iar salvarea actualizează datele și notificările.
- Calendarul furnizorului are navigație compactă, fără selector de afacere sau an redundant, locație numai când există mai multe, filtre grupate și agendă alăturată în modul Lună. Zi/Săptămână și reprezentările existente ale pauzelor, blocărilor și capacității sunt păstrate. Pe mobil, calendarul și agenda se așază vertical.
- Panoul furnizorului prioritizează agenda de azi, următorul client, programările viitoare/finalizate/anulate, ocuparea și costurile. Ocuparea folosește minutele reale de lucru, capacitatea, pauzele, blocările și rezervările; fără program configurat nu se inventează un procent.
- Administratorul are filtre pentru configurare, publicare, gratuități, activare fiscală, restanțe, suspendare, reclasificare și conturi istorice cu mai multe afaceri. Poate controla separat vizibilitatea și programările noi, modera recenzii și soluționa sesizări reale, cu audit. Sesizările sunt private, necesită autentificare, sunt deduplicate și limitate la trei noi pe zi pentru un utilizator.
- Dashboardul clientului păstrează programările, favoritele, recenziile și setările; notificările sunt accesibile din header. Navigarea publică rămâne liberă, iar rezervarea online cere autentificare reală.
- Sloganul, headline-ul, logo-ul, culorile și fotografia panoramică sunt păstrate. Textele publice și pagina Pentru afaceri reflectă specializarea și modelul comercial.

## Publicare și stări independente

O afacere nouă este creată în DRAFT, cu modelul comercial WELCOME_V2, fără profil fiscal. Publicarea automată verifică pe server: profil comercial cu nume și descriere, categorii active Beauty & Wellness, cel puțin o locație activă cu adresă, un serviciu activ cu durată/preț valide și program de lucru deschis. Verificarea se repetă după modificările relevante. Indicatorul de configurare dispare după publicare.

Starea internă APPROVED este păstrată pentru compatibilitate cu motorul existent; pentru afacerile noi înseamnă eligibilitate operațională, fără aprobarea manuală standard. Stările istorice și suspendările nu sunt convertite automat în afaceri active.

`published` și `administrativelyHidden` controlează vizibilitatea; `acceptingBookings` controlează oprirea administrativă a programărilor; SUSPENDED păstrează suspendarea administrativă. Verificarea fiscală și restricția financiară sunt independente. Completarea profilului fiscal și plata nu reactivează o suspendare administrativă.

Un proprietar poate crea o singură afacere. Verificarea se face sub blocarea rândului utilizatorului, inclusiv pentru cereri concurente. PostgreSQL are și un trigger de protecție pentru proprietarii noilor afaceri. Conturile istorice cu mai multe afaceri sunt păstrate și semnalate administratorului; nu sunt transferate sau șterse.

## Gratuități și activare facturabilă

1. La crearea rezervării se blochează locația și apoi afacerea. Sub blocarea comună tuturor locațiilor se verifică gratuitățile și accesul comercial/financiar. `Booking.welcomeReserved` rezervă atomic o gratuitate disponibilă. Nicio sumă nu este debitată la simpla confirmare.
2. Disponibil = limita acordată afacerii − gratuități consumate − rezervări temporare. Limita acordată este păstrată; schimbarea lunii, numelui, categoriei, locațiilor sau a tarifului nu o resetează.
3. Finalizarea, neprezentarea și anularea autorizată cu mai puțin de 24h transformă rezervarea gratuită în consum definitiv. Anularea cu minimum 24h, inclusiv exact la limită, eliberează gratuitatea. Reprogramarea păstrează aceeași rezervare și același ID.
4. Dacă nu mai sunt gratuități disponibile, o programare suplimentară cere profil fiscal VALIDATED, asociat proprietarului, și acceptarea explicită a condițiilor comerciale. Sunt salvate momentul, utilizatorul, versiunea **TICFIX-COMMERCIAL-2** și versiunea tarifului. Validarea manuală cere administrator, sursă/dovadă și audit; simpla completare a formularului nu înseamnă verificare. Editarea datelor fiscale relevante invalidează validarea precedentă.
5. Blocarea fiscală este derivată din datele actuale, nu dintr-un status care ar trebui resetat manual. O anulare timpurie poate elibera automat un loc gratuit. După validare și acceptare se permit rezervări facturabile dacă nu există alte restricții.
6. Toate intrările noi, online sau manuale, trec prin același motor. Disponibilitatea publică și API-ul respectă blocarea; mesajul public este neutru: „Momentan, această afacere nu acceptă programări noi.” Afacerea rămâne vizibilă când restricția este numai fiscală/financiară. Rezervările existente și accesul la cont sunt păstrate; reprogramarea autorizată nu cere o gratuitate nouă.
7. Sunt trimise notificări in-app deduplicate la ocuparea pragurilor 7, 9 și 10. Mesajele disting utilizările definitive de rezervări. Niciun email extern nu este pretins livrat.

Modelul inițial rămâne: înscriere 0 lei, abonament fix 0 lei, primele 10 eligibile gratuite pe viața afacerii, apoi 50 bani fără TVA/programare eligibilă. Versiunile de tarif și promoțiile administrative existente sunt păstrate. Înregistrările și documentele istorice nu se recalculează retroactiv. Perioadele fără cost pozitiv nu produc proforme noi.

Motorul financiar anterior, facturile/plățile private, soldurile, scadențele în Europe/Bucharest, auditul și separarea suspendării administrative rămân. Pentru afacerile istorice LEGACY sunt păstrate protecțiile și condițiile anterioare; nu se atribuie gratuități noi retroactiv.

## Schema și migrările aplicate

**20261204003000_beauty_activation**:

- Category: sortOrder, icon, beautyAllowed.
- BusinessCategory: asocierea multiplă a categoriilor.
- Business: commercialModel, acceptingBookings, administrativelyHidden, needsReclassification, commercialAcceptedById, commercialRateId.
- Booking: welcomeReserved.
- FiscalProfile: validationStatus, validatedAt, validatedById.
- BusinessLocation: phone și publicEmail.
- BusinessPhoto: locationId opțional, cu relație protejată.
- Catalogul de inițializare, protecția ultimei categorii, triggerul proprietarului unic și RLS pentru noua tabelă.

**20261204010000_business_reports**: BusinessReport, cu autor, afacere, motiv, stare, rezoluție, administrator și momente; chei externe și RLS. Nu sunt șterse tabele sau date existente. Migrările SQLite echivalente sunt numai pentru baze de test izolate.

Auditul Supabase a confirmat 34/34 tabele publice cu RLS (inclusiv istoricul migrărilor), fără granturi directe anon/authenticated. Date reale observate la audit: un utilizator, zero afaceri și zero programări; testele nu au creat înregistrări în aceste tabele reale. Bucketurile media și financiar rămân private.

Backupuri înaintea actualizării:

- `.backups/2026-12-03T22-58-45-778Z` — surse și backup local verificat.
- `.backups/postgres-2026-12-03T22-58-55-473Z` — snapshot consistent al tabelelor publice înaintea migrărilor. Nu este un export complet Auth/Storage și nu înlocuiește pg_dump.

## Fișiere importante

`src/server/business-lifecycle.ts`, `welcome-benefit.ts`, `business-service.ts`, `booking-service.ts`, `billing-ledger.ts`, `billing-service.ts`, `calendar-service.ts`, `profile-service.ts`, `management-service.ts`, `management-runtime.ts`, `media-service.ts`, `public-catalog-repository.ts`.

`src/components/dashboard-frame.tsx`, `dashboard-layout.tsx`, `dashboard-nav.tsx`, `dashboard-view.tsx`, `dashboard-overview.tsx`, `business-workspace.tsx`, `onboarding-progress.tsx`, `welcome-card.tsx`, `manual-booking-drawer.tsx`, `manual-booking.tsx`, `provider-calendar.tsx`, `admin-businesses.tsx`, `category-selector.tsx`, `category-directory.tsx`, `beauty-icon.tsx`, `business-profile-editor.tsx`, componentele financiare și paginile publice.

Stiluri: `src/app/beauty-workspace.css`, adaptarea încadrării aceluiași logo în `theme.css`. Referințe: `prisma/beauty-categories.json`, `reference-data.json`, seed-ul de referință idempotent. Verificări: `tests/beauty.test.mjs` și adaptarea testelor vechi la publicarea automată.

Nu s-au adăugat dependențe sau variabile de mediu pentru această actualizare.

## Verificări și limite reale

Suita include 90 de teste: **89 reușite, unul omis**. Noile scenarii verifică 12 categorii fără afaceri, categorii inactive, selecție multiplă, publicare fără date fiscale, limitarea proprietarului inclusiv concurent, cele zece rezervări între locații, blocarea online/manuală a celei suplimentare, anulare exact la 24h și tardivă, reprogramare și idempotency, consum, validare fiscală și acceptare, tarifarea ulterioară, suspendare separată, galerie pe locații, sesizări private și calculul ocupării.

Testul PostgreSQL cu conexiuni independente necesită o bază LOCALĂ separată, în TICFIX_PG_TEST_URL. Nu a fost rulat pe baza reală Supabase. Concurența testată automat aici folosește SQLite izolat; protecțiile PostgreSQL sunt implementate, dar testul de concurență PostgreSQL rămâne de executat separat.

TypeScript, ESLint, validarea Prisma și production build sunt verificate prin comenzile standard ale proiectului. Cele trei fișiere ale calendarului public aprobat, ambele imagini de logo și fotografia panoramică au fost comparate cu backupul: **neschimbate octet cu octet**. Stilurile noi ale calendarului sunt limitate la dashboard.

Browserul automatizat este indisponibil. Nu se pretinde verificare vizuală interactivă completă la 1366×768/1920/1024/390/360, în ambele teme, și nici autentificare end-to-end cu conturi reale. Aceste verificări trebuie efectuate în browser cu utilizatori reali; verificările HTTP și testele serverului nu le înlocuiesc.

## Configurări și validări rămase

- Nu activa automatizarea fiscală, emailurile externe sau restricțiile pentru facturi până la configurarea și aprobarea reală descrise în BILLING-SETUP.md. Flagurile comerciale anterioare rămân dezactivate; noua limitare a gratuităților este implementată separat și activă pentru WELCOME_V2.
- ANAF păstrează adaptorul existent și fallbackul manual. Un CUI precompletat sau cu checksum valid nu este prezentat drept verificare fiscală. Nu a fost validat un CUI real în această sarcină.
- Domeniul, Resend/DNS, emitentul, regimul TVA și integrarea fiscală/e-Factura rămân de configurat. Nu s-au trimis emailuri comerciale, nu s-au emis facturi fiscale fictive și nu s-au simulat încasări reale.
- Runtime-ul PostgreSQL folosește încă loginul postgres cu BYPASSRLS. Înainte de lansare trebuie configurat un login dedicat, cu privilegiile necesare, păstrând verificările serverului și TLS. RLS nu compensează privilegiile acestui login.
- Înainte de lansarea publică trebuie validate juridic identificarea prestatorului care trebuie publicată, termenii comerciali/TVA, protecția datelor, tratarea sesizărilor și condițiile aplicabile serviciilor Beauty & Wellness, inclusiv tatuaje/piercing. Profilul fiscal privat pentru facturare nu este tratat drept înlocuitor al identificării profesionale obligatorii. Fluxul nu este declarat conform juridic fără această verificare.
- Filtrarea lexicală împiedică reintroducerea evidentă a industriilor excluse, dar nu stabilește automat natura legală a unui serviciu. Moderarea și sesizările rămân necesare. Semnalarea numelor duplicate și limita unui proprietar nu elimină abuzurile între conturi diferite înainte de identificarea fiscală.
- Verifică manual fluxul complet cu un furnizor real, o afacere reală și un administrator autorizat; nu introduce înregistrări fictive în producție. Pentru volume mari, listele administrative și interogările de sumar trebuie profilate și paginate suplimentar.

Pornire locală: `npm run dev -- --hostname 0.0.0.0`, sau `npm run build` și `npm run start -- --hostname 0.0.0.0`. Pe mobil se folosește IPv4-ul laptopului, portul 3000 și aceeași rețea Wi-Fi.

Verificări finale HTTP: homepage, căutare, directorul categoriilor, pagina unei categorii, Despre și Pentru afaceri răspund 200. Dashboardurile fără sesiune redirecționează la autentificare; POST-urile workspace/calendar/billing neautentificate răspund 401. Directorul HTML conține toate cele 12 denumiri. Auditul SQL confirmă exact ordinea cerută, 12 categorii active și șase vechi inactive; tabela sesizărilor reale este goală. Scanarea celor 23 de fișiere ale buildului client nu a găsit valorile secretelor serverului. `db:preflight` a verificat checksumurile migrărilor și TLS. Serverul final răspunde 200 și la `http://192.168.178.22:3000`.
