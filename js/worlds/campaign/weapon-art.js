// Cube art uses 100 drawing units per cell. Keep separate assets for the
// character and stash so the larger silhouettes don't change their scale.
if(campaignMode){
  const edge='#100e18', light='#fff1ba', gold='#dc9949', iron='#8096be', silver='#e1efff';
  const path=(d,fill,stroke=edge,width=5)=>[d,fill,stroke,width];
  const line=(d,color,width=4)=>path(d,'none',color,width);
  const haft=(x,y,end)=>[
    path(`M${x-12} ${y} h24 V${end} h-24Z`,'#864332'),
    line(`M${x-5} ${y} V${end}`,'#e99856',5),
    path(`M${x-15} ${end-78} h30 v70 h-30Z`,'#423047'),
    ...[68,52,36,20].map(n=>line(`M${x-11} ${end-n} l22 -6`,'#b87653',5)),
    path(`M${x-18} ${end-12} h36 v14 l-18 9 -18 -9Z`,gold),
  ];
  const gem=(x,y,c)=>[
    path(`M${x} ${y-22} l19 22 -19 22 -19 -22Z`,c,edge,4),
    line(`M${x-11} ${y} l11 -13 6 8`,'#fffae7',4)
  ];
  ICONS.cube_sword={w:1,h:6,L:[
    ...haft(50,446,581),
    path('M50 4 L79 84 73 389 82 415 50 462 18 415 27 389 21 84Z',iron),
    path('M50 19 L50 427 32 395 28 85Z',silver,'none'),
    line('M50 92V374','#334873',7),line('M50 124V355','#8fe8ff',3),
    path('M4 424 L31 435 50 422 69 435 96 424 91 453 62 464 50 482 38 464 9 453Z',gold),
    line('M12 434L32 443 M68 443L88 434',light),...gem(50,449,'#ed573f')
  ]};
  ICONS.cube_mace={w:3,h:4,L:[
    ...haft(150,70,382),
    path('M115 73 L150 47 185 73 174 127 150 151 126 127Z',gold),
    path('M14 18 L44 6 99 18 150 8 201 18 256 6 286 18 297 49 286 82 256 94 197 82 150 96 103 82 44 94 14 82 3 49Z',iron),
    path('M13 44L25 22 47 14 104 26 150 15 196 26 253 14 275 22 287 44Z',silver,'none'),
    path('M13 58L43 81 110 67 150 80 190 67 257 81 287 58Z','#394568','none'),
    ...[53,225].map(x=>path(`M${x} 12 l22 5 v66 l-22 5Z`,gold)),
    path('M104 49 L123 10 177 10 196 49 177 90 123 90Z',gold),
    path('M116 49 L135 23 165 23 184 49 165 75 135 75Z','#442954'),
    ...gem(150,49,'#cc8aff')
  ]};
  ICONS.cube_bow={w:2,h:2,L:[
    line('M42 8 L14 100 42 192','#f8dea0',4),
    path('M29 4 Q57 9 81 20 Q142 23 157 81 L157 119 Q142 177 81 180 Q57 191 29 196 L56 166 Q111 158 130 116 L130 84 Q111 42 56 34Z','#a7542b'),
    line('M61 25 Q130 33 144 87 M61 175 Q130 167 144 113','#ffc96c',6),
    path('M127 75 H161 V125 H127Z','#274866'),
    line('M13 100H178',light,6),
    path('M157 85 L198 100 157 115 165 100Z',silver,edge,4),
    path('M5 83 L31 90 42 100 31 110 5 117 15 100Z','#79deec',edge,3),
    line('M126 77H162 M126 123H162',gold,9)
  ]};
  ICONS.cube_axe={w:1,h:2,L:[
    ...haft(37,13,184),
    path('M7 15 L43 28 Q62 27 78 7 Q112 49 86 104 Q66 76 41 74 L7 82Z',iron),
    path('M78 7 Q112 49 86 104 L69 87 Q89 52 66 21Z',silver),
    path('M21 19 H51 V81 H21Z',gold),...gem(36,49,'#52bfe3')
  ]};
  ICONS.cube_staff={w:1,h:3,L:[
    ...haft(50,75,284),
    path('M43 149 L28 97 6 75 9 23 28 66 50 84 72 66 91 23 94 75 72 97 57 149Z',gold),
    path('M50 3 L77 41 50 79 23 41Z','#6745af'),
    path('M50 11L50 64 30 41Z','#d4adff','none'),...gem(50,44,'#9066ff'),
    line('M34 108H66 M38 124H62',light,6)
  ]};
  ICONS.pick={w:2,h:3,L:[
    ...haft(50,36,282),
    path('M6 17 L44 23 72 13 Q165 17 197 94 Q139 54 74 68 L42 60 6 78Z',iron),
    path('M81 22 Q148 24 182 77 Q127 37 81 45Z',silver,'none'),
    path('M24 13 L47 5 79 16 79 76 50 91 24 77Z',gold),
    ...gem(50,45,'#63e4ca'),line('M99 35L128 43',light,4)
  ]};
}
