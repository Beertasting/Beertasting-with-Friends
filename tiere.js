/* Tier-Baukasten für die Profilbilder.
   tierBild({a,d,g,h,k}) liefert ein SVG. Neue Auswahl = weiterer Eintrag in TEILE bzw. TIERE.
   Alle Tiere haben Augen und Kopf an derselben Stelle, damit Brille und Hut überall passen.
   ey/ex verschieben die Augenlinie, hy den Hut. */
{
const p=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`;
const e=(cx,cy,rx,ry,f,x='')=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${x}/>`;
const ln=(d,c,w=4)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const both=s=>s+`<g transform="matrix(-1 0 0 1 240 0)">${s}</g>`;
const INK='#231a1c';
const head=(f,rx=56,ry=54,cy=118)=>e(120,cy,rx,ry,f);
const mouth=(y=145,c=INK)=>ln(`M107 ${y}q6.500 8 13 0q6.500 8 13 0`,c,3.5);
const smile=(y,w=16,c=INK)=>ln(`M${120-w} ${y}q${w} ${w*.8} ${w*2} 0`,c,3.5);
const nose=(y=130,c=INK,w=10)=>p(`M${120-w} ${y-4}q${w}-6 ${w*2} 0q-1 9-${w} 12q-${w-1}-3-${w}-12z`,c);

const TIERE=[
 {n:'Löwe',bg:'#8ecae0',c:'#f2b84b',l:'#ffe3a6',back:Array.from({length:14},(_,i)=>{const a=i/14*6.283;return e(+(120+54*Math.cos(a)).toFixed(1),+(116+54*Math.sin(a)).toFixed(1),24,24,i%2?'#a9541c':'#bd6323')}).join('')+e(120,116,60,60,'#a9541c')+both(e(72,72,15,15,'#f2b84b')+e(73,73,8,8,'#a9541c')),
  head:head('#f2b84b',50,50)+both(e(107,142,17,14,'#ffe3a6'))+e(120,154,12,10,'#ffe3a6')+nose(130,'#7a3416')+mouth(144)},
 {n:'Tiger',bg:'#7cc6a4',c:'#f28c33',l:'#fff1dc',back:both(e(76,74,19,19,'#f28c33')+e(77,75,10,10,'#fff1dc')),
  head:head('#f28c33')+both(e(80,142,13,16,'#fff1dc')+e(106,144,19,15,'#fff1dc')+e(97,95,11,7,'#fff1dc')+p('M64 106l22 4-22 6zM66 126l18 0-16 9zM104 65l6 18 4-19z',INK))+e(120,158,13,9,'#fff1dc')+p('M116 64h8l-4 26z',INK)+nose(131,'#d9546b')+mouth(145),
  mark:both(p('M58 196l24 6-28 6zM52 220l24 4-25 6z',INK))},
 {n:'Bär',bg:'#f3c667',c:'#8d5a36',l:'#dcb08a',back:both(e(74,74,19,19,'#8d5a36')+e(75,75,10,10,'#dcb08a')),
  head:head('#8d5a36')+e(120,144,27,21,'#dcb08a')+nose(133)+mouth(148)},
 {n:'Panda',bg:'#f29a8e',c:'#fbfaf6',l:'#fbfaf6',paw:'#2b2a30',body:'#2b2a30',back:both(e(73,72,20,20,'#2b2a30')),
  head:head('#fbfaf6',58,54)+both(e(95,114,16,20,'#2b2a30','transform="rotate(28 95 114)"'))+nose(133)+mouth(146),eye:'w'},
 {n:'Koala',bg:'#a8d08d',c:'#9aa7b5',l:'#e3e9ee',back:both(e(62,92,31,31,'#9aa7b5')+e(62,95,19,20,'#f3d5d8')),
  head:head('#9aa7b5',54,54)+e(120,132,13,20,'#33323a')+e(116,122,4,6,'#5d5c68')+smile(156,11)},
 {n:'Fuchs',bg:'#87b7e8',c:'#e8662c',l:'#fff4e6',back:both(p('M66 104L62 44q2-6 8-2l44 36z','#e8662c')+p('M74 84l-3-26 24 20z','#3a2320')),
  head:p('M120 176c-20 0-62-34-62-64 0-28 28-46 62-46s62 18 62 46c0 30-42 64-62 64z','#e8662c')+both(p('M120 176c-20 0-60-32-62-60 22-4 46 8 62 42z','#fff4e6'))+nose(150,INK,9)+smile(164,8)},
 {n:'Waschbär',bg:'#f0b36a',c:'#8b9099',l:'#e9ebee',back:both(e(74,74,18,20,'#8b9099','transform="rotate(-20 74 74)"')+e(75,77,10,12,'#e9ebee','transform="rotate(-20 75 77)"')),
  head:head('#8b9099',58,52)+both(p('M66 104q24-20 48-4l-6 8q-20-8-42 6z','#f4f5f7')+p('M62 116q22-20 48-6 4 20-14 24-24 4-34-18z','#34353c'))+e(120,146,25,20,'#f4f5f7')+p('M115 66h10l-2 60h-6z','#5d626b')+nose(135)+mouth(149),eye:'w'},
 {n:'Hund',bg:'#8fd0c4',c:'#d9a066',l:'#fff3e2',back:'',
  head:head('#d9a066',52,54)+p('M107 66q13-6 26 0l5 72h-36z','#fff3e2')+both(p('M78 72q-28-2-32 34-2 40 14 40 18-2 22-46z','#8a5430'))+e(120,146,28,21,'#fff3e2')+p('M112 156h16v10a8 8 0 0 1-16 0z','#ef6f7c')+nose(134,INK,12)+mouth(150)},
 {n:'Katze',bg:'#f4a7b9',c:'#6f7683',l:'#eceef2',back:both(p('M66 100l-2-52q2-7 8-3l40 30z','#6f7683')+p('M74 82l-2-24 22 18z','#f4b8c2')),
  head:head('#6f7683',58,52)+p('M112 66h16l-3 20h-10z','#4d535f')+both(p('M92 70l12-3 2 16z','#4d535f')+e(107,144,16,13,'#eceef2')+ln('M66 138l-22-4M67 147l-22 4','#eceef2',2.5))+nose(131,'#f08c9b',8)+mouth(143),eye:'cat'},
 {n:'Hase',bg:'#9ccf6f',c:'#eee6dd',l:'#fff',back:both(e(80,48,15,42,'#eee6dd','transform="rotate(-24 80 48)"')+e(80,50,8,30,'#f5b5bf','transform="rotate(-24 80 50)"')),
  head:head('#eee6dd',52,52)+both(e(107,144,17,14,'#fff')+e(80,136,9,7,'#f8cdd2'))+p('M111 150h18v12q-9 5-18 0z','#fff',`stroke="#c9beb3" stroke-width="2"`)+ln('M120 151v12','#c9beb3',2)+nose(131,'#ea7f8f',8)+mouth(145)},
 {n:'Affe',bg:'#ffd166',c:'#7b4a2d',l:'#f0c79c',back:both(e(60,114,19,21,'#7b4a2d')+e(60,114,11,13,'#f0c79c')),
  head:head('#7b4a2d',56,54)+both(e(99,110,23,25,'#f0c79c'))+e(120,122,14,14,'#f0c79c')+e(120,146,34,23,'#f0c79c')+both(e(113,135,3,2.5,INK))+smile(148,18)},
 {n:'Elefant',bg:'#f6b99a',c:'#8fa3b8',l:'#c5d1dd',back:both(p('M84 76Q34 50 18 92q-8 46 28 66 26 4 40-22z','#8fa3b8')+p('M80 88Q44 70 32 98q-4 32 20 46 18 0 28-20z','#eab8b4')),
  head:head('#8fa3b8',52,54,116)+both(p('M96 146q-4 24 12 28l2-24z','#fffdf5'))+ln('M120 128v40q0 20 18 18','#7b90a6',30)+ln('M120 126v42q0 20 18 18','#8fa3b8',25)+ln('M110 148h20M110 160h20','#7b90a6',3)},
 {n:'Zebra',bg:'#ef8f6b',c:'#fafafa',l:'#fafafa',back:both(p('M78 90Q58 56 74 42q20 8 28 34z','#fafafa')+p('M80 78q-8-16-4-24 10 6 14 20z','#4b4650'))+p('M100 74q-2-34 20-40 22 6 20 40z',INK),
  head:p('M120 66c36 0 54 20 52 48-2 22-14 28-16 44-2 16-18 22-36 22s-34-6-36-22c-2-16-14-22-16-44-2-28 16-48 52-48z','#fafafa')+both(p('M69 104l20-6-19 16zM71 122l18-2-14 14zM80 80l18 8-12-16zM100 68l10 18 2-20z',INK))+p('M116 66h8l-4 34z',INK)+e(120,158,37,22,'#4b4650')+both(e(107,153,4,5,'#1d1a20'))+ln('M106 168q14 8 28 0','#1d1a20',3.5),
  mark:both(p('M66 184l22 14-30 0zM52 206l32 4-34 6zM48 226l34 2-35 6z',INK))},
 {n:'Giraffe',bg:'#7fc3e6',c:'#f3c661',l:'#fdebc0',hy:2,back:both(p('M74 94Q34 74 38 100q12 22 40 16z','#f3c661')+ln('M99 74L92 40','#f3c661',9)+e(91,36,9,9,'#8d5327')),
  head:p('M120 64c34 0 52 20 50 46-2 20-16 30-18 46-2 18-16 24-32 24s-30-6-32-24c-2-16-16-26-18-46-2-26 16-46 50-46z','#f3c661')+both(p('M72 98l14-8 4 14-14 6zM92 72l16-2-2 14-12 2zM76 124l10-4 6 12-8 4z','#c57c33'))+p('M112 88l10-4 8 8-8 10-10-4z','#c57c33')+e(120,156,33,23,'#fdebc0')+both(e(109,150,4,4,'#8d5327'))+smile(162,13),
  mark:both(p('M62 192l18-8 6 16-16 8zM52 216l16-4 8 14-18 8zM84 214l12 2-2 16-12-4z','#c57c33'))},
 {n:'Nilpferd',bg:'#f5d076',c:'#9787b0',l:'#c9bcd8',back:both(e(76,74,14,14,'#9787b0')+e(77,75,7,7,'#e8a9b4')),
  head:head('#9787b0',52,48,112)+e(120,150,50,30,'#ad9ec4')+both(e(102,138,6,5,'#5f5176')+p('M96 164h10v9a5 5 0 0 1-10 0z','#fff'))+ln('M82 160q38 14 76 0','#5f5176',4)},
 {n:'Schwein',bg:'#8dcfe0',c:'#f6a9b4',l:'#fbd0d6',back:both(p('M70 98Q54 62 66 54q26 0 38 20z','#ec8d9c')),
  head:head('#f6a9b4',57,53)+both(e(76,136,10,7,'#f08c9b'))+e(120,136,24,17,'#ec8d9c')+both(e(111,136,4.500,7,'#a94a5c'))+smile(158,13)},
 {n:'Kuh',bg:'#a6d48a',c:'#fdfcf8',l:'#fdfcf8',back:both(p('M84 74Q58 72 58 44q18 14 40 18z','#e9dcc0')+p('M74 88Q30 74 30 94q8 24 44 18z','#fdfcf8')+p('M68 94Q42 86 41 96q8 12 28 8z','#f5b5bf')),
  head:p('M120 64c36 0 54 20 52 48-2 22-16 28-18 44-2 16-16 22-34 22s-32-6-34-22c-2-16-16-22-18-44-2-28 16-48 52-48z','#fdfcf8')+p('M126 65c30 0 48 20 46 46-1 14-8 22-12 30-22-2-34-14-36-34-1-16 6-28 2-42z','#3a2c2a')+e(120,154,38,24,'#f7b8bf')+both(e(106,148,5,6,'#a9545f'))+smile(162,14,'#a9545f'),eye:'cow',
  mark:p('M56 196q22-14 30 8t-34 24zM168 186q20 10 24 34-24 6-28-10z','#3a2c2a')},
 {n:'Hirsch',bg:'#e9a15b',c:'#a8683c',l:'#f0d3ad',back:both(ln('M98 76Q70 64 60 24M74 56Q50 58 40 38M64 40Q74 34 78 16','#6f4a2c',9)+p('M76 98Q36 74 36 94q10 26 42 22z','#a8683c')+p('M70 100Q46 88 46 96q8 12 24 12z','#f0d3ad')),
  head:p('M120 66c34 0 52 18 50 44-2 22-18 32-22 48-3 14-14 20-28 20s-25-6-28-20c-4-16-20-26-22-48-2-26 16-44 50-44z','#a8683c')+both(e(98,97,13,8,'#f0d3ad'))+e(120,154,26,22,'#f0d3ad')+nose(143,INK,12)+smile(162,11)},
 {n:'Frosch',bg:'#f7c65b',c:'#5fae48',l:'#d5eda0',ey:-22,ex:6,hy:-7,back:'',
  head:both(e(91,90,24,25,'#5fae48'))+head('#5fae48',64,46,128)+e(120,152,46,20,'#d5eda0')+both(e(91,90,17,18,'#fff')+e(112,122,2.500,3,'#2f6a24')+e(68,134,8,6,'#8fce6b'))+ln('M72 142q48 28 96 0','#2f6a24',4.500)},
 {n:'Pinguin',bg:'#a7bdf0',c:'#28324a',l:'#fff',back:'',belly:'#fff',
  head:head('#28324a',56,55)+both(e(100,122,28,32,'#fff'))+e(120,148,30,20,'#fff')+both(e(80,140,8,6,'#ffc3bd'))+p('M103 132q17-14 34 0-6 18-17 20-11-2-17-20z','#f59b23')+ln('M105 135q15 7 30 0','#c56f0c',3)}
];

const eyes=(t)=>{const y=112+(t.ey||0),x=97-(t.ex||0);const one=k=>{
  const cx=k?240-x:x,w=t.eye==='w'||(t.eye==='cow'&&k);
  if(t.eye==='cat')return e(cx,y,10,10.5,'#f6d95b')+e(cx,y,4,9,INK)+e(cx-2,y-4,2,2.500,'#fff');
  return (w?e(cx,y,9.5,10.5,'#fff'):'')+e(cx,y,w?6:7,w?7:8.5,INK)+e(cx-2.500,y-3,2.2,2.8,'#fff')};
  return one(0)+one(1)};

const BODY='M42 240c0-46 24-74 78-74s78 28 78 74z';
const suit=(main,lap,tie,extra='')=>p(BODY,main)+extra+p('M88 164h64l-32 72z','#fff')+p('M113 178h14l-3 10 6 32-10 14-10-14 6-32z',tie)+both(p('M90 163l30 75-12 2-16-24-10-2 4-8-14-26z',lap));
let nr=0;
const krug='<path d="M4 9h12v14H4z" fill="#ffc933"/><path d="M16 12h3a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-3" fill="none" stroke="#ffc933" stroke-width="2"/><path d="M3 10a3.500 3.500 0 0 1 2-6 4 4 0 0 1 7-1 3.500 3.500 0 0 1 5 6q-7 3-14 1z" fill="#fff"/><path d="M8 13v7M12 13v7" stroke="#d98a12" stroke-width="1.500"/>';

const TEILE={
 d:[['Bierglas',x=>ln('M210 164h8q10 0 10 10v20q0 10-10 10h-8','#dff0f7',8)+p('M170 148h42l-3 70q0 4-4 4h-28q-4 0-4-4z','#e8f5fa')+p('M174 156h34l-2.500 60h-29z','#f7b126')+p('M180 162h5l1 48h-5zM196 162h5l-1 48h-5z','#ffd36a')+p('M168 158a10 10 0 0 1 4-18 13 13 0 0 1 21-6 11 11 0 0 1 18 7 9 9 0 0 1 1 17q-5 5-11 1-3 9-8 1-12 5-25-2z','#fffaf0')],
  ['Bierflasche',x=>p('M184 112h14v26q0 8 6 14 5 6 5 14v52q0 5-5 5h-26q-5 0-5-5v-52q0-8 5-14 6-6 6-14z','#7a4218')+p('M187 122h3v18q0 8-5 14-4 5-4 12v40h-3v-42q0-8 4-13 5-6 5-12z','#a8652c')+p('M182 106h18v8h-18z','#d8dde3')+p('M184 106v8M188 106v8M192 106v8M196 106v8','none','stroke="#9aa3ad" stroke-width="1.500"')+p('M173 170h36v28h-36z','#fff3d6')+p('M173 170h36v5h-36zM173 193h36v5h-36z','#2f7a4b')+p('M184 128h14v7h-14z','#fff3d6')+`<g transform="translate(182 175) scale(.75)">${krug}</g>`],
  ['Weizenbier',x=>p('M172 124h40q3 30-6 52-5 14-2 42 0 5-5 5h-14q-5 0-5-5 3-28-2-42-9-22-6-52z','#e8f5fa')+p('M175.500 132h33q1 24-7 42-5 14-3 40h-13q2-26-3-40-8-18-7-42z','#ee9f2b')+p('M180 138h5q0 20 6 38 3 12 2 34h-4q1-22-3-34-7-18-6-38z','#ffcb66')+p('M170 134a10 10 0 0 1 3-19 13 13 0 0 1 21-6 11 11 0 0 1 18 7 10 10 0 0 1 2 18q-22 7-44 0z','#fffaf0')]],
 g:[['Keine Brille',()=>''],['Sonnenbrille',t=>{const y=(t.ey||0),x=(t.ex||0);
  return `<g transform="translate(0 ${y})">`+ln(`M${74-x} 106L${62-x} 102M${166+x} 106L${178+x} 102`,'#15151b',6)+ln('M108 105q12-6 24 0','#15151b',6)+[[-x,0],[46+x,1]].map(([o])=>`<g transform="translate(${o} 0)">`+p('M72 98q25-5 50 0 1 6-1 16-4 16-23 16-19 0-24-16-3-10-2-16z','#15151b')+p('M77 103q20-4 40 0 0 5-1 10-4 12-18 12-15 0-19-12-2-6-2-10z','#33405c')+p('M83 104l12-1-9 18q-5-4-6-9z','#7d92bd')+'</g>').join('')+'</g>'}]],
 h:[['Kein Hut',()=>''],['Krone',t=>`<g transform="translate(0 ${t.hy||0})">`+p('M78 80L70 34l24 20 26-32 26 32 24-20-8 46q-42 12-84 0z','#ffc629')+p('M120 22l26 32 24-20-8 46q-20 6-42 6z','#f0a916')+p('M77 72q43 12 86 0l-1 10q-42 12-84 0z','#d98a12')+e(70,33,6,6,'#ffe08a')+e(120,20,7,7,'#ffe08a')+e(170,33,6,6,'#ffe08a')+e(120,66,7,8,'#e5384f')+e(97,62,5,6,'#2f9bd8')+e(143,62,5,6,'#2f9bd8')+'</g>'],
  ['Gentleman-Hut',t=>`<g transform="translate(0 ${t.hy||0})">`+p('M78 74q0-46 16-52 14-6 26 4 12-10 26-4 16 6 16 52z','#4a4048')+p('M120 26q12-10 26-4 16 6 16 52h-24q-2-32-18-48z','#3b3239')+p('M77 60q43 10 86 0l1 16H76z','#b8862f')+p('M44 72q8-8 22-2 54 14 108 0 14-6 22 2-4 20-76 20T44 72z','#4a4048')+p('M50 78q30 10 70 10t70-10q-14 14-70 14t-70-14z','#3b3239')+'</g>']],
 k:[['Ohne Kleidung',t=>p(BODY,t.body||t.c)+(t.body?'':e(120,236,40,46,t.belly||t.l,'opacity=".9"'))+(t.mark||'')],
  ['Anzug',()=>suit('#2b3a5c','#1e2a45','#c0394b')],
  ['Bier-Anzug',()=>{const i='bp'+(++nr);return suit('#1f62c9','#ffc933','#e5384f',`<defs><pattern id="${i}" width="30" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">${krug}</pattern></defs>`+p(BODY,`url(#${i})`))}]]
};
const arm=(t,k)=>{const c=k===1?'#2b3a5c':k===2?'#1f62c9':(t.body||t.c),paw=t.paw||t.c;
  return (k?'':ln('M152 248L174 216','#00000024',34))+ln('M152 248L174 216',k===1?'#354873':k===2?'#2c74e0':c,30)+(k?ln('M165 208L184 224','#fff',9):'')};
const hand=t=>{const c=t.paw||t.c;return p('M170 192q-9 8-5 20 4 10 18 10h12q4-28-25-30z','#0002')+`<g fill="${c}" stroke="#0003" stroke-width="1.500">`+[190,200,210].map((y,i)=>`<rect x="${168-i}" y="${y}" width="${27-i}" height="11" rx="5.500"/>`).join('')+'</g>'};

window.TIER_NAMEN=TIERE.map(t=>t.n);
window.TIER_TEILE=[['a','Tier',TIER_NAMEN],['d','Getränk',TEILE.d.map(x=>x[0])],['g','Brille',TEILE.g.map(x=>x[0])],['h','Hut',TEILE.h.map(x=>x[0])],['k','Kleidung',TEILE.k.map(x=>x[0])]];
window.tierBild=l=>{
  const t=TIERE[l.a]||TIERE[0],q=(k)=>(TEILE[k][l[k]]||TEILE[k][0])[1](t);
  return `<svg class="tier" viewBox="0 0 240 240" aria-hidden="true"><rect width="240" height="240" fill="${t.bg}"/>${t.back}${q('k')}${e(120,176,46,12,'#0002')}${t.head}${eyes(t)}${q('g')}${q('h')}${arm(t,l.k)}${q('d')}${hand(t)}</svg>`;
};
}
