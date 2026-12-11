# TicFix — corecții UI/UX, 4 decembrie 2026

## Modificări

- „Afacerea mea” este o singură pagină: panouri extensibile în coloana de 60% și logo/galerie în coloana de 40%. Pe mobil, secțiunile sunt verticale. Rutele vechi rămân compatibile și deschid secțiunea relevantă în aceeași pagină.
- Profilul are un singur dropdown „Categorii”, cu selecție multiplă, checkboxuri și etichete eliminabile. Opțiunile provin din catalogul existent; nu s-au adăugat categorii sau liste paralele.
- Adresa publică este generată din nume la creare, fără diacritice, și poate fi editată. Disponibilitatea este verificată prin endpoint autentificat; salvarea validează din nou unicitatea, protejată și de indexul unic PostgreSQL. Adresa existentă nu se schimbă automat la editarea numelui.
- Galeria are maximum **10 fotografii în total per afacere**. Logo-ul este separat. Prima fotografie devine imagine principală; ulterior se poate alege alta. Fotografii reordonabile cu butoane SVG, ștergere și contor. Ștergerea fotografiei principale selectează următoarea fotografie existentă. Imaginile sunt validate și optimizate prin infrastructura Sharp/Storage existentă.
- Limita este verificată sub blocarea afacerii, inclusiv pentru încărcări simultane între locații și prin vechiul flux COVER. Înlocuirea unei fotografii rămâne posibilă la limită. Galeriile vechi peste limită sunt păstrate, iar încărcările suplimentare sunt respinse.
- Imaginea principală este folosită de cardurile publice, rezultate și coperta profilului. Nu mai există formular separat pentru încărcarea copertei. Fotografiile păstrează asocierea istorică la locație în baza de date, dar administrarea și limita sunt globale.
- Calendarul furnizorului ocupă aproximativ 55%, agenda 45%. A fost reparată includerea accidentală a agendei în containerul calendarului, care lăsa coloana dreaptă goală. Luna/anul și săgețile SVG sunt deasupra calendarului, zilele sunt centrate și celulele mărite. Astăzi, filtrele, vizualizările și acțiunile existente rămân.
- Componenta `Shell` furnizează același navbar public pe toate paginile. Headerul separat al dashboardurilor a fost eliminat. Butonul global „Programare nouă” apare înaintea notificărilor numai pentru rolul furnizor; administratorul are prioritate dacă un cont are și alte roluri. Butonul folosește drawerul existent, inclusiv pe paginile publice; pe calendar preia data, locația și serviciul selectate. Formularul fără servicii configurate îndrumă către Afacerea mea.
- Butonul de restrângere este în sidebar, discret, cu SVG, fără chenar. Cele șase secțiuni și preferința locală sunt păstrate. Tooltipurile sunt afișate numai în starea restrânsă. Butoanele principale duplicate și panoul de onboarding permanent din Panoul de control au fost eliminate; beneficiul gratuit și informațiile financiare sunt păstrate.
- Corectate „Lun?”, săgețile „?” și etichetele de navigare. Auditul AST al textelor din surse nu a mai identificat caractere românești corupte în interfață; potrivirile rămase erau separatori `?` valizi în URL-uri. Informările juridice, erorile și limitările reale ale integrărilor sunt păstrate.

## Date, migrare și fișiere

Migrarea aplicată: **20261204093000_gallery_order**. Adaugă `BusinessPhoto.sortOrder` și păstrează copertele separate existente ca fotografii în galerie dacă URL-ul nu exista deja acolo. Nu șterge imagini sau date și nu reduce automat galeriile peste 10. Copertele existente sunt păstrate; o afacere fără imagine principală primește prima fotografie existentă.

Backupuri înaintea actualizării:

- `.backups/2026-12-04T08-59-04-264Z` — surse și backup local verificat.
- `.backups/postgres-2026-12-04T08-59-58-184Z` — snapshot consistent al tabelelor publice, fără export Auth/Storage complet.

Fișiere principale: `business-workspace.tsx`, `business-profile-form.tsx`, `business-gallery.tsx`, `category-selector.tsx`, `shell.tsx`, `dashboard-frame.tsx`, `dashboard-nav.tsx`, `provider-calendar.tsx`, `manual-booking-drawer.tsx`, `ux-corrections.css`; server: `gallery-service.ts`, `media-service.ts`, `business-service.ts`, `management-service.ts`, `public-catalog-repository.ts`. Endpoint nou: `/api/business/slug`. `/api/auth/session` furnizează suplimentar rolul de navigare și locațiile necesare formularului manual, numai utilizatorului autentificat, fără cache public.

Nu s-au adăugat dependențe sau variabile de mediu. Migrarea este deja aplicată; nu este necesară configurare externă nouă pentru această etapă.

## Verificări

- 94 teste: **93 reușite, unul omis**, cel pentru PostgreSQL local separat. Noile scenarii verifică limita globală, concurența, compatibilitatea fluxului COVER, galeriile peste limită, alegerea/înlocuirea/ștergerea imaginii principale, propagarea în carduri, ordinea și autorizarea, precum și slugurile.
- TypeScript, ESLint, validarea Prisma și production build au trecut.
- Comparate cu backupul: motorul rezervărilor, disponibilitatea, autentificarea serverului, regulile financiare și gratuitățile sunt neschimbate octet cu octet. La fel cele trei fișiere ale calendarului public aprobat, logo-urile și panorama.
- Controlul browserului este indisponibil. Nu se pretinde verificare vizuală interactivă completă pentru desktop/mobil și Light/Dark sau autentificare end-to-end cu conturi reale. Aceste verificări rămân manuale; testele automate și HTTP nu le înlocuiesc.

Regulile comerciale și starea integrărilor externe rămân cele documentate anterior; această etapă nu activează emailuri externe, emitere fiscală sau alte servicii neconfigurate.

Verificări finale HTTP: paginile publice răspund 200 și homepage-ul are un singur header. Dashboardurile fără sesiune redirecționează la autentificare; verificarea slugului și operațiunile workspace/media neautentificate răspund 401. Sesiunea anonimă este `user: null`. Migrarea aplicată are checksum verificat și RLS a rămas activ pe 34/34 tabele publice, fără granturi directe anon/authenticated. Scanarea a 23 de fișiere ale buildului client nu a găsit valorile secretelor serverului. Serverul final răspunde 200 și la `http://192.168.178.22:3000`.
