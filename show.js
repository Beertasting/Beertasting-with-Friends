/* Große Auswertung ("Bühne"): Show.open({title, round, rounds, people, get, note})
   round: Nummer der Runde oder 0 für das ganze Tasting. get(person, bier) liefert die vier Werte oder null.
   Weiter mit Tippen, Leertaste oder Pfeil, Ton mit M. Manche Folien haben mehrere Schritte (data-s), für die Spannung. */
{
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>v.toFixed(1).replace('.',',');
const r1=v=>Math.round(v*10+1e-9)/10;
const mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
const CATS=[['label','Bestes Etikett','Das Auge trinkt mit.'],['look','Schönste Farbe, bester Schaum','Gut eingeschenkt ist halb gewonnen.'],['smell','Bester Geruch','Nase tief ins Glas.'],['taste','Bester Geschmack','Darum sind wir hier.']];
// Grund, Text, Form
const TONE={green:['#14352a','#fff4d6','#1f4a3b'],amber:['#f6ab1c','#2a1405','#ffc04a'],hop:['#a9dc76','#12301f','#c1ea97'],brick:['#cf3b23','#fff4d6','#e25a3f'],foam:['#fff4d6','#2a1405','#ffe4a3'],stout:['#24120a','#ffd98a','#40241a'],sky:['#8fcfe6','#0f2f3d','#aee0f1']};
const CAP='<svg class="cap K" viewBox="-100 -100 200 200" aria-hidden="true"><path d="'+(()=>{let d='';for(let i=0;i<=168;i++){const a=i/168*2*Math.PI,r=90+7*Math.cos(21*a);d+=(i?'L':'M')+(r*Math.cos(a)).toFixed(1)+' '+(r*Math.sin(a)).toFixed(1)}return d})()+'z"/></svg>';
const caps=CAP.replace(' K','')+CAP.replace('K','b');
const bubbles=[...Array(16)].map((_,i)=>`<i class="bub" style="left:${(i*37)%100}%;width:${2+(i*7)%9}vmin;height:${2+(i*7)%9}vmin;animation-duration:${7+(i*5)%9}s;animation-delay:-${(i*3)%11}s"></i>`).join('');
const glass=(v,ink)=>{const h=118*Math.max(.3,v/5);return `<svg viewBox="0 0 130 170" aria-hidden="true"><path d="M96 52h12a15 15 0 0 1 15 15v34a15 15 0 0 1-15 15H96" fill="none" stroke="${ink}" stroke-width="10"/><path d="M16 ${152-h}h82l-3 ${h}q0 8-8 8H27q-8 0-8-8z" fill="#f2a01c"/><path d="M34 ${168-h}v${h-30}M56 ${168-h}v${h-30}M78 ${168-h}v${h-30}" stroke="#ffd06b" stroke-width="8" stroke-linecap="round"/><path d="M11 ${156-h}a15 15 0 0 1 6-28 20 20 0 0 1 32-9 18 18 0 0 1 30 2 16 16 0 0 1 23 34q-9 8-18 0-7 13-18 1-11 10-21 0-12 12-22 0-6 5-12 0z" fill="#fff"/><path d="M14 26h86l-5 126q0 10-10 10H29q-10 0-10-10z" fill="none" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/></svg>`};

function compute(o){
  const all=o.rounds.flatMap((r,i)=>r.beers.map(b=>({b,round:i,r}))).map(x=>{
    const s=o.people.map(p=>({p,v:o.get(p.id,x.b.id)})).filter(y=>y.v&&CATS.every(([k])=>typeof y.v[k]==='number'));
    if(!s.length)return null;
    const m=Object.fromEntries(CATS.map(([k])=>[k,mean(s.map(y=>y.v[k]))])),t=s.map(y=>({p:y.p,v:y.v.taste})).sort((a,b)=>b.v-a.v),mt=m.taste;
    return {...x,n:s.length,cat:Object.fromEntries(CATS.map(([k])=>[k,r1(m[k])])),total:r1(mean(Object.values(m))),taste:t,span:t[0].v-t.at(-1).v,dev:Math.sqrt(mean(t.map(y=>(y.v-mt)**2)))};
  }).filter(Boolean);
  const rank=(l,f)=>{const a=l.map(x=>({...x,v:f(x)})).sort((p,q)=>q.v-p.v);a.forEach((x,i)=>x.rank=i&&a[i-1].v===x.v?a[i-1].rank:i+1);return a};
  return {all,rank,total:rank(all,x=>x.total),fight:all.filter(x=>x.n>1&&x.span>=.5).sort((p,q)=>q.span-p.span||q.dev-p.dev)};
}
const names=l=>l.map(x=>esc(x.b.name)).join(' <span style="opacity:.6">&</span> ');
const shot=(x,ink)=>x.b.img?`<img src="${esc(x.b.img)}" alt="">`:glass(x.v??x.total,ink);
const slide=(tone,body,steps=0,deco=caps,fx='')=>({tone,body,steps,deco,fx});

function build(o){
  const c=compute(o),out=[],whole=!o.round,cnt=c.all.reduce((s,x)=>s+x.n,0),many=c.all.length;
  const stat=(n,t)=>`<div><b data-n="${n}">${n}</b><span>${t}</span></div>`;
  out.push(slide('green',`<h2>${whole?esc(o.title):`Runde ${o.round}`}</h2><p class="big">${whole?'Das war unser Tasting':esc(o.rounds[0].name||'Auswertung')}</p>
    <div class="nums">${stat(many,many===1?'Bier':'Biere')}${whole&&o.rounds.length>1?stat(o.rounds.length,'Runden'):stat(o.people.length,'Verkoster')}${stat(cnt,cnt===1?'Urteil':'Urteile')}</div>
    <div class="faces">${o.people.map((p,i)=>`<i style="animation-delay:${1.5+i*.09}s">${p.pic}</i>`).join('')}</div><p class="lead">${esc(o.note)}</p>`,0,bubbles));
  if(whole&&o.rounds.length>1)out.push(slide('foam',`<h2>Die Sieger der Runden</h2><div class="next2">${o.rounds.map((r,i)=>{const w=c.rank(c.all.filter(x=>x.round===i),x=>x.total).filter(x=>x.rank===1);return `<div class="line" data-s="${i+1}"><b>${i+1}</b><span><span style="opacity:.7;font-size:.75em;display:block">${esc(r.name)}</span><b>${w.length?names(w):'Noch keine Bewertung'}</b></span><b>${w.length?num(w[0].v):'–'}</b></div>`}).join('')}</div>`,o.rounds.length));
  CATS.forEach(([k,title,sub],i)=>{
    const l=c.rank(c.all,x=>x.cat[k]),w=l.filter(x=>x.rank===1),rest=l.filter(x=>x.rank>1).slice(0,2),tone=['sky','foam','hop','amber'][i],ink=TONE[tone][1];
    out.push(slide(tone,`<div><h2>${title}</h2><p class="lead" style="margin-top:.5em">${sub}</p></div>
      <div class="duo"><div class="winner" data-s="1"><p class="big">${names(w)}</p>${w.length===1&&w[0].b.brewery?`<p class="brew">${esc(w[0].b.brewery)}</p>`:w.length>1?'<p class="brew">Gleichstand!</p>':''}<span class="pt">${num(w[0].v)}</span></div><div class="shot" data-s="1">${shot(w[0],ink)}</div><div class="wait" data-until="1" aria-hidden="true"><i></i><i></i><i></i></div></div>
      ${rest.length?`<div class="next2">${rest.map((x,j)=>`<div class="line" style="animation-delay:${.9+j*.15}s" data-s="1"><b>${x.rank}</b><span>${esc(x.b.name)}</span><b>${num(x.v)}</b></div>`).join('')}</div>`:''}`,1));
  });
  if(c.fight.length){
    const f=c.fight[0],hi=f.taste[0],lo=f.taste.at(-1),row=[];
    // Gesichter mit fast gleichem Wert übereinander stellen
    const pts=f.taste.map(y=>{let h=0;while(row.some(z=>z.h===h&&Math.abs(z.v-y.v)<.42))h++;row.push({h,v:y.v});return{...y,h}});
    out.push(slide('brick',`<h2>Das Streitbier</h2><p class="lead" data-until="1">Hier wart ihr euch beim Geschmack gar nicht einig.</p><p class="big" data-s="1">${esc(f.b.name)}</p>
      <div class="scale5" data-s="1">${[0,1,2,3,4,5].map(n=>`<small style="left:${n*20}%">${n}</small>`).join('')}${pts.map(y=>`<span class="pp" style="--v:${y.v};--lift:calc(${Math.min(y.h,2)}*max(30px,calc(5*var(--u))))"><i>${y.p.pic}</i></span>`).join('')}</div>
      <div class="clash" data-s="1"><div><i>${hi.p.pic}</i>${esc(hi.p.name)} <b>${num(hi.v)}</b></div><div><i>${lo.p.pic}</i>${esc(lo.p.name)} <b>${num(lo.v)}</b></div></div>
      ${c.fight.length>1?`<p class="lead" data-s="1">Auch umstritten: ${c.fight.slice(1,3).map(x=>esc(x.b.name)).join(', ')}</p>`:''}`,1,bubbles));
  }
  // Podest: gleicher Wert, gleicher Platz. Aufgedeckt wird von hinten.
  const top=c.total.slice(0,3),place=[top[1],top[0],top[2]],n=top.length;
  out.push(slide('stout',`<h2>${whole?'Das beste Bier des Tastings':'Das beste Bier der Runde'}</h2><p class="lead">Etikett, Farbe und Schaum, Geruch und Geschmack zählen gleich viel.</p><div class="podium">${place.map((x,i)=>{if(!x)return '<div></div>';const at=n-top.indexOf(x);
    return `<div class="${x.rank===1?'one':''}" data-s="${at}"><div class="up"><span class="pc">${shot(x,'#ffd98a')}</span><span>${esc(x.b.name)}</span></div><div class="blk" style="--h:${[15,21,10][i]}">${num(x.v)}<small>Platz ${x.rank}</small></div></div>`}).join('')}</div>`,n,bubbles,'conf'));
  const cols=c.total.length>8?2:1,fs=Math.max(1.35,Math.min(2.4,2.4*(cols>1?16:8)/Math.max(c.total.length,cols>1?16:8)));
  if(c.total.length>3)out.push(slide('hop',`<h2>Alle Biere im Überblick</h2><div class="lst" style="--c:${cols};--fs:${fs}">${c.total.slice(0,30).map((x,i)=>`<div class="line" style="animation-delay:${.6+i*.06}s"><b>${x.rank}</b><span>${esc(x.b.name)}</span><b>${num(x.v)}</b></div>`).join('')}</div>`));
  const win=k=>names(c.rank(c.all,x=>x.cat[k]).filter(x=>x.rank===1)),card=(t,b,tone,cls='',i=0)=>`<div class="${cls}" style="--c:${TONE[tone][0]};--k:${TONE[tone][1]};animation-delay:${.5+i*.12}s"><small>${t}</small><b>${b}</b></div>`;
  out.push(slide('green',`<div class="poster">${card(whole?esc(o.title)+': Gesamtsieger':`Sieger der Runde ${o.round}`,names(c.total.filter(x=>x.rank===1)),'amber','first')}${card('Geschmack',win('taste'),'foam','',1)}${card('Geruch',win('smell'),'hop','',2)}${card('Farbe und Schaum',win('look'),'sky','',3)}${card('Etikett',win('label'),'stout','',4)}${c.fight.length?card('Streitbier',esc(c.fight[0].b.name),'brick','',5):''}</div><h2>${whole?'Prost, bis zum nächsten Mal!':'Prost auf diese Runde!'}</h2>`,0,bubbles));
  return out;
}

let box,list=[],at=0,step=0,back=null;
const I={x:'<path d="M6 6l12 12M18 6L6 18"/>',m:'<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path class="an" d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/><path class="aus" d="M16 9.500l5 5M21 9.500l-5 5"/>',l:'<path d="M15 5l-7 7 7 7"/>',r:'<path d="M9 5l7 7-7 7"/>',f:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'};
const btn=(a,l)=>`<button type="button" data-x="${a}" aria-label="${l}"><svg viewBox="0 0 24 24" aria-hidden="true">${I[a]}</svg></button>`;
// Große Namen so weit verkleinern, dass die Folie auf den Bildschirm passt
function fit(d){
  const b=d.querySelector('.body'),room=()=>{const s=getComputedStyle(d);return d.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom)};
  const big=[...d.querySelectorAll('.big')];let i=0;
  for(const e of big){let s=parseFloat(getComputedStyle(e).fontSize),min=Math.max(30,s*.6);while(i++<40&&s>min&&(e.scrollWidth>e.clientWidth+1||b.scrollHeight>room())){s*=.94;e.style.fontSize=s+'px'}}
  if(b.scrollHeight>room()+1){b.style.zoom=Math.max(.5,room()/b.scrollHeight)}
}
function steps(d){for(const e of d.querySelectorAll('[data-s]'))e.classList.toggle('hid',+e.dataset.s>step);for(const e of d.querySelectorAll('[data-until]'))e.style.display=step>=+e.dataset.until?'none':''}
function confetti(){const c=document.createElement('div');c.className='conf';c.innerHTML=[...Array(90)].map((_,i)=>`<i style="left:${Math.random()*100}%;background:${['#f6ab1c','#a9dc76','#fff4d6','#cf3b23','#8fcfe6'][i%5]};--x:${Math.random()*30-15}vw;--r:${Math.random()*1400-700}deg;animation-duration:${2.4+Math.random()*2.6}s;animation-delay:${Math.random()*1.2}s"></i>`).join('');box.append(c);setTimeout(()=>c.remove(),6500)}
function paint(fresh){
  const s=list[at],[g,t,d]=TONE[s.tone],old=[...box.querySelectorAll('.sl-d')];
  const e=document.createElement('section');e.className='sl-d'+(fresh?' in':'');e.style.cssText=`--g:${g};--t:${t};--d:${d}`;e.innerHTML=`<div class="deco">${s.deco}</div><div class="body" aria-live="polite">${s.body}</div>`;
  box.querySelector('.conf')?.remove();for(const x of e.querySelectorAll('p[data-until]'))x.style.display='none';
  box.querySelector('.stage').append(e);fit(e);steps(e);
  // Zahlen hochzählen
  if(fresh&&!matchMedia('(prefers-reduced-motion:reduce)').matches)for(const x of e.querySelectorAll('[data-n]')){const n=+x.dataset.n,t0=performance.now()+900;const f=now=>{const k=Math.min(1,Math.max(0,(now-t0)/900));x.textContent=Math.round(n*(1-(1-k)**3));if(k<1&&x.isConnected)requestAnimationFrame(f)};requestAnimationFrame(f)}
  setTimeout(()=>old.forEach(x=>x.remove()),fresh?1000:0);
  box.style.color=t;box.querySelector('.bar5').innerHTML=list.map((_,i)=>`<i class="${i<=at?'on':''}"></i>`).join('');
}
function next(){
  Music.arm();
  if(step<list[at].steps){step++;const s=list[at],last=step===s.steps;Music.hit(!last?Math.min(1,Math.max(0,step-1)):s.fx==='conf'?3:2);mood();steps(box.querySelector('.sl-d:last-child'));if(list[at].fx==='conf'&&step===list[at].steps)confetti();return}
  if(at<list.length-1){at++;step=0;paint(true);mood()}
}
// Spannung, solange auf der Folie noch etwas verdeckt ist; nach dem Podest wird gefeiert
function mood(){const s=list[at],p=list.findIndex(x=>x.fx==='conf');if(step<s.steps)Music.set('tension',step);else Music.set(at>=p?'party':'groove')}
function prev(){if(at>0){at--;step=list[at].steps;paint(false)}else{step=0;paint(false)}mood()}
function close(){if(!box)return;const m=Show.on;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});box.remove();box=null;Show.on=false;if(m)Music.stop();document.removeEventListener('keydown',keys,true);removeEventListener('resize',again);document.documentElement.style.overflow='';back?.isConnected&&back.focus()}
const full=()=>document.fullscreenElement?document.exitFullscreen().catch(()=>{}):box.requestFullscreen?.().catch(()=>{});
const sound=()=>box.classList.toggle('still',!Music.toggle());
let rz;const again=()=>{clearTimeout(rz);rz=setTimeout(()=>box&&paint(false),200)};
function keys(e){
  if(e.key==='Escape')close();
  else if(e.key==='ArrowLeft'||e.key==='PageUp')prev();
  else if(['ArrowRight','PageDown',' ','Enter'].includes(e.key)){if(e.target.closest?.('.ctl5')&&/^( |Enter)$/.test(e.key))return;next()}
  else if(e.key==='f')full();
  else if(e.key==='m')sound();
  else return;
  e.preventDefault();e.stopPropagation();
}
window.Show={on:false,open(o){
  close();back=document.activeElement;list=build(o);at=0;step=0;Show.on=true;
  box=document.createElement('div');box.id='show';box.tabIndex=-1;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Große Auswertung');
  box.innerHTML=`<div class="stage"></div><div class="bar5" aria-hidden="true"></div><div class="ctl5">${btn('l','Zurück')}${btn('r','Weiter')}${btn('m','Musik an oder aus')}${document.fullscreenEnabled?btn('f','Vollbild'):''}${btn('x','Schließen')}</div>`;
  document.body.append(box);document.documentElement.style.overflow='hidden';
  box.addEventListener('click',e=>{e.stopPropagation();const a=e.target.closest('[data-x]')?.dataset.x;if(a)({l:prev,r:next,f:full,x:close,m:sound})[a]();else e.clientX<innerWidth*.25?prev():next()});
  document.addEventListener('keydown',keys,true);addEventListener('resize',again);
  box.classList.toggle('still',!Music.on);Music.start();
  paint(true);mood();box.focus({preventScroll:true});document.fonts?.load('900 40px Archivo').then(()=>box&&at===0&&fit(box.querySelector('.sl-d:last-child'))).catch(()=>{});
}};
}
