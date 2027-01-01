// The existing level is the weapon's tier. Saves, kill XP and Cube effects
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
  Object.assign(WEAPONS.bow,{
    et:'Each arrow pierces two enemies and flies farther.',
    e:{pierce:2,range:11},
  });
  Object.assign(WEAPONS.axe,{
    set:'ice',kind:'arc',range:2.4,dmg:39,half:1.45,kb:4,
    t:'A slow, heavy swing that cleaves a wide arc.',
    sp:['nova','Ground Slam','Slam the ground to hit nearby enemies.',{r:3,m:1.8}],
    et:'Cleave a wider arc with greater reach.',e:{half:1.8,range:3},
  });
  Object.assign(WEAPONS.mace,{range:2.2,dmg:28});
  // Keep the five families useful together, including mixed melee and ranged builds.
  BONDS.push(['Front Line','sword','push','mace','haste'],
    ['Hunting Party','axe','reach','bow','pierce'],
    ['Battle Magic','staff','might','mace','reach']);
  const originalName=Pack.name;
  Pack.name=function(it){
    const line=WeaponLines[it.k];
    return line && !it.evo ? line[it.lv-1] : originalName.call(this,it);
  };
}
