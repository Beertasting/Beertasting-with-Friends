/* Verbindung für den Online-Modus.
   Online.call(name, daten) ruft eine Funktion der Datenbank auf (siehe supabase.sql).
   Ohne Zugang in config.js antwortet stattdessen ein Probelauf auf diesem Gerät. */
{
const C=window.BT_CONFIG||{},live=!!(C.url&&C.key);
const fail=code=>Object.assign(new Error(code),{code});

async function callLive(fn,args){
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),15000);
  let r,text;
  try{
    const headers={'Content-Type':'application/json',apikey:C.key};
    if(C.key.startsWith('eyJ'))headers.Authorization='Bearer '+C.key; // alte Schlüsselform
    r=await fetch(C.url.replace(/\/+$/,'')+'/rest/v1/rpc/'+fn,{method:'POST',headers,body:JSON.stringify(args),signal:stop.signal,cache:'no-store'});
    text=await r.text();
  }catch{throw fail('offline')}finally{clearTimeout(timer)}
  let j=null;try{j=text?JSON.parse(text):null}catch{throw fail('offline')}
  if(!r.ok)throw fail(/^[a-z_]+$/.test(j?.message||'')?j.message:'server');
  return j;
}

/* ---------- Probelauf ---------- */
const KEY='biertasting-probe';
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const id=()=>Math.random().toString(36).slice(2,10);
const code=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const BOTS=[['Anna',{a:3,d:0,g:1,h:0,k:0}],['Ben',{a:7,d:1,g:0,h:2,k:1}],['Clara',{a:12,d:2,g:0,h:0,k:0}]];
const CAT=['taste','smell','look','label'];
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const bots=g=>{const t=Date.now();BOTS.forEach(([name,look],i)=>g.players.push({id:'b'+i+g.id,name,look,ready:false,host:false,bot:i+1,at:t+i*1500}))};
function fresh(){
  const g={id:'probe',code:'PROST',state:'lobby',name:'Probelauf',info:'Zum Ausprobieren',labelLate:true,rev:1,players:[],ratings:{},beers:{
    a1:['Augustiner Lagerbier Hell','Augustiner-Bräu München'],a2:['Tegernseer Hell','Herzoglich Bayerisches Brauhaus Tegernsee'],a3:['Bayreuther Hell','Bayreuther Brauhaus'],
    b1:['Jever Pilsener','Friesisches Brauhaus zu Jever'],b2:['Rothaus Pils','Badische Staatsbrauerei Rothaus']},
    rounds:[{id:'r1',name:'Helles',open:true,beers:['a1','a2','a3']},{id:'r2',name:'Pils',open:true,beers:['b1','b2']}]};
  for(const k in g.beers)g.beers[k]={name:g.beers[k][0],brewery:g.beers[k][1],show:'both',img:''};
  bots(g);g.players[1].host=true;return g;
}
if(!live&&!S?.games)S={games:[fresh()]};
const game=t=>{for(const g of S.games){const p=g.players.find(x=>x.token&&x.token===t);if(p)return{g,p}}throw fail('gone')};
const own=i=>{const g=S.games.find(x=>x.id===i);if(!g)throw fail('gone');return g};
// Erfundene Mitspieler: melden sich nach und nach bereit und bewerten, sobald man selbst fertig ist
function live0(g,p){
  let ch=false;const now=Date.now();
  if(g.state==='lobby'){
    for(const b of g.players)if(b.bot&&!b.ready&&now-(p.at||0)>b.bot*2500){b.ready=true;ch=true}
    if(g.players.some(b=>b.bot&&b.host)&&p.ready&&now-p.readyAt>4000){g.state='running';ch=true}
  }else for(const k in g.ratings){
    const r=g.ratings[k],[pid,bid]=k.split('|');if(pid!==p.id||!/done|skip/.test(r.status))continue;
    for(const b of g.players)if(b.bot&&!g.ratings[b.id+'|'+bid]&&now-r.doneAt>(b.bot-1)*4000){
      const h=hash(b.name+bid),v=c=>Math.round((1.6+(hash(c+h)%33)/10)*10)/10,scores=Object.fromEntries(CAT.map(c=>[c,v(c)]));
      g.ratings[b.id+'|'+bid]=h%7===0?{status:'skip',revealed:false,scores:{},fixes:[]}:{status:'done',revealed:true,scores,fixes:h%5===0?[{scores:{...scores,taste:Math.min(5,Math.round((scores.taste+.7)*10)/10)},at:now}]:[],at:now};ch=true}
  }
  if(ch){g.rev++;keep()}
}
const seen=({id,name,look,ready,host,photo})=>({id,name,look,ready,host,photo:photo?String(hash(photo)):''});
const D={
  bt_host_status:()=>({setup:false}),
  bt_host_login:()=>({token:'probe'}),
  bt_host_logout:()=>null,
  bt_host_save({p_game,p_code,p_tasting:t}){
    const c=code(p_code);if(c.length<4||c.length>12)throw fail('code_bad');
    if(S.games.some(g=>g.code===c&&g.id!==p_game))throw fail('code_taken');
    let g=S.games.find(x=>x.id===p_game);
    if(!g){g={id:p_game,state:'lobby',rev:0,players:[],ratings:{},beers:{}};bots(g);S.games.push(g)}
    const beers={};
    g.rounds=t.rounds.map(r=>({id:r.id,name:r.name,open:r.open,beers:r.beers.map(b=>{beers[b.id]={name:b.name,brewery:b.brewery,show:b.show,img:b.img??g.beers[b.id]?.img??''};return b.id})}));
    Object.assign(g,{code:c,name:t.name,info:t.info,labelLate:t.labelLate,beers});g.rev++;keep();return{code:c};
  },
  bt_host_games:()=>S.games.filter(g=>g.id!=='probe').map(g=>({...g,players:g.players.length,ratings:null,beers:Object.fromEntries(Object.entries(g.beers).map(([k,b])=>[k,{...b,img:undefined,hasImg:!!b.img}]))})),
  bt_host_img:({p_game,p_beer})=>own(p_game).beers[p_beer]?.img||'',
  bt_host_act({p_game,p_act,p_player}){
    const g=own(p_game);
    if(p_act==='start')g.state='running';
    if(p_act==='delete')S.games=S.games.filter(x=>x!==g);
    if(p_act==='kick'){g.players=g.players.filter(x=>x.id!==p_player);for(const k in g.ratings)if(k.startsWith(p_player+'|'))delete g.ratings[k]}
    g.rev++;keep();return null;
  },
  bt_host_show({p_game}){const g=own(p_game);return{rev:g.rev,me:'',code:g.code,state:g.state,name:g.name,info:g.info,labelLate:g.labelLate,rounds:g.rounds,players:g.players.map(seen),
    beers:Object.fromEntries(Object.entries(g.beers).map(([k,b])=>[k,{...b,img:b.img?String(hash(b.img)):''}])),
    ratings:Object.entries(g.ratings).filter(([,r])=>/done|skip/.test(r.status)).map(([k,r])=>({p:k.split('|')[0],b:k.split('|')[1],...r}))}},
  bt_find({p_code}){const g=S.games.find(x=>x.code===code(p_code));return g?{id:g.id,code:g.code,name:g.name,info:g.info,state:g.state,players:g.players.length}:null},
  bt_join({p_code,p_name,p_look,p_host}){
    const g=S.games.find(x=>x.code===code(p_code));if(!g)throw fail('not_found');
    if(g.players.some(x=>x.name.toLowerCase()===p_name.trim().toLowerCase()))throw fail('name_taken');
    const p={id:id(),name:p_name.trim(),look:p_look,ready:false,host:!!p_host&&g.id!=='probe',token:id()+id(),at:Date.now()};
    g.players.push(p);g.rev++;keep();return{game:g.id,player:p.id,token:p.token};
  },
  bt_state({p_token,p_rev}){
    const {g,p}=game(p_token);live0(g,p);if(p_rev===g.rev)return{rev:g.rev};
    const mine=b=>g.ratings[p.id+'|'+b],fin=r=>/done|skip/.test(r?.status);
    return{rev:g.rev,me:p.id,code:g.code,state:g.state,name:g.name,info:g.info,labelLate:g.labelLate,rounds:g.rounds,
      players:g.players.map(seen),
      beers:Object.fromEntries(Object.entries(g.beers).filter(([k])=>mine(k)?.revealed).map(([k,b])=>[k,{...b,img:b.img?String(hash(b.img)):''}])),
      ratings:Object.entries(g.ratings).map(([k,r])=>({p:k.split('|')[0],b:k.split('|')[1],...r})).filter(r=>r.p===p.id||(fin(r)&&fin(mine(r.b))))};
  },
  bt_img({p_token,p_beer}){const {g,p}=game(p_token);return g.ratings[p.id+'|'+p_beer]?.revealed?g.beers[p_beer].img:null},
  bt_profile({p_token,p_name,p_look,p_ready}){
    const {g,p}=game(p_token);if(g.players.some(x=>x!==p&&x.name.toLowerCase()===p_name.toLowerCase()))throw fail('name_taken');
    if(p_ready&&!p.ready)p.readyAt=Date.now();Object.assign(p,{name:p_name,look:p_look,ready:p_ready});g.rev++;keep();return null;
  },
  bt_photo({p_token,p_photo}){const {g,p}=game(p_token);p.photo=p_photo;g.rev++;keep();return null},
  bt_photo_get:({p_token,p_player})=>game(p_token).g.players.find(x=>x.id===p_player)?.photo||'',
  bt_host_photo:({p_game,p_player})=>own(p_game).players.find(x=>x.id===p_player)?.photo||'',
  bt_leave({p_token}){const {g,p}=game(p_token);g.players=g.players.filter(x=>x!==p);g.rev++;if(g.id==='probe')S.games[S.games.indexOf(g)]=fresh();keep();return null},
  bt_rate({p_token,p_beer,p_act,p_scores:s={}}){
    const {g,p}=game(p_token);if(g.state!=='running')throw fail('not_started');
    if(!g.rounds.some(r=>r.open&&r.beers.includes(p_beer)))throw fail('round_closed');
    const r=g.ratings[p.id+'|'+p_beer]||={status:'draft',revealed:false,scores:{},fixes:[]},now=Date.now();
    if(p_act==='draft'){if(r.status==='draft')r.scores=s;else if(r.status==='locked'&&s.label!=null)r.scores.label=s.label;keep();return null}
    if(p_act==='reveal'){if(r.status==='draft'){r.scores={...s};if(g.labelLate)delete r.scores.label;Object.assign(r,{status:g.labelLate?'locked':'done',at:now,doneAt:now})}r.revealed=true}
    if(p_act==='label'&&r.status==='locked')Object.assign(r,{status:'done',scores:{...r.scores,label:s.label},doneAt:now});
    if(p_act==='skip'&&r.status==='draft')Object.assign(r,{status:'skip',scores:{},at:now,doneAt:now});
    if(p_act==='fix')r.fixes.push({scores:s,at:now});
    g.rev++;keep();return D.bt_state({p_token});
  }
};
window.Online={live,
  call:live?callLive:async(fn,args)=>{await new Promise(r=>setTimeout(r,120));return structuredClone(D[fn](structuredClone(args)))},
  resetDemo(){if(!live){S={games:[fresh()]};keep()}}};
}
