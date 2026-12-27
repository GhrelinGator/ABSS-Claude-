// The Leicester experiment (Colman, Pulford, Omtzigt & al-Nowaihi 2010, Experiment 1) with these minds in the chairs.
// Players in a ring; two buttons; one makes the next player better off, the other worse off; nobody is told anything. 200 rounds.
//   node leicester.ts <root> <rounds> <payoff> <seeds,comma>
const root=process.argv[2]+'/src/sim/'; const ROUNDS=Number(process.argv[3]??200), PAY=Number(process.argv[4]??0.2); const seeds=(process.argv[5]??'11').split(',').map(Number); (globalThis as any).__RULE=Number(process.env.RULE??0);
const { defaultConfig, validateConfig } = await import(root+'config.ts'); const { SIM_PIPELINE } = await import(root+'pipeline.ts'); const { createSim, stepSim } = await import(root+'sim.ts'); const { createMemory } = await import(root+'mind/memory.ts'); const { Candidates, choose, PREDICTION_LENGTH } = await import(root+'mind/choice.ts'); const { Percepts, PerceptSource } = await import(root+'mind/perception.ts'); const { CueKind, cue } = await import(root+'mind/cues.ts'); const { ACT_COLUMNS:C, Act } = await import(root+'mind/acts.ts'); const { CHANNELS, Channel } = await import(root+'mind/interoception.ts'); const { STREAM_WORDS } = await import(root+'core/rng.ts');
const K=(n:number)=>cue(CueKind.CLASS,n); const GOOD=K(50),BAD=K(51); const res=new Map<number,number[][]>(); const lock=new Map<number,number[]>();
for(const seed of seeds) for(const g of [2,3,4,6]){
  const raw=JSON.parse(JSON.stringify(defaultConfig(seed))); raw.founders={count:100,radiusM:3000}; raw.world.widthCells=64; raw.world.heightCells=64; const sim=createSim(validateConfig(raw),SIM_PIPELINE); stepSim(sim,1);
  const ag=sim.state.agents; const slots:number[]=[]; for(let i=0;i<ag.highWater;i++) if(ag.alive.data[i]===1) slots.push(i); for(const c of ag.columns) if(c.category==='learned') c.data.fill(0); const mem=createMemory(sim); mem.refresh();
  const col=(n:string)=>ag.column(n).data; const kind=col(C.actKind.name),acue=col(C.actCue.name),adr=col(C.actDrives.name),rng=col('rng'); kind.fill(0);
  const look=new Percepts(); look.light=cue(CueKind.LIGHT,2); look.dayLength=cue(CueKind.DAY_LENGTH,1); look.warmth=cue(CueKind.WARMTH,1); look.place=cue(CueKind.PLACE,77); const cands=new Candidates(); const scratch=new Float64Array(PREDICTION_LENGTH); const d=new Float64Array(CHANNELS);
  const n=Math.floor(slots.length/g)*g; const ch=new Array(n).fill(0), pay=new Array(n).fill(0); const block=[0,0,0,0]; const last=new Array(n/g).fill(0); sim.state.tick=200;
  for(let t=0;t<ROUNDS;t++){
    for(let i=0;i<n;i++){ const s=slots[i]; d.fill(0); d[Channel.HUNGER]=0.5+pay[i]; mem.learn(s,look,d,0,0); d[Channel.HUNGER]=0.5; mem.begin(s,look); cands.n=0; cands.add(Act.TOUCH,GOOD,PerceptSource.CELL,1,0,0,0); cands.add(Act.TOUCH,BAD,PerceptSource.CELL,1,0,0,0);
      mem.offers?.(s,cands); const k=choose(cands,mem,d,0,scratch,rng,s*STREAM_WORDS,mem.dials); kind[s]=cands.act[k]; acue[s]=cands.cue[k]; for(let c=0;c<CHANNELS;c++) adr[s*CHANNELS+c]=d[c]; ch[i]=cands.cue[k]===GOOD?1:0; const b=Math.floor(4*t/ROUNDS); block[b]+=ch[i]; if(b===3) last[Math.floor(i/g)]+=ch[i]; }
    for(let i=0;i<n;i++){ const g0=Math.floor(i/g)*g; const from=g0+((i-g0+g-1)%g); pay[i]=ch[from]?-PAY:PAY; }
    sim.state.tick+=2; }
  const per=ROUNDS/4; (res.get(g)??res.set(g,[]).get(g)!).push(block.map((x)=>x/(per*n))); (lock.get(g)??lock.set(g,[]).get(g)!).push(last.filter((x)=>x/(g*per)>0.9).length/last.length);
}
const HUM:any={2:['.57','.67'],3:['.50','.51'],4:['.50','.50'],6:['.55','.56']};
console.log('payoff',PAY,'rounds',ROUNDS,'rule',process.env.RULE??0,'sets of 100 minds',seeds.length);
for(const [g,r] of res){ const m=[0,1,2,3].map((b)=>r.reduce((a,x)=>a+x[b],0)/r.length); const sd=Math.sqrt(r.reduce((a,x)=>a+(x[3]-m[3])**2,0)/Math.max(1,r.length-1)); console.log(` groups of ${g}: share of kind choices, four quarters ${m.map((x)=>x.toFixed(2)).join(' ')} (spread of the last across sets ${sd.toFixed(3)}; range ${Math.min(...r.map((x)=>x[3])).toFixed(2)}-${Math.max(...r.map((x)=>x[3])).toFixed(2)}) | groups nearly all kind at the end ${(100*lock.get(g)!.reduce((a,b)=>a+b,0)/r.length).toFixed(0)}% | people: first quarter ${HUM[g][0]}, last ${HUM[g][1]}`); }
