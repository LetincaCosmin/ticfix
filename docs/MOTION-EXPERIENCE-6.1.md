# TicFix — Motion Experience 6.1

## Implementare

Stratul nou de mișcare păstrează layoutul Premium Bento, logo-ul, panorama, cele 12 imagini WebP și organizarea grilei. Singura dependență adăugată este **GSAP 3.15.1**, încărcat dinamic pe paginile publice.

### Categorii Interactive Spatial Cards

- Colțuri de 22 px și obiecte afișate cu aproximativ 20% mai mari, fără deformarea fișierelor sursă.
- Gradient radial discret, umbră naturală și reflexie care urmărește cursorul.
- Perspectivă de 750 px, rotație maximă de ±7°, ridicarea cardului cu 4 px și a obiectului cu încă 6 px; parallax independent în limite mici.
- Revenire amortizată la ieșire; apăsare scurtă la scara 0,97 și impuls crimson. Starea selectată și căutarea existentă sunt păstrate.
- Pe touch este folosită apăsarea scurtă, fără hover sau tilt continuu. Activarea prin tastatură păstrează comportamentul nativ al butonului.

### Butoane Liquid Crimson

Efectele sunt aplicate acțiunilor principale din căutarea publică, cardurile publice, coperta afacerii și fluxul public de programare. Gradientul aprobat rămâne, cu reflexie diagonală la hover, reflexie radială discretă și apăsare scurtă cu revenire elastică. Umbra se reduce în timpul apăsării.

Efectul magnetic deplasează numai lentila optică, cu maximum 2,5 px pe axă; nu mută butonul sau ținta de clic la hover. Stările disabled/loading rămân respectate. Butoanele secundare, acțiunile administrative și confirmarea finalizată nu primesc aceste efecte intense.

**Programare nouă și Salvare din dashboarduri nu au primit animații în această etapă**, pentru a respecta restricția explicită privind dashboardurile și oprirea la 6.1. Nu a fost reintrodus niciun buton în navbar.

### Tranziție circulară Light/Dark

View Transitions API dezvăluie noua temă printr-un cerc pornit din centrul selectorului. Raza ajunge la cel mai îndepărtat colț al viewportului; durata este 580 ms. Actualizarea DOM și a stării React este sincronizată înainte de captura noii teme.

Apăsările rapide anulează captura precedentă și păstrează ultima preferință cerută. Tranziția nu blochează pointerul, nu reîncarcă pagina și nu schimbă geometria layoutului. Mecanismul existent de memorare, inițializare înainte de paint și sincronizare între taburi rămâne utilizat.

În lipsa API-ului, la preferința reduced motion sau într-un document ascuns, tema se schimbă instantaneu. O eroare de captură nu împiedică schimbarea temei.

## Rafinări publice

- În Light, masca panoramei este mai deschisă în zona textului; apusul rămâne vizibil în dreapta.
- Categoria, localitatea și data au aceeași înălțime de 48 px, suprafață și rază a colțurilor.
- Coperta profilului are contrast orizontal îmbunătățit; nu a fost reintrodus fade-ul de jos eliminat anterior.
- Despre și ancora sa apar numai pentru o descriere nevidă, fără text de umplere generat din nume/categorie/localitate.
- Telefonul apare numai când este configurat. Emailul și linkurile reale pot rămâne disponibile separat în zona Contact.
- Starea fără evaluări este compactă și nu inventează scoruri.
- Adresa oferă indicații prin linkul existent, cu etichetă vizibilă.
- Fiecare serviciu disponibil este un singur link nativ pe întreaga suprafață, cu serviciul, locația și data păstrate în URL. Săgeata este decorativă, fără două controale interactive suprapuse. Serviciile indisponibile rămân neinteractive.

## Performanță și ciclul de viață

Controlerul folosește Pointer Events și `gsap.quickTo`, fără React state în pointermove. Dreptunghiul elementului este măsurat la intrare, nu la fiecare mișcare. Scrollul, resize-ul și schimbarea capabilităților invalidează geometria și opresc efectele curente.

Listener-ele, observerul, tween-urile și proprietățile temporare sunt curățate la schimbarea paginii/demontare. Elementele eliminate din DOM sunt eliberate. Nu există bucle permanente pentru carduri inactive; `will-change` este aplicat numai cardurilor animate și eliminat după revenire. Transform și opacity sunt dominante; gradientele locale mici produc și repaint, deci efectele nu sunt prezentate ca fiind exclusiv pe compositor.

## Verificări

- TypeScript, ESLint și build de producție: trecute.
- Suită completă: **140 teste, 139 trecute, zero eșuate, unul omis**. Testul omis necesită PostgreSQL local separat pentru concurență; nu a fost rulat asupra bazei reale.
- Nouă teste noi acoperă limitele tiltului/parallaxului/magnetului, raza cercului, fallbackul fără API, reduced motion, schimbările rapide și callbackurile întârziate, eșecul capturii, geometria memorată, touch, disabled și curățarea listener-elor/tween-urilor.
- Auditurile profilului public și programărilor au trecut: servicii reale, evaluări private, 34 de intervale la data de control, refuz 401 pentru rezervare anonimă și protecție cron 503 când nu este configurat. Numărul înregistrărilor reale a rămas neschimbat.
- Auditul HTTP specific: Despre/telefon condiționale, link pe suprafața serviciului, indicații de orientare, 12 categorii și panorama păstrate, fără CTA nou în navbar.
- `npm audit --omit=dev`: zero vulnerabilități raportate la verificare. Nu s-au rulat actualizări generale ale celorlalte pachete.

## Inspecție vizuală și limite

Verificat în Chrome pe desktop și în emulare mobilă 390 × 704, în Light și Dark: homepage, categorii, câmpuri de căutare, profil public și intrarea în fluxul de programare. Tiltul/reflexia, selecția categoriei cu mouse/touch și Space, navigarea prin Caută și clicul pe corpul serviciului au fost verificate. Captura intermediară a tranziției a arătat dezvăluirea circulară; schimbările repetate nu au lăsat un overlay blocat.

Emularea Chrome pentru `prefers-reduced-motion: reduce` a fost activată și verificată vizual, apoi restabilită. Focusul de tastatură rămâne vizibil. Nu au fost observate erori JavaScript în consola inspectată; browserul a afișat un avertisment despre un fetch handler no-op, fără legătură demonstrată cu stratul nou de animații.

Fallbackul fără View Transitions este verificat automat, nu într-o instalare separată de browser vechi. Touch a fost verificat prin emulare, nu pe un telefon fizic. Nu s-a efectuat un benchmark FPS sau o captură heap de lungă durată pe dispozitive slabe; testele de curățare nu înlocuiesc un profil de memorie în producție. Nu se garantează artificial 60 FPS pe orice dispozitiv.

Nu s-au modificat serverul, schema/datele, autentificarea, regulile comerciale, calendarul sau logica programărilor/facturării. Nu au fost create programări reale pentru QA. Nu s-a făcut commit/push automat. Etapele 6.2 și 6.3 nu au fost începute.

## Fișiere și referințe

- `src/app/motion-experience.css`: efecte și rafinări vizuale, importate după sistemul existent.
- `src/components/public-motion.tsx`, `src/lib/public-motion.ts`: încărcare și controlul efectelor publice.
- `src/lib/theme-transition.ts`, `src/lib/motion.ts`: tema cinematică și calcule delimitate.
- [GSAP quickTo](https://gsap.com/docs/v3/GSAP/gsap.quickTo%28%29/).
- [MDN ViewTransition.ready — circular reveal](https://developer.mozilla.org/en-US/docs/Web/API/ViewTransition/ready).
- [MDN Document.startViewTransition](https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition).

Pornire locală: `npm.cmd run dev -- --hostname 0.0.0.0 --port 3000`; pentru producție locală: `npm.cmd run build`, apoi `npm.cmd run start -- --hostname 0.0.0.0 --port 3000`.
