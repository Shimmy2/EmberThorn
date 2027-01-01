// The existing level is the weapon's tier. Saves and Cube effects
// therefore use the same value as chest cards and the inventory.
const WeaponLines = {
  sword: ['Ash Sword','Iron Sword','Steel Sword','Knight’s Sword','Royal Sword'],
  axe:   ['Hand Axe','Iron Axe','Steel Axe','Battle Axe','Royal Axe'],
  mace:  ['Wooden Mace','Iron Mace','Steel Mace','Knight’s Mace','Royal Mace'],
  staff: ['Ash Staff','Oak Staff','Yew Staff','Mage’s Staff','Royal Staff'],
  bow:   ['Short Bow','Hunting Bow','Long Bow','War Bow','Royal Bow'],
};
const tierLabel = lv => ['I','II','III','IV','V'][lv-1];

if(campaignMode){
  for(const [key,names] of Object.entries(WeaponLines)){
    const d=WEAPONS[key];
    d.n_=names[0];
    d.en='Masterwork '+names[4];
    // Use the ordinary silhouette even after the final relic upgrade.
    d.evo=key;
  }
  Object.assign(WEAPONS.sword,{role:'Cleave',t:'Cut through enemies in a forward arc.'});
  Object.assign(WEAPONS.staff,{role:'Ranged area',dmg:29,r:1.75});
  Object.assign(WEAPONS.bow,{
    role:'Single target',dmg:25,t:'Fire a long-range arrow at the first enemy in its path.',
    et:'Arrows travel faster and farther.',
    e:{spd:21,range:11},
  });
  Object.assign(WEAPONS.axe,{
    role:'Wide cleave',set:'ice',kind:'arc',range:2.6,dmg:43,half:1.55,kb:4,
    t:'A slow, heavy swing that cleaves a wide arc.',
    et:'Cleave a wider arc with greater reach.',e:{half:1.8,range:3},
  });
  Object.assign(WEAPONS.mace,{
    role:'Single target',range:2.2,dmg:54,half:.9,single:true,ring:null,
    t:'Crush one enemy in front of you with a heavy blow.',
    et:'Strike one enemy with greater reach and knockback.',
    e:{range:2.7,kb:7},
  });
  // Keep the five families useful together, including mixed melee and ranged builds.
  BONDS.push(['Front Line','sword','push','mace','haste'],
    ['Hunting Party','axe','reach','bow','might'],
    ['Battle Magic','staff','might','mace','reach']);
  const originalName=Pack.name;
  Pack.name=function(it){
    const line=WeaponLines[it.k];
    return line && !it.evo ? line[it.lv-1] : originalName.call(this,it);
  };
}
