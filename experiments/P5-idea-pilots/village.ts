// "Everything, then minus one" (pilot): a village given every support by script, or all but one.
//   node village.ts <seed> <years> <gifts, any of FWHCBPDM> [founders] [root]
// F food, W water, H body heat, C infants carried by their mothers, B wounds and infections healed, P no predators, D back at camp every dusk, M a survivor's memories
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
const L=await import('./lib.ts');
const { ticksPerYear } = await import(L.R+'sim/core/clock.ts');
const [seedA,yearsA,gifts='FWHCBPDM',nA='50']=process.argv.slice(2); const seed=Number(seedA),YEARS=Number(yearsA),N=Number(nA); const has=(g:string)=>gifts.includes(g);
let keepFn:(()=>void)|null=null; const shield=L.defineSystem({ name:'experiment.eden', create:()=>()=>{ if(keepFn) keepFn(); } });
const pipe:any[]=[]; for(const d of L.SIM_PIPELINE){ pipe.push(d); if(d.name==='mind') pipe.push(shield); }
const sim=L.createSim(L.config(seed,{count:N,radiusM:has('D')?200:3000}),pipe); const ag=sim.state.agents; const pd=sim.config.time.ticksPerDay, py=ticksPerYear(sim.config);
const c=(n:string)=>L.col(sim,n); L.stepSim(sim,1); const rnd=L.mulberry(7700+seed);
if(has('M')){ const pool:any[]=[]; for(const f of readdirSync(L.MINDS).sort()) pool.push(...(JSON.parse(readFileSync(L.MINDS+f,'utf8'))['48']??[])); for(const s of L.living(sim)){ const same=pool.filter((m:any)=>m.sex===c('sex')[s]); L.writeMind(sim,s,same[Math.floor(rnd()*same.length)],{know:true,skill:true}); } }
const an=sim.state.stores.find((s:any)=>s.name==='animals'); const noPred=()=>{ const k=an.column('kind').data; for(let g=0;g<an.highWater;g++) if(an.alive.data[g]===1&&(k[g]===3||k[g]===4)) an.remove(g); }; if(has('P')) noPred();
const age=(s:number)=>(sim.state.tick-c('born')[s])/py;
const heal=['bleedMlMin','bloodLostL','burnLeakL','woundCm2','burnShare','burnDose','legBroken','armBroken','strain','woundInfection','woundResponse','woundDose','gutInfection','gutResponse','gutDose','feverC'].filter((n)=>ag.hasColumn(n));
const founders=new Set(L.living(sim).map((s:number)=>ag.id.data[s])); const native=new Map<number,{mother:number,born:number}>(); const mothersOfNative=new Set<number>();
const slotOf=(id:number)=>{ const s=ag.slotOf(id); return s>=0&&ag.alive.data[s]===1?s:-1; };
const first=L.living(sim); const camp=[first.reduce((a:number,q:number)=>a+c('x')[q],0)/first.length,first.reduce((a:number,q:number)=>a+c('y')[q],0)/first.length];
keepFn=()=>{ const en=c('energy'),ei=c('energyIn'),g=c('gut'),lb=c('leanBuiltKg'),ln=c('leanKg'),w=c('water'),wi=c('waterIn'),k=c('coreC'); const sh=ag.hasColumn('shellC')?c('shellC'):null;
  for(const s of L.living(sim)){ const lean=ln[s];
    if(has('F')){ const fat=L.fatKgOf(en[s],g[s],lean); const kg=lean+Math.max(0,fat); if(fat<0.16*lean||lean<0.97*lb[s]){ const want=Math.min(700,Math.max(60,14*kg)); if(g[s]<want){ const add=want-g[s]; g[s]+=add; en[s]+=add; ei[s]+=add; } } }
    if(has('W')){ const full=L.fullWaterKg(lean)*0.97; if(w[s]<full){ wi[s]+=full-w[s]; w[s]=full; } }
    if(has('H')){ if(k[s]>0&&(k[s]<36.6||k[s]>37.8)) k[s]=37; if(sh&&sh[s]>0&&sh[s]<31) sh[s]=33; }
    if(has('B')) for(const n of heal) c(n)[s]=0; } };
const T=()=>L.reads(sim,L.ACT_TALLY_PART); const rows:any[]=[]; let m0=T()[88], b0=0; const START=Date.now();
const birthsTotal=()=>native.size; let nativeBabies=0;
for(let t=1;t<YEARS*py;t++){
  L.stepSim(sim,1);
  if(has('P')&&t%pd===0) noPred();
  const x=c('x'),y=c('y'),mo=c('motherId'); const l=L.living(sim);
  for(const s of l){ const id=ag.id.data[s]; if(!founders.has(id)&&!native.has(id)){ native.set(id,{mother:mo[s],born:t}); if(native.has(mo[s])){ nativeBabies++; mothersOfNative.add(mo[s]); } } }
  if(has('D')&&t%pd===Math.floor(pd*0.76)) for(const s of l){ const dx=x[s]-camp[0],dy=y[s]-camp[1]; if(dx*dx+dy*dy>40*40){ const a=rnd(),b=rnd(); x[s]=camp[0]+(a-0.5)*40; y[s]=camp[1]+(b-0.5)*40; } }
  if(has('C')) for(const s of l){ if(age(s)>=2.5) continue; const m=slotOf(mo[s]); if(m>=0){ x[s]=x[m]; y[s]=y[m]; } else if(has('D')){ x[s]=camp[0]; y[s]=camp[1]; } }
  if(t%py===0||t===YEARS*py-1){ const l2=L.living(sim); const nat=l2.filter((s:number)=>native.has(ag.id.data[s])); const ages=nat.map(age); const m1=T()[88]; const bond=c('ledBond'); let bs=0; for(const s of l2){ let mx=0; for(let e=0;e<64;e++) if(bond[s*64+e]>mx) mx=bond[s*64+e]; if(mx>0.5) bs++; }
    let preg=0; for(const s of l2) if(c('pregnant')[s]===1) preg++;
    rows.push({year:Math.round(t/py),alive:l2.length,founders:l2.length-nat.length,native:nat.length,grown:ages.filter((a:number)=>a>=15).length,born:native.size,bornThis:native.size-b0,nativeBabies,matings:m1-m0,preg,bonded:bs}); m0=m1; b0=native.size; if(l2.length===0||l2.length>600) break; }
}
const out={seed,YEARS,gifts,N,rows,deaths:L.reads(sim,L.BODY_PARTS.deaths),births:L.reads(sim,L.REPRODUCTION_PARTS.births),sec:Math.round((Date.now()-START)/1000)}; writeFileSync(`${L.OUT}village-${seed}-${gifts}-${YEARS}.json`,JSON.stringify(out));
console.log(seed,gifts,'years',rows.length,'sec',out.sec,'deaths',out.deaths.join(' ')); for(const r of rows.filter((_:any,i:number)=>i<3||i%3===2||i===rows.length-1)) console.log('  ',JSON.stringify(r).replace(/"/g,''));
