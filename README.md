# TicFix

**V1 în dezvoltare modulară:** modulele 1–6 sunt implementate local: SQLite, identități development-only, catalog, disponibilitate, rezervări, calendar și administrare. Plan și limite: [docs/V1-PLAN.md](docs/V1-PLAN.md).

Aplicație locală pentru o platformă națională de programări. Catalogul provine din SQLite; datele seed sunt marcate TEST LOCAL și excluse în production. Next.js App Router, TypeScript, Tailwind CSS 4 și Lucide React.

Etapa 2 este implementată local: profiluri personale și de afaceri, media protejată, notificări detaliate și anunțuri administrative, overview-uri pe roluri și Calendar & Programări unificat. Verificarea vizuală rămâne manuală; raportul complet și limitele sunt în docs/V1-PLAN.md.

## Pornire locală

Toolchain-ul V1 necesită Node.js 24 și npm (scripturile seed/test folosesc TypeScript nativ Node).

```sh
npm install
npm run db:setup
npm run dev
```

Deschide http://localhost:3000. În PowerShell, dacă execuția scripturilor este restricționată, folosește `npm.cmd` în loc de `npm`.

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

`npm start` rulează buildul de producție după `npm run build`.

## Structură

- `src/app`: pagina principală, `/afaceri/[id]`, `/business`, `/admin`, layout și stiluri responsive.
- `src/components`: logo furnizat ca imagini PNG, shell, explorare, selector de localitate, catalog de servicii, calendar și dashboarduri conectate la SQLite.
- `src/server/public-catalog-repository.ts`, `catalog-page.ts`: citire SQLite și mapare la DTO-uri pentru catalog, fără fallback mock.
- `src/server/local-sessions.ts`, `session.ts`: sesiuni locale cu token opac, roluri citite server-side, expirare și blocare în production.
- `src/lib/data.ts`: fixtures istorice, folosite numai de testele vechi; nu sunt importate de paginile publice sau dashboarduri.
- `src/lib/locations.ts`, `location-store.ts`, `search.ts`: catalog inițial de 42 de localități reale, selecție validată/persistentă și filtre compuse cu localitatea.

Căutarea și filtrele sunt validate server-side și păstrate în URL. Localitatea este păstrată în URL, cookie și localStorage. Selectorul citește localitățile din SQLite (seed inițial de 42, nu nomenclatorul complet SIRUTA). Tema este păstrată în `ticfix-theme` și aplicată înainte de afișare.

Orele sunt calculate pe server din program, pauze, blocări, durată, buffer și capacitate. `/rezervare` salvează confirmări reale în baza locală, pentru identitatea de test selectată. Identitățile locale nu sunt autentificare securizată și nu funcționează în production. Nu există Supabase, parole sau chei API.

Acces development: `/cont` pentru cele trei identități, apoi `/client`, `/business` sau `/admin`. Dashboardurile sunt protejate și citesc datele locale permise, fără statistici fictive. Favoritele se salvează în DB. Afacerile seed au prefix TEST LOCAL; dacă nu există fotografii sau recenzii, acest lucru este afișat explicit. Paginile legale sunt nefinalizate.

Stilizarea homepage-ului în Dark Mode se află în `src/app/dark-home.css`. Paleta comună tuturor paginilor, logo-ul complet și hero-ul cu fade sunt definite în `src/app/theme.css`. Tema se salvează în `localStorage` sub cheia `ticfix-theme`; la prima vizită, fără o preferință salvată, aplicația pornește în Dark Mode.

Testele se rulează pe Node.js 24 cu `npm run test` (46 de teste; migrații, SQLite, sesiuni, acces, căutare, DST, rezervări concurente între procese, calendar, moderare, recenzii și teme).

Planul curent V1: [docs/V1-PLAN.md](docs/V1-PLAN.md). Auditul etapei frontend anterioare: [docs/AUDIT-TEHNIC.md](docs/AUDIT-TEHNIC.md). Propunerea pentru integrarea Supabase ulterioară: [docs/SUPABASE-ARHITECTURA.md](docs/SUPABASE-ARHITECTURA.md). Nu există integrare Supabase implementată.

Roșul comun interfeței este `#F80101`, extras din zona roșie aprinsă, opacă, a simbolului PNG. `--brand` din `src/app/theme.css` este sursa unică; fundalurile și umbrele colorate folosesc amestecuri/transparențe ale aceleiași culori. Iconițele roșii au un halo discret de 2–3 px.

Hero-ul actual (`public/ticfix-hero.png`) este o panoramă ilustrativă generată cu ImageGen, inspirată de Reșița și Banat; nu este o fotografie documentară. Prompt: „Panoramă la apus cu culori vii, oraș din Banat, biserică și pod roșu în jumătatea dreaptă, fără text sau interfață.” Rezoluția sursei este 1672 × 941, nu 4K nativ. Next Image livrează dimensiuni responsive; textul și iconițele rămân native/vectoriale, iar layoutul include o adaptare pentru ecrane late de 2000–3840 px. Fotografiile afacerilor sunt solicitate la rezoluții mai mari, fără a garanta detalii absente din sursa originală.

Logo-ul actual folosește exclusiv wordmark-urile furnizate de utilizator: `public/ticfix-wordmark-light.png` (negru-roșu) și `public/ticfix-wordmark-dark.png` (alb-roșu). Fișierele originale sunt copiate fără redesenare; CSS încadrează literele, elimină spațiul gol din afișare și adaptează fundalul prin blending. Componenta comună `Logo` schimbă varianta odată cu tema, în header și footer pe toate rutele. Simbolul 3D și vechea compoziție nu mai sunt afișate. Fișierele vechi rămân doar ca surse istorice neutilizate.

Fotografia anterioară păstrată în `public/resita-panorama.jpg`: Eugen D., [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Resita_Sud_(centru),_in_departare_Resita_Nord,_1_nov_2008.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).



