// Side work 22 (2026-12-24): what bodies that die of heat or cold were in, tick by tick, in founders' runs.
// A measurement: one run of the real pipeline as experiments/P4-founder-spending/nights.ts sets it up (the Hadza's
// temperatures, 100 founders in a 3 km disc), with one observer after body.heat that reads and never writes.
//
//   node experiments/P4-shell/deaths.ts <seed> [days=100]        (ABSS_SHELL=off for the one-node body)
//
// Keeps each founder's last 12 hours (core, shell, operative temperature at the body as body.heat computes it,
// sun, fire, wind, rain, hides, skin against others, effort, shivering and sweat shares, water short of full as a
// share of mass, fever, fat kg) and prints them for every founder who is gone after a tick whose core was within 1 °C
// of 42 °C or 1.5 °C of 26 °C (body.heat removes a body in the tick it dies).

import { defaultConfig, validateConfig } from '../../src/sim/config.ts';
import { defineSystem } from '../../src/sim/core/registry.ts';
import type { SystemDef } from '../../src/sim/core/registry.ts';
import { createSim, stepSim } from '../../src/sim/sim.ts';
import { SIM_PIPELINE } from '../../src/sim/pipeline.ts';
import { BODY_COLUMNS, fatKgOf } from '../../src/sim/body/metabolism.ts';
import { HEAT, HEAT_COLUMNS, SHELL_COLUMN, SURROUNDINGS, fullWaterKg, heatSystem } from '../../src/sim/body/heat.ts';
import { LAKE_EYASI_TEMPERATURE } from '../../src/sim/world/climate.ts';

const seed = Number(process.argv[2] ?? 12);
const DAYS = Number(process.argv[3] ?? 100);
const shellOff = process.env.ABSS_SHELL === 'off';
const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
raw.founders = { count: 100, radiusM: 3000 };
raw.climate.temperature = { ...LAKE_EYASI_TEMPERATURE };
const config = validateConfig(raw);
const perDay = config.time.ticksPerDay;
const KEEP = perDay / 2;
const H = HEAT;
const trail = new Map<number, string[]>();
const done: string[] = [];
const seen = new Set<number>();
const lastCore = new Map<number, number>();

const observe: SystemDef = defineSystem({
  name: 'observe.afterHeat',
  create(sim) {
    const agents = sim.state.agents;
    return () => {
      const f = (name: string) => agents.column<Float64Array>(name).data;
      const core = f(HEAT_COLUMNS.coreC.name);
      const shell = shellOff ? null : f(SHELL_COLUMN.name);
      const S = SURROUNDINGS;
      const fever = agents.hasColumn('feverC') ? f('feverC') : null;
      const effort = agents.column<Uint8Array>(BODY_COLUMNS.effort.name).data;
      const moved = f(BODY_COLUMNS.movedM.name);
      const dt = 86_400 / perDay;
      for (let slot = 0; slot < agents.highWater; slot++) {
        if (agents.alive.data[slot] !== 1) continue;
        const id = agents.id.data[slot];
        const lean = f(BODY_COLUMNS.leanKg.name)[slot];
        const fat = fatKgOf(f(BODY_COLUMNS.energy.name)[slot], f(BODY_COLUMNS.gut.name)[slot], lean);
        const mass = lean + fat;
        const walk = moved[slot] / dt;
        const wind = f(S.windMs.name)[slot];
        let v = Math.sqrt(wind * wind + walk * walk);
        if (v < H.slowestAirMs) v = H.slowestAirMs;
        const hc = H.convectionPerRootMs * Math.sqrt(v);
        const h = hc + H.radiationWPerM2K;
        const area = H.skinAreaPerKg23 * Math.pow(mass, 2 / 3);
        const absorbed = H.facingShare * area * (H.sunAbsorbed * f(S.sunWm2.name)[slot] + H.fireAbsorbed * f(S.fireWm2.name)[slot]);
        const operative = (H.radiationWPerM2K * f(S.radiantC.name)[slot] + hc * f(S.airC.name)[slot]) / h + absorbed / (area * h);
        const line = [
          `t${sim.state.tick} h${(((sim.state.tick % perDay) / perDay) * 24).toFixed(1)}`,
          `core ${core[slot].toFixed(2)}`,
          shell ? `shell ${shell[slot].toFixed(1)}` : '',
          `op ${operative.toFixed(1)} air ${f(S.airC.name)[slot].toFixed(1)} sun ${f(S.sunWm2.name)[slot].toFixed(0)} fire ${f(S.fireWm2.name)[slot].toFixed(0)} wind ${wind.toFixed(1)} rain ${f(S.rainMmH.name)[slot].toFixed(1)} hide ${f(S.hideClo.name)[slot].toFixed(1)} touch ${f(S.contact.name)[slot].toFixed(2)}`,
          `effort ${effort[slot]} walk ${walk.toFixed(2)} shiver ${f(HEAT_COLUMNS.shiverShare.name)[slot].toFixed(2)} sweat ${f(HEAT_COLUMNS.sweatShare.name)[slot].toFixed(2)}`,
          `short ${((fullWaterKg(lean) - f(HEAT_COLUMNS.water.name)[slot]) / mass).toFixed(3)} fever ${fever ? fever[slot].toFixed(1) : 0} fat ${fat.toFixed(1)}`,
        ].join(' | ');
        let rows = trail.get(id);
        if (!rows) trail.set(id, (rows = []));
        rows.push(line);
        if (rows.length > KEEP) rows.shift();
        seen.add(id);
        lastCore.set(id, core[slot]);
      }
      // body.heat removes a body in the tick it dies, so a death shows as a body gone with its core near the limit.
      for (const [id, rows] of trail) {
        if (seen.has(id)) continue;
        const c = lastCore.get(id) ?? 37;
        if (c > H.hyperthermiaC - 1 || c < H.hypothermiaC + 1.5) done.push(`founder ${id} gone after core ${c.toFixed(2)}:\n  ${rows.join('\n  ')}`);
        trail.delete(id);
      }
      seen.clear();
    };
  },
});

const pipeline: SystemDef[] = [];
for (const s0 of SIM_PIPELINE) {
  const s = shellOff && s0.name === 'body.heat' ? heatSystem({ shell: false }) : s0;
  pipeline.push(s);
  if (s.name === 'body.heat') pipeline.push(observe);
}
const sim = createSim(config, pipeline);
stepSim(sim, DAYS * perDay);
console.log(done.length ? done.join('\n') : 'no deaths by heat or cold');
