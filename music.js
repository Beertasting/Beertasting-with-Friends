/* Musik der großen Auswertung. Wird im Browser live erzeugt, es gibt keine Tondatei und keine fremden Rechte.
   Stimmungen: groove (läuft), tension (gleich kommt eine Auflösung), party (nach dem Gesamtsieger).
   hit(n) ist der Akzent beim Aufdecken: 0 und 1 = Zwischenschritt, 2 = Sieger, 3 = Gesamtsieger mit Fanfare. */
{
const hz=n=>440*2**((n-69)/12);
// Akkorde als [Bass, Töne...], ein Takt je Akkord
const SONG={groove:[[38,62,65,69],[34,62,65,70],[41,60,65,69],[36,60,64,67]],tension:[[38,62,65,69],[38,62,67,70],[38,61,64,69],[38,63,67,70]],party:[[38,62,66,69],[35,62,66,71],[43,62,67,71],[45,61,64,69]]};
function engine(ctx,dest){
  const bus=ctx.createGain(),wet=ctx.createGain(),comp=ctx.createDynamicsCompressor(),rev=ctx.createConvolver();
  comp.threshold.value=-16;comp.ratio.value=5;bus.connect(comp);wet.connect(rev);rev.connect(comp);comp.connect(dest);
  // Hall aus abklingendem Rauschen
  const len=ctx.sampleRate*1.8|0,ir=ctx.createBuffer(2,len,ctx.sampleRate);for(const c of [0,1]){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len)**2.6*.5}rev.buffer=ir;
  const nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  const env=(t,a,peak,d,send=0)=>{const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(bus);if(send){const s=ctx.createGain();s.gain.value=send;g.connect(s);s.connect(wet)}return g};
  const osc=(type,f,t,dur,to,det=0)=>{const o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=det;o.connect(to);o.start(t);o.stop(t+dur);return o};
  const lp=(f,to,type='lowpass',q=.7)=>{const x=ctx.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;x.connect(to);return x};
  const noise=(t,dur,to)=>{const s=ctx.createBufferSource();s.buffer=nb;s.loop=true;s.connect(to);s.start(t,Math.random());s.stop(t+dur)};
  const kick=(t,v=.8)=>osc('sine',135,t,.4,env(t,.003,v,.32)).frequency.exponentialRampToValueAtTime(44,t+.11);
  const drum=(t,v,f=73)=>{osc('sine',f*1.5,t,.7,env(t,.004,v,.55,.35)).frequency.exponentialRampToValueAtTime(f,t+.06);noise(t,.06,lp(400,env(t,.002,v*.35,.05)))};
  const clap=(t,v=.3)=>noise(t,.25,lp(1700,env(t,.002,v,.16,.3),'bandpass',.8));
  const hat=(t,v=.08,d=.04)=>noise(t,d+.05,lp(8000,env(t,.001,v,d),'highpass'));
  const tock=(t,f,v)=>osc('square',f,t,.05,lp(2600,env(t,.001,v,.035,.3)));
  const bass=(t,n,d,v=.3)=>{const f=lp(420,env(t,.01,v,d));osc('sawtooth',hz(n),t,d+.05,f);osc('sine',hz(n),t,d+.05,f)};
  const pluck=(t,n,v=.09)=>{const f=lp(2600,env(t,.004,v,.24,.6));osc('triangle',hz(n),t,.3,f);osc('square',hz(n+12),t,.3,f,4)};
  const pad=(t,ns,d,v,cut)=>{const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.35);g.gain.setValueAtTime(v,t+d-.1);g.gain.linearRampToValueAtTime(.0001,t+d+.35);g.connect(bus);const s=ctx.createGain();s.gain.value=.5;g.connect(s);s.connect(wet);const f=lp(cut,g);for(const n of ns)for(const x of [-7,7])osc('sawtooth',hz(n),t,d+.4,f,x)};
  const brass=(t,ns,d,v=.1)=>{for(const n of ns){const f=lp(700,env(t,.03,v,d,.5));f.frequency.setValueAtTime(700,t);f.frequency.linearRampToValueAtTime(3200,t+.08);f.frequency.exponentialRampToValueAtTime(900,t+d);for(const x of [-6,6])osc('sawtooth',hz(n),t,d+.1,f,x)}};
  const crash=(t,v=.22)=>noise(t,2.6,lp(4200,env(t,.002,v,2.2,.3),'highpass'));
  const riser=(t,d,v)=>{const g=ctx.createGain(),f=lp(300,g,'bandpass',1.6);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+d);g.gain.linearRampToValueAtTime(.0001,t+d+.08);g.connect(bus);f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(5200,t+d);noise(t,d+.1,f)};
  let mode='groove',step=0,heat=0,at=ctx.currentTime+.08;
  const beat=()=>60/{groove:106,tension:92+Math.min(3,heat)*8,party:118}[mode]/4; // Länge einer Sechzehntel
  function play(t){
    const s=step%16,bar=step/16|0,c=SONG[mode][bar%4],[b,...ch]=c,q=beat();
    if(s===0)pad(t,mode==='tension'?ch.map(n=>n-12).concat(ch[2]):ch,q*16,mode==='tension'?.028+.006*Math.min(3,bar+heat):.026,mode==='tension'?700+260*Math.min(5,bar+heat):1500);
    if(mode==='tension'){
      const hot=Math.min(6,bar+heat*2);
      if(s===0||s===3)drum(t,s?.34:.5);                                            // Herzschlag
      if(s%4===0)tock(t,s%8?1150:1500,.05);                                       // Uhr
      if(s%2===0)bass(t,b,q*1.6,.13+.012*hot);
      if(bar>0&&s%2===0)osc('sawtooth',hz(ch[(s/2)%3]),t,q*1.5,lp(900+hot*200,env(t,.02,.035+.005*hot,q*1.4,.6))); // Streicher
      if(bar%4===3)drum(t,.06+s*.014,98);                                         // Wirbel
      if(bar%4===2&&s===0)riser(t,q*32,.05);
    }else{
      const p=mode==='party';
      if(s%4===0)kick(t,p?.75:.6);
      if(s===4||s===12)clap(t,p?.34:.24);
      if(s%4===2)hat(t,.09,.06);else if(p)hat(t,.035);
      if(s%4===2||s===7||(p&&s===15))bass(t,b+(s===7?12:0),q*1.7,.3);
      const arp=[0,1,2,1,0,2,1,2];if(p||bar%2||s%2===0)pluck(t,ch[arp[s%8]]+(p&&s>7?12:0),p?.075:.06);
      if(p&&(s===0||s===6))brass(t,ch,q*2.4,.032);
    }
  }
  return {
    tick(until){while(at<until){play(at);at+=beat();step++}},
    set(m,h=0){if(m===mode&&h===heat)return;if(m!==mode)step=0;mode=m;heat=h},
    hit(n,t=ctx.currentTime+.02){
      drum(t,.8);crash(t,n>1?.24:.1);
      if(n<2)brass(t,n?[60,64,67,72]:[58,62,65,70],.7,.07);
      if(n===2){brass(t,[62,66,69,74],1.3,.08);kick(t,.8)}
      if(n===3)[[0,[62,66,69],.16],[.2,[62,66,69],.16],[.4,[62,66,69],.16],[.6,[66,69,74],.5],[1.1,[64,69,73],.28],[1.4,[69,74,78,81],1.9]].forEach(([d,ns,l])=>{brass(t+d,ns,l+.15,.085);drum(t+d,.45);if(d===1.4){crash(t+d,.26);kick(t+d,.9)}});
      at=t+(n===3?2.05:n===2?.62:.5);step=0;
    }
  };
}
const KEY='biertasting-musik';
let ctx,vol,eng,timer,on=true;try{on=localStorage.getItem(KEY)!=='aus'}catch{}
const LOUD=.55,fade=(v,s)=>{const g=vol.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+s)};
window.Music={engine,
  get on(){return on},
  // Browser erlauben Ton erst nach einem Tippen, darum direkt im Klick aufrufen
  arm(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ctx||=new C();if(ctx.state!=='running')ctx.resume().catch(()=>{})}catch{}},
  start(){
    if(!ctx)return;clearInterval(timer);vol?.disconnect();vol=ctx.createGain();vol.gain.value=0;vol.connect(ctx.destination);eng=engine(ctx,vol);
    const e=eng;timer=setInterval(()=>{if(ctx.state==='running'&&!document.hidden)e.tick(ctx.currentTime+.18)},40);fade(on?LOUD:0,1.5);
  },
  set(m,h){eng?.set(m,h)},hit(n){eng?.hit(n)},
  toggle(){on=!on;try{localStorage.setItem(KEY,on?'an':'aus')}catch{}if(ctx&&vol)fade(on?LOUD:0,.3);return on},
  stop(){if(!eng)return;clearInterval(timer);fade(0,.6);const v=vol;setTimeout(()=>{v.disconnect();if(!Show.on)ctx.suspend().catch(()=>{})},800);eng=null;vol=null}
};
document.addEventListener('visibilitychange',()=>{if(ctx&&eng)document.hidden?ctx.suspend():ctx.resume()});
}
