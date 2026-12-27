// A world with gifts, given by script and hidden from learning: what a gift changes is taken out of what the act under way is credited with.
export const L=await import('./lib.ts');
export const { ticksPerYear } = await import(L.R+'sim/core/clock.ts');
const { createInteroception, CHANNELS } = await import(L.R+'sim/mind/interoception.ts');
export const HEAL=['bleedMlMin','bloodLostL','burnLeakL','woundCm2','burnShare','burnDose','legBroken','armBroken','strain','bruiseJ','woundInfection','woundResponse','woundDose','gutInfection','gutResponse','gutDose','feverC'];
export interface Gifts { food:boolean, water:boolean, warm:boolean, heal:boolean, noPred:boolean }
export function eden(gifts:Gifts){ // a system to put right after the mind
  return L.defineSystem({ name:'experiment.eden', create:(sim:any)=>{ const ag=sim.state.agents; const intero=createInteroception(sim); const a=new Float64Array(CHANNELS),b=new Float64Array(CHANNELS); const c=(n:string)=>ag.column(n).data; const heal=HEAL.filter((n)=>ag.hasColumn(n)); const pd=sim.config.time.ticksPerDay;
    return ()=>{ intero.refresh(); const en=c('energy'),ei=c('energyIn'),g=c('gut'),lb=c('leanBuiltKg'),ln=c('leanKg'),w=c('water'),wi=c('waterIn'),k=c('coreC'),ad=c('actDrives'); const sh=ag.hasColumn('shellC')?c('shellC'):null; const H=heal.map((n)=>c(n));
      for(const s of L.living(sim)){ intero.read(s,a,0); const lean=ln[s];
        if(gifts.food){ const fat=L.fatKgOf(en[s],g[s],lean); const kg=lean+Math.max(0,fat); if(fat<0.16*lean||lean<0.97*lb[s]){ const want=Math.min(700,Math.max(60,14*kg)); if(g[s]<want){ const add=want-g[s]; g[s]+=add; en[s]+=add; ei[s]+=add; } } }
        if(gifts.water){ const full=L.fullWaterKg(lean)*0.97; if(w[s]<full){ wi[s]+=full-w[s]; w[s]=full; } }
        if(gifts.warm){ if(k[s]>0&&(k[s]<36.6||k[s]>37.8)) k[s]=37; if(sh&&sh[s]>0&&sh[s]<31) sh[s]=33; }
        if(gifts.heal) for(const h of H) h[s]=0;
        intero.read(s,b,0); for(let ch=0;ch<CHANNELS;ch++) if(b[ch]!==a[ch]) ad[s*CHANNELS+ch]+=b[ch]-a[ch]; }
      if(gifts.noPred&&sim.state.tick%pd===0){ const an=sim.state.stores.find((s:any)=>s.name==='animals'); const kd=an.column('kind').data; for(let q=0;q<an.highWater;q++) if(an.alive.data[q]===1&&(kd[q]===3||kd[q]===4)) an.remove(q); } }; } }); }
export function pipeline(gifts:Gifts){ const e=eden(gifts); const p:any[]=[]; for(const d of L.SIM_PIPELINE){ p.push(d); if(d.name==='mind') p.push(e); } return p; }
