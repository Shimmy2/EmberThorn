# Emberthorn

**Jocul nou, în 3D, e în folderul `3d/`** și se joacă la https://shimmy2.github.io/EmberThorn/, fără cont, și în doi. Detalii în [3d/README.md](3d/README.md). Pagina se ia din ramura `gh-pages`, care e o copie a folderului `3d/`.

Mai jos e descris jocul vechi, 2D.

Joc 2D de acțiune în browser. Deschide `index.html` cu dublu click (Chrome, Edge sau Firefox). Nu trebuie instalat nimic și merge fără internet.

## Cum se joacă
Un run are trei etaje, fiecare cu cinci camere și un boss. După fiecare cameră alegi una din trei uși.
Armele din Warpack atacă singure spre mouse, fiecare cu range-ul ei. Ce pui în Stash se odihnește.
Când mori, runul se termină, dar jarul (embers) rămâne și cumperi cu el îmbunătățiri la The Hearth. Progresul acesta se păstrează în browserul tău.

## Salvare
Esc, apoi Save game. Jocul se salvează și singur. La pornire alegi Continue. Salvarea stă în browserul tău, deci nu trece pe alt calculator, iar cea de la link e separată de cea din folder. Când mori, runul salvat dispare. Runurile în doi nu se salvează.

## În doi
Co-op merge pe pagina online, nu din folder. Amândoi apăsați Play together, unul pornește jocul, celălalt intră.
Fiecare are Warpack-ul și recompensele lui. Mergeți mai departe când stați amândoi la aceeași ușă. Dacă unul cade, celălalt îl ridică stând lângă el. În doi jocul nu se oprește când deschizi Warpack-ul.

## Controale
- WASD sau săgeți: mișcare, mouse: ochești
- Click stânga, click dreapta, Q, E: vrăjile a patru arme
- Space: eschivă, I sau Tab: Inventory (Warpack și Stash), Esc: pauză, M: sunet, F: ecran complet

## Unde se modifică
- `js/items.js`: arme, relicve, seturi (`SETS`), bonusuri de vecinătate (`BONDS`), îmbunătățiri (`UPGRADES`)
- `js/map.js`: etaje, forma camerelor (`LAYOUTS`), uși, câți mobi apar
- `js/game.js`: luptă, mobi (`MOBS`), erou (`PLAYER`), boși
- `js/net.js`: co-op, `js/save.js`: salvarea
- `js/art.js` și `js/icons.js`: grafica, desenată vectorial
- `js/audio.js`: sunetele, `js/ui.js` și `style.css`: interfața

Motorul este Phaser 4.3.0, în `lib/`.

## Cum lucrăm în doi
1. Înainte să modifici ceva, ia ultima versiune: `git pull` sau butonul Pull din GitHub Desktop.
2. Modifică, apoi deschide `index.html` și încearcă jocul.
3. Trimite schimbarea: `git add -A`, `git commit -m "ce ai schimbat"`, `git push`.

Ce ajunge pe GitHub nu apare singur la linkul jocului. Proprietarul îi cere lui Claude să publice.

## Cum revenim la o versiune mai veche
Versiunile sunt descrise în `VERSIUNI.md`. Pe GitHub, la Commits, fiecare are numărul în titlu. Ca să descarci una, apasă `<>` lângă ea, apoi Code, Download ZIP.
Ca jocul să revină la o versiune, proprietarul îi spune lui Claude, de exemplu, „revino la v0.1.1”. Versiunile mai noi nu se pierd.
