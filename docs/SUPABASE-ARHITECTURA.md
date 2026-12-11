# TicFix — propunere pentru integrarea Supabase

Acesta este un plan, nu o integrare implementată. Niciun tabel, proiect extern, client Supabase, endpoint de scriere sau secret nu este creat acum. Contractele actuale de citire sunt punctul de plecare; programările rămân indisponibile.

## 1. Separarea responsabilităților

Fluxul propus este: componente de prezentare → Server Components pentru citiri / comenzi server pentru mutații → repository și servicii de domeniu → Supabase/PostgreSQL. Interfața nu decide identitatea, rolurile, prețul final, durata sau existența unui interval liber.

Adaptorul actual `catalogRepository` citește explicit fixtures. În etapa următoare se înlocuiește cu un adaptor Supabase care întoarce DTO-uri publice validate. O eroare a bazei de date trebuie să producă eroare/indisponibilitate, niciodată revenire automată la mock. La lansare, fixtures și dashboardurile demonstrative nu trebuie să rămână surse pentru rutele publice reale.

Contractele de căutare vor primi ID de localitate, categorie, query, sortare și cursor. Filtrarea și paginarea se mută pe server; browserul nu va descărca întregul catalog național. Cardurile pot păstra același design. Modelul actual cu rating formatat și ID Unsplash este de prezentare: adaptorul va mapa valori numerice și URL-uri media validate, fără a expune rânduri brute din baza de date.

## 2. Model de date propus

| Entitate | Scop și constrângeri de proiectat |
| --- | --- |
| Localități | Import oficial cu cod SIRUTA unic, județ și relații administrative; migrarea ID-urilor temporare. |
| Afaceri / sedii | Proprietar, stare de publicare/verificare, adresă, localitate, fus orar; un sediu are o localitate. |
| Membri ai afacerii | Perechi unice business/user și rol; membership gestionat prin operații autorizate. |
| Categorii / servicii | Denumiri, durată, buffer înainte/după, tarif în bani întregi și monedă RON, stare activă. |
| Resurse / personal | Calendar pentru fiecare persoană/post de lucru rezervabil; relație cu sediul. |
| Servicii pe resurse | Ce resurse pot presta fiecare serviciu; nu orice resursă a afacerii. |
| Program / excepții | Ore de lucru locale, pauze, concedii, închideri și blocaje. |
| Programări | Client, sediu, serviciu, resursă, interval UTC, stare și copii istorice ale tarifului/duratei. |
| Ocupări calendar | Un registru comun al programărilor active și blocajelor; constrângere de nesuprapunere pe resursă. |
| Chei de idempotență | Unicitate per client și comandă; aceeași cheie cu alt payload este respinsă. |
| Evenimente / outbox | Istoric al tranzițiilor și notificări expediate numai după commit. |

Cheile străine și unicitatea vor împiedica asocierea unui serviciu sau a unei resurse din altă afacere. Capacitatea >1 se modelează prin resurse individuale în prima versiune; o simplă verificare de număr în browser nu este suficientă. Planul trebuie adaptat explicit înainte de servicii de grup sau rezervări cu mai multe resurse simultan.

## 3. Identitate, acces și secrete

Se vor folosi clienți Supabase separați pentru browser și server, conform fluxului SSR oficial; verificarea identității se face pe server cu token validat, nu prin încredere în obiectul de sesiune venit de la client. Rutele și comenzile protejate verifică fiecare identitatea. Răspunsurile private sau cele care modifică sesiunea nu se cachează public. [Documentația Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs).

Cheia publicabilă poate fi folosită în client numai împreună cu politici și privilegii corecte. Cheile privilegiate/secret și legacy service-role nu ajung în bundle, localStorage, loguri, fișiere publice sau variabile `NEXT_PUBLIC_*`; nu sunt necesare pentru operațiile obișnuite ale utilizatorului. Configurarea lor se va face numai în etapa de integrare. [Chei Supabase](https://supabase.com/docs/guides/getting-started/api-keys).

Se propune RLS pe toate tabelele expuse: vizitatorul vede doar catalog publicat; clientul vede propriile programări; membrul vede doar datele afacerilor pentru care are drepturi. Administratorul platformei este atribuit printr-un mecanism de încredere, nu prin metadata editabilă de utilizator. Politicile de scriere trebuie să controleze și rândul rezultat, nu doar pe cel existent. Accesul public la catalog nu include datele de contact private ale clienților. [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).

RLS decide accesul la rânduri; separat se restrâng coloanele și funcțiile care pot fi modificate. Un client nu trebuie să își poată schimba proprietarul programării, tariful, resursa sau starea printr-un update arbitrar. Câmpurile sensibile vor fi expuse prin DTO-uri dedicate și mutate numai prin operații autorizate. [Securitatea la nivel de coloană](https://supabase.com/docs/guides/database/postgres/column-level-security).

Propunere TicFix: se interzic scrierile directe din Data API în programări și ocupări; rezervarea, reprogramarea și anularea trec prin comenzile tranzacționale aprobate. Se preferă funcții cu privilegii de apelant când permit modelul. Orice funcție care necesită privilegii de definitor va avea identitate/permisiuni verificate explicit, `search_path` controlat, nume de obiecte calificate și permisiuni de execuție minime. Nu se va presupune că RLS compensează o funcție privilegiată expusă greșit.

## 4. Validarea cererilor și a datelor

Propunere TicFix: validare runtime pe server pentru lungimi, identificatori, localitate existentă, categorie permisă, cursor/limită, dată și orizont de rezervare. Query-urile sunt parametrizate, cu sortare allowlist. Clientul trimite serviciul, resursa și începutul solicitat; serverul citește durata, bufferul, prețul și eligibilitatea din datele autorizate. Tipurile TypeScript singure nu validează input extern.

La scriere se revalidează: business/sediu public și activ, serviciu activ și aferent, resursă eligibilă, calendar în vigoare, client autorizat, limită de rezervare și lipsa unui conflict. Modificarea programului și blocajele folosesc aceeași disciplină de locking ca rezervările. Cererile vor avea limitare de frecvență, protecție pentru originea comenzilor bazate pe cookie, erori fără date private și jurnalizare cu redactarea datelor personale.

## 5. Prevenirea suprapunerilor

PostgreSQL oferă intervale `tstzrange` și constrângeri de excludere GiST pentru intervale care nu se pot suprapune. O constrângere de unicitate pe ora de început nu împiedică rezervări cu începuturi diferite și durate suprapuse. `btree_gist` permite combinarea identității resursei cu operatorul de suprapunere. [Intervale și constrângeri PostgreSQL](https://www.postgresql.org/docs/current/rangetypes.html#RANGETYPES-CONSTRAINT).

Propunere TicFix: ocupările folosesc intervale `[start, end)`, incluzând bufferul, cu timp UTC și fus IANA `Europe/Bucharest` pentru afișare/program. Constrângerea va exclude suprapunerea intervalelor pentru aceeași resursă. Programările și blocajele vor participa la același registru. Sfârșitul unei ocupări poate coincide cu începutul următoarei, dacă bufferul permite.

O singură tranzacție de rezervare va:

1. Verifica identitatea, membership-ul unde este cazul și cheia de idempotență.
2. Bloca resursele/calendarul relevant într-o ordine deterministă și revalida programul curent.
3. Calcula intervalul și tariful din date autorizate, inclusiv buffer.
4. Inserta ocuparea și programarea împreună; conflictul GiST respinge atomic cererea concurentă.
5. Scrie evenimentul/outbox și returna confirmarea numai după commit.

Citirea disponibilității este informativă; nu garantează succesul unei scrieri ulterioare. La conflict se returnează un rezultat clar de indisponibilitate (de exemplu HTTP 409), se reîncarcă orele și nu se afișează succes. Reprogramarea schimbă atomic ocuparea, iar anularea o eliberează în aceeași tranzacție. Dacă vor exista hold-uri temporare, acestea au stare și proces de expirare tranzacțional; nu se bazează pe un cronometru din browser sau pe `now()` într-un predicat de index. Trimiterea e-mailului nu este criteriul confirmării.

## 6. Ordinea etapei următoare și criterii de activare

1. Proiect de dezvoltare, configurare SSR și acces; secrete exclusiv în mediul potrivit, cu configurare separată de producție.
2. Migrații revizuite, nomenclator oficial de localități, modelul resurselor și politici RLS/privilegii. Teste care încearcă acces între doi clienți și două afaceri.
3. Adaptor de catalog real, DTO-uri validate, căutare/paginare în DB și stări explicite de eroare/gol. Fără fallback mock.
4. Autentificare și autorizare reală pentru client/business/admin; prototipurile publice nu devin automat dashboarduri autorizate.
5. Calcul al disponibilității, tranzacția atomică, constrângerile și tranzițiile de stare.
6. Teste concurente: două cereri pentru același interval → maximum o confirmare; intervale parțial suprapuse, buffer, zile libere, fus orar/DST, reprogramare, anulare, repetarea aceleiași chei și schimbare de program în timpul rezervării.
7. Activarea butoanelor de rezervare numai după verificări end-to-end pe o bază reală și eliminarea datelor mock din fluxul public. Până atunci, starea rămâne indisponibilă.
