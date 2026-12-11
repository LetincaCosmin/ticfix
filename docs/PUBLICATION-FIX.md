# Corecția publicării automate — 4 decembrie 2026

## Cauza confirmată

Afacerea reală **Let Digital** era `DRAFT`, `published=false`. Descrierea avea lungime zero. Regula serverului impunea minimum 10 caractere pentru descriere, deși formularul și validarea salvării permiteau descrierea goală. Prin urmare, salvarea reușea, dar configurarea nu putea produce publicarea.

Celelalte condiții erau îndeplinite: categoria Coafor și hairstyling activă, locație activă în Reșița (`resita-cs`), serviciul Tuns activ la 50 lei și 45 minute, program de lucru deschis configurat și email confirmat în Supabase Auth. Afacerea nu era suspendată, ascunsă sau marcată ca date de test. Datele fiscale nu reprezentau cauza. Homepage-ul interoga direct baza de date; nu s-a identificat un cache server persistent care să fie cauza inițială.

## Corecție

- Regulă unică în `src/lib/publication.ts`, folosită de publicare și verificarea locațiilor publice. Descrierea este opțională, în acord cu formularul existent; numele, adresa publică, categoria activă, locația, serviciul, prețul/durata, programul și emailul confirmat sunt verificate.
- `refreshPublication` funcționează și pentru afaceri existente; modelul comercial istoric nu mai blochează reevaluarea publicării. Suspendarea, respingerea administrativă și ascunderea explicită sunt păstrate. Nu sunt resetate gratuități și nu sunt schimbate tarife sau profiluri fiscale.
- O categorie activă selectată este suficientă. Dacă vechea categorie principală este inactivă, poate fi folosită numai o categorie activă deja selectată, fără clasificări inventate. Categoriile suplimentare inactive nu blochează singure publicarea.
- Migrarea aditivă `20261204103500_publication_confirmation` adaugă `User.emailConfirmedAt`, completat numai din confirmarea reală Supabase Auth și sincronizat după verificarea identității pe server. Câmpul nu poate fi completat prin formularul de profil. Catalogul exclude proprietarii fără confirmare cunoscută.
- Catalogul păstrează filtrarea corectă după localitate și serviciu și exclude locațiile incomplete. Pentru afacerea reală, localitatea și categoria erau deja corecte; nu au fost reasociate.
- Salvările workspace/calendar invalidează explicit homepage-ul, căutarea, categoriile și profilurile publice prin `revalidatePath`. Nu s-a schimbat designul; singura precizare în formular este „Descriere (opțional)”.

## Afacerea existentă

„Let Digital” a fost reevaluată cu aceeași funcție de publicare și a trecut în `APPROVED`, `published=true`, cu audit. Nu s-au introdus descrieri, servicii sau alte date fictive. `APPROVED` este numele intern existent pentru starea publicată, fără aprobare manuală standard.

Scriptul `scripts/reconcile-publication.mjs --business=ID` verifică implicit fără modificări. `--apply` reevaluează tranzacțional un singur ID și refuză publicarea dacă regula nu este îndeplinită. Nu este un script de publicare forțată sau de publicare în masă.

Backupuri înaintea intervenției: `.backups/2026-12-04T09-33-52-713Z` și snapshotul public PostgreSQL `.backups/postgres-2026-12-04T09-34-02-150Z`. Nicio resetare sau ștergere de date.

## Verificări

99 teste: **98 reușite, unul omis** pentru PostgreSQL local separat. Regresiile acoperă descrierea goală permisă, afacerea deja creată, lipsa datelor fiscale, emailul neconfirmat, configurația incompletă, suspendarea/ascunderea/respingerea și categoria suplimentară inactivă. Testele izolate au fost ajustate să includă proprietari confirmați și program de lucru în scenariile de rotație a catalogului.

TypeScript, ESLint și validarea Prisma sunt verificate. Buildul final și verificarea HTTP confirmă rezultatul pe aplicația pornită. Nu s-au creat înregistrări demonstrative în Supabase.

Verificarea finală a găsit cardul real „Let Digital” pe `/`, `/?city=resita-cs`, căutarea în Reșița și filtrarea după Coafor și hairstyling, inclusiv cu dată selectată. Nu apare în filtrul pentru Timișoara, conform localității reale. Profilul public răspunde 200, iar disponibilitatea pentru 5 decembrie a returnat 34 de intervale reale, fără crearea vreunei rezervări. Migrarea și checksumurile au trecut verificarea finală, iar serverul a rămas pornit pe portul 3000.
