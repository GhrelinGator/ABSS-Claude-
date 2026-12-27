// Helpers for the pilots of 2026-12-27. Pilot code: short, unpolished, and nothing in src/ reads it.
import { mkdirSync } from 'node:fs';
export const R=new URL('../../src/',import.meta.url).href;
export const OUT=new URL('./out/',import.meta.url).pathname, MINDS=OUT+'minds/'; mkdirSync(MINDS,{recursive:true});
const { defaultConfig, validateConfig } = await import(R+'sim/config.ts');
const { LAKE_EYASI_TEMPERATURE } = await import(R+'sim/world/climate.ts');
export const { SIM_PIPELINE } = await import(R+'sim/pipeline.ts');
export const { createSim, stepSim, saveSim, loadSim, hashSim } = await import(R+'sim/sim.ts');
export const { defineSystem } = await import(R+'sim/core/registry.ts');
const { STREAM_WORDS, StreamDomain, seedStream } = await import(R+'sim/core/rng.ts');
export const { BODY_COLUMNS, BODY_PARTS, Sex, fatKgOf, ingest } = await import(R+'sim/body/metabolism.ts');
export const { HEAT_COLUMNS, drink, fullWaterKg } = await import(R+'sim/body/heat.ts');
export const { REPRODUCTION_PARTS } = await import(R+'sim/body/reproduction.ts');
export const { ACT_COLUMNS, ACT_TALLY_PART, Act, ActTally } = await import(R+'sim/mind/acts.ts');
export const { keyOf, cueOfKey, actOfKey } = await import(R+'sim/mind/memory.ts');
export const { CueKind, cueKind, cuePayload } = await import(R+'sim/mind/cues.ts');
export function config(seed:number, founders:{count:number,radiusM:number}={count:100,radiusM:3000}, warm=true){ const raw=JSON.parse(JSON.stringify(defaultConfig(seed))); raw.founders=founders; if(warm) raw.climate.temperature={...LAKE_EYASI_TEMPERATURE}; return validateConfig(raw); }
export const col=(sim:any,n:string)=>sim.state.agents.column(n).data;
export const reads=(sim:any,n:string):number[]=>Array.from(sim.state.parts.find((p:any)=>p.name===n).readings());
export function living(sim:any):number[]{ const r:number[]=[]; const sx=col(sim,'sex'); const a=sim.state.agents; for(let i=0;i<a.highWater;i++) if(a.alive.data[i]===1&&sx[i]!==Sex.NONE) r.push(i); return r; }
export function rethrow(sim:any, die:number){ const keep=[StreamDomain.WORLD_GEN,StreamDomain.CLIMATE,StreamDomain.WIND]; const s=(0x10000000+die*1000+sim.config.seed)>>>0; for(const d of Object.values(StreamDomain) as number[]) if(!keep.includes(d)) seedStream(sim.state.streams,d*STREAM_WORDS,s,d,0); const a=sim.state.agents; const rng=a.column('rng').data; for(let i=0;i<a.highWater;i++) if(a.alive.data[i]===1) seedStream(rng,i*STREAM_WORDS,s,StreamDomain.AGENT,a.id.data[i]); }
export function mulberry(seed:number){ let t=seed>>>0; return ()=>{ t=(t+0x6D2B79F5)>>>0; let x=Math.imul(t^(t>>>15),1|t); x=(x+Math.imul(x^(x>>>7),61|x))^x; return ((x^(x>>>14))>>>0)/4294967296; }; }
export const S=512;
export type Mind={ seed:number,id:number,sex:number,day:number,entries:any[],skill:number[],n:number };
/** What a mind knows that means the same in any world: kinds of things, light, warmth, itself, what is in hand. Not places, persons or its own hidden causes. */
export function readMind(sim:any,a:number,day:number):Mind{ const k=col(sim,'memKey'),now=col(sim,'memNow'),lat=col(sim,'memLater'),v=col(sim,'memVar'),lv=col(sim,'memLaterVar'),pv=col(sim,'memPainVar'); const e:any[]=[]; let n=0; for(let i=0;i<S;i++){ const key=k[a*S+i]; if(!key) continue; n++; const c=cueKind(cueOfKey(key)); if(c===CueKind.PLACE||c===CueKind.INDIVIDUAL||c===CueKind.NODE) continue; e.push([key,Array.from(now.subarray((a*S+i)*8,(a*S+i)*8+8)),Array.from(lat.subarray((a*S+i)*8,(a*S+i)*8+8)),v[a*S+i],lv[a*S+i],pv[a*S+i]]); } const sk=col(sim,'skillPractice'); const w=sim.state.agents.column('skillPractice').width; return { seed:sim.config.seed,id:sim.state.agents.id.data[a],sex:col(sim,'sex')[a],day,entries:e,skill:Array.from(sk.subarray(a*w,(a+1)*w)),n }; }
export function writeMind(sim:any,a:number,m:Mind,what:{know:boolean,skill:boolean}){ const tick=sim.state.tick??sim.tick??1; if(what.know){ const k=col(sim,'memKey'),now=col(sim,'memNow'),lat=col(sim,'memLater'),v=col(sim,'memVar'),lv=col(sim,'memLaterVar'),pv=col(sim,'memPainVar'),u=col(sim,'memUsed'),cnt=col(sim,'memCount'); for(let i=0;i<S;i++){ k[a*S+i]=0; v[a*S+i]=0; lv[a*S+i]=0; pv[a*S+i]=0; u[a*S+i]=0; } now.fill(0,a*S*8,(a+1)*S*8); lat.fill(0,a*S*8,(a+1)*S*8); let c=0; for(const e of m.entries){ let i=Math.imul(e[0],0x9e3779b1)>>>(32-9); while(k[a*S+i]!==0) i=(i+1)&(S-1); k[a*S+i]=e[0]; for(let q=0;q<8;q++){ now[(a*S+i)*8+q]=e[1][q]; lat[(a*S+i)*8+q]=e[2][q]; } v[a*S+i]=e[3]; lv[a*S+i]=e[4]; pv[a*S+i]=e[5]; u[a*S+i]=1; c++; } cnt[a]=c; } if(what.skill){ const sk=col(sim,'skillPractice'),st=col(sim,'skillTick'); const w=sim.state.agents.column('skillPractice').width; for(let q=0;q<w;q++){ sk[a*w+q]=m.skill[q]; st[a*w+q]=1; } } }
