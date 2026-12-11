# TicFix — audit și pregătire pentru integrarea reală

Data auditului: 19 noiembrie 2026. Aplicația este în continuare un frontend cu un catalog mock, nu un serviciu de programări în producție. Nu s-au creat tabele, conturi externe, chei sau conexiuni Supabase.

## 1. Componente și fluxul datelor

| Fișier | Responsabilitate și stare |
| --- | --- |
| `src/app/layout.tsx` | Layout comun, metadate naționale, inițializarea temei, stiluri globale. |
| `src/app/page.tsx` | Server Component; citește catalogul prin repository și transmite date serializabile către homepage. |
| `src/components/shell.tsx` | Header, navigație desktop/mobil, footer, schimbare temă și dialoguri neconectate pentru cont/favorite/programări. Selectorul din header a fost eliminat. |
| `src/components/logo.tsx` | Simbol și litere 3D din imaginile existente, cu spațiere independentă. Neschimbat în această etapă. |
| `src/components/discover.tsx` | Hero național, categorii, căutare, filtre, carduri, selecția localității și panou rapid indisponibil. |
| `src/components/location-selector.tsx` | Singurul selector de localitate al homepage-ului, în bara principală; accesibil și pe mobil. |
| `src/components/booking.tsx` | Catalog de servicii și stare de disponibilitate neconectată. Nicio oră și nicio confirmare fictivă. |
| `src/lib/catalog.ts` | Tipuri de prezentare, sursa catalogului și rezultatul explicit de indisponibilitate. |
| `src/lib/catalog-repository.ts` | Repository exclusiv server (`server-only`), cu adaptor mock explicit și numai operații de citire. Nu are operații de rezervare. |
| `src/lib/data.ts` | Cele șase afaceri mock existente, serviciile, prețurile, adresele, recenziile și fotografiile illustrative; reutilizat de dashboardurile nemodificate. |
| `src/lib/locations.ts` | Catalog inițial cu 42 de localități reale și valoarea implicită centralizată. ID-urile sunt interne, nu coduri SIRUTA. |
| `src/lib/location-store.ts` | Selecție validată față de catalog, stocată în `localStorage`, sincronizare între taburi, fallback în memorie dacă stocarea este blocată. |
| `src/lib/search.ts` | Filtrare pură, testabilă, separată de componente. |
| `src/lib/theme.ts` | Stocare/sincronizare Light/Dark, inițializare înainte de afișare. |

Datele mock nu mai sunt importate direct în componentele homepage/afacere. Sunt furnizate de adaptorul de citire. Contractul nu reprezintă o integrare Supabase implementată și nu validează încă răspunsuri externe; validarea runtime trebuie adăugată odată cu acel adaptor.

## 2. Căutarea și localitățile

Înainte, căutarea filtra în browser întregul array de afaceri după nume, categorie și servicii. Ignora diacriticele, avea filtre de preț de pornire/evaluare și sortare după preț/evaluare. Cele trei selectoare afișau exclusiv localitatea implicită și nu schimbau rezultatele.

Acum `filterBusinesses` impune întâi egalitatea ID-ului localității, apoi aplică textul, categoria, termenul categoriei compacte, prețul și evaluarea. Nu modifică array-ul primit. „Vezi toate” resetează filtrele și extinde lista fără să schimbe localitatea.

Localitatea este salvată sub cheia `ticfix-location`. `DEFAULT_LOCATION_ID` este declarat doar în configurația centrală; componentele nu conțin numele localității implicite. La SSR se afișează valoarea implicită, iar după hidratare se restaurează preferința locală. Nu se cere geolocație și nu se transmite localitatea unui serviciu extern. Un ID necunoscut din stocare revine la valoarea implicită.

Catalogul geografic actual este doar o listă inițială de 42 de localități reale. Pentru acoperire națională completă trebuie importat un nomenclator oficial, versionat, cu coduri SIRUTA, județ, localitate, tip și statut activ; apoi trebuie oferită căutare paginată pentru localități, inclusiv cele cu nume identice. Localitățile nu sunt afaceri fictive noi. Datele mock existente sunt toate în localitatea implicită; alte selecții returnează gol.

## 3. Inventarul comportamentului demonstrativ

| Funcție | Sursa/starea reală | Măsura luată |
| --- | --- | --- |
| Afaceri, servicii, tarife, evaluări, număr de recenzii, badge-uri | `src/lib/data.ts`, complet fictive | Păstrate pentru continuitatea designului; avertizare lângă catalog și pe paginile afacerilor. Nu sunt prezentate ca oferte validate. |
| Ore disponibile | Anterior opt ore fixe și zile generate local | Eliminate din date și UI; nu există rezultat de disponibilitate pozitiv. |
| Previzualizare programare | Anterior state local `review` și rezumat, fără rezervare reală | Eliminată. Butonul de rezervare este dezactivat, fără handler de confirmare. |
| Panou rapid | Anterior naviga către o pagină cu o dată în URL | Nu mai trimite data și nu mai navighează spre ore fictive; inputurile de rezervare și butonul sunt dezactivate. |
| Carduri | Anterior „Programează-te” trimitea la pagina mock | „Vezi serviciile” deschide catalogul afacerii, fără promisiune de rezervare. |
| Favorite | State React al cardului | Doar marcaj temporar; nu există cont, sincronizare sau colecție persistentă. |
| Cont, programările clientului, lista de favorite | Dialoguri informative | Rămân neconectate, cu mesaj corect despre indisponibilitatea rezervărilor. |
| Dashboard Business | Statistici și trei programări demonstrative | Nemodificat, public, fără autentificare sau scrieri. |
| Dashboard Admin | Tabel cu șase afaceri și indicatori mock | Nemodificat, public, fără privilegii reale sau date private. |
| Fotografiile afacerilor | Unsplash, illustrative | Neschimbate. Panorama generată și logo-ul sunt neschimbate. |

`getAvailability()` returnează numai `{ status: 'unavailable', reason: 'backend-not-connected', slots: [] }`. Nici sursa catalogului, nici parametrii din URL nu pot activa o rezervare. Dezactivarea UI nu este un mecanism de securitate pentru viitor: când va exista backendul, acesta trebuie să autorizeze și să valideze fiecare comandă independent.

## 4. Tema și designul

Tema este salvată sub `ticfix-theme`; preferința validă este restaurată prin script înainte de afișare. În lipsa ei se folosește Dark Mode. Controllerul publică actualizări către React și ascultă schimbările din alte taburi. O eroare de stocare nu blochează comutarea în sesiunea curentă.

Paleta `#F80101`, logo-ul, panorama, proporția hero de 50svh, cardurile și gridul sunt păstrate. Modificările de stil sunt limitate la descriere/slogan, mesajul de stare și accesibilitatea selectorului pe mobil. „Crimson” din cerință folosește roșul de brand deja aprobat, fără introducerea unei nuanțe noi.

## 5. Rute existente

| Rută | Public și stare |
| --- | --- |
| `/` | Homepage și catalog cu filtre. |
| `/afaceri/[id]` | Pagina afacerii și servicii; mock, rezervări indisponibile. ID necunoscut: 404. |
| `/business` | Prototip vizual public al spațiului pentru afaceri. |
| `/admin` | Prototip vizual public al administrării. |
| Pagini inexistente | Componenta 404. |

Nu există rute reale de login, callback Auth, profil client sau endpointuri de scriere/programare. Rolurile client/business/admin nu sunt implementate. Faptul că există `/admin` nu acordă acces la vreo administrare reală.

## 6. Pachete și configurări

Versiuni observate în instalare:

| Pachet direct | Versiune |
| --- | --- |
| Next.js | 16.4.6 |
| React / React DOM | 19.3.1 |
| Lucide React | 0.468.0 |
| Tailwind CSS / plugin PostCSS | 4.3.5 |
| TypeScript | 5.9.3 |
| ESLint / eslint-config-next | 9.39.5 / 16.4.6 |
| @types/node | 24.19.2 |
| @types/react / @types/react-dom | 19.3.0 / 19.3.0 |

`npm ls` a raportat și două instalări auxiliare extraneous, `@emnapi/runtime` și `@img/sharp-wasm32`. Nu au fost adăugate sau modificate în această etapă.

Nu există SDK Supabase, client SSR Supabase, proiect/configurație Supabase, migrații, variabile de mediu Supabase sau chei API în implementarea inspectată. Configurația Next existentă privește optimizarea imaginilor. Nu s-au adăugat dependențe.

## 7. Validare și limite

Teste automate: căutare fără diacritice, filtre compuse, sortare fără mutații, izolare între localități, persistență/restaurare, ID invalid, stocare blocată, sincronizare între taburi, lipsa intervalelor disponibile și controllerul temei. Comenzi: `node --experimental-strip-types --test tests/catalog.test.mjs tests/theme.test.mjs`, `npm run lint`, `npm run typecheck`, `npm run build`.

Verificările automate nu probează un flux Supabase real: nu există bază de date, autentificare sau tranzacții de testat. Verificarea vizuală automată desktop/mobil este limitată de lipsa accesului la browser în sesiune; nu este declarată efectuată.

Rezultate în această etapă: lint, TypeScript și build reușite; 12 teste automate trecute. Verificările HTTP au confirmat homepage-ul, pagina afacerii, aceeași pagină cu vechiul parametru `date`, Business și Admin (200), plus un ID inexistent (404). S-a verificat că headerul nu mai include selector și că pagina afacerii nu expune ore fictive sau previzualizare, iar butonul de programare este dezactivat.

Arhitectura propusă pentru etapa următoare: [SUPABASE-ARHITECTURA.md](SUPABASE-ARHITECTURA.md).
