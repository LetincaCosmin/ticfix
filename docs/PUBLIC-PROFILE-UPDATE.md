# Profil public, carduri și beneficiu de bun venit

Implementare verificată la 4 decembrie 2026.

## Modificări

- Componenta comună `BusinessCard` deservește homepage-ul și căutarea. Fotografia, logo-ul, numele și „Vezi profilul” deschid slug-ul public. Programarea folosește ruta existentă `/rezervare`, păstrând locația, serviciul și data din căutare. Prețul minim și durata provin din același serviciu disponibil.
- Profilul existent `/afaceri/[id]` a fost reutilizat. Adresele cu ID redirecționează permanent către slug; adresele vechi care specifică un serviciu continuă spre rezervare. Profilul nu mai include calendarul în pagină.
- Galerie cu maximum 10 fotografii încărcate, mozaic adaptiv și dialog fullscreen cu contor, navigare și închidere prin Escape. Nicio fotografie suplimentară nu a fost introdusă.
- Profilul afișează servicii, recenzii reale, program, contacte publice, adresă, selecție de locație și starea acceptării programărilor. Harta încorporată este afișată doar când există coordonate reale salvate. În lipsa acestora rămân adresa și linkul de orientare.
- Distribuire nativă, copiere cu fallback pentru accesul HTTP local și opțiuni WhatsApp/Facebook. În „Afacerea mea” există copierea și deschiderea profilului public.
- Beneficiul furnizorului are card de maximum 550 px, 10 segmente și legendă, cu următoarea programare alături. Folosește contoarele și verificările fiscale/comerciale existente. Cardul financiar apare după consumarea definitivă a beneficiului și îndeplinirea condițiilor comerciale existente.
- Stiluri izolate pentru componentele afectate, desktop/mobil și Light/Dark. Navbarul, sidebarul, autentificarea, calendarul, motorul de disponibilitate, rotația catalogului și regulile financiare nu au fost modificate.

## Date, sincronizare și SEO

DTO-ul public include logo, slug, categorii și descrierile serviciilor; nu include profiluri fiscale sau contoare financiare private. Profilurile și sitemap-ul sunt dinamice. Încărcarea profilului este deduplicată doar în cadrul aceleiași cereri, fără cache persistent între cereri. Salvările existente continuă să invalideze paginile; testele galeriei verifică propagarea modificărilor în profil și carduri.

Titlul, descrierea, Open Graph și JSON-LD folosesc date reale. Ratingul agregat nu este emis pentru afaceri fără recenzii sau date de test. JSON-LD este serializat cu protecție împotriva închiderii elementului script. Sitemap-ul aplică aceleași reguli de vizibilitate și configurare ca profilurile publice.

**Configurare rămasă:** `TICFIX_APP_URL` nu are încă un domeniu public configurat. Canonical-ul, adresele absolute Open Graph și URL-urile sitemap-ului sunt emise numai după configurarea acestuia. În lipsa lui, sitemap-ul rămâne gol; nu se inventează un domeniu de producție. După setarea domeniului real, repornește serverul. Titlul, descrierea și celelalte date publice funcționează și local.

Surse de referință: [Google Local Business](https://developers.google.com/search/docs/appearance/structured-data/local-business), [reguli pentru recenzii](https://developers.google.com/search/docs/appearance/structured-data/review-snippet), [tipuri HealthAndBeautyBusiness](https://schema.org/HealthAndBeautyBusiness). Indexarea și afișarea rezultatelor îmbogățite depind de motorul de căutare; implementarea nu le garantează.

## Verificări

- TypeScript, ESLint, validarea Prisma și build de producție.
- Suita automată include verificarea stărilor beneficiului, URL-urilor cu context, ratingurilor, protecției JSON-LD, vizibilității sitemap-ului și absenței câmpurilor fiscale din DTO. Testele care schimbă date rulează exclusiv în baze SQLite izolate.
- Audit read-only Supabase și HTTP: `node --experimental-strip-types --import ./scripts/register-ts.mjs scripts/audit-public-profile.mjs --http`. A verificat profilul anonim „Let Digital”, fotografia și logo-ul existente, legăturile din homepage, redirecționarea ID → slug, serviciul preselectat și sitemap-ul.
- Verificare vizuală prin Computer Use în Chrome: desktop, profil la 390 × 844, Light/Dark, dialogul fotografiei, meniul de distribuire și mesajul de copiere reușită. Panoul furnizorului a afișat situația reală de la verificare: 9 disponibile, 1 rezervată, 0 consumate și următoarea programare existentă.
- Afacerea reală are o singură locație, o fotografie și nicio recenzie. Nu au fost create locații, fotografii, evaluări sau rezervări suplimentare pentru testarea celorlalte stări. Acestea sunt acoperite prin teste izolate unde există date adecvate; verificarea vizuală cu galerii multiple și mai multe locații reale rămâne de repetat când astfel de date există.
- Nu au fost trimise mesaje prin WhatsApp/Facebook și nu au fost efectuate rezervări sau modificări financiare reale pentru verificare.

## Pornire

Din proiect: `npm.cmd run dev -- --hostname 0.0.0.0` pentru dezvoltare. Pentru versiunea de producție locală: `npm.cmd run build`, apoi `npm.cmd run start -- --hostname 0.0.0.0`. Telefonul trebuie să fie în aceeași rețea Wi-Fi cu laptopul.
