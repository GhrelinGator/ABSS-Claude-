// The perfect teacher (pilot): founders given survivors' knowledge at the start.
//   node teach.ts <seed> <die> <arm: N|K|KS|S|VKS|ONE> 
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const L=await import('./lib.ts');
const [seedA,dieA,arm]=process.argv.slice(2); const seed=Number(seedA),die=Number(dieA);
const pool:any[]=[]; const vets:any[]=[]; for(const f of readdirSync(L.MINDS).sort()){ const m=JSON.parse(readFileSync(L.MINDS+f,'utf8')); pool.push(...(m['48']??[])); vets.push(...(m['240']??[])); }
const sim=L.createSim(L.config(seed),L.SIM_PIPELINE); const pd=sim.config.time.ticksPerDay; L.stepSim(sim,1);
const rnd=L.mulberry(9000+seed*37+die); const l=L.living(sim);
const src=arm.startsWith('V')?vets:pool; const what={know:arm.includes('K')||arm.includes('X')||arm==='ONE',skill:arm.includes('S')||arm==='ONE'};
const mix=(m:any)=>{ if(!arm.includes('X')) return m; const v=m.entries.map((e:any)=>e.slice(1)); for(let i=v.length-1;i>0;i--){ const j=Math.floor(rnd()*(i+1)); [v[i],v[j]]=[v[j],v[i]]; } return {...m,entries:m.entries.map((e:any,i:number)=>[e[0],...v[i]])}; };
if(arm!=='N'){ const one=src[Math.floor(rnd()*src.length)]; for(const s of l){ const sx=L.col(sim,'sex')[s]; const same=src.filter((m:any)=>m.sex===sx); const m=arm==='ONE'?one:(same.length?same:src)[Math.floor(rnd()*(same.length?same.length:src.length))]; L.writeMind(sim,s,mix(m),what); } }
if(die>0) L.rethrow(sim,die);
const ei=()=>L.col(sim,'energyIn'),eo=()=>L.col(sim,'energyOut'); const sexes=l.map((s:number)=>L.col(sim,'sex')[s]); const ids=l.map((s:number)=>sim.state.agents.id.data[s]);
const alive:number[]=[]; let r10=[0,0],r20=[0,0],p:any=null; const snap=()=>l.map((s:number)=>[ei()[s],eo()[s]]); p=snap();
for(let d=1;d<=48;d++){ L.stepSim(sim,pd); const now=new Set(L.living(sim).map((s:number)=>sim.state.agents.id.data[s])); alive.push(ids.filter((i:number)=>now.has(i)).length); if(d===10||d===20){ const q=snap(); const r=d===10?r10:r20; l.forEach((s:number,i:number)=>{ if(now.has(ids[i])){ r[0]+=q[i][0]-p[i][0]; r[1]+=q[i][1]-p[i][1]; } }); p=q; } }
const now=new Set(L.living(sim).map((s:number)=>sim.state.agents.id.data[s])); const men=ids.filter((i:number,k:number)=>now.has(i)&&sexes[k]===L.Sex.MALE).length;
writeFileSync(`${L.OUT}teach-${seed}-${die}-${arm}.json`,JSON.stringify({seed,die,arm,alive,men,menAll:sexes.filter((x:number)=>x===L.Sex.MALE).length,r10,r20,deaths:L.reads(sim,L.BODY_PARTS.deaths),pool:pool.length,vets:vets.length}));
console.log(seed,die,arm,'alive',[8,16,24,32,40,48].map((d)=>alive[d-1]).join('/'),'men',men,'eaten/spent',(r10[0]/r10[1]).toFixed(2),(r20[0]/r20[1]).toFixed(2));
