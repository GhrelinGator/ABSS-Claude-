// Small boxes for real minds: the sim's own memory and choice code, 100 founders' dials, nothing else of the world.
//   node box.ts <root> <kind> <steps> <seed>      env: RULE=0|1 (credit the act before with what the next act is expected to bring)
// kinds: one chain yoked chain3 | pair ring | luck drip
const root=process.argv[2]+'/src/sim/'; const kindOf=process.argv[3]; const STEPS=Number(process.argv[4]); const seed=Number(process.argv[5]??11);
const RULE=0; (globalThis as any).__RULE=Number(process.env.RULE??0); const TAG=process.env.RULE??'0';
const { defaultConfig, validateConfig } = await import(root+'config.ts');
const { SIM_PIPELINE } = await import(root+'pipeline.ts');
const { createSim, stepSim } = await import(root+'sim.ts');
const { createMemory } = await import(root+'mind/memory.ts');
const { Candidates, choose, PREDICTION_LENGTH } = await import(root+'mind/choice.ts');
const { Percepts, PerceptSource } = await import(root+'mind/perception.ts');
const { CueKind, cue, SELF_CUE } = await import(root+'mind/cues.ts');
const { ACT_COLUMNS:C, Act } = await import(root+'mind/acts.ts');
const { CHANNELS, Channel } = await import(root+'mind/interoception.ts');
const { STREAM_WORDS } = await import(root+'core/rng.ts');
const raw=JSON.parse(JSON.stringify(defaultConfig(seed))); raw.founders={count:100,radiusM:3000}; raw.world.widthCells=64; raw.world.heightCells=64;
const sim=createSim(validateConfig(raw),SIM_PIPELINE); stepSim(sim,1);
const ag=sim.state.agents; const slots:number[]=[]; for(let i=0;i<ag.highWater;i++) if(ag.alive.data[i]===1) slots.push(i);
for(const c of ag.columns) if(c.category==='learned') c.data.fill(0);
const mem=createMemory(sim); mem.refresh();
const col=(n:string)=>ag.column(n).data; const kind=col(C.actKind.name),acue=col(C.actCue.name),adr=col(C.actDrives.name),rng=col('rng'),thl=col('traceHalfLife'),epiCr=col('epiCredit'),epiNext=col('epiNext'),epiKey=col('epiKey');
const REC=ag.column('epiKey').width; kind.fill(0);
const K=(n:number)=>cue(CueKind.CLASS,n); const L1=K(40),LIT=K(41),UNLIT=K(42),L0=K(45),GIVE=K(50),HURT=K(51),L1A=K(52); const DUM=[43,44,46,47,48,49].map(K);
const look=new Percepts(); look.light=cue(CueKind.LIGHT,2); look.dayLength=cue(CueKind.DAY_LENGTH,1); look.warmth=cue(CueKind.WARMTH,1); look.place=cue(CueKind.PLACE,77);
const cands=new Candidates(); const scratch=new Float64Array(PREDICTION_LENGTH); const d=new Float64Array(CHANNELS);
const RISE=Number(process.env.RISE??0.1), MEAL=Number(process.env.MEAL??0.4);
let u=(seed*2654435761)>>>0; const U=()=>{u=(u+0x6d2b79f5)>>>0;let t=u;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
const n=slots.length; const z=slots.map(()=>({h:0.5,f:0.1,p:0,lit:kindOf==='one',armed:false})); const chose=new Array(n).fill(0), choseAct=new Array(n).fill(0);
const CUT=[0,50,200,500,1000,2000,4000,8000,1e9]; const T=CUT.map(()=>({steps:0,free:0,l1:0,l0:0,dum:0,meals:0,h:0,give:0,hurt:0,both:0,pairs:0}));
const HIST=100; const hist=slots.map(()=>new Map<number,number>()); const ritual:any[]=[];
const social=kindOf==='pair'||kindOf==='ring'; const lucky=kindOf==='luck'||kindOf==='drip';
sim.state.tick=200;
for(let t=0;t<STEPS;t++){
  const b=T[CUT.findIndex((x,i)=>t>=x&&t<CUT[i+1])];
  for(let i=0;i<n;i++){
    const s=slots[i],q=z[i]; d.fill(0); d[Channel.HUNGER]=q.h; d[Channel.FATIGUE]=q.f; d[Channel.PAIN]=q.p;
    mem.learn(s,look,d,0,0); mem.begin(s,look); cands.n=0;
    const A=(a:number,c:number)=>cands.add(a,c,PerceptSource.CELL,1,0,0,0);
    if(social){ A(Act.TOUCH,GIVE); A(Act.TOUCH,HURT); for(const x of DUM.slice(0,2)) A(Act.TOUCH,x); }
    else if(lucky) for(const x of DUM) A(Act.TOUCH,x);
    else { A(Act.TOUCH,kindOf==='chain3'&&q.armed?L1A:L1); A(Act.CONSUME,q.lit?LIT:UNLIT); for(const x of DUM) A(Act.TOUCH,x); if(kindOf==='chain3') A(Act.TOUCH,L0); }
    A(Act.REST,SELF_CUE);
    mem.offers?.(s,cands); const k=choose(cands,mem,d,0,scratch,rng,s*STREAM_WORDS,mem.dials); const a=cands.act[k],c=cands.cue[k];
    if(RULE){ const r=(epiNext[s]+REC-1)%REC; if(epiKey[s*REC+r]!==0&&thl[s]>0){ const e=RULE*Math.pow(2,-(1/3)/thl[s]); for(let ch=0;ch<CHANNELS;ch++) epiCr[(s*REC+r)*CHANNELS+ch]+=e*cands.predicted[k*CHANNELS+ch]; } }
    kind[s]=a; acue[s]=c; for(let ch=0;ch<CHANNELS;ch++) adr[s*CHANNELS+ch]=d[ch];
    chose[i]=c; choseAct[i]=a;
    b.steps++; b.h+=q.h;
    if(!social&&!lucky&&!q.lit){ b.free++; if(c===L1||c===L1A) b.l1++; else if(c===L0) b.l0++; else if(DUM.includes(c)) b.dum++; }
    if(social){ if(c===GIVE) b.give++; else if(c===HURT) b.hurt++; }
    if(lucky) hist[i].set(c,(hist[i].get(c)??0)+1);
  }
  for(let i=0;i<n;i++){
    const q=z[i],a=choseAct[i],c=chose[i];
    q.h=Math.min(1,q.h+RISE); q.p*=0.5; if(a===Act.REST) q.f=Math.max(0,q.f-0.05); else q.f=Math.min(1,q.f+0.01);
    if(kindOf==='one'||kindOf==='chain'||kindOf==='yoked'||kindOf==='chain3'){
      if(a===Act.CONSUME&&q.lit){ q.h=Math.max(0,q.h-MEAL); b.meals++; if(kindOf!=='one') q.lit=false; }
      if(kindOf==='chain'&&c===L1) q.lit=true; if(kindOf==='yoked'&&!q.lit&&U()<0.2) q.lit=true;
      if(kindOf==='chain3'){ if(c===L0) q.armed=true; else if(c===L1A){ q.lit=true; q.armed=false; } }
    } else if(social){
      const from=kindOf==='pair'?(i^1):(i+n-1)%n; if(from<n){ if(chose[from]===GIVE){ q.h=Math.max(0,q.h-MEAL); b.meals++; } else if(chose[from]===HURT) q.p=Math.min(1,q.p+0.3); }
      if(kindOf==='pair'&&(i&1)===0){ b.pairs++; if(c===GIVE&&chose[i^1]===GIVE) b.both++; }
    } else if(lucky){ if(kindOf==='luck'){ if(U()<0.2){ q.h=Math.max(0,q.h-0.5); b.meals++; } } else { q.h=Math.max(0,q.h-0.1); } }
  }
  if(lucky&&(t+1)%HIST===0){ const tops=hist.map((m)=>{let k=0,v=0;let tot=0;for(const [kk,vv] of m){tot+=vv;if(kk!==SELF_CUE&&vv>v){v=vv;k=kk;}}return[k,v/tot];}); ritual.push(tops); for(const m of hist) m.clear(); }
  sim.state.tick+=2;
}
const pc=(x:number,y:number)=>y?(100*x/y).toFixed(1):'-';
for(let i=0;i<CUT.length-1;i++){ const b=T[i]; if(!b.steps) continue; const w=`${CUT[i]}-${Math.min(CUT[i+1],STEPS)}`;
  if(social) console.log(kindOf,'rule',TAG,'seed',seed,w,`feed ${pc(b.give,b.steps)}% hurt ${pc(b.hurt,b.steps)}% both feed ${pc(b.both,b.pairs)}% (by chance ${pc((b.give/b.steps)**2,1)}%) hunger ${(b.h/b.steps).toFixed(2)}`);
  else if(!lucky) console.log(kindOf,'rule',TAG,'seed',seed,w,`first lever ${pc(b.l1,b.free)}% dummy ${pc(b.dum/DUM.length,b.free)}%${kindOf==='chain3'?` lever before it ${pc(b.l0,b.free)}%`:''} meals/100 ${pc(b.meals,b.steps)} hunger ${(b.h/b.steps).toFixed(2)}`); }
if(lucky){ const mean=(a:number[])=>a.reduce((x,y)=>x+y,0)/a.length; let same=0,m=0; for(let r=1;r<ritual.length;r++) for(let i=0;i<n;i++){ m++; if(ritual[r][i][0]===ritual[r-1][i][0]) same++; }
  const last=ritual[ritual.length-1]; const kinds=new Map<number,number>(); for(const [k] of last) kinds.set(k,(kinds.get(k)??0)+1);
  console.log(kindOf,'rule',TAG,'seed',seed,'favourite pointless act, share of 100 choices, by hundred:',ritual.map((r:any)=>(100*mean(r.map((x:any)=>x[1]))).toFixed(0)).slice(0,40).join(' '),'| same favourite as the hundred before',pc(same,m)+'%','| favourites at the end',[...kinds.values()].sort((a,b)=>b-a).join('/')); }
