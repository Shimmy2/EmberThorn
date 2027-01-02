# Emberthorn worlds

Open index.html for the original roguelite. Choose **World 2 · Campaign preview** on the title screen, or open index.html?world=2. The selector reloads the document so no live Phaser scene, input state or Warpack carries over.

## Campaign preview

Start empty-handed in the Old Armoury. Walk up to the chest and press F to put the Ash Sword in your Stash. Press I and drag it into the Cube or click Move to Cube. Close the inventory and press F at the north door to reach Pilgrim’s Rest on the Crownspan. Use WASD to move, aim with the mouse and hold left click to attack. Release to stop. Ready weapons fire together. The first copy of each weapon type has its normal cooldown. The second takes 40% longer, the third 60% longer and each additional copy adds another 20 percentage points to its own cooldown. Tiers count together. Moving an item within the Cube keeps its position in equip order. Returning it to the Stash and re-equipping it puts it last. Bows and maces focus one target. Swords and axes cleave, and staffs hit an area at range. Use Space to dash, I for the Cube and Esc to pause. Press F near a brazier to rest and set your checkpoint. After the armoury, press F at chests and choose one of three rewards by clicking or pressing 1–3. All rewards go to the Stash, including duplicate weapons. Press I to move them into the Cube. If an item does not fit, leave the chest unopened to keep its offers while you make room.

Walk right along the near span toward the locked Crown Gate. Take the wooden crossing just before the gate, then follow the far span left. Press F at the brass wheel to lower the second crossing. It permanently connects the starting side to the stairs. Follow the Hanging Walk to Bellwater Swamp. Either bank leads to the abbey lift. The distant flooded paths visible from above use the same layout as the playable swamp.

Ride the lift into the Ashen Crossing. Press F at the inner wheel to open the Crown Gate permanently. Rest at West Watch, then follow the candles north. Entering the gallery seals both doors until the Bone Bishop falls. The victory screen lets you return to the title or explore the gallery, claim the north chest and unlock the east bank passage.

Resting, dying and continuing a save restore full health at your checkpoint and repopulate the area. The boss returns on the next arena entry after a reset. Your pack, opened gate and claimed chests persist. Each chest rolls once per campaign from its own pool. Kills award no weapon XP, items or hearts. Find better weapons in chests and drag one from the Stash onto the old weapon in the Cube. The lakeside crypt offers tier IV weapons and the Bishop guards tier V weapons. This is a solo campaign preview, with no campaign ending yet.

## Live cooldowns

Each weapon in the Cube has its own icon above the dash bar. Color rises from the bottom as the weapon recharges. A full icon is ready. A green diamond marks a rune link. Press C or click Pin Cube to show the same cooldowns in their actual Cube positions. This display preference stays on this browser. Press I to rearrange items.

## Directional runes

Open the rune chest just above Pilgrim’s Rest. Press I and drag the rune into the Cube. Select Rotate to turn it clockwise. An arrow must touch the edge of a weapon. Linked items glow green when selected. The Focus Rune points one way and adds 100% weapon damage. Twin and Corner Runes point two ways and add 70% per linked weapon. Both sides of a two-sided rune grant charges at the same time. Each linked rune adds one charge slot to the weapon, including identical copies. Each attack spends one, strongest first. Breaking a link clears only that rune’s charge. Each diamond represents one slot.

Every six seconds a rune charges each linked weapon and begins filling again. Each weapon spends its own charge on its next attack. Press C to see the rune fill. A hollow diamond means linked, and a glowing diamond means charged. The attack triggers Whirlwind for swords, Cyclone for axes, Shockwave for maces, an explosive arrow for bows or a delayed aftershock for staffs. These effects require no spell key. Rune orientation and progress are saved.

## Working in parallel

- World 1 owns js/map.js, the original run progression in World.enter, reward drafts and co-op. The default URL keeps the original emberthorn-run and emberthorn-1 storage keys.
- World 2 owns js/worlds/campaign/map.js (fixed layouts), vista.js (outdoor scenery), world.js (CampaignWorld and campaign UI behavior) and save.js (checkpoint snapshots). Campaign progress uses emberthorn-campaign-1 and emberthorn-campaign-meta-1.
- World.mountRoom(build) handles shared scene setup. Map builders return the collision grid, bounds, theme, spawn, props, decor, doors and urns. The mode populates encounters after mounting. Both modes use the existing combat, art, inventory and pathfinding.
- Coordinate shared changes to js/game.js, js/items.js, js/ui.js, js/save.js and index.html via pull requests. Avoid editing campaign files for roguelite changes. No build step or runtime dependencies were added.

## Regression checks

Run **node --test tests/worlds.test.cjs** from this repository. Tests use the page script order and stub drawing, sound and the DOM. They do not test Phaser rendering or live multiplayer.

In a browser, save a World 1 run, reload, switch to World 2 and rest at East Watch. Open the shortcut, reload and continue. Check the gate stays open, then use Esc to save and return to the title. Switch back to World 1 and verify Continue restores the original room. Test co-op separately on its supported host before merging.
