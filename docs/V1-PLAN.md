# TicFix V1 — plan modular și progres

## Etapa 4 — Supabase și infrastructură reală

3 decembrie 2026. **Infrastructura PostgreSQL/Auth/Storage este conectată; validarea completă cu utilizatori reali și lansarea nu sunt finalizate.** Designul, fotografia panoramică, logo-ul și structura dashboardurilor sunt păstrate.

### Audit, backup și migrare

Audit: Prisma 7.10.1, Next 16.4.6, șapte migrații SQLite, autentificare locală cu trei identități fictive, API-uri anterior blocate în producție, motor cu first-write lock SQLite, uploaduri locale și autorizare explicită prin actor/proprietate. Workspace-ul nu este repository Git; nu a fost posibil un raport git status/diff. `.env.local` existent are conexiunile PostgreSQL și configurația publică Supabase; valorile nu au fost afișate sau suprascrise.

Backup consistent anterior modificărilor: `.backups/2026-12-03T11-17-43-302Z`, cu SQLite, schema/migrații/configurație/media locală; integrity_check=ok. Originalul SQLite este păstrat. Backupurile noi pot include sursele curente și manifest SHA-256 prin `npm run db:backup`. Procedura de recuperare și limitele rollbackului sunt în `docs/SUPABASE-SETUP.md`.

Au fost aplicate pe schema Supabase verificată inițial goală, prin TLS validat cu certificatul furnizat:

- `20261203120000_postgres_supabase`: 23 de tabele, UUID Auth unic/FK, enumuri, indexuri, TIMESTAMPTZ(3), RLS, Storage și guardrails portate.
- `20261203123000_api_privilege_hardening`: revocarea granturilor reziduale la tabela Prisma, privilegii implicite corectate și grupul server `ticfix_app` fără login.

Nu s-au executat resetări, shadow database pe Supabase sau migrații SQLite pe PostgreSQL. Nu au fost mutate identități, afaceri, rezervări sau fotografii TEST LOCAL. Au fost inițializate numai cele 42 de localități și 6 categorii existente. La audit, PostgreSQL avea zero utilizatori ai aplicației, afaceri și rezervări.

### Funcționalități adaptate

- Prisma 7 cu adapter-pg și transaction pooler 6543; CLI pe session pooler 5432. Încărcarea `.env.local` precedă `.env`; fallbackul implicit SQLite este refuzat în runtime. Istoricul/clientul SQLite rămân separat pentru teste și recuperare.
- Auth real pentru înregistrare/login/logout, confirmare email, callback PKCE/token_hash și recuperare/parolă nouă. Cookie-uri SSR/proxy, getUser pe server, return URLs interne validate, mesaje și loading în formularele existente. Google rămâne ascuns cât timp providerul nu este configurat.
- Profiluri create idempotent după confirmarea verificată; rolul furnizor provine din intenția server, nu din metadate editabile. ADMIN nu poate fi ales public. Scriptul CLI pentru primul administrator cere un UUID Auth real, confirmat și legat de profil; nu a fost executat.
- Dashboarduri/API-uri pe actorul autentificat și datele PostgreSQL. Vechile endpointuri de autentificare locală returnează 404; cookie-urile și parametrii de rol fictiv nu autentifică. Navbarul și logoutul reflectă sesiunea reală.
- Rezervări/telefon/reprogramări/calendar pe blocare tranzacțională a locației în PostgreSQL, verificare după lock, idempotency și retry limitat. Regula 24 h, durata/bufferul/capacitatea și Europe/Bucharest sunt păstrate.
- Notificări tranzacționale persistente, verificarea proprietății și drept exclusiv ADMIN pentru anunțuri. Payloadurile JSONB sunt comparate semantic, iar aprobarea/editările sensibile ale afacerii se serializează.
- Bucket privat ticfix-media, foldere separate pe proprietar/scope, fără upload anonim/overwrite, validare/reencodare Sharp, maximum 10 fotografii în galerie. Salvare cu compensare și curățare best-effort după commit. Imaginile publice sunt limitate la referințe active ale afacerilor aprobate/publicate.
- RLS pe toate cele 24 de tabele publice, incluzând tabela Prisma; zero granturi de tabel către anon/authenticated/PUBLIC. Accesul aplicației se face prin API-uri Next autorizate, nu prin acces general Data API.

### Fișiere principale modificate/adăugate

Configurație: package.json/package-lock.json, prisma.config.ts, next.config.ts, eslint.config.mjs, .env.example, .gitignore. Prisma: prisma/schema.prisma, prisma/sqlite/schema.prisma și arhiva celor șapte migrații, cele două migrații PostgreSQL, postgres-guardrails.sql, reference-data.json, protecția seed-data.ts. Server: database.ts/database-kind.ts/pg-options.ts, supabase.ts, session.ts/auth-profile.ts/auth-handler.ts/request-security.ts, media-store.ts/supabase-media-store.ts/media-service.ts/media-runtime.ts, booking-service.ts, business-service.ts/profile-service.ts/management-service.ts, notification-service.ts, public-catalog-repository.ts, favorites.ts și dashboard-data.ts. Auth/rute: src/proxy.ts, src/lib/supabase/browser.ts, auth-redirect.ts/auth-validation.ts, src/app/api/auth și session, auth/callback/confirm/google, reset-password, cont/login/register/forgot-password și adaptarea API-urilor existente. UI: auth-form.tsx/reset-password.tsx/logout-button.tsx, shell, notification-center, personal-profile și componentele de identitate ale dashboardurilor; mesajele publice de mediu local sunt actualizate. Scripturi: load-environment, migrate-postgres, seed-reference, create-admin, audit-supabase, backup-local. Teste: supabase-security.test.mjs, postgres.test.mjs și regresia JSONB în stage2.test.mjs. Documentație: acest plan și SUPABASE-SETUP.md.

### Verificări executate

- Teste automate: **56 trecute, zero eșecuri, 1 omis**. Regresii SQLite izolate pentru rezervări/concurență/DST/24 h, profiluri/media/notificări/temă; teste noi pentru redirecturi, identitate neconfirmată, roluri ignorate din user_metadata, TLS și ordinea cheilor JSONB.
- Testul PostgreSQL cu conexiuni independente și capacități 1/2/3 este pregătit, dar omis: nu există PostgreSQL local/separat configurat. Nu au fost create date fictive sau executate teste distructive pe Supabase destinat lansării.
- TypeScript, ESLint, Prisma validate și build au trecut; buildul final nu mai are avertismentele de tracing pentru certificatul CA. Scanarea bundle-urilor publice nu a găsit URL-urile PostgreSQL sau parolele lor.
- Audit Supabase real: 24/24 tabele cu RLS, 34 FK, 13 CHECK, zero granturi Data API către rolurile publice; User/Booking/Notification/Business refuzate anonim cu HTTP 401; SELECT pe User ca rol SQL authenticated refuzat cu 42501. Confirmarea emailului este activă; Google este dezactivat. Bucketul este privat, cu limită 5 MB/WebP și politici INSERT/SELECT/DELETE.
- HTTP din buildul de producție locală: homepage/căutare/pagini publice/login 200; dashboarduri fără sesiune → login; API-uri de modificare fără sesiune → 401; autentificarea legacy → 404. Datele sunt citite din PostgreSQL, fără fallback fictiv.
- npm audit: zero vulnerabilități după actualizarea compatibilă a cross-spawn; Prisma nu a fost actualizat.

### Limitări și pași manuali obligatorii

**Conexiunea furnizată încă folosește postgres/BYPASSRLS**; autorizarea explicită server rămâne necesară. Grupul DB cu privilegii reduse este pregătit, dar loginul dedicat și schimbarea controlată a DATABASE_URL trebuie finalizate înainte de lansare. Nu s-au modificat credentialele utilizatorului.

Configurează Site URL/redirecturile locale (inclusiv LAN), verifică template-urile/confirmarea și recuperarea emailului, SMTP pentru producție, primul administrator real și Google doar dacă se dorește. Instrucțiunile exacte sunt în SUPABASE-SETUP.md. Nu s-a verificat Site URL/SMTP prin Management API și nu s-a solicitat o cheie privilegiată.

Nu sunt declarate testate end-to-end: signup/login/logout/confirmare/recuperare/expirare cu emailuri reale, separarea a doi clienți și doi furnizori, aprobarea afacerii și toate operațiunile Storage cu sesiuni reale, calendarul complet și notificările pe PostgreSQL. Trebuie executate pe conturi controlate și infrastructură separată pentru testele distructive. Curățarea Storage necesită reconciliere operațională pentru erori/orfani și uploaduri ale membrilor diferiți. Eșecul salvat în Auth, dar nu în intenția PostgreSQL, necesită reconciliere explicită; nu există tranzacție distribuită între aceste servicii.

Browserul automat a fost verificat din nou și a raportat `The browser access host is unavailable`. Verificarea vizuală desktop/mobil și în ambele teme rămâne manuală. Sunt necesare și documentele legale finale, backup PostgreSQL/Storage testat, monitorizare, rate limiting și HTTPS pe originea reală. Nu s-a publicat aplicația, nu s-a schimbat planul Free și nu s-au activat plăți/SMS/abonamente.

## Etapa 3 — Mobile UX și pagini publice

23 noiembrie 2026. Implementare locala; aplicatia nu este pregatita pentru productie.

### Probleme identificate si cauze tehnice

Inspectia codului: categoriile aveau min-width 73 px intr-o grila cu patru coloane, prea mult la 320 px; suma logo/actiuni/padding depasea headerul ingust. Headerul era sticky, iar regulile barei inferioare si spatiul rezervat erau fragmentate. Scroll-padding si scroll-margin cumulau deplasarea ancorelor. Popoverele nu includeau toate limitele viewportului vizibil si barele fixe. Acestea sunt constatari din cod, nu masuratori vizuale.

### Modificari implementate

- Header mobil fix si o singura bara inferioara cu cinci destinatii, safe-area, suprafete opace, tinte tactile de minimum 48 px si spatiu rezervat. Logo si categorii adaptabile, fara mascarea globala a overflowului.
- Gradient mobil dependent de tema pentru descrierea hero. Fotografia, logo-ul si geometria desktop aprobata sunt pastrate.
- Popoverele datei/localitatii se limiteaza la viewportul vizibil, intre bare; urmaresc resize/scroll inclusiv visualViewport.
- Afaceri conduce la /pentru-afaceri, Despre la /despre; Servicii pastreaza catalogul. Stari active corectate pentru navigatia mobila.
- Homepage: Servicii disponibile in orasul selectat, subtitlul cerut, rotatie zilnica determinista pe server a afacerilor eligibile, cu intercalarea locatiilor per afacere. Ordinea este stabila pentru aceeasi zi Bucuresti si aceeasi lista eligibila. Cautarea explicita si sortarea pret/rating au prioritate; filtrarea localitatii/eligibilitatii se restrange in baza, iar browserul primeste pagina de rezultate.
- /pentru-afaceri: hero, opt functii existente, trei pasi, schema de interfata fara cifre inventate, tarifare neutra, functii viitoare separate, sapte FAQ si CTA. usage=provider preselecteaza tipul contului in formularul existent; autentificarea locala nu este schimbata.
- /despre: slogan, motivatie, pasi, clienti/afaceri, viziune pornind din Resita, valori, FAQ si CTA. Ambele pagini au metadata/OG distincte, H1 unic, continut semantic indexabil si FAQ details/summary nativ.
- Fara pachete, migrari, tarife sau date fictive noi. Tranzactiile rezervarilor, schema SQLite si logica dashboardurilor nu sunt schimbate. Drawerul mobil existent tine cont de barele fixe.

### Fisiere modificate

src/app/layout.tsx; src/app/mobile-public.css; src/components/shell.tsx; src/components/use-homepage-navigation.ts; src/components/discover.tsx; src/lib/homepage-navigation.ts; src/app/page.tsx; src/server/catalog-page.ts; src/server/public-catalog-repository.ts; src/lib/catalog.ts; src/lib/catalog-rotation.ts; src/lib/date-picker.ts; src/components/date-picker.tsx; src/components/location-selector.tsx; src/components/public-sections.tsx; src/app/despre/page.tsx; src/app/pentru-afaceri/page.tsx; src/components/auth-form.tsx; src/app/register/page.tsx; tests/catalog-rotation.test.mjs; tests/database.test.mjs; tests/homepage-navigation.test.mjs; docs/V1-PLAN.md.

### Teste si rezultate

- npm test: 52 trecute, zero esecuri. Regresii rezervari concurente, capacitate, intervale, DST, idempotency, profiluri, notificari, media si tema. Teste noi: rotatie stabila/echitabila, eligibilitate, localitate, prioritatea sortarilor explicite.
- Teste matematice popovere la 320/360/375/390/414/430/768 px si inaltimi diferite, cu spatiu exclus pentru bare. Nu dovedesc absenta overflowului in pagina randata.
- npm run lint, npm run typecheck, npm run build: toate trecute.
- HTTP: /, /despre, /pentru-afaceri, /cautare, /register?usage=provider raspund 200; paginile editoriale au H1 unic, titluri distincte si OG; provider este preselectat. /despre raspunde 200 si prin LAN 192.168.178.22:3000.
- Prisma/schema nemodificate; fara migrare/resetare. Avertismentul Node existent MODULE_TYPELESS_PACKAGE_JSON nu determina esecuri.

### Verificare manuala ramasa

Browserul automat: The browser access host is unavailable. Nu s-a validat vizual desktop/mobil. Verifica in Chrome Android si desktop, Light/Dark, la 320/360/375/390/414/430 px si tableta: lipsa scrollului orizontal pe homepage/catalog/profil/pagini noi; contrast hero; header si bottom nav la scroll cu bara browserului extinsa/retrasa, tastatura si safe-area; continutul final neacoperit; hamburger/notificari/stari active; focus tastatura/FAQ; oras/categorii/sortari; navigare afacere/rezervare; pastrarea compozitiei desktop aprobate.

### Ramase pentru lansare

Migrare PostgreSQL/Supabase cu RLS si garantii tranzactionale contra suprapunerilor; autentificare reala si recuperare cont; media durabila cu politici de acces; backup/monitorizare; validarea datelor si afacerilor reale; documente legale si audit securitate/accesibilitate. Inregistrarea publica nu creeaza cont real. Datele si sesiunile locale nu sunt infrastructura de productie. SMS/plati/integrari externe raman viitoare, fara termen sau tarif promis.

## Etapa 2 — profiluri, afaceri, notificări și dashboarduri, 20 noiembrie 2026

**Implementare locală finalizată pentru cele șase module cerute**, cu validare automată și HTTP. Homepage-ul, hero-ul, logotipul, căutarea, calendarul public și autentificarea de prezentare aprobate nu au fost reconstruite. Validarea vizuală desktop/tabletă/mobil rămâne manuală: browserul automat a raportat din nou `browser access host is unavailable`. Secțiunile mai vechi din document sunt istoricul etapelor, nu lista actuală de funcționalități lipsă.

### Profil personal și setări

`ProfileService`, `PersonalProfile`, formularul reutilizabil `mutation-form.tsx` și `MediaEditor` sunt comune celor trei roluri. Utilizatorul poate edita numele, prenumele, telefonul și localitatea din nomenclatorul SQLite. Emailul identității locale este afișat și rămâne nemodificabil. Câmpul istoric `name` este păstrat pentru compatibilitate; salvarea numelui/prenumelui actualizează și numele complet. Valorile vechi sunt afișate fără suprascriere în migrare. Fotografia are upload real, preview temporar cu Object URL, înlocuire, eliminare și fallback cu inițiale.

Setările persistă tema, notificările despre rezervări, afaceri și anunțurile administrative informative. Anunțurile administrative importante/urgente sunt livrate indiferent de opțiunea pentru cele informative; regula este explicată în formular. Emailul, rolurile și identitatea locală nu sunt modificate de formularele de profil.

### Afaceri și media

Profilul afacerii include nume, descriere, categoria principală, logo, copertă, galerie, telefon, email public, website și linkuri Facebook/Instagram/TikTok/alt link. Sunt acceptate numai URL-uri http/https fără credențiale. Noul editor permite încărcare, previzualizare, înlocuire și eliminare; galeria acceptă maximum 10 fotografii. Galeriile istorice mai mari nu sunt șterse automat, dar nu pot primi imagini suplimentare peste limită.

Locațiile au localitate/județ (derivat din localitatea aleasă), stradă, număr, cod poștal, detalii, adresă completă, coordonate opționale validate și link de orientare. Datele nu sunt fabricate. Contactele și harta apar public numai dacă sunt completate. Pentru coordonate furnizate explicit poate fi construit un link OpenStreetMap; nu se apelează un API de hărți/geocodare. Serviciile rămân asociate câte unei locații, conform FK-ului existent; pentru mai multe locații se configurează servicii la fiecare. Modelul existent nu are categorii secundare, deci nu s-a introdus o relație paralelă pentru ele.

Se poate salva un profil incomplet, iar indicatorul de completare se calculează din descriere, contacte, imagini, locații și servicii. Afacerile noi rămân PENDING. Schimbarea numelui sau categoriei unei afaceri aprobate o întoarce în PENDING și o retrage din catalog până la reaprobare, inclusiv pe endpointul de editare compatibil anterior. Programul, pauzele, blocările și serviciile existente sunt reutilizate; rezervările istorice nu sunt rescrise.

`MediaAsset` păstrează metadata în SQLite, iar noile fișiere sunt în `.local-media` (ignorat Git), nu în localStorage sau ca base64 în DB. `sharp`, deja utilizat de Next, este acum dependență directă pentru decodare/validare/recodificare: PNG/JPEG/WebP static, maximum 5 MB și 16 MP, EXIF eliminat, rezultat WebP redimensionat la maximum 2000px. Nu s-a introdus o bibliotecă de calendar.

Fișierele sunt servite numai prin `/api/media/[id]`: avatarul curent numai proprietarului; media unei afaceri nepublicate numai membrilor autorizați și administratorului care o poate verifica; media publicată este publică. Înlocuirea sau eliminarea referinței invalidează accesul la vechiul fișier. O fotografie încă folosită în galerie nu este invalidată prin eliminarea ei exclusiv din copertă. `/api/gallery` este păstrat ca adaptor de compatibilitate și folosește același serviciu protejat.

### Centru unic de notificări

`NotificationService` și `deliverNotification` folosesc tabelul Notification existent. Clopoțelul apare pentru identitatea locală activă, cu badge și preview de un rând; se actualizează la navigare, focus, operațiuni și periodic la 30 secunde. `/notificari` și secțiunile pe roluri folosesc aceeași componentă. `/notificari/[id]` verifică proprietarul pe server și afișează titlu, conținut, dată, sursă/tip, nivel și link contextual. Citirea este marcată prin POST după deschiderea componentei, nu prin GET/prefetch. Notificările pot fi arhivate/restaurate, fără ștergere.

Notificările automate pentru rezervări includ datele SQLite reale: afacere, serviciu, data/ora în fusul locației, durată, tarif și adresă. Aprobarea/respingerea și suspendarea/reactivarea afacerilor folosesc aceeași livrare. Preferințele sunt respectate. Cheia unică `(userId,eventKey)`, istoricul rezervării și idempotency-ul protejează operațiunile repetate; reprogramarea/anularea/finalizarea deja efectuată nu generează notificări suplimentare la retry fără schimbare.

Doar ADMIN poate trimite anunțuri personalizate prin `/api/notifications`, cu titlu, conținut și nivel informativ/important/urgent. Audiențe: unul/mai mulți utilizatori, clienți, furnizori, toți. Se deduplică utilizatorii cu mai multe roluri și retry-urile aceleiași trimiteri, iar lotul este înregistrat în AuditLog. Clienții/furnizorii primesc 403 la încercarea de trimitere; pot numai citi/arhiva propriile notificări. Nu există chat sau secțiune separată de mesaje.

### Calendar & Programări și dashboarduri

Ruta unică este `/business/calendar-programari`; meniul are o singură intrare. `/business/calendar` și `/business/programari` redirecționează 307, păstrând date/view/locație/serviciu/afacere/status/bookingId validate ca parametri simpli. Pagina are filtre pe afacere, locație, serviciu și status, adăugare telefonică cu data precompletată, vizualizări lună/săptămână/zi și lista cronologică a zilei selectate. Se selectează implicit ziua curentă; datele trecute sunt accesibile. Selectarea zilei și a modului se face în client, fără navigare completă.

Luna marchează astăzi, selecția și numărul de rezervări pe zi; există navigare pe luni și alegere de an. Ziua/săptămâna au axă orară, program, pauze, blocări și rezervări poziționate după ora și durata snapshot. Un algoritm de benzi separă suprapunerile parțiale. Pentru serviciu și locație concrete, orele disponibile sunt citite din motorul existent. Detaliile/anularea/reprogramarea/corecțiile folosesc BookingList/BookingService existente. După mutație, router.refresh recitește aceeași bază și reface calendarul/lista, păstrând selecția. Statusurile și sursa rezervării sunt afișate în română.

Overview client: salut, următoarea programare, viitoare, istoric recent, favorite, necitite și căutare, fără filtrele mari ale listei. Furnizor: programările zilei, următor client, total viitoare, afaceri/pending și acțiuni rapide. Admin: utilizatori, afaceri/active/pending, programări, incidente, activitate recentă, notificări și trimitere administrativă. Datele provin din query-urile SQLite și sunt filtrate pe sesiune/membership. Bannerul mediului local separă explicit testarea de producție. Sidebarurile au iconițe, grupuri, pagină activă și drawer mobil; nu există intrări Calendar/Programări duplicate.

### Schema și fișiere principale

Migrația nedistructivă `20261120150000_profiles_notifications_media` adaugă câmpuri User pentru profil/preferințe, contacte și logo Business, adresă structurată/coordonate BusinessLocation, metadata/arhivare/eventKey Notification și modelul MediaAsset. Sunt **7 migrații aplicate**; baza existentă nu a fost resetată. Nomenclatorul localităților și rolurile rămân cele existente.

Fișiere noi/importante: `profile-service.ts`, `media-service.ts`, `notification-service.ts`, runtime-urile/facadele server; `personal-profile.tsx`, `business-profile-editor.tsx`, `media-editor.tsx`, `mutation-form.tsx`, `notification-center.tsx`, `dashboard-overview.tsx`, `dashboard-nav.tsx`, calendarul furnizorului și `dashboards-v2.css`. Rutele API media/notificări și paginile detaliilor notificării sunt development-only, la fel ca identitățile locale.

### Verificări efectuate și limite

- **46/46 teste automate trecute**, inclusiv toate regresiile și `tests/stage2.test.mjs`: profil/setări pe trei roluri, localitate/proprietate, imagini reale upload/replace/remove și acces privat, refuz SVG/corupt/oversize, contacte/URL/localizare, galerie limitată și referințe partajate, revenire la aprobare, mesaje administrative/roluri/audiențe/deduplicare/preferințe, citire/arhivare/izolare, notificări complete din rezervare, retry fără dublare, cronologie/săptămână/benzi timeline.
- **Audit HTTP executat pe bază și media izolate**, prin `scripts/audit-stage2-http.mjs`: paginile celor trei roluri/profil/setări/notificări, mutații de profil, avatar upload/replace/delete și acces alt cont 404, editare afacere/locație/contact, logo/copertă/galerie, pagină publică, rute vechi 307 cu parametri, refuz trimitere client/furnizor 403, anunț admin idempotent, detalii private/citire/arhivare, rezervări reale în lună/săptămână/zi și programare telefonică. Baza utilizatorului nu a fost folosită pentru aceste mutații; fișierele de test au fost eliminate după oprirea serverului de audit.
- Lint, TypeScript, build, validare Prisma și migrate status. Instalarea directă a versiunii sharp deja existente a raportat zero vulnerabilități npm.
- Verificare suplimentară pe `next start`: profilurile, calendarul unificat/vechi, centrul de notificări și GET/POST/DELETE pentru noile API-uri locale de media/notificări sunt indisponibile (404) în production; selectorul de identități nu este expus.
- **Inspecția vizuală și gesturile/tastatura în browser nu au fost executate:** browser access host indisponibil. Trebuie verificate manual layoutul/scrollul timeline, drawerul, upload preview și clopoțelul în Light/Dark pe desktop/tabletă/mobil. Nu este declarat că testele HTTP verifică aspectul vizual.

Nu sunt module funcționale din etapa 2 lăsate intenționat cu butoane inactive. Rămân limite operaționale: identitate de test exclusiv locală, finalizare automată reconciliată la consultarea dashboardului (nu job permanent), fotografii eliminate logic și inaccesibile prin API dar păstrate pe disc până la un flux separat de curățare/retentie, galerii istorice peste 10 păstrate, timeline de 24h cu instanțele UTC păstrate în motor la tranziții DST. Afișarea orelor repetate în timeline trebuie verificată manual; testele de disponibilitate DST rămân trecute. Nu există emitere fiscală/plăți/email/push sau conturi publice reale.

Înainte de Supabase: validare manuală finală; autentificare și roluri reale/RLS; stocare media cu politici și lifecycle; migrarea datelor/profilurilor; traducerea blocărilor tranzacționale SQLite în PostgreSQL pentru capacitate; job de finalizare/notificări și monitorizare. Interfețele consumă DTO-uri și serviciile centralizate, deci nu necesită o reconstrucție pentru această trecere.

## Audit interfețe — primul grup reparat, 20 noiembrie 2026

**Această livrare nu închide întreaga cerere de audit.** Este finalizat grupul coerent rezervare → calendar public → căutare/homepage → selectoare/navbar/teme → pagini publice de autentificare. Profilurile extinse, notificările complete și reorganizarea dashboardurilor rămân în lista de mai jos. Arhitectura, logotipul, panorama și textele principale aprobate sunt păstrate; nu s-au adăugat biblioteci, servicii externe sau migrații de date în acest grup.

### Probleme și cauze identificate

1. Handlerul de confirmare depindea de `crypto.randomUUID()`. Acest API poate lipsi pe HTTP la adresa LAN, deși funcționează pe localhost. Regresia este reprodusă printr-un obiect Crypto fără randomUUID; noul generator UUID v4 folosește `getRandomValues`, disponibil și în acest context. Nu folosim Math.random. În lipsa completă a API-ului criptografic, utilizatorul primește o eroare explicită. Browserul real nu a putut fi inspectat; identificarea acestei cauze se bazează pe cod, testul de regresie și verificarea HTTP, nu pe o consolă de browser observată.
2. Erorile erau la sfârșitul sumarului, iar confirmarea afișa doar ID-ul. Acum mesajele sunt înaintea butonului, cu role=alert; butonul arată „Se confirmă…”, este blocat și are protecție sincronă împotriva apăsărilor repetate. Cheia idempotentă este păstrată pentru aceeași selecție. Receipt-ul folosește datele efectiv salvate de server: serviciu, dată/oră, durată, preț, locație și link spre programări.
3. Calendarul era activat doar pe ruta separată de rezervare, cu input date mic. Acum este lunar și permanent în pagina afacerii/locației, cu sumar în dreapta și layout mobil. Zilele sunt determinate de același motor server; zilele trecute și fără ore sunt dezactivate. Orele sunt HH:mm; fusul este menționat o dată. Pentru ore repetate toamna, instantul UTC rămâne distinct în motor.
4. CSS-ul `.tf-date-field input` făcea data transparentă. Câmpul rapid afișează acum valoarea. Panoul folosește serviciile publice din DB, selector de oraș și dată; conduce la rezultate filtrate după toate trei, apoi la calendarul afacerii. Nu alege automat afacerea și nu confirmă automat.
5. Categoriile conduceau spre `/categorii/...`, eliminând hero-ul. Pe homepage schimbă acum parametrii rutei `/` prin navigarea client Next, cu hero păstrat, activ crimson/text alb și toggle la reapăsare. Rutele SEO dedicate rămân. Data din căutare este validată pe server și rezultatele sunt limitate la servicii cu disponibilitate în ziua cerută.
6. Headerul avea 80px în Light și 70px în Dark pe desktop, plus padding/gap diferite. `interactions.css` aplică geometrie comună în ambele teme, cu breakpoint-uri comune. Selectorul nativ a fost înlocuit cu o listă proprie adaptată temei, căutare oraș/județ, scroll, săgeți, Enter, Escape și focus. Aceeași componentă este folosită în căutare, programare rapidă și formularele existente pentru locații. Navigația activă urmărește pathname-ul și scroll-ul, limitat cu requestAnimationFrame.

### Funcționalități noi și fișiere

- `monthly-calendar.tsx`, `lib/calendar.ts`, `BookingService.month`, GET `/api/availability?...&month=YYYY-MM`: disponibilitate lunară reală; schimbarea serviciului/locației invalidează selecția orei. Se recitește disponibilitatea la confirmare.
- `booking.tsx`, `request-id.ts`, `/api/bookings`: confirmare robustă pe HTTP LAN, mesaje și receipt; motorul tranzacțional/capacitatea rămân sursa de adevăr.
- `discover.tsx`, `catalog-query.ts`, `public-catalog-repository.ts`: categorii inline, programare rapidă cu serviciu/oraș/dată, rezultate DB și link direct `#calendar` cu selecția păstrată.
- `location-selector.tsx`, `shell.tsx`, `interactions.css`: selector accesibil, contrast, geometrie comună și stare activă la scroll. Preferința de temă existentă și scriptul înainte de paint sunt păstrate.
- `/login`, `/register`, `/forgot-password`, `auth-form.tsx`, `auth-validation.ts`: câmpurile cerute, afișare/ascundere parolă, validare, alegere client/furnizor, termeni și Google explicit indisponibil. Nu se transmit/salvează parole, nu se creează conturi și nu se trimit emailuri. Rolul ADMIN nu este oferit. Identitățile locale rămân development-only și sunt accesibile prin `/cont`; paginile explică disponibilitatea viitoare a Supabase Auth.

### Testare executată

- **40 teste automate:** suita precedentă plus UUID fără randomUUID, calendar/luni/an bisect/fus, URL serviciu-oraș-dată, disponibilitate lunară din program/blocări și validarea formularelor auth. Sunt păstrate testele capacitate 1/2/3, DST, concurență între procese, 24h, istoric și separarea utilizatorilor.
- **Audit HTTP executat la `http://192.168.178.22:3000` pe SQLite izolat:** calendar public/lunar, confirmare/receipt și verificare directă DB, idempotency fără duplicare, refuz 409 peste capacitate, rezervare în paginile client și furnizor/calendar, reprogramare/anulare, trei înregistrări de istoric, notificări persistente, rezultate după dată cu link la calendar, hero și categorie activă în homepage, trei pagini auth 200, anonim 401, origine falsă 403. Baza izolată a fost eliminată după oprirea serverului de test; baza utilizatorului nu a fost modificată de aceste mutații.
- `npm run lint`, `npm run typecheck`, `npm run build`, `npm run db:validate`. Nu sunt necesare migrații noi pentru acest grup.
- Verificare `next start`: paginile auth sunt disponibile, dar nu expun selectorul local; rutele private, rezervările și disponibilitatea locală rămân 404 în production.
- **Nu s-a executat test vizual/interactiv desktop/tabletă/mobil:** computer-use raportează `browser access host is unavailable`. Nu se declară măsurători geometrice în browser sau testarea efectivă a tastaturii/touch-ului. Acestea trebuie verificate manual, inclusiv calendarul și dropdownurile în ambele teme.

Reproducere audit HTTP: oprește serverul normal; rulează `node --experimental-strip-types --import ./scripts/register-ts.mjs scripts/prepare-http-audit.mjs`; pornește dev cu DATABASE_URL din `.test-data/http-audit-runtime.json`; rulează `node --experimental-strip-types --import ./scripts/register-ts.mjs scripts/audit-booking-http.mjs`. Scriptul verifică mai întâi un marker din baza izolată și refuză mutațiile dacă serverul nu o folosește. Nu schimba `.env` pentru acest test. La final oprește serverul de test și pornește dev normal, fără override-ul DATABASE_URL.

### Rest de implementat din cererea de audit, în ordine

1. Profil personal pentru toate rolurile: prenume separat, localitate, fotografie upload/preview/înlocuire/ștergere, preferințe notificări persistente și acces strict la propriul profil. Profilul existent are încă nume și telefon, iar setările au tema.
2. Profil complet afacere: logo/copertă, galerie maximum 10 (limita existentă este încă 20), adresă structurată, hartă/indicații, contact/social, afișare publică numai pentru câmpurile completate și indicator de completare. Serviciile/programul/multi-locațiile existente rămân funcționale.
3. Notificări complete: clopoțel cu badge/dropdown, pagină privată de detalii și marcare citită, arhivare, conținut complet din rezervare. Mesaje administrative unidirecționale, destinatari individuali/grupuri/roluri și nivel informativ/important/urgent, fără chat. Notificările persistente și secțiunile existente nu sunt eliminate.
4. Overview-uri bogate pentru cele trei roluri, statistici DB, acțiuni rapide și stări goale; meniuri laterale grupate cu iconițe, activ și drawer mobil. Rutele actuale sunt păstrate.
5. Inspecție vizuală și interacțiuni desktop/tabletă/mobil în ambele teme, inclusiv dimensiunile măsurate ale navbarului, dropdownuri și flux complet în browser.

Pentru Supabase: păstrăm DTO-urile/serviciile și actorul derivat din sesiunea server. Urmează autentificare reală, RLS, lock-uri/tranzacții PostgreSQL echivalente pentru capacitate, stocare media cu politici de acces și migrarea profilurilor/notificărilor după stabilizarea lor. Nu există integrare Supabase sau autentificare externă adăugată acum.

## Modulele 4–6 — livrare locală, 20 noiembrie 2026

**Implementate local:** disponibilitate/rezervări, calendar furnizor, dashboarduri și administrare. Homepage-ul, logo-ul și fotografia aprobate sunt păstrate. Secțiunile vechi de mai jos sunt istoricul livrărilor 1–3.

### Modulul 4

`BookingService` și regulile pure din `availability.ts` calculează orele pe server: program, pauze, blocări/concedii, durată, buffer, capacitate, pas configurabil (implicit 15 min) și fusul locației. Se verifică întregul interval UTC semi-deschis. Orele inexistente primăvara nu apar; orele repetate toamna au instant UTC și offset distincte.

Confirmarea începe tranzacția prin incrementarea calendarVersion, obținând blocarea de scriere SQLite înainte de citirea disponibilității. Coada locală evită blocarea event-loop-ului de către adaptorul sincron; **protecția între procese este blocarea SQLite**, cu retry limitat. Cheia idempotentă protejează repetarea confirmării.

Flux: afacere → locație → serviciu → dată → oră → confirmare SQLite → dashboard. Anonimul ajunge la `/cont` cu selecția păstrată într-un URL local validat. Panoul rapid de pe homepage conduce la același flux. Clientul poate anula/reprograma la minimum 24h, calculate pe server; furnizorul poate interveni și ulterior, cu motiv. Snapshot-urile preț/durată/buffer sunt păstrate. Anulările rămân în DB și au status distinct `CANCELLED_BY_PROVIDER` pentru furnizor. Istoricul are actor, dată, motiv și intervalul anterior.

### Modulul 5

`/business/calendar`: zi/săptămână/lună, navigare între date, filtre, detalii și acțiuni. Vizualizarea inițială este zilnică; grilele mari au scroll intern pe mobil. `/business/programari` are filtre de dată, locație, serviciu, status și istoric.

`/business/program` și `/business/blocari`: programul celor 7 zile, pauze, zile închise, capacitate, pas, concedii și blocări persistente. Conflictele sunt raportate prin ID-urile programărilor, fără rescrierea lor. Orele blocărilor sunt interpretate în fusul locației; orele civile ambigue/inexistente sunt refuzate cu explicație.

Programările telefonice folosesc același motor; sursa este MANUAL, clientId rămâne null, fără cont automat. Numele este obligatoriu, telefonul și observațiile interne opționale. Observațiile sunt expuse numai furnizorului autorizat. Finalizarea și corecția COMPLETED/NO_SHOW sunt permise după sfârșit, cu motiv și audit.

### Modulul 6

- Client: următoarea rezervare, programări/istoric, anulare/reprogramare, favorite SQLite, notificări citite/necitite, profil editabil și temă salvată în profil/dispozitiv. `/client/recenzii` permite doar 1–5 stele, o singură evaluare pentru propria programare COMPLETED; fără formular text.
- Furnizor: creare/editare afaceri și locații multiple; creare/editare/dezactivare servicii cu nume, descriere, preț, durată, categorie și buffer. `/business/galerie` încarcă PNG/JPEG/WebP locale, maximum 5 MB și verificarea semnăturii, cu descriere și opțiune de imagine principală. Galeria apare pe pagina publică; informațiile publice se editează în Afaceri/Locații.
- Admin: aprobare/respingere PENDING, suspendare APPROVED și reactivare SUSPENDED, cu motiv obligatoriu la respingere/suspendare. Catalogul și rezervarea exclud imediat afacerile neaprobate/nepublicate. Categorii creare/editare/dezactivare; utilizatori în registru de consultare, fără atribuirea arbitrară de roluri; incidente/anulări; jurnalul ultimelor 200 evenimente cu actor, dată și metadata. Statisticile sunt calculate din DB.
- Notificările confirmare/anulare/reprogramare/aprobare/respingere sunt persistate în aceeași tranzacție cu operațiunea. Facturile rămân structuri draft, fără emitere fiscală/plăți/blocare pentru consum.

### Migrații, API și securitate

6 migrații versionate; cele două noi adaugă pasul calendarului, sursa/observațiile rezervării, statusul SUSPENDED, preferința temei și BusinessPhoto. Migrațiile vechi nu sunt rescrise, baza utilizatorului nu a fost resetată. Oprește serverul înaintea migrării dacă SQLite este blocat pe Windows; repornește după generarea Prisma Client.

GET `/api/availability`, POST/PATCH `/api/bookings`, POST `/api/calendar`, `/api/workspace`, `/api/gallery`: exclusiv development. Mutațiile verifică Origin, sesiunea și rolul/proprietatea pe server. Actorul nu vine din formular. Listele sunt filtrate după utilizator/membership. Endpointurile noi și identitățile locale sunt dezactivate în production.

Fotografiile locale sunt în `public/uploads` (ignorat Git), metadata în SQLite. Eliminarea din galerie șterge referința DB, nu fișierul fizic, pentru a evita ștergerea imaginilor încă referite. Curățarea fișierelor orfane/stocarea media vor necesita un flux ulterior.

### Verificări și limite curente

**35/35 teste trecute**, cu migrare de la zero pe baze izolate. Acoperire nouă: program/pauze/concedii, durate/buffer, suprapuneri parțiale, capacități 1/2/3, conexiuni independente și **6 procese Node separate** (exact 2 confirmări la capacitate 2), DST, limita exactă de 24h, snapshot/reprogramare, anulări distincte, istoric/notificări, configurare cu avertizare de conflicte, izolare între utilizatori, recenzii, profil, categorii și suspendare/reactivare. Circuitul complet creare → aprobare → locație/serviciu/program → catalog → rezervare → consultare furnizor → refuz suprapunere → reprogramare/anulare este verificat pe baza izolată.

Lint fără avertismente, TypeScript, build și validare Prisma trecute; 6 migrații aplicate. Verificări HTTP development: rute publice, 7 pagini client, 10 furnizor, 8 admin, selecție păstrată după autentificarea de test, disponibilitate reală, refuz anonim, separarea rolurilor și CSRF. Nu au fost create rezervări în baza utilizatorului pentru aceste teste.

Verificat și cu `next start` pe un port separat: toate cele 5 API-uri noi, selectorul de sesiuni și rutele private sunt indisponibile în production; `/cont` nu expune identitățile, iar catalogul nu expune afacerile seed. Serverul temporar production a fost oprit.

**Validarea vizuală desktop/mobil nu este declarată efectuată:** browserul automat raportează „browser access host is unavailable”. CSS-ul este responsive; inspecția vizuală rămâne pentru modulul 7.

Finalizarea automată se reconciliază la citirea dashboardurilor autorizate, maximum 200 înregistrări per citire, nu printr-un job permanent. Pentru producție sunt necesare autentificare reală/RLS, tranzacții PostgreSQL echivalente, job de finalizare, stocare media și validare operațională. Seed-ul rămâne TEST LOCAL, exclus din catalogul production. Nu există integrare Supabase sau servicii externe.

**Următorul pas curent:** modulul 7 — validare vizuală desktop/mobil, accesibilitate și circuit manual; apoi pregătirea migrării PostgreSQL/Supabase.

## Limita acestei livrări

Sunt implementate modulele 1–6 pentru testare locală în SQLite. Catalogul, disponibilitatea, rezervările, calendarul și operațiunile dashboardurilor folosesc baza locală. Identitățile și operațiunile locale sunt disponibile exclusiv în development. Aceasta nu este o aplicație pregătită pentru producție. Secțiunile istorice de mai jos descriu progresul fiecărei livrări; starea curentă este în secțiunea Modulele 4–6.

Designul, logotipurile, imaginile, temele și rutele existente au fost păstrate. Nu există conexiune Supabase, parole, plăți sau API-uri externe introduse în aplicație.

## Module

| Modul | Stare | Livrabil / verificare |
| --- | --- | --- |
| 1. Arhitectură, Prisma, SQLite, seed | Implementat | 19 modele, două migrații, seed idempotent, validare Zod, permisiuni server, servicii de creare/moderare și repository local. |
| 2. Identități locale și layouturi pe roluri | Implementat | Sesiuni opace persistente, expirare 12h, cookie HttpOnly/SameSite, rotație/revocare, selector development-only și dashboarduri filtrate pe rol/proprietar. |
| 3. Pagini publice și căutare | Implementat | SQLite → DTO-uri publice, filtre în URL, localități și categorii din DB, rezultate, afacere, locație, recenzii stocate, favorite persistente și intrare explicit indisponibilă în rezervare. |
| 4. Disponibilitate și rezervări | Implementat local | Calcul independent de UI, Europe/Bucharest/UTC, pauze, blocări, buffer, capacitate, tranzacții și retry controlat SQLite; anulare/reprogramare 24h și istoric. |
| 5. Calendar furnizor | Implementat local | Zi/săptămână/lună, programări manuale, blocări, concedii și filtre pe locație/serviciu; fără conturi de angajați. |
| 6. Dashboarduri și administrare | Implementat local | Date reale locale pentru client/furnizor/admin, editare, moderare, audit și facturi draft fără emitere fiscală. |
| 7. Light Mode, responsive și validare finală | Planificat | Contrast pe toate paginile, verificare vizuală și flux complet între roluri. |

## Modulul 1 — instalare și utilizare

Toolchain verificat: Windows, Node.js 24.16, Next.js 16.4.6, TypeScript 5.9, Prisma/Client/adaptor better-sqlite3 7.10.1 și Zod 4. SQLite rulează într-un fișier local, fără serviciu extern. Scripturile TypeScript folosesc runnerul nativ Node 24.

```powershell
npm.cmd install
npm.cmd run db:setup
npm.cmd run dev -- --hostname 0.0.0.0
```

`db:setup` generează Prisma Client, pregătește fișierul SQLite fără resetarea datelor, aplică migrațiile și rulează seed-ul. Dacă nu există `.env`, se folosește implicit `file:./dev.db`, relativ la directorul `prisma`. `.env.example` documentează singura configurare necesară. Nu conține chei API sau parole.

Fișier implicit: `prisma/dev.db`; jurnalizare WAL și timeout de așteptare 5 secunde. Baza, jurnalele SQLite și bazele izolate de test sunt ignorate în Git. Scriptul de inițializare creează numai directoarele/fișierul lipsă; nu șterge tabele sau înregistrări.

```powershell
npm.cmd run db:validate
npm.cmd run db:generate
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd test
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

Migrațiile sunt versionate în `prisma/migrations`. Nu folosi `db push` ca înlocuitor al lor și nu reseta baza pentru o actualizare normală. Rulează typecheck după build, nu simultan cu regenerarea fișierelor `.next/types`.

## Model relațional

Modele: User, UserRole, Locality, Category, Business, BusinessMember, BusinessLocation, Service, BusinessSchedule, ScheduleBreak, CalendarBlock, Booking, BookingStatusHistory, Favorite, Review, Notification, Invoice, InvoiceLine, AuditLog.

- Un User poate avea mai multe roluri și membership-uri în mai multe afaceri. Proprietarul și managerul sunt distincți de rolul global PROVIDER.
- O afacere are mai multe locații; fiecare locație are servicii, capacitate, program săptămânal, pauze, blocări și rezervări proprii.
- FK-ul compus Booking → Service include locationId, astfel încât un serviciu nu poate fi rezervat la altă locație.
- Booking păstrează numele, prețul în bani întregi, durata și bufferul ca snapshot-uri. Editarea serviciului nu rescrie automat aceste câmpuri.
- Datele și orele rezervărilor sunt UTC; programul săptămânal este exprimat în minute locale și locația are fusul Europe/Bucharest.
- Istoricul are actor, acțiune, status anterior/nou și vechiul interval pentru reprogramare. Regulile de tranziție vor fi implementate în modulul 4.
- Invoice/InvoiceLine reprezintă exclusiv draft-uri locale, fără emitere fiscală, plăți sau numerotare fiscală.
- Migrarea suplimentară impune prin trigger-e SQLite capacitate pozitivă, preț/durată/buffer valide, publicare numai după aprobare, program/pauze valide, intervale cronologice, recenzii numai pentru propria rezervare finalizată și total corect pe linia de factură.

## Seed și date de test

Identități persistate, fără parole:

| E-mail | Roluri |
| --- | --- |
| client@ticfix.test | CLIENT |
| business@ticfix.test | CLIENT, PROVIDER |
| admin@ticfix.test | CLIENT, ADMIN |

Sunt create trei afaceri cu prefix `[TEST LOCAL]` și `isTestData=true`: două aprobate/publicate și o cerere Pending. Studioul are locații în Reșița și Timișoara; atelierul este în Cluj-Napoca. Sunt create trei servicii și programele/pauzele lor, 42 de localități reale, o notificare despre mediul de test și un eveniment de audit. Nu sunt create rezervări, recenzii sau facturi fictive pentru a simula operațiuni deja efectuate.

ID-urile seed-ului sunt stabile, iar upsert-urile sunt create-only: rularea repetată nu dublează și nu suprascrie editările/statusurile locale. Seed-ul refuză explicit `NODE_ENV=production`. Înregistrările nu constituie autentificare securizată; selectorul development-only este descris în livrarea modulelor 2–3 de mai jos.

## Arhitectură și securitate

`src/server/database.ts` construiește clientul local; `src/server/db.ts` este intrarea Next marcată `server-only`. Componentele nu importă Prisma sau clientul de DB; ESLint interzice aceste importuri. Repository-urile/serviciile sunt injectabile pentru testare, iar tipurile și regulile vor putea fi mapate ulterior la PostgreSQL.

`BusinessService` validează strict inputul Zod, citește rolurile/membership-urile din DB și creează/moderează în tranzacții împreună cu jurnalul de audit. Statusul/publicarea nu sunt acceptate în inputul de creare. Un client nu poate crea/modera o afacere, iar un furnizor nu poate adăuga locații/servicii unei afaceri străine. `LocalCatalogRepository` filtrează aprobarea, publicarea, localitatea și starea activă.

Argumentul actorId al acestor servicii este un contract intern pentru viitoarea sesiune server din modulul 2, nu un parametru de primit de la browser. În această etapă nu există endpointuri sau Server Actions care să expună aceste comenzi. Nicio autorizare locală nu este prezentată ca securitate de producție.

Prisma 6 a fost înlocuit înainte de aplicarea migrațiilor din cauza unei dependențe vulnerabile. Prisma 7.10.1 are un override limitat pentru `@prisma/config → effect@3.22.1`, patch compatibil din aceeași versiune majoră; validarea, migrațiile și testele sunt rulate și cu acest patch. Override-ul trebuie reanalizat la următorul upgrade Prisma.

## Verificări și limite

Cele 22 de teste includ cele 12 teste existente și 10 teste de integrare SQLite: migrare de la zero pe fișier izolat, citire din a doua conexiune, seed repetabil, blocarea seed-ului în producție, aprobare/respingere cu audit, izolarea furnizorilor, input falsificat, constrângeri DB, catalog public, snapshot-uri și FK compus, eligibilitate recenzii și totaluri de linii draft. Baza de dezvoltare nu este folosită de testele de integrare.

Rezultate la închiderea modulului: 22/22 teste trecute; validarea schemei, generarea clientului, migrațiile și rerularea seed-ului reușite; lint, typecheck și build reușite. Instalarea finală după patch raportează zero vulnerabilități npm. Homepage, Business, Admin și pagina unei afaceri existente au răspuns HTTP 200. Nu este declarată o verificare vizuală nouă sau un flux complet de rezervare în browser.

La închiderea modulului 1, identitățile, dashboardurile și catalogul public nu erau încă legate de DB; livrarea lor este descrisă mai jos. Disponibilitatea, limita de 24h, concurența rezervărilor, anularea/reprogramarea și calendarul rămân neimplementate. Existența tabelelor sau a calendarVersion nu garantează prevenirea suprapunerilor.

## Livrare modulele 2 și 3

### Identități, sesiuni și acces

`/cont` afișează numai în `NODE_ENV=development` cele trei e-mailuri de test. Formularele POST către `/api/local-session` creează tokenuri aleatoare de 256 biți; în SQLite este salvat numai SHA-256 al tokenului. Cookie-ul este HttpOnly, SameSite=Lax, cu expirare 12h; Secure este activat când se folosește HTTPS. Schimbarea identității invalidează tokenul anterior primit, iar logout-ul revocă tokenul și cookie-ul. Rolurile și flag-ul isTestIdentity sunt recitite din DB.

POST-urile verifică Origin raportat la hostul cererii și resping cererile cross-site. Nici rolul, nici actorId din query/formular nu acordă acces. În production, selectorul nu este randat, endpointurile locale/favorite întorc 404, sesiunile locale nu sunt acceptate și rutele private sunt indisponibile. În development, o pagină privată fără sesiune redirecționează la `/cont`; un rol nepotrivit primește 404, fără date private. Testarea sesiunilor se face la `http://localhost:3000/cont` sau de pe telefon, pe aceeași rețea, la `http://192.168.178.22:3000/cont` cât timp serverul development este pornit.

Acesta NU este un sistem de autentificare securizată: oricine are acces la serverul development poate alege identitățile de test. Nu expune serverul de dezvoltare pe internet. IP-ul LAN curent este permis punctual în `allowedDevOrigins` pentru resursele Next/HMR pe telefon; verificarea Origin a operațiunilor rămâne activă.

### Rute private și date

| Spațiu | Rute |
| --- | --- |
| Client | `/client`, `/client/programari`, `/client/favorite`, `/client/notificari`, `/client/profil`, `/client/setari` |
| Furnizor | `/business`, `/business/afaceri`, `/business/locatii`, `/business/servicii`, `/business/calendar`, `/business/programari`, `/business/program`, `/business/profil`, `/business/setari` |
| Administrator | `/admin`, `/admin/aprobari`, `/admin/afaceri`, `/admin/utilizatori`, `/admin/programari`, `/admin/categorii`, `/admin/profil`, `/admin/setari` |

Layouturile sunt responsive și au navigație pe secțiuni. Fiecare încărcare de date verifică sesiunea și rolul; la furnizor query-urile se limitează prin BusinessMember, iar la client prin userId/clientId din sesiune. Nu sunt afișate statistici inventate. Profilul/setările sunt informative, iar calendarul, editarea completă și operațiunile de moderare din UI rămân pentru modulele următoare. Secțiunile de aprobare arată cererile reale locale, fără un buton fals de confirmare.

Favoritele se adaugă/elimină prin `/api/favorites` pentru identitatea locală de client, cu validarea afacerii publice și persistare în Favorite. Pagina de favorite citește doar colecția utilizatorului curent. Nu se acceptă un ID de utilizator de la browser.

### Catalog public și căutare

`PublicCatalogRepository` citește numai Business APPROVED + published, locații active și servicii active. În production exclude suplimentar isTestData, astfel încât seed-ul nu devine catalog comercial. Nu sunt fabricate fotografii, recenzii sau rezultate: lipsa fotografiei are placeholder explicit, lipsa recenziilor este afișată ca atare, iar zero rezultate produce o stare goală. Adaptorul mock și vechiul dashboard static au fost eliminate din runtime deoarece au fost înlocuite cu implementările SQLite.

Rute: `/`, `/cautare`, `/categorii/[slug]`, `/afaceri/[id-sau-slug]`, `/locatii/[id]`, `/rezervare`, `/despre`, `/pentru-afaceri`, `/contact`, `/legal/termeni`, `/legal/confidentialitate`, `/legal/cookies`. Documentele legale sunt marcate nefinalizate; Contact nu pretinde că trimite mesaje.

Filtre URL: `q`, `city`, `category` (slug), `term`, `min`, `max` (lei), `rating`, `sort` (recommended/price/rating), `page`. Validarea Zod respinge intervale invalide, valori nefinite, duplicate de tip array și sortări nepermise. Textul este normalizat fără diferențe de majuscule/diacritice. Prețul este verificat pe serviciile eligibile în bani întregi. Recenziile sunt agregate numai din înregistrări publicate; filtrele/sortarea după evaluare sunt dezactivate în UI dacă nu există astfel de date.

Rezultatele sunt paginabile, 12 locații pe pagină. Pentru SQLite local, selecția publică se face în DB, iar normalizarea/ordonarea textului în serviciul server; nu se descarcă în browser întregul catalog. Pentru scară națională va trebui introdus un index de căutare normalizat și paginare direct în DB.

Localitățile și categoriile selectorului sunt citite din SQLite. Seed-ul are 42 de localități, nu nomenclatorul complet. Localități suplimentare importate în DB apar fără modificarea componentelor. Localitatea aleasă este păstrată în URL, localStorage și cookie-ul de preferință `ticfix-location`; pe server cookie-ul este validat față de DB. URL-ul explicit are prioritate. Selectorul este accesibil pe mobil și pe pagina rezultatelor.

Pagina afacerii/locației include descriere, adrese, servicii, tarife, durate, program săptămânal cu pauze și recenzii stocate. Butonul de programare conduce spre `/rezervare?locationId=...&serviceId=...`, care validează apartenența serviciului și afișează explicit indisponibilitatea modulului 4. Nu afișează intervale și nu confirmă nimic.

### Design și teste

Hero-ul, fotografia, logotipurile și paleta aprobată sunt păstrate. Preferința temei este aplicată înainte de afișare și restaurată după refresh. Dashboardurile, filtrele și stările goale folosesc tokenurile Light/Dark comune. Headerul și navigația mobilă conduc acum spre rute funcționale. Verificarea vizuală automată în browser nu este declarată efectuată dacă accesul la browser nu este disponibil.

Suita are 27 de teste: cele 22 existente plus sesiuni/rotație/expirare, blocare production și CSRF, căutare SQLite, recenzii reale, producție fără test-data și filtre URL. Au trecut testele, lint, TypeScript și build. Verificările HTTP în development au acoperit cele trei identități, toate secțiunile dashboardurilor, refuzul accesului, persistența/rotația cookie-urilor, favoritele și rutele publice.

A fost pornit separat și un server `next start` pentru verificarea production: `/client`, `/business`, `/admin` și secțiuni private au întors 404; cele trei endpointuri locale de mutație au întors 404; `/cont` nu a expus selectorul/e-mailurile de test; catalogul și pagina unei afaceri seed nu au expus datele TEST LOCAL. Serverul temporar de verificare production a fost oprit. Pentru testare interactivă se folosește `npm run dev`, nu `npm start`.

**Pasul planificat la închiderea modulelor 2–3 (istoric):** modulul 4 — calculul disponibilității, tranzacții SQLite cu control al capacității concurente, confirmare reală locală, anulare/reprogramare la minimum 24h și istoric/notifications. Nu se activează confirmarea înainte de testele concurente. Supabase și parolele nu fac parte din această etapă.




## Actualizare UI si administrare financiara (2026-12-03)

Implementarea, migrarea aditiva aplicata, regulile financiare, variabilele noi, testele si pasii manuali sunt descrisi in [BILLING-SETUP.md](BILLING-SETUP.md). Emiterea fiscala, emailurile externe si restrictiile automate raman dezactivate.


## Actualizare Beauty & Wellness (2026-12-04)

Fluxul curent de publicare automata, rezervarea gratuitatilor, dashboardurile, noile migrari si raportul de verificare sunt documentate in [BEAUTY-WELLNESS-UPDATE.md](BEAUTY-WELLNESS-UPDATE.md). Descrierea veche a aprobarii obligatorii si a profilului fiscal cerut pentru publicare este inlocuita pentru afacerile noi.


## Corectii UI/UX (2026-12-04)

[UI-UX-CORRECTIONS.md](UI-UX-CORRECTIONS.md) descrie configurarea pe o pagina, navbarul global si noua limita de 10 fotografii per afacere. Acestea inlocuiesc prezentarea anterioara a taburilor si galeriei per locatie; regulile comerciale raman neschimbate.
