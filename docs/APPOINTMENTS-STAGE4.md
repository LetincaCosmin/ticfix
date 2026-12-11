# Etapa 4 — Calendar și programări

## Audit și modificări

- Calendarul furnizorului avea o coloană lunară îngustă, iar celelalte vizualizări nu aveau aceeași structură cu agenda. Acum toate folosesc aproximativ 2/3 calendar și 1/3 agendă pe desktop; pe tabletă și mobil agenda este dedesubt.
- Formularul manual pornea fără serviciu selectat și ținea data dezactivată până la selectarea acestuia. Ora era un dropdown dependent de acest flux. Acum locația unică și primul serviciu activ sunt preselectate, iar data folosește componenta MonthlyCalendar existentă, fără schimbarea aspectului calendarului din homepage. Disponibilitatea vine din API, cu stări explicite de încărcare și eroare.
- Orele sunt butoane grupate dimineața / după-amiaza / seara. La schimbarea serviciului, locației sau datei nu pot fi trimise intervale dintr-un răspuns vechi. Orele repetate la schimbarea orei de iarnă păstrează offsetul pentru diferențiere.
- Formularul manual se închide la succes, afișează confirmarea și reîmprospătează datele serverului prin router.refresh, fără reload complet. Erorile păstrează datele clientului, iar reîncercarea aceluiași payload păstrează cheia de idempotență.
- Acțiunea manuală este în antetul paginii Programări. A fost eliminată legătura rămasă în Shell și magazinul global redundant manual-booking-context. Navbarul nu conține această acțiune nici în dashboard.
- Calendarul arată ziua curentă, selecția, numărul rezervărilor, zilele închise și blocările. Vizualizările zi/săptămână păstrează programul, pauzele, blocările și rezervările. Intervalele disponibile pot deschide drawerul cu data și ora preselectate.
- Agenda este ordonată cronologic, include început/sfârșit, client, serviciu, preț, sursă și status. Detaliile, anularea, reprogramarea și neprezentarea sunt într-un dialog. Orele reprogramării nu mai folosesc dropdown. Răspunsurile întârziate nu pot înlocui orele unei date mai noi.
- Fluxul public are trei pași: serviciu, dată/oră, confirmare. Serviciul ales pe profil este păstrat; data și ora din URL sunt reverificate. Explorarea este anonimă, autentificarea apare la confirmare și returnTo păstrează locația, serviciul, data și instantul UTC.
- Confirmarea include datele rezervării, profilul afacerii, programările clientului și export ICS cu durată reală, escapare și pliere UTF-8.
- Blocările notifică intern membrii și clienții rezervărilor afectate, fără anulări automate. Exista anterior numai lista conflictelor returnată furnizorului.
- Nu exista un mecanism de reminder de două ore. A fost adăugată notificarea internă idempotentă pentru rezervări confirmate în următoarele două ore, inclusiv după reprogramare. Este verificată la consultarea notificărilor; endpointul periodic este descris mai jos.
- Ramurile inaccesibile pentru program/blocări din DashboardView au fost eliminate; configurarea rămâne în Afacerea mea. Redirecturile vechi /business/programari și /business/calendar sunt păstrate, cu parametrii de căutare.

## Reguli păstrate

Motorul BookingService și calculateSlots rămâne sursa disponibilității: program, pauze, durată, buffer, capacitate, rezervări, blocări și acces financiar. Confirmarea și reprogramarea verifică din nou slotul în tranzacția care blochează locația. Rezervarea beneficiului gratuit blochează și rândul afacerii, inclusiv pentru locații diferite.

Au fost păstrate confirmarea automată, regula clientului de minimum 24 de ore, prețul și durata salvate în rezervare, o singură taxare la reprogramare, cele zece gratuități și toate regulile comerciale existente. Nu au fost adăugate aprobări manuale, plăți sau calendare pentru angajați. Nu au fost introduse pachete sau migrări de schemă.

## Verificări

- TypeScript, ESLint și build: trecute.
- Suită: 129 teste, 128 trecute, zero eșuate, unul omis. Include concurență SQLite cu conexiuni și procese independente, capacitate 1/2/3, idempotență, programări manuale și online, reprogramare, limita exactă de 24 ore, DST, pauze, blocări, notificări, finalizare, beneficii concurente și facturare. Testele folosesc baze temporare izolate.
- Teste noi: notificarea conflictelor de concediu fără anulare; reminder înainte de/prin pragul de două ore, fără duplicare și după reprogramare; exportul ICS.
- Browser: desktop, viewport 1366×768, tabletă la lățime 768 și mobil la lățime 375; Light/Dark. Verificate agenda la alegerea zilei, detaliile rezervării existente, zi/săptămână/lună, drawerul manual, datele și orele reale și preselectarea la apăsarea unui interval liber. Verificate profil public → rezervare, selectare anonimă → confirmare → login cu returnTo complet și revenirea prin /cont cu sesiunea existentă, direct în pasul 3.
- Sumarul mobil a fost corectat după verificarea vizuală pentru a sta deasupra navigației de jos. Calendarul zilnic nu necesită scroll orizontal; săptămâna folosește scroll în interiorul calendarului.
- Auditul real `scripts/audit-appointments-stage4.mjs`: disponibilitatea API coincide cu motorul, confirmarea anonimă răspunde 401, cronul neconfigurat 503, iar numărul utilizatorilor, afacerilor, rezervărilor și înregistrărilor financiare rămâne identic. Afacere verificată: Let Digital, cu 34 sloturi reale în ziua verificată.

## Limite și configurare operațională

- Testul PostgreSQL cu conexiuni independente este omis: necesită TICFIX_PG_TEST_URL către o bază locală de test. Nu au fost executate teste destructive sau rezervări fictive în Supabase.
- Salvarea și confirmarea efective, modificările și efectele financiare au fost executate în bazele izolate. În browserul conectat la afacerea reală s-au testat selecțiile și navigarea, fără salvări de probă. Nu a fost efectuată o nouă autentificare cu parolă: au fost verificate redirecționarea anonimă și revenirea cu sesiunea existentă.
- Pentru reminder/finalizare când nimeni nu consultă aplicația, trebuie apelat periodic `POST /api/bookings/cron`, recomandat la fiecare minut, cu Bearer BILLING_CRON_SECRET existent și actorul ADMIN al automatizărilor configurat. Secretul absent produce 503; nu a fost introdusă nicio cheie și nu a fost configurat un scheduler extern. Notificările sunt interne; nu se simulează email/SMS/push.
- Modelul existent nu configurează servicii suplimentare/adăugiri la un serviciu. Nu au fost inventate opțiuni sau un coș; rezervarea rămâne pentru serviciul real selectat.
- În homepage-ul găsit, coperta conține căutarea, nu un buton separat Programări. Accesul Programări din navigația existentă a fost testat către calendar și a rămas neschimbat. Butonul Programează-te din coperta profilului public a rămas intact.
- Nu s-a început etapa 5.
