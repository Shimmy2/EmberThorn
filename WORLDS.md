# Emberthorn worlds

Open index.html for the original roguelite. Choose **World 2 · Campaign preview** on the title screen, or open index.html?world=2. The selector reloads the document so no live Phaser scene, input state or Warpack carries over.

## Campaign preview

Start empty-handed in the Old Armoury. Walk up to the chest and press F to put the Ash Sword in your Stash. Press I and drag it into the Cube or click Move to Cube. Close the inventory and press F at the north door to reach Pilgrim’s Rest on the Crownspan. Use WASD to move, aim with the mouse and hold left click to cleave enemies in front of you. Press R to whirl and hit enemies around you. Release to stop. Each weapon recharges independently. Use R, right click, Q and E for spells, Space to dash, I for the Cube and Esc to pause. Press F near a brazier to rest and set your checkpoint. After the armoury, press F at chests and choose one of three rewards by clicking or pressing 1–3. All rewards go to the Stash, including duplicate weapons. Press I to move them into the Cube. If an item does not fit, leave the chest unopened to keep its offers while you make room.

Walk right along the bridge to the Crown Gate. The crystal below Chain Tower leads down to the Lake of Bells. The lower paths you can see from the bridge use the same floor layout as the playable shore. At the lake, follow either bank to the abbey. Return via the lift until you have unbarred the abbey stairs from the east bank of the Ashen Crossing.

At the Crown Gate, use the crystal to enter the Ashen Crossing. Follow the candles up the west path and around the gallery. Open the west chest before entering the north gallery. Crossing either threshold seals both doors until the Bone Bishop falls. Claim the chest on the north wall, then look for a relic near East Watch. Head south and press F on the east side of the bridge to permanently bypass the gallery.

Resting, dying and continuing a save restore full health at your checkpoint and repopulate the area. The boss returns on the next arena entry after a reset. Your pack, spell assignments, opened gate and claimed chests persist. Each chest rolls once per campaign from its own pool. Kills award no weapon XP, items or hearts. Find better weapons in chests and drag one from the Stash onto the old weapon in the Cube. The lakeside crypt offers tier IV weapons and the Bishop guards tier V weapons. This is a solo campaign preview, with no campaign ending yet.

## Working in parallel

- World 1 owns js/map.js, the original run progression in World.enter, reward drafts and co-op. The default URL keeps the original emberthorn-run and emberthorn-1 storage keys.
- World 2 owns js/worlds/campaign/map.js (fixed layouts), vista.js (outdoor scenery), world.js (CampaignWorld and campaign UI behavior) and save.js (checkpoint snapshots). Campaign progress uses emberthorn-campaign-1 and emberthorn-campaign-meta-1.
- World.mountRoom(build) handles shared scene setup. Map builders return the collision grid, bounds, theme, spawn, props, decor, doors and urns. The mode populates encounters after mounting. Both modes use the existing combat, art, inventory and pathfinding.
- Coordinate shared changes to js/game.js, js/items.js, js/ui.js, js/save.js and index.html via pull requests. Avoid editing campaign files for roguelite changes. No build step or runtime dependencies were added.

## Regression checks

Run **node --test tests/worlds.test.cjs** from this repository. Tests use the page script order and stub drawing, sound and the DOM. They do not test Phaser rendering or live multiplayer.

In a browser, save a World 1 run, reload, switch to World 2 and rest at East Watch. Open the shortcut, reload and continue. Check the gate stays open, then use Esc to save and return to the title. Switch back to World 1 and verify Continue restores the original room. Test co-op separately on its supported host before merging.
