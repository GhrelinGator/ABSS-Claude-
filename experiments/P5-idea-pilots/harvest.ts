import { writeFileSync } from 'node:fs';
const L=await import('./lib.ts');
const seed=Number(process.argv[2]);
const sim=L.createSim(L.config(seed),L.SIM_PIPELINE); const pd=sim.config.time.ticksPerDay;
const out:any={}; const alive:number[]=[];
for(let d=1;d<=240;d++){ L.stepSim(sim,pd); const l=L.living(sim); if(d%24===0) alive.push(l.length); if([48,96,240].includes(d)) out[d]=l.filter((a:number)=>L.col(sim,L.BODY_COLUMNS.leanKg.name)[a]>=15).map((a:number)=>L.readMind(sim,a,d)); if(l.length===0) break; }
writeFileSync(`${L.MINDS}${seed}.json`,JSON.stringify(out)); console.log(seed,alive.join('/'),Object.keys(out).map((k)=>k+':'+out[k].length).join(' '));
