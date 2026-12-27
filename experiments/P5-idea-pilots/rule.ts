// The whole world, with and without the missing rule (scratch copy of the sim only).
//   RULE=0|1|2 node rule.ts <seed> <die>
import { writeFileSync } from 'node:fs';
const RULE=Number(process.env.RULE??0); (globalThis as any).__RULE=RULE; const R=new URL((process.env.PATCHED??'/tmp/lab/sim2')+'/src/','file:///').href; // a copy of the repo's src/ with rules.patch applied
const { defaultConfig, validateConfig } = await import(R+'sim/config.ts'); const { LAKE_EYASI_TEMPERATURE } = await import(R+'sim/world/climate.ts'); const { SIM_PIPELINE } = await import(R+'sim/pipeline.ts'); const { createSim, stepSim } = await import(R+'sim/sim.ts');
const { STREAM_WORDS, StreamDomain, seedStream } = await import(R+'sim/core/rng.ts'); const { Sex, BODY_PARTS } = await import(R+'sim/body/metabolism.ts'); const { ACT_COLUMNS:C, ACT_TALLY_PART, Act, ActTally:T } = await import(R+'sim/mind/acts.ts'); const { REPRODUCTION_PARTS } = await import(R+'sim/body/reproduction.ts');
const [seed,die]=process.argv.slice(2).map(Number); const raw=JSON.parse(JSON.stringify(defaultConfig(seed))); raw.founders={count:100,radiusM:3000};
import { readFileSync } from 'node:fs'; const lib=readFileSync(new URL('./lib.ts',import.meta.url),'utf8'); const warmLine=lib.match(/if\(warm\)([^;]*;)/)?.[1]; if(!warmLine) throw new Error('no warm'); new Function('raw','LAKE_EYASI_TEMPERATURE',warmLine)(raw,LAKE_EYASI_TEMPERATURE);
const sim=createSim(validateConfig(raw),SIM_PIPELINE); const ag=sim.state.agents; const pd=sim.config.time.ticksPerDay; const c=(n:string)=>ag.column(n).data; const living=()=>{const r:number[]=[];const sx=c('sex');for(let i=0;i<ag.highWater;i++) if(ag.alive.data[i]===1&&sx[i]!==Sex.NONE) r.push(i);return r;};
const read=(n:string):number[]=>Array.from((sim.state.parts.find((p:any)=>p.name===n) as any).readings()); stepSim(sim,1);
if(die>0){ const L=await import('./lib.ts'); L.rethrow(sim,die); }
const alive:number[]=[]; let near=0,seen=0,held=0,heldN=0; const kindC=C.actKind.name;
for(let d=1;d<=48;d++){ for(let q=0;q<pd;q++){ stepSim(sim,1); if(q%6===0){ const l=living(),x=c('x'),y=c('y'),k=c(kindC); for(const a of l){ if(k[a]===Act.SLEEP) continue; seen++; let hit=false; for(const b of l) if(b!==a){ const dx=x[a]-x[b],dy=y[a]-y[b]; if(dx*dx+dy*dy<60*60){ hit=true; break; } } if(hit) near++; } } }
  alive.push(living().length); }
const t=read(ACT_TALLY_PART); const o={seed,die,RULE,alive,near:near/Math.max(1,seen),decisions:t[T.DECISIONS],begun:t.slice(0,18),stickKg:t[T.STICK_KG],plantKg:t.slice(54,62).reduce((a,b)=>a+b,0),waterKg:t[T.WATER_KG],kcal:t[T.KCAL],given:t[T.GIVEN],matings:t[T.MATINGS],delivered:t[T.MESSAGES_DELIVERED],blows:t[T.BLOWS_ON_PERSONS],deaths:read(BODY_PARTS.deaths),births:read(REPRODUCTION_PARTS.births)};
writeFileSync(`${new URL('./out/',import.meta.url).pathname}rule-${RULE}-${seed}-${die}.json`,JSON.stringify(o)); console.log(RULE,seed,die,'alive',[8,16,24,32,40,48].map((d)=>alive[d-1]).join('/'),'near',(100*o.near).toFixed(1),'kcal/person-day',(o.kcal/alive.reduce((a,b)=>a+b,0)).toFixed(0),'stick kg',o.stickKg.toFixed(1),'of',o.plantKg.toFixed(0),'matings',o.matings);
