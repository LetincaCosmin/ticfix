# TicFix — Supabase: configurare, operare și verificare

Actualizat: 3 decembrie 2026. Integrarea este implementată și schema este aplicată; lansarea și validarea completă cu conturi reale nu sunt finalizate.

## Arhitectura implementată

- Next.js 16.4.6 App Router, Prisma **7.10.1 păstrat**, `@prisma/adapter-pg`, node-postgres, bibliotecile oficiale `@supabase/ssr` și `@supabase/supabase-js`.
- PostgreSQL pentru catalog, profiluri, roluri, afaceri, calendare, rezervări, istoric, notificări și metadate media. Valorile monetare rămân întregi în bani; identificatorii existenți rămân text/cuid. `User.authId` este UUID unic legat prin FK de identitatea Supabase Auth.
- Supabase Auth pentru identitate, parole, emailuri de autentificare și sesiuni; aplicația nu stochează parole. `getUser()` verifică utilizatorul pe server; `proxy.ts` actualizează cookie-urile prin `getClaims()`. Protecția rutelor și proprietatea datelor sunt verificate și în server/servicii, nu doar în proxy sau în browser.
- Storage: un bucket **privat** `ticfix-media`, cu foldere `authUUID/AVATAR/self/assetUUID.webp` și `authUUID/LOGO|COVER|GALLERY/businessId/assetUUID.webp`. Imaginile sunt servite prin ruta existentă `/api/media/[id]`, care verifică referința activă și accesul.
- Tranzacțiile de rezervare blochează mai întâi rândul locației prin incrementarea `calendarVersion`. Blocarea ține până la commit; verificările disponibilității se fac ulterior în aceeași tranzacție READ COMMITTED. Aceeași cale este folosită pentru rezervări online/telefonice, reprogramări și configurarea calendarului. Retry-ul este limitat. Nu se bazează pe un mutex JavaScript în PostgreSQL.
- Programul se interpretează în `Europe/Bucharest`, iar momentele absolute sunt `TIMESTAMPTZ(3)`. Duratele, bufferul, capacitatea, DST și regula clientului de 24 h sunt păstrate.
- Notificările și istoricul rezervării sunt scrise în aceeași tranzacție. Cheile unice previn duplicatele. Compararea payloadurilor notificărilor ține cont că JSONB nu păstrează ordinea cheilor. Aprobarea și editările sensibile ale afacerii se serializează pe rândul afacerii.

## Conexiuni și secrete

`.env.local` existent nu a fost suprascris. `.env.example` conține numai substituenți.

| Variabilă | Utilizare |
| --- | --- |
| `DATABASE_URL` | Numai server, transaction pooler PostgreSQL, port 6543 |
| `DIRECT_URL` | Numai CLI/migrații, session pooler, port 5432 |
| `NEXT_PUBLIC_SUPABASE_URL` | Endpointul public Auth/Storage |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Cheia publicabilă destinată browserului; nu o cheie privilegiată |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | `true` numai după configurarea și testarea Google; implicit butonul este ascuns |
| `TICFIX_PG_TEST_URL` | Opțional: exclusiv o bază PostgreSQL LOCALĂ separată pentru testele concurente |

`scripts/load-environment.mjs` încarcă `.env.local` înaintea `.env`; variabilele explicite ale procesului au prioritate pentru CI/teste. Vechea valoare SQLite din `.env` nu suprascrie `.env.local`. Runtime-ul refuză fallbackul implicit la SQLite.

Certificatul furnizat `prod-ca-2021.crt` a fost copiat în `config/certs/supabase-ca.crt`. Păstrează acest fișier și în mediul unde rulează aplicația. Runtime-ul citește această locație standard. CLI-ul permite opțional `SUPABASE_DB_CA_FILE`, dar un fișier furnizat acolo trebuie copiat și în locația standard pentru runtime.

TLS validează CA și hostname; nu s-a folosit `rejectUnauthorized:false`. Prisma CLI folosește `DIRECT_URL` cu `verify-full` și certificatul. Adapterul pg folosește conexiunea tranzacțională, pool limitat și interogări fără nume de prepared statement; parametrii specifici vechiului motor Prisma nu configurează poolul pg.

Nu publica `.env.local`, backupurile, bazele locale sau parolele. Nu configura o cheie secretă Supabase pentru operațiunile obișnuite: implementarea folosește sesiunea utilizatorului pentru Storage.

## Migrații și nomenclatoare

Aplicate și verificate în proiectul Supabase:

1. `20261203120000_postgres_supabase`: schema PostgreSQL, UUID Auth, TIMESTAMPTZ, relații/indexuri, RLS, bucket/politici, 13 constrângeri CHECK și trigger-ele structurale portate din SQLite.
2. `20261203123000_api_privilege_hardening`: revocarea accesului rezidual la `_prisma_migrations`, securizarea privilegiilor implicite și pregătirea grupului server `ticfix_app` fără login.

Cele șapte migrații SQLite sunt arhivate în `prisma/sqlite/migrations`; schema/clientul SQLite sunt separate. Nu se aplică SQL SQLite pe Supabase. Nu s-au rulat resetări, shadow database pe Supabase, DROP SCHEMA sau db push cu pierdere de date.

```powershell
npm run db:generate
npm run db:validate
npm run db:preflight
npm run db:migrate
```

Preflight verifică TLS, schema și checksumurile migrațiilor cunoscute; se oprește la structuri/istoric neașteptate. Nu edita migrațiile deja aplicate; adaugă migrații noi. Comenzile nu afișează conexiunile sau parolele.

`npm run db:seed` rulează acum **numai** `scripts/seed-reference.mjs`: 42 de localități și 6 categorii din nomenclatoarele existente, create-only/idempotent. Nu rulează `seedDevelopment`. Nu importă utilizatori, afaceri, fotografii sau programări TEST LOCAL. Catalogul real este gol până când utilizatorii reali creează afaceri aprobate. Nomenclatorul localităților nu este un import SIRUTA complet.

## Auth și sincronizarea profilurilor

- `/register`: nume, prenume, email, telefonul existent, parolă/confirmare și alegerea Client/Furnizor; validare în browser și pe server. Alegerea ADMIN nu este acceptată.
- Intenția de furnizor este salvată pe server în `AuthRegistrationIntent`, legată de UUID-ul întors de Supabase. Metadatele editabile ale utilizatorului nu acordă roluri. Dacă un cont existent este mascat de răspunsul anti-enumerare Supabase, intenția sa nu este suprascrisă.
- Profilul se creează idempotent după confirmarea verificată de Supabase, cu UUID unic și roluri deduplicate. Înregistrarea cu Furnizor primește CLIENT și PROVIDER; OAuth fără intenție primește CLIENT. Rolurile ADMIN nu provin din formular sau din user_metadata.
- `/login`, logout și `/forgot-password` folosesc Auth real. Recuperarea răspunde uniform fără a confirma existența contului. `/reset-password` actualizează parola numai cu sesiune verificată. `/auth/callback` schimbă codul PKCE pe sesiune; `/auth/confirm` suportă token_hash pentru signup/recovery/email change.
- Return URLs sunt limitate la căi interne validate. Callbackul și emailurile folosesc originea cererii, inclusiv Host-ul LAN validat pentru testarea pe telefon.
- Identitățile vechi și cookie-ul `ticfix-local-session` nu autentifică în aplicație. Ambele endpointuri legacy returnează 404 în toate mediile. Serviciul vechi rămâne numai pentru testele SQLite izolate și refuză clienții PostgreSQL.
- Dacă Auth creează contul, dar salvarea intenției în PostgreSQL eșuează, API-ul raportează eșec; nu promite că înregistrarea s-a finalizat. Nu există încă reconciliere automată pentru acest caz distribuit. Verifică intenția/profilul înainte de a reîncerca atribuirea rolului furnizor; nu acorda roluri prin modificarea metadatelor Auth.

## Configurări manuale în dashboardul Supabase

### URL-uri și email

Aplicația locală folosește portul 3000:

- laptop: `http://localhost:3000`;
- telefon și laptop prin LAN: `http://192.168.178.22:3000`, pe același Wi-Fi.

În **Authentication → URL Configuration**:

1. Setează Site URL la originea folosită efectiv. Pentru testarea linkurilor pe telefon poți folosi originea LAN, deoarece `localhost` pe telefon desemnează telefonul, nu laptopul.
2. Adaugă redirecturile de dezvoltare pentru ambele origini, către `/auth/callback`, `/auth/confirm` și `/reset-password`.
3. Callbackurile generate includ parametrul `next`; dacă dashboardul cere potrivirea și a query stringului, permite în dezvoltare doar prefixul îngust al callbackului, de exemplu `http://localhost:3000/auth/callback**` și echivalentul LAN. Nu folosi wildcarduri de host sau allowlist general în producție. Pentru lansare configurează originea HTTPS reală și verifică exact redirecturile generate; nu presupune că ticfix.ro există.
4. Păstrează confirmarea emailului activă. Verificarea publică a setărilor a confirmat `mailer_autoconfirm=false`.
5. Testează emailul de confirmare și recuperare în browserul folosit la solicitare. Fluxul PKCE implicit depinde de cookie-ul acelui browser.

Opțional, pentru confirmare în alt browser/dispozitiv, rutele token_hash sunt pregătite. Template-ul de confirmare poate trimite către `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup`; recuperarea către `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`. Verifică în dashboard formatul acceptat și folosește o Site URL accesibilă dispozitivului. Nu loga linkurile/tokenele de email. Loggingul Next pentru callback/confirm este exclus, iar răspunsurile Auth folosesc no-referrer.

Pentru lansare configurează **Custom SMTP**, expeditorul și DNS-ul domeniului real, verifică livrarea și limitele de trimitere. Serviciul implicit Supabase nu este considerat infrastructură suficientă pentru email comercial. Nu s-a dezactivat confirmarea și nu s-a activat un serviciu plătit.

### Google

Google este dezactivat în setările observate; butonul este ascuns.

Configurează un OAuth Client în Google Cloud, consent screen și redirectul Auth furnizat de Supabase (`https://PROJECT_REF.supabase.co/auth/v1/callback`). Configurează Client ID/Secret în providerul Google din Supabase, testează callbackul aplicației, apoi setează local `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` și reconstruiește aplicația. Nu pune Client Secret în variabile NEXT_PUBLIC sau în cod.

### Primul administrator

1. Creează un cont real prin formular și confirmă emailul.
2. Autentifică-te o dată în TicFix pentru crearea profilului.
3. Verifică UUID-ul în Authentication → Users. Nu folosi un UUID primit dintr-o sursă neverificată.
4. Din terminalul privat al proiectului:

```powershell
npm run db:admin -- UUID_AUTH_VERIFICAT
```

Scriptul verifică în `auth.users` existența și confirmarea emailului, cere un profil real legat de UUID și acordă rolul în tranzacție cu audit. Nu creează cont/parolă și nu conține email administrativ hardcodat. Nu executa scriptul pentru un cont care nu trebuie să administreze platforma. În această sesiune nu a fost creat niciun administrator.

## RLS și rolul PostgreSQL al aplicației

Toate cele 23 de tabele ale aplicației și tabela de evidență Prisma au RLS activ. Nu există granturi către anon/authenticated/PUBLIC pe aceste tabele. Browserul folosește API-urile Next, care expun DTO-uri și verifică identitatea/proprietatea; nu accesează direct profiluri/rezervări prin Data API. Catalogul public este limitat pe server la afaceri aprobate, publicate și fără marcaj de test.

Verificări reale: Data API anonim a refuzat User, Booking, Notification și Business cu 401. Rolul SQL authenticated a primit 42501 la SELECT pe User. Aceste verificări nu înlocuiesc testele cu sesiuni reale pentru doi clienți și doi furnizori.

**Conexiunea furnizată folosește încă `postgres`, cu BYPASSRLS.** Autorizarea server este obligatorie și rămâne activă. Grupul `ticfix_app` este pregătit fără LOGIN/BYPASSRLS, fără DDL, fără LocalSession, fără modificare/ștergere UserRole sau AuditLog și fără scrieri în facturi. Politicile `ticfix_server` permit DML grupului server; acesta nu este acordat anon/authenticated.

Înainte de lansare, un operator de încredere trebuie să creeze un LOGIN PostgreSQL separat, cu parolă aleatorie generată privat, care moștenește `ticfix_app`. Folosește acel login în DATABASE_URL pe transaction pooler, păstrând DIRECT_URL pentru migrații. Nu copia parola în conversație/documentație. Testează autentificarea prin pooler, toate operațiunile necesare și absența drepturilor DDL. Nu acorda grupul rolurilor publice Supabase. Schimbarea credentialelor configurate de utilizator nu a fost făcută automat.

## Storage

Bucketul privat `ticfix-media` are limită de 5 MB și WebP. API-ul validează conținutul real PNG/JPEG/WebP, respinge animații și peste 16 MP, aplică orientarea, elimină metadatele și reencodează WebP, maximum 2000 px. Numele sunt UUID unice; nu se acceptă căi arbitrare sau suprascriere.

- INSERT: numai utilizator autentificat, folderul propriu, scope valid și apartenență la afacere pentru media afacerii.
- SELECT: proprietar, membri/admin pentru afacere sau fotografii referențiate de o afacere publicată/aprobată; avatarul nu devine public prin catalog.
- DELETE: numai folder propriu și fișier fără referință activă. UPDATE nu are politică.
- Noua imagine se încarcă înainte de schimbarea referinței în DB; rollbackul DB încearcă eliminarea noului fișier. După commit se curăță fișierele proprii nereferențiate. Eșecul curățării nu șterge imaginea nouă și nu invalidează salvarea deja comisă.
- Curățarea este best-effort; este necesar un job de reconciliere pentru fișiere orfane/ștergeri eșuate și fișiere încărcate de membri diferiți. Nu se folosește o cheie privilegiată pentru a ocoli politicile.

Limita galeriei este verificată după blocarea rândului afacerii în tranzacție. Imaginile locale de test nu au fost migrate automat în Storage. Domeniul Supabase Storage este permis în Next Image, iar ruta-proxy și fallbackurile existente rămân funcționale.

## Backup și recuperare

Backupul dinaintea modificărilor: `.backups/2026-12-03T11-17-43-302Z`. A fost creat cu API-ul online backup better-sqlite3, nu prin copierea unui fișier WAL activ. `PRAGMA integrity_check` a întors `ok`. Conține SQLite consistent, schema, cele șapte migrații, configurația relevantă fără fișiere de mediu, pachetele și media locală existentă. Baza originală nu a fost ștearsă.

```powershell
npm run db:backup
```

Comanda nouă creează un snapshot local consistent suplimentar, inclusiv sursele curente, documentația și fotografiile, cu manifest SHA-256. `.backups` este exclus din Git. Fișierele `.env` nu sunt copiate; păstrează credențialele separat într-un loc privat.

Recuperarea datelor locale:

1. Oprește procesele care folosesc SQLite și păstrează o copie a stării curente înainte de înlocuire.
2. Alege backupul și verifică manifestul/checksumurile unde există; deschide copia `dev.db` separat, readonly, și rulează `PRAGMA integrity_check`.
3. Restaurează inițial într-un fișier nou dintr-un director local de recuperare; nu suprascrie direct originalul. Schema/clientul din `prisma/sqlite` permit citirea datelor istorice fără import în Supabase.
4. Pentru revenirea la aplicația pre-Supabase trebuie folosită și o versiune compatibilă a codului; restaurarea doar a bazei nu reactivează autentificarea locală. Nu există repository Git în acest workspace. Backupul inițial nu este un snapshot complet al surselor; backupurile noi includ sursele pentru recuperări ulterioare.
5. Restaurarea media se face împreună cu metadatele bazei corespunzătoare. Nu publica fotografii private prin copiere în public.

Rollbackul PostgreSQL nu se face prin resetarea Supabase sau prin migrațiile SQLite. Înainte de modificări viitoare cu date reale sunt necesare export PostgreSQL/Storage și plan de recuperare testat. Corecturile se fac prin migrații noi; păstrează Auth/Storage și datele reale. Nu există rollback distructiv automat în proiect.

## Testare executată și limitări

- 56 teste trecute, zero eșecuri; un test PostgreSQL omis deoarece nu există o bază LOCALĂ separată configurată. Testele existente rulează pe SQLite temporar, fără resetări/seed în Supabase.
- Noi teste pentru redirecturi nesigure, refuzul profilurilor neconfirmate, ignorarea metadatelor de rol și TLS obligatoriu. Regresii pentru programări, capacitate/concurență SQLite, DST, 24 h, notificări, profiluri/media și navigație.
- TypeScript, lint, Prisma validate și build trecute. Verificarea bundle-urilor publice nu a găsit URL-urile PostgreSQL sau parolele acestora.
- Verificare HTTP din buildul de producție locală: pagini publice 200, rute private → login, API-uri de modificare fără sesiune → 401, endpointuri locale → 404. Datele sunt citite din PostgreSQL. Supabase conținea zero utilizatori ai aplicației, afaceri și rezervări la audit.
- `npm audit` după actualizarea compatibilă cross-spawn: zero vulnerabilități raportate.

```powershell
npm test
npm run lint
npm run typecheck
npm run build
npm run db:validate
node scripts/audit-supabase.mjs
```

Pentru testul PostgreSQL, configurează TICFIX_PG_TEST_URL către o bază locală separată. Testul creează și elimină numai o schemă aleatorie `ticfix_test_*` în acea bază, refuză hosturi remote și folosește mai multe conexiuni pentru capacități 1/2/3 și idempotency. Nu îl îndrepta către proiectul destinat lansării.

Rămân de executat cu conturi reale controlate: signup client/furnizor, confirmare email, login/logout, refresh/expirare, recuperare parolă, OAuth după configurare, crearea și aprobarea afacerii, toate operațiunile Storage și separarea între doi utilizatori, calendar lună/săptămână/zi, notificări și autorizarea completă. Aceste fluxuri nu sunt declarate testate end-to-end. Nu au fost create conturi fictive în Supabase pentru a simula validarea.

Verificarea vizuală desktop/mobil și în ambele teme rămâne manuală. Nu s-au schimbat logo-ul, fotografia panoramică, structura paginilor sau stilurile aprobate.

## Înainte de lansare

Finalizează testele de mai sus, rolul DB cu privilegii reduse, URL-urile HTTPS, SMTP, administratorul real, politica de retenție/curățarea Storage, backupurile PostgreSQL/Storage, monitorizarea, rate limiting la infrastructură și documentele legale. Nu există deploy automat, publicare, plăți, facturare activată, SMS sau aplicații native în această etapă.

Referințe oficiale: [Prisma 7 — conexiuni](https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections), [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [TLS PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres), [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).


## Actualizare UI si administrare financiara (2026-12-03)

Implementarea, migrarea aditiva aplicata, regulile financiare, variabilele noi, testele si pasii manuali sunt descrisi in [BILLING-SETUP.md](BILLING-SETUP.md). Emiterea fiscala, emailurile externe si restrictiile automate raman dezactivate.


## Actualizare Beauty & Wellness (2026-12-04)

Fluxul curent de publicare automata, rezervarea gratuitatilor, dashboardurile, noile migrari si raportul de verificare sunt documentate in [BEAUTY-WELLNESS-UPDATE.md](BEAUTY-WELLNESS-UPDATE.md). Descrierea veche a aprobarii obligatorii si a profilului fiscal cerut pentru publicare este inlocuita pentru afacerile noi.
