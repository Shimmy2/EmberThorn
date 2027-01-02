# EmberThorn 3D

Jocul roguelite, în 3D. Deschide `index.html` cu dublu click.

- `js/items.js`: armele, relicvele, seturile, bondurile, upgrade-urile. `SHARE` e puterea armelor care atacă singure, `POWER` înmulțește toate armele.
- `js/fight.js`: lupta: `P` (jucătorul), `SKILLS` (abilitățile cu mobilitate), `MOBS` (monștrii și bossul)
- `js/run.js`: camera de start (`HEARTH`), porțile (`FLOORS`), camerele desenate cu litere (`LAYOUTS`, legenda e deasupra lor), câți monștri (`rollMobs`), ușile, recompensele, salvarea
- `js/engine.js`: harta camerei (`MAP`), stilul pictat (`PAINT`, `floorArt`, `wallArt`), modele, lumini, efecte
- `js/ui.js`: meniuri, inventar, butoane
- `js/models.js`: modelele 3D, împachetate

Modele: KayKit, de Kay Lousberg (Adventurers, Skeletons, Dungeon Remastered, Halloween Bits), și Quaternius (ciocanul), toate CC0. Motor 3D: Three.js, MIT. Legătura dintre jucători: PeerJS, MIT.
- `js/net.js`: co-op pentru doi. Unul apasă Play together, apoi Make a room, și trimite linkul sau codul. Nu cere cont. Cele două browsere se găsesc prin serverul public PeerJS, apoi vorbesc direct între ele.
- `js/models2.js`: modelele celor doi boși noi (KayKit, CC0)
- Etajele: `FLOORS` în `js/run.js` (monștri, boss, culori); cât de tari sunt monștrii: `HARD` tot acolo (`one` = intri direct pe etaj, `all` = toate patru la rând)
- Armele de început: `ARM_COST`; itemul salvat: `KEEP_LV`, în `js/run.js`
- Camere: `ROOMS_PER_FLOOR` și `LAYOUTS` în `js/run.js`; fiecare cameră are luptă și o singură recompensă

Sunete înregistrate (`js/takes.js`), toate CC0, fără obligația de a menționa autorii: Kenney (Impact, Interface și RPG Audio), lentikula (Basic Spell Impacts), wolfwoot (Male Adventurer), rubberduck (creature SFX), AntumDeluge (Fire Crackling, Bear Growls), EmoPreben (Pain sounds), Ogrebane (Battle Sound Effects), Timopy (Misc SFX). Restul sunetelor sunt făcute din cod în `js/audio.js`.
