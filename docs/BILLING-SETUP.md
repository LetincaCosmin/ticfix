# TicFix — UI, branding și administrare financiară

## Livrare și limite

Sloganul curent este **Tic. Exact la Fix.** Logo-ul aprobat, fotografia panoramică, paleta și structura homepage-ului au fost păstrate. Au fost eliminate mesajele tehnice din interfața publică și bannerul cu emailul utilizatorului. Selectorul Programare rapidă folosește categoriile active, inclusiv când nu există afaceri aprobate. Calendarul acestui formular nu a fost modificat. Celelalte calendare și navigația dashboardurilor au stiluri compacte și responsive.

Panourile furnizorului și administratorului includ Facturare și plăți: situație financiară, date și asocieri fiscale, documente, reguli și calculator. Administratorul gestionează versiuni de tarife, promoții, verificări ale operațiunilor, documente și încasări reale atestate. Tabelele financiare folosesc filtre, căutare, sortare și paginare. Exportul CSV este rezervat administratorului și auditat. Înregistrarea fiscală și acceptarea condițiilor preced trimiterea afacerii spre aprobare.

**Emiterea fiscală automată, restricțiile automate și trimiterea efectivă a emailurilor sunt dezactivate.** O proformă este un document informativ: nu produce singură o datorie fiscală și nu permite confirmarea unei încasări. Nu au fost create afaceri, rezervări sau plăți demonstrative în baza Supabase.

## Reguli financiare

- Tariful inițial: 50 bani fără TVA pentru o programare eligibilă; primele 10 eligibile sunt gratuite pe durata de viață a afacerii, indiferent de locație sau lună.
- Finalizarea, neprezentarea și anularea cu mai puțin de 24 de ore înainte sunt eligibile. Anularea exact la 24 de ore sau mai devreme nu este facturabilă. Reprogramarea păstrează ID-ul; nu produce o taxă nouă.
- O anulare timpurie după o reprogramare efectuată în ultimele 24 de ore necesită verificare administrativă. Datele istorice fără condiții comerciale acceptate nu sunt taxate automat.
- Sumele sunt întregi în bani. Înregistrările păstrează tariful și profilul fiscal aplicabile, iar unicitatea rezervării și blocarea afacerii împiedică debitarea dublă sau consumarea concurentă a aceleiași gratuități.
- Tarifele noi se aplică numai în viitor. Documentele emise și plățile au protecții de imutabilitate. Încasările parțiale reduc soldul; o plată repetată nu îl reduce din nou.
- Perioadele și termenele sunt calculate în Europe/Bucharest. Scadența este sfârșitul zilei de 5, iar restricția financiară poate începe pe 6 numai pentru facturi fiscale reale restante și numai după activarea explicită a regulii. Suspendarea administrativă este separată; plata nu o ridică.
- Programele confirmate viitoare au estimări, nu debitări. Rezervările existente și accesul la cont/documente rămân disponibile în cazul unei restricții financiare.

## Fișiere principale

| Zonă | Fișiere |
| --- | --- |
| Homepage și navigație | `src/components/discover.tsx`, `dashboard-layout.tsx`, `dashboard-nav.tsx`, `workspace-manager.tsx`, `src/lib/dashboards.ts` |
| Stiluri compacte | `src/app/finance.css`, `src/components/monthly-calendar.tsx` |
| Reguli și interfețe | `src/lib/billing.ts`, `src/components/finance-view.tsx`, componentele `finance-*`, `fiscal-profile-form.tsx`, `pricing.tsx` |
| Operațiuni financiare | `src/server/billing-service.ts`, `billing-ledger.ts`, `billing-jobs.ts`, `billing-runtime.ts`, integrarea în `booking-service.ts` |
| Documente private | `src/server/financial-documents.ts`, `proforma-pdf.ts`, `src/app/api/billing/documents/[id]/route.ts` |
| Notificări și email | `billing-notices.ts`, `transactional-email.ts`, `billing-email-verification.ts`, `emails/auth-*.html` |
| ANAF | `src/server/anaf.ts`, `src/app/api/billing/anaf/route.ts` |
| Securitate și API | `src/app/api/billing/`, paginile business/admin și confirmarea explicită a emailului alternativ |
| Teste | `tests/finance.test.mjs`, `tests/postgres.test.mjs` și testele existente |

Dependențe noi necesare: `pdf-lib` și `@pdf-lib/fontkit`. Fontul Lato inclus are licența OFL în `assets/fonts/OFL.txt`. Rendererul PDF din `.test-data` este exclusiv un instrument local de verificare, nu o dependență a aplicației.

## Prisma și migrare

Migrarea aditivă **20261203220000_commercial_billing** a fost aplicată fără resetarea bazei. Au fost extinse Business, BusinessLocation, Invoice și InvoiceLine, reutilizând modelele de facturare existente. Modele noi: FiscalProfile, BillingRate, BillingSettings, BillingEntry, BillingPromotion, FinancialPayment, BillingJobRun și TransactionalEmail. DRAFT a fost adăugat ciclului afacerii; facturile au stări explicite și snapshot-uri fiscale.

Migrarea include chei unice, constrângeri pentru sume, protecții pentru documente emise și încasări, RLS și revocarea accesului direct anon/authenticated la tabelele aplicației. Bucketul **ticfix-financial** este privat, cu PDF de maximum 5 MB și linkuri semnate de 60 de secunde. Autorizarea serverului verifică separat proprietarul profilului fiscal și rolul administratorului. Nu modifica SQL-ul unei migrări deja aplicate.

Schema și migrarea SQLite suplimentare servesc exclusiv testelor izolate; nu înlocuiesc PostgreSQL în aplicație.

## Configurare manuală rămasă

1. Creează/confirmă utilizatorii reali prin Supabase Auth. Acordă primul rol ADMIN prin `npm run db:admin -- UUID`, numai pentru identitatea reală verificată.
2. Înlocuiește conexiunea runtime cu un login PostgreSQL dedicat și privilegiile minime necesare. Conexiunea furnizată folosește încă rolul postgres cu BYPASSRLS; verificările serverului sunt obligatorii, iar această limită nu trebuie confundată cu izolarea oferită de un rol fără BYPASSRLS. Păstrează TLS și certificatul CA.
3. Configurează în interfața administrativă emitentul real, regimul TVA și cota aplicabilă. Nu activa opțiunile comerciale până la verificarea juridică și contabilă. Atașarea unei facturi externe necesită atestarea administratorului; nu reprezintă verificare RO e-Factura.
4. Verifică în Supabase Storage bucketul privat `ticfix-financial`, politicile aplicate de migrare și fluxul unui administrator real. Nu îl publica.
5. Pentru email ulterior: domeniu propriu, DNS verificat la furnizor, adresă reală de expeditor și URL HTTPS al aplicației. Copiază opțional șabloanele `emails/auth-confirmation.html` și `emails/auth-recovery.html` în Supabase Auth; păstrează variabila `ConfirmationURL`. Mecanismul de autentificare nu a fost înlocuit.
6. Configurează programatorul extern numai după aprobare. POST `/api/billing/cron` și `/api/billing/email-cron` cer `Authorization: Bearer ...`; nu pune secretul în URL. Rulează periodic pentru recuperarea notificărilor și verificarea soldurilor. Generarea lunară pregătește proforme; emiterea fiscală automată și transmiterea către e-Factura necesită integrare ulterioară.

Variabile server noi, documentate în `.env.example`:

```dotenv
BILLING_CRON_SECRET=""
TICFIX_EMAIL_ENABLED="false"
RESEND_API_KEY=""
TICFIX_EMAIL_FROM=""
TICFIX_APP_URL=""
```

Secretul cron trebuie să aibă minimum 32 de caractere. Nu introduce niciuna dintre aceste valori în variabile NEXT_PUBLIC. Configurarea transportului email nu activează automat regulile financiare.

## Integrări pregătite, încă nevalidate în producție

ANAF: adaptor server pentru API-ul oficial v9, timeout, cache, limitare globală și validare CUI, cu completare manuală dacă serviciul nu răspunde. Verificarea de sănătate efectuată cu o listă goală a întors HTTP 404; nu s-a verificat un CUI real. Testele folosesc răspunsuri simulate numai în baza izolată. Documentație: https://static.anaf.ro/static/10/Anaf/Informatii_R/Servicii_web/doc_WS_V9.txt

Email: outbox centralizat, validarea destinatarului, confirmarea adresei alternative prin token unic expirat într-o oră, audit, maximum trei încercări și chei stabile de idempotency. Numai confirmarea HTTP pozitivă cu ID de la furnizor marchează mesajul SENT. Rezultatele ambigue, mesajele vechi și cele blocate în SENDING necesită reconciliere manuală; nu sunt retrimise la infinit. Trimiterea efectivă nu a fost activată și nu s-a trimis email extern. Fereastra locală de retry este mai scurtă decât cele 24 de ore de idempotency documentate de Resend: https://resend.com/changelog/idempotency-keys

Nu există procesator de plăți, emitere fiscală certificată sau integrare e-Factura. Încasările se înregistrează manual numai pe baza unei operațiuni reale atestate. Un PDF încărcat nu este validat automat fiscal de ANAF. Uploadurile reușite urmate de o eroare de tranzacție pot lăsa fișiere private neasociate; trebuie adăugată o procedură operațională de reconciliere/curățare.

## Verificări și backup

Testele rulează pe SQLite temporar, fără date fictive în Supabase: 77 teste, **76 reușite, 1 omis**. Sunt acoperite pragul de 24h, primele 10 gratuități, eligibila 11, concurența și idempotency, telefonice/neprezentare, tarife fără efect retroactiv, promoții, proforme, încasări parțiale/repetate, solduri/restricții, separarea suspendării administrative, proprietatea datelor fiscale și verificarea emailului. Testul PostgreSQL cu conexiuni independente necesită o bază LOCALĂ separată în `TICFIX_PG_TEST_URL`; nu a fost executat pe proiectul Supabase real.

Comenzi: `npm test`, `npm run lint`, `npm run typecheck`, `npm run db:validate`, `npm run build`. PDF-ul informativ de test a fost generat, randat și inspectat vizual. Verificarea vizuală interactivă a viewporturilor desktop/mobil și autentificarea completă cu conturi reale trebuie efectuate separat dacă browserul automatizat nu este disponibil; verificările HTTP nu le înlocuiesc.

Backup înaintea modificărilor: `.backups/2026-12-03T20-41-33-940Z`. Snapshot PostgreSQL consistent înaintea migrării: `.backups/postgres-2026-12-03T21-06-09-833Z`. Acesta conține datele tabelelor publice și metadate, nu înlocuiește un pg_dump complet sau exportul Auth/Storage. Nu restaura automat backupul peste datele noi. Secretelor nu li s-a făcut export în raport.

Pornire locală: `npm install`, `npm run db:generate`, apoi `npm run dev -- --hostname 0.0.0.0`. Pentru build optimizat: `npm run build`, `npm run start -- --hostname 0.0.0.0`. Telefonul trebuie să fie pe aceeași rețea Wi-Fi; folosește IPv4-ul laptopului și portul 3000.

Rezultate finale: ESLint, TypeScript, validarea Prisma si buildul de productie au trecut. Rutele publice verificate raspund HTTP 200; panourile private redirectioneaza la autentificare, iar API-urile financiare refuza utilizatorii neautentificati. Endpointurile cron raspund 503 fara configurare. Auditul bazei confirma 32/32 tabele publice cu RLS (inclusiv istoricul migrarilor), fara privilegii directe anon/authenticated, si toate cele trei optiuni comerciale dezactivate.


## Actualizare Beauty & Wellness (2026-12-04)

Fluxul curent de publicare automata, rezervarea gratuitatilor, dashboardurile, noile migrari si raportul de verificare sunt documentate in [BEAUTY-WELLNESS-UPDATE.md](BEAUTY-WELLNESS-UPDATE.md). Descrierea veche a aprobarii obligatorii si a profilului fiscal cerut pentru publicare este inlocuita pentru afacerile noi.
