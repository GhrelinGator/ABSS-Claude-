// The viewer page (docs/DESIGN.md §10.1). It runs the real simulation in the
// browser and only reads from it: nothing here writes to simulation state.

import { summarizeLandscape } from '../analysis/index.ts';
import {
  arithmeticProblems,
  climate,
  clock,
  createStandardSim,
  defaultConfig,
  animals,
  fire,
  light,
  materials,
  metabolism,
  pathogens,
  perception,
  plants,
  stepSim,
  validateConfig,
  viewOf,
} from '../sim/index.ts';
import type { Sim, SimConfig, SimView } from '../sim/index.ts';
import { BUILD } from './build-info.ts';
import { DEATH_WORDS, DRIVE_NAMES, PeopleWatch, causeWords, createPersonReader, driveWords, momentWords } from './people.ts';
import type { PersonReader, PersonRecord } from './people.ts';
import { ANIMAL_DOT_COLORS, BEDROCK_NAMES, EMBER_COLOR, FLAME_COLOR, PLANT_NAMES, SHELTER_COLOR, SOIL_NAMES, WATER_NAMES, legendFor, paint, readLandscape } from './render.ts';
import type { Landscape, LayerMode } from './render.ts';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

const canvas = element<HTMLCanvasElement>('map');
const context = canvas.getContext('2d') as CanvasRenderingContext2D;
const busy = element<HTMLDivElement>('busy');
const dateLine = element<HTMLDivElement>('date');
const skyLine = element<HTMLDivElement>('sky');
const weatherLine = element<HTMLDivElement>('weather');
const varInput = element<HTMLInputElement>('var');
const dayNightToggle = element<HTMLInputElement>('dayNight');
const weatherToggle = element<HTMLInputElement>('weatherFx');
const calmNote = element<HTMLParagraphElement>('calmNote');
const varOut = element<HTMLOutputElement>('varOut');
const playButton = element<HTMLButtonElement>('play');
const speedSelect = element<HTMLSelectElement>('speed');
const zoomSelect = element<HTMLSelectElement>('zoom');
const personCard = element<HTMLDivElement>('person');
const livingList = element<HTMLUListElement>('living');
const deadList = element<HTMLUListElement>('dead');
const deadHeading = element<HTMLHeadingElement>('deadHeading');
const warmInput = element<HTMLInputElement>('warm');
const legend = element<HTMLDivElement>('legend');
const inspectPanel = element<HTMLElement>('inspect');
const seedInput = element<HTMLInputElement>('seed');
const randomButton = element<HTMLButtonElement>('random');
const circInput = element<HTMLInputElement>('circ');
const circOut = element<HTMLOutputElement>('circOut');
const buildButton = element<HTMLButtonElement>('build');
const statsPanel = element<HTMLDivElement>('stats');
const selfcheckLine = element<HTMLParagraphElement>('selfcheck');
const layerButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-layer]'));

const offscreen = document.createElement('canvas');
const offscreenContext = offscreen.getContext('2d') as CanvasRenderingContext2D;

let sim: Sim | null = null;
let view: SimView | null = null;
let land: Landscape | null = null;
let watch: PeopleWatch | null = null;
let reader: PersonReader | null = null;
/** The id of the person followed, or -1. */
let selected = -1;
/** Map scale: 1 shows the whole map; above 1, the map is enlarged around the person followed (or the living). */
let zoom = 1;
/** Real time the people panel was last written, ms. */
let peopleShownAt = -Infinity;
let mode: LayerMode = 'land';
let playing = false;
let ticksPerSecond = Number(speedSelect.value);
let carry = 0;
let lastFrame = 0;
let drawnTick = -1;
let drawnMode: LayerMode | null = null;
let inspected = -1;
let paintedDay = -1;
let paintedHour = -1;
/** Tick to open the first world at; later worlds open at noon on day one. */
let openAt = -1;

const F = climate.CLIMATE_FIELDS;

/**
 * Above 1 simulated day per real second, night and rain come and go several
 * times a second: a flashing screen. Those effects are hidden at such speeds,
 * whatever the switches say. (Flashing more than three times a second is
 * what accessibility guidelines warn against.)
 */
const CALM_ABOVE_TICKS_PER_SECOND = 144;

function fastSpeed(): boolean {
  return ticksPerSecond > CALM_ABOVE_TICKS_PER_SECOND;
}

function showNight(): boolean {
  return dayNightToggle.checked && !fastSpeed();
}

function showWeather(): boolean {
  return weatherToggle.checked && !fastSpeed();
}

/** Remember the switches on this device; the page works the same if storage is unavailable. */
function loadPreferences(): void {
  try {
    const saved = JSON.parse(localStorage.getItem('abss.display') ?? '{}');
    if (typeof saved.dayNight === 'boolean') dayNightToggle.checked = saved.dayNight;
    if (typeof saved.weather === 'boolean') weatherToggle.checked = saved.weather;
  } catch {
    // ignore
  }
}

function savePreferences(): void {
  try {
    localStorage.setItem('abss.display', JSON.stringify({ dayNight: dayNightToggle.checked, weather: weatherToggle.checked }));
  } catch {
    // ignore
  }
}

function updateCalmNote(): void {
  calmNote.hidden = !(fastSpeed() && (dayNightToggle.checked || weatherToggle.checked));
}
const FLASH_MS = 700;
/** Recent lightning strikes, for drawing flashes that fade. */
const flashes: Array<{ cell: number; born: number }> = [];

// ---------------------------------------------------------------- world

function readHash(): { seed: number; circumscription: number; variability: number; tick: number; warm: boolean } {
  const params = new URLSearchParams(location.hash.slice(1));
  const seed = Number(params.get('seed'));
  const c = Number(params.get('c'));
  const v = Number(params.get('v'));
  const t = Number(params.get('t'));
  return {
    seed: Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff && params.has('seed') ? seed : 7,
    circumscription: params.has('c') && Number.isFinite(c) && c >= 0 && c <= 1 ? c : 0.75,
    variability: params.has('v') && Number.isFinite(v) && v >= 0 && v <= 3 ? v : 1,
    // A moment to open at, in ticks from the start (noon on day one unless given).
    tick: params.has('t') && Number.isInteger(t) && t >= 0 && t <= 10_000_000 ? t : -1,
    // The Hadza's temperatures (D-070). An address made before the switch existed names a seed and no
    // "warm", and meant the default temperatures; a bare address opens in the warmth founders' runs use.
    warm: params.has('warm') ? params.get('warm') === '1' : !params.has('seed'),
  };
}

/**
 * The page's founding population (DESIGN.md §4.9.6): 30 adults near flowing water, with minds that
 * start knowing nothing and learn from what happens to them (Phase 3).
 */
const FOUNDERS = { count: 30, radiusM: 3000 };

function configFor(seed: number, circumscription: number, variability: number, warm: boolean): SimConfig {
  const raw = JSON.parse(JSON.stringify(defaultConfig(seed)));
  raw.world.circumscription = circumscription;
  raw.climate.variability = variability;
  // The Hadza's temperatures, which founders' runs take since 3.7e (D-068); off, the default world.
  if (warm) raw.climate.temperature = { ...climate.LAKE_EYASI_TEMPERATURE };
  raw.founders = FOUNDERS;
  return validateConfig(raw);
}

/**
 * Step the run one tick at a time, noting who is born and who dies after each tick: the simulation
 * counts deaths only by cause, so each person's own cause is read tick by tick (people.ts). Lightning
 * strikes are collected for flashes when `flashAt` is given, since they are kept only for their tick.
 */
function advance(ticks: number, flashAt = -1): void {
  if (!sim || !view || !watch) return;
  for (let t = 0; t < ticks; t++) {
    stepSim(sim, 1);
    watch.observe();
    if (flashAt < 0) continue;
    const strikes = view.readings(climate.CLIMATE_PARTS.strikes);
    if (!strikes) continue;
    for (let n = 0; n < strikes.length && flashes.length < 600; n++) flashes.push({ cell: strikes[n], born: flashAt });
  }
}

function buildWorld(): void {
  const seed = Number(seedInput.value);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    seedInput.setCustomValidity('Use a whole number from 0 to 4294967295.');
    seedInput.reportValidity();
    return;
  }
  seedInput.setCustomValidity('');
  const circumscription = Number(circInput.value);
  const variability = Number(varInput.value);
  const warm = warmInput.checked;
  busy.hidden = false;
  buildButton.disabled = true;
  // Let the "building" notice paint before the work starts.
  setTimeout(() => {
    const started = performance.now();
    sim = createStandardSim(configFor(seed, circumscription, variability, warm));
    view = viewOf(sim);
    watch = new PeopleWatch(view);
    reader = createPersonReader(sim, view);
    selected = -1;
    livingList.textContent = '';
    deadList.textContent = '';
    rows.clear();
    // Every run starts at midnight. Open the page at noon on the first day instead (or at the
    // moment named in the address), so the first thing seen is the land in daylight. This only
    // advances the run, exactly as playing would.
    advance(openAt >= 0 ? openAt : sim.config.time.ticksPerDay / 2);
    openAt = -1;
    land = readLandscape(view);
    offscreen.width = land.W;
    offscreen.height = land.H;
    canvas.width = land.W;
    canvas.height = land.H;
    drawnMode = null;
    drawnTick = -1;
    inspected = -1;
    paintedDay = -1;
    flashes.length = 0;
    inspectPanel.innerHTML = '<p class="hint">Tap the map to see what is there.</p>';
    try {
      // Lets a world be shared by its address. Some hosts don't allow it; the page works without it.
      history.replaceState(null, '', `#seed=${seed}&c=${circumscription}&v=${variability}&warm=${warm ? 1 : 0}`);
    } catch {
      // ignore
    }
    showStats(performance.now() - started);
    busy.hidden = true;
    buildButton.disabled = false;
    peopleShownAt = -Infinity;
    draw(performance.now());
  }, 30);
}

function percent(x: number): string {
  return `${Math.round(x * 100)}%`;
}

function showStats(milliseconds: number): void {
  if (!view) return;
  const s = summarizeLandscape(view);
  statsPanel.innerHTML =
    `<b>${percent(s.habitableFraction)}</b> of the map is land a forager could live on, ` +
    `<b>${percent(s.largestRegionShare)}</b> of it in one connected stretch. ` +
    `Rivers ${percent(s.riverFraction + s.springFraction)}, lakes ${percent(s.lakeFraction)} of the map. ` +
    `Built in ${Math.round(milliseconds)} ms.`;
}

// ---------------------------------------------------------------- drawing

const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const MOONS = [
  'new moon',
  'waxing crescent',
  'first quarter moon',
  'waxing gibbous moon',
  'full moon',
  'waning gibbous moon',
  'last quarter moon',
  'waning crescent',
];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** "· died of thirst 3, animals 1", or nothing while no one has died. */
function deathsText(): string {
  const deaths = view?.readings(metabolism.BODY_PARTS.deaths);
  if (!deaths) return '';
  const parts: string[] = [];
  for (let cause = 1; cause < deaths.length; cause++) {
    if (deaths[cause] > 0) parts.push(`${DEATH_WORDS[cause] ?? `cause ${cause}`} ${deaths[cause]}`);
  }
  return parts.length > 0 ? ` · died of ${parts.join(', ')}` : '';
}

function updateClock(): void {
  if (!sim) return;
  const { config } = sim;
  const tick = sim.state.tick;
  const minutes = Math.floor(clock.dayFraction(config, tick) * 1440);
  const season = SEASONS[Math.floor((light.seasonFraction(config, tick) + 0.125) * 4) % 4];
  const people = view ? view.agents.count : 0;
  dateLine.textContent =
    `Year ${clock.yearIndex(config, tick) + 1}, day ${clock.dayOfYear(config, tick) + 1} (${season}), ` +
    `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)} · ${people} of ${FOUNDERS.count} people alive${deathsText()}`;
  const ambient = light.ambientLight(config, tick);
  const sun = light.sunlight(config, tick);
  const moon = MOONS[Math.floor((light.moonPhase(config, tick) + 1 / 16) * 8) % 8];
  const sky = sun >= 0.5 ? 'Daylight' : sun > 0.08 ? 'Low sun' : sun > 0 ? 'Twilight' : 'Night';
  skyLine.textContent = `${sky}, ${moon} · light ${ambient < 0.01 ? (ambient * 100).toFixed(1) : Math.round(ambient * 100)}%`;

  const w = view?.readings(climate.CLIMATE_PARTS.weather);
  if (!w) return;
  const temperature = climate.airTemperatureC(config, tick, w, 400);
  const rain = w[F.rainTodayMm];
  const today = climate.stormActive(w, tick)
    ? 'thunderstorm'
    : w[F.stormStart] > tick
      ? 'storm brewing'
      : w[F.wetToday] === 1
        ? rain < 2
          ? `drizzle (${rain.toFixed(1)} mm today)`
          : rain < 10
            ? `rain (${rain.toFixed(0)} mm today)`
            : `heavy rain (${rain.toFixed(0)} mm today)`
        : 'dry';
  const spell = w[F.wetness] < -0.4 ? ' · in a dry spell' : w[F.wetness] > 0.4 ? ' · in a wet spell' : '';
  climate.windAt(config, tick, w, windNow);
  const speed = Math.hypot(windNow[0], windNow[1]);
  const wind = speed < 0.5 ? 'calm' : `wind ${speed.toFixed(0)} m/s from the ${compassFrom(windNow[0], windNow[1])}`;
  const fires = view ? view.store(fire.FIRE_STORE).count : 0;
  const burning = fires > 0 ? ` · ${fires} patch${fires === 1 ? '' : 'es'} burning` : '';
  weatherLine.textContent = `${Math.round(temperature)} °C at 400 m, ${today}${spell}, ${wind} · ${w[F.strikesTotal]} lightning strikes so far${burning}`;
}

const windNow = new Float64Array(2);
const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];

/** The direction the wind comes from, given the direction it blows toward (map x east, y south). */
function compassFrom(east: number, south: number): string {
  const turns = Math.atan2(-south, -east) / (2 * Math.PI);
  return COMPASS[((Math.round(turns * 8) % 8) + 8) % 8];
}

/** Burning cells and burning objects, drawn on every layer after the night shading, so they glow. */
function drawFires(): void {
  if (!view || !land) return;
  const store = view.store(fire.FIRE_STORE);
  if (store.count > 0) {
    const alive = store.column('alive');
    const cell = store.column('cell');
    for (let s = 0; s < store.highWater; s++) {
      if (alive[s] !== 1) continue;
      const k = cell[s];
      const flaming = land.fireStage[k] === fire.FireStage.FLAMING;
      const c = flaming ? FLAME_COLOR : EMBER_COLOR;
      context.fillStyle = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
      context.fillRect((k % land.W) - (flaming ? 0.25 : 0), Math.floor(k / land.W) - (flaming ? 0.25 : 0), flaming ? 1.5 : 1, flaming ? 1.5 : 1);
    }
  }
  const objects = view.store(materials.OBJECT_STORE);
  if (objects.count > 0) {
    const burn = objects.column('burnKw');
    const alive = objects.column('alive');
    const x = objects.column('x');
    const y = objects.column('y');
    context.fillStyle = `rgb(${FLAME_COLOR.join(',')})`;
    for (let s = 0; s < objects.highWater; s++) {
      if (alive[s] !== 1 || !(burn[s] > 0)) continue;
      context.beginPath();
      context.arc(x[s] / land.cellSizeM, y[s] / land.cellSizeM, 1.2, 0, Math.PI * 2);
      context.fill();
    }
  }
}

function draw(now: number): void {
  if (!sim || !land) return;
  const day = clock.dayIndex(sim.config, sim.state.tick);
  const daily = mode === 'moisture' || mode === 'plants' || mode === 'ripe' || mode === 'animals' || mode === 'wood' || mode === 'fire';
  // The Fire layer also redraws every simulated hour while something burns, so scars grow with the fire.
  const hour = Math.floor(sim.state.tick / (sim.config.time.ticksPerDay / 24));
  const burningNow = mode === 'fire' && view !== null && view.store(fire.FIRE_STORE).count > 0 && hour !== paintedHour;
  if (drawnMode !== mode || (daily && day !== paintedDay) || burningNow) {
    paintedDay = day;
    paintedHour = hour;
    const image = offscreenContext.createImageData(land.W, land.H);
    paint(land, mode, image.data, day, sim.config.time.daysPerYear);
    offscreenContext.putImageData(image, 0, 0);
    legend.innerHTML = legendFor(mode, land);
    drawnMode = mode;
    drawnTick = -1;
  }
  const tick = sim.state.tick;
  while (flashes.length > 0 && now - flashes[0].born > FLASH_MS) flashes.shift();
  if (tick === drawnTick && flashes.length === 0) return;
  drawnTick = tick;
  setFrame();
  context.setTransform(frameNow.s, 0, 0, frameNow.s, -frameNow.ox * frameNow.s, -frameNow.oy * frameNow.s);
  context.imageSmoothingEnabled = frameNow.s === 1;
  if (frameNow.s > 1) {
    context.fillStyle = '#0b0c0f';
    context.fillRect(0, 0, land.W, land.H);
  }
  context.drawImage(offscreen, 0, 0);
  const w = showWeather() ? view?.readings(climate.CLIMATE_PARTS.weather) : null;
  if (w && w[F.wetToday] === 1) {
    // A grey veil on wet days, heavier the more rain is falling.
    const veil = 0.08 + 0.17 * Math.min(1, w[F.rainTodayMm] / 12);
    context.fillStyle = `rgba(96, 112, 140, ${veil.toFixed(3)})`;
    context.fillRect(0, 0, land.W, land.H);
  }
  if (w && climate.stormActive(w, tick)) {
    const x = w[F.stormX] / land.cellSizeM;
    const y = w[F.stormY] / land.cellSizeM;
    const r = w[F.stormRadiusM] / land.cellSizeM;
    const cloud = context.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, 'rgba(18, 20, 34, 0.55)');
    cloud.addColorStop(0.75, 'rgba(18, 20, 34, 0.4)');
    cloud.addColorStop(1, 'rgba(18, 20, 34, 0)');
    context.fillStyle = cloud;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }
  // Night falls over the map: darker the less light there is.
  const ambient = light.ambientLight(sim.config, tick);
  const darkness = showNight() ? 0.62 * (1 - Math.min(1, Math.sqrt(ambient))) : 0;
  if (darkness > 0.005) {
    context.fillStyle = `rgba(8, 12, 32, ${darkness.toFixed(3)})`;
    context.fillRect(0, 0, land.W, land.H);
  }
  if (mode === 'stone') drawRockShelters();
  drawFires();
  drawAnimals();
  drawPeople();
  for (const flash of flashes) {
    const age = (now - flash.born) / FLASH_MS;
    const i = (flash.cell % land.W) + 0.5;
    const j = Math.floor(flash.cell / land.W) + 0.5;
    context.fillStyle = `rgba(255, 252, 214, ${(1 - age).toFixed(3)})`;
    context.beginPath();
    context.arc(i, j, (3.5 - 1.5 * age) * frameNow.mark, 0, Math.PI * 2);
    context.fill();
  }
  if (inspected >= 0) {
    const i = inspected % land.W;
    const j = Math.floor(inspected / land.W);
    const half = frameNow.s > 1 ? 0.5 + 2 * frameNow.mark : 5.5;
    context.strokeStyle = '#ffffff';
    context.lineWidth = 2 / frameNow.s;
    context.strokeRect(i + 0.5 - half, j + 0.5 - half, 2 * half, 2 * half);
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
  updateClock();
  showPeople(now);
}

/**
 * What part of the map is drawn: the scale `s`, the cell at the top left (`ox`, `oy`), and `mark`, the
 * factor dots and marks are drawn at in cells, so that they grow on screen as the map is enlarged, but
 * less than the land does (1.6 × √s on screen).
 */
const frameNow = { s: 1, ox: 0, oy: 0, mark: 1 };

function setFrame(): void {
  if (!land) return;
  const s = zoom;
  frameNow.s = s;
  frameNow.mark = s === 1 ? 1 : 1.6 / Math.sqrt(s);
  if (s === 1) {
    frameNow.ox = 0;
    frameNow.oy = 0;
    return;
  }
  const [x, y] = focus();
  const half = land.W / (2 * s);
  const cx = Math.max(half, Math.min(land.W - half, x / land.cellSizeM));
  const cy = Math.max(half, Math.min(land.H - half, y / land.cellSizeM));
  frameNow.ox = cx - half;
  frameNow.oy = cy - half;
}

/** Where the enlarged map is centred, metres: the person followed (where it died, if dead), else the living's middle. */
function focus(): [number, number] {
  if (!view || !watch || !land) return [0, 0];
  const record = selected >= 0 ? watch.people.get(selected) : undefined;
  if (record) return [record.x, record.y];
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (const [, r] of watch.living()) {
    sx += r.x;
    sy += r.y;
    n++;
  }
  if (n > 0) return [sx / n, sy / n];
  return [(land.W * land.cellSizeM) / 2, (land.H * land.cellSizeM) / 2];
}

function frame(now: number): void {
  if (playing && sim && view) {
    const elapsed = lastFrame === 0 ? 0 : Math.min(0.25, (now - lastFrame) / 1000);
    carry += elapsed * ticksPerSecond;
    const ticks = Math.floor(carry);
    carry -= ticks;
    advance(ticks, showWeather() ? now : -1);
  }
  lastFrame = now;
  draw(now);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- inspecting a cell

/** Every animal group as a dot, coloured by kind, bigger for bigger groups. */
function drawAnimals(): void {
  if (!view || !land) return;
  const store = view.store(animals.ANIMAL_STORE);
  const alive = store.column('alive');
  const kind = store.column('kind');
  const count = store.column('count');
  const x = store.column('x');
  const y = store.column('y');
  const cs = land.cellSizeM;
  for (let s = 0; s < store.highWater; s++) {
    if (alive[s] !== 1) continue;
    const color = ANIMAL_DOT_COLORS[kind[s]] ?? [255, 0, 255];
    const r = (kind[s] === animals.AnimalKind.CAT ? 1.6 : 1 + Math.min(1.5, count[s] / 12)) * frameNow.mark;
    context.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
    context.beginPath();
    context.arc(x[s] / cs, y[s] / cs, r, 0, Math.PI * 2);
    context.fill();
  }
}

/**
 * Every living person as a dot with a dark rim: white while awake, grey-blue while lying or asleep; the
 * person followed ringed in yellow; and a red cross where each person died.
 */
function drawPeople(): void {
  if (!view || !land || !watch) return;
  const cs = land.cellSizeM;
  const mark = frameNow.mark;
  const motion = view.agents.column(perception.SEEN_COLUMNS.seenMotion.name);
  context.strokeStyle = 'rgba(214, 48, 40, 0.95)';
  context.lineWidth = 0.9 * mark;
  for (const r of watch.people.values()) {
    if (r.diedAt < 0) continue;
    const px = r.x / cs;
    const py = r.y / cs;
    const h = 2 * mark;
    context.beginPath();
    context.moveTo(px - h, py - h);
    context.lineTo(px + h, py + h);
    context.moveTo(px + h, py - h);
    context.lineTo(px - h, py + h);
    context.stroke();
  }
  context.strokeStyle = 'rgba(20, 20, 20, 0.9)';
  context.lineWidth = 0.5 * mark;
  for (const [slot, r] of watch.living()) {
    const m = motion[slot];
    context.fillStyle = m === perception.Motion.ASLEEP || m === perception.Motion.LYING ? '#9fb0dc' : '#ffffff';
    context.beginPath();
    context.arc(r.x / cs, r.y / cs, 1.3 * mark, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }
  const chosen = selected >= 0 ? watch.people.get(selected) : undefined;
  if (chosen) {
    context.strokeStyle = '#ffd84a';
    context.lineWidth = 0.8 * mark;
    context.beginPath();
    context.arc(chosen.x / cs, chosen.y / cs, 3.2 * mark, 0, Math.PI * 2);
    context.stroke();
  }
}

/** Rock shelters and caves as small dark triangles (on the Stone layer only). */
function drawRockShelters(): void {
  if (!view || !land) return;
  const store = view.store(materials.ROCK_SHELTER_STORE);
  const alive = store.column('alive');
  const x = store.column('x');
  const y = store.column('y');
  const kind = store.column('kind');
  const cs = land.cellSizeM;
  context.fillStyle = `rgb(${SHELTER_COLOR.join(',')})`;
  for (let s = 0; s < store.highWater; s++) {
    if (alive[s] !== 1) continue;
    const r = (kind[s] === materials.RockShelterKind.CAVE ? 2.4 : 1.7) * frameNow.mark;
    const px = x[s] / cs;
    const py = y[s] / cs;
    context.beginPath();
    context.moveTo(px, py - r);
    context.lineTo(px + r, py + r);
    context.lineTo(px - r, py + r);
    context.closePath();
    context.fill();
  }
}

let shelterProbe: { sim: Sim; probe: ReturnType<typeof materials.createShelterProbe> } | null = null;

/** Rock shelters in a cell, and the protection at its centre right now, described in words. */
function shelterHere(i: number, j: number): Array<[string, string]> {
  if (!view || !land || !sim) return [];
  const rows: Array<[string, string]> = [];
  const cs = land.cellSizeM;
  const store = view.store(materials.ROCK_SHELTER_STORE);
  const alive = store.column('alive');
  const x = store.column('x');
  const y = store.column('y');
  const kind = store.column('kind');
  const area = store.column('area');
  const here: string[] = [];
  for (let s = 0; s < store.highWater; s++) {
    if (alive[s] !== 1 || Math.floor(x[s] / cs) !== i || Math.floor(y[s] / cs) !== j) continue;
    here.push(`${kind[s] === materials.RockShelterKind.CAVE ? 'a cave' : 'a rock overhang'} of ${Math.round(area[s])} m²`);
  }
  if (here.length > 0) rows.push(['Rock shelter', here.join(', ')]);
  if (!shelterProbe || shelterProbe.sim !== sim) shelterProbe = { sim, probe: materials.createShelterProbe(sim) };
  const out = new Float64Array(3);
  shelterProbe.probe.at((i + 0.5) * cs, (j + 0.5) * cs, out);
  rows.push([
    'Shelter at the centre',
    `keeps off ${percent(out[0])} of the wind and ${percent(out[1])} of the rain; hides ${percent(out[2])} of the sky (sun, and the cold of a clear night)`,
  ]);
  return rows;
}

/** Fuel, its moisture now, how a fire would run here now, and any fire in the cell, described in words. */
function fireHere(k: number): Array<[string, string]> {
  if (!sim || !land) return [];
  const rows: Array<[string, string]> = [];
  const perHa = (land.cellSizeM * land.cellSizeM) / 10_000;
  const r = { fine: 0, sticks: 0, poles: 0, fineTpha: 0, curing: 0, readiness: 0, headMPerMin: 0, backMPerMin: 0 };
  fire.fireConditions(sim).read(k, r);
  rows.push(['Fine dead fuel per hectare', `${Math.round(land.litter[k] / perHa).toLocaleString('en')} kg (cured grass, dead leaves)`]);
  rows.push([
    'Fuel moisture now',
    `fine ${Math.round(r.fine * 100)}%, sticks ${Math.round(r.sticks * 100)}%, logs ${Math.round(r.poles * 100)}% of their dry weight; plants ${r.curing >= 1 ? 'fully cured' : r.curing <= 0 ? 'too green to burn' : `${Math.round(r.curing * 100)}% of the way to cured`}`,
  ]);
  rows.push([
    'A fire here now',
    r.headMPerMin > 0
      ? `would run ${(r.headMPerMin * 0.06).toFixed(r.headMPerMin < 10 ? 2 : 1)} km/h with the wind, back ${(r.backMPerMin * 60).toFixed(0)} m/h against it`
      : 'would not spread (too wet, too green, or too little fuel)',
  ]);
  const stage = land.fireStage[k];
  if (stage !== fire.FireStage.NONE) rows.push(['Burning', stage === fire.FireStage.FLAMING ? 'flames' : 'smouldering wood']);
  const last = land.lastBurnDay[k];
  if (last > 0) {
    const ago = clock.dayIndex(sim.config, sim.state.tick) + 1 - last;
    rows.push(['Last burned', ago <= 0 ? 'today' : `${ago} day${ago === 1 ? '' : 's'} ago`]);
  }
  return rows;
}

/** Animal groups within `radius` metres of a point, described in words. */
function animalsNear(px: number, py: number, radius: number): string[] {
  if (!view) return [];
  const store = view.store(animals.ANIMAL_STORE);
  const alive = store.column('alive');
  const kind = store.column('kind');
  const count = store.column('count');
  const mode = store.column('mode');
  const x = store.column('x');
  const y = store.column('y');
  const names: Record<number, [string, string]> = { 1: ['deer', 'deer'], 2: ['aurochs', 'aurochs'], 3: ['wolf', 'wolves'], 4: ['big cat', 'big cats'] };
  const doing = ['resting', 'moving', 'running', 'hunting', 'feeding', 'waiting in ambush'];
  const found: string[] = [];
  for (let s = 0; s < store.highWater; s++) {
    if (alive[s] !== 1 || Math.hypot(x[s] - px, y[s] - py) > radius) continue;
    const [one, many] = names[kind[s]] ?? ['animal', 'animals'];
    found.push(`${count[s]} ${count[s] === 1 ? one : many} (${doing[mode[s]] ?? 'idle'})`);
  }
  return found;
}

function inspect(event: MouseEvent): void {
  if (!land) return;
  const rect = canvas.getBoundingClientRect();
  // Canvas pixels, then cells, through the frame last drawn.
  const px = ((event.clientX - rect.left) / rect.width) * land.W;
  const py = ((event.clientY - rect.top) / rect.height) * land.H;
  const cx = frameNow.ox + px / frameNow.s;
  const cy = frameNow.oy + py / frameNow.s;
  const i = Math.floor(cx);
  const j = Math.floor(cy);
  if (i < 0 || j < 0 || i >= land.W || j >= land.H) return;
  // A tap within about 14 screen pixels of a person (or of where one died) follows that person.
  const reach = (14 * land.W) / rect.width / frameNow.s;
  const person = personNear(cx, cy, reach);
  if (person >= 0) follow(person, false);
  const k = j * land.W + i;
  inspected = k;
  drawnTick = -1;
  let steepest = 0;
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      const ni = i + di;
      const nj = j + dj;
      if ((di === 0 && dj === 0) || ni < 0 || nj < 0 || ni >= land.W || nj >= land.H) continue;
      const run = di !== 0 && dj !== 0 ? land.cellSizeM * Math.SQRT2 : land.cellSizeM;
      steepest = Math.max(steepest, Math.abs(land.elevation[nj * land.W + ni] - land.elevation[k]) / run);
    }
  }
  const kind = land.kind[k];
  const rows: Array<[string, string]> = [
    ['Where', `${((i + 0.5) * land.cellSizeM / 1000).toFixed(1)} km east, ${((j + 0.5) * land.cellSizeM / 1000).toFixed(1)} km south`],
    ['Height', `${Math.round(land.elevation[k])} m`],
    ['Steepness', `${(steepest * 100).toFixed(0)}% slope (${(Math.atan(steepest) * 180 / Math.PI).toFixed(0)}°)`],
    ['Mean rainfall', `${land.rainfall[k].toFixed(2)} × temperate`],
    ['Ground', SOIL_NAMES[land.soil[k]] ?? '?'],
    ['Water', WATER_NAMES[kind] + (kind === 3 ? `, ${land.depth[k].toFixed(1)} m deep` : '')],
    ['Drains', `${land.flow[k].toFixed(land.flow[k] < 10 ? 2 : 0)} km² of runoff through here`],
    ['Soil moisture', `${Math.round(land.moisture[k] * 100)}% of what it can hold`],
  ];
  const growing: string[] = [];
  const food: string[] = [];
  plants.PLANT_SPECIES.forEach((s, n) => {
    const share = land!.plantCover[n][k];
    if (share >= 0.005) growing.push(`${PLANT_NAMES[s.name] ?? s.name} ${Math.round(share * 100)}%`);
    const kg = land!.plantFood[n][k];
    if (kg >= 0.5) food.push(`${kg < 10 ? kg.toFixed(1) : Math.round(kg)} kg ${PLANT_NAMES[s.name] ?? s.name}${s.visible ? '' : ' (underground)'}`);
  });
  if (kind === 0) {
    rows.push(['Plants', growing.length > 0 ? growing.join(', ') : 'bare']);
    rows.push(['Food here', food.length > 0 ? food.join(', ') : 'none']);
  }
  if (kind === 0) {
    const perKm2 = land.hare[k] * (1e6 / (land.cellSizeM * land.cellSizeM));
    rows.push(['Hares', `about ${Math.round(perKm2)} per km² here`]);
    if (land.carcass[k] >= 0.5) {
      const foul = view ? view.layer(animals.CARCASS_LOAD_LAYER)[k] : 0;
      rows.push(['Carcass', `${Math.round(land.carcass[k])} kg of meat, ${Math.round(foul * 100)}% foul (hidden from agents)`]);
    }
  }
  if (kind !== 0 && view) {
    rows.push(['Pathogens', `${Math.round(view.layer(pathogens.WATER_PATHOGEN_LAYER)[k] * 100)}% of a full bloom (hidden from agents)`]);
  }
  if (kind === 0) {
    const perHa = (land.cellSizeM * land.cellSizeM) / 10_000;
    const loose: string[] = [];
    materials.STONE_MATERIALS.forEach((m, n) => {
      const kg = land!.stone[n][k] / perHa;
      if (kg >= 1) loose.push(`${kg < 10 ? kg.toFixed(1) : Math.round(kg).toLocaleString('en')} kg ${m.name === 'pyrite' ? 'iron sulfide' : m.name}`);
    });
    if (view) {
      if (land.pool && land.running) {
        const depth = land.pool[k];
        if (land.running[k] === 1) rows.push(['Rain water', 'a small stream running today']);
        else if (depth > 0) rows.push(['Rain water', `a pool ${depth < 1 ? Math.round(depth * 100) + ' cm' : depth.toFixed(1) + ' m'} deep at its lowest${depth < 0.05 ? ' (too shallow to drink from)' : ''}`]);
      }
      const table = view.layer('water.tableDepth')[k];
      rows.push(['Water table', table < 0.05 ? 'at the surface' : table >= 30 ? 'deep (its stream is off the map)' : `${table < 10 ? table.toFixed(1) : Math.round(table)} m down`]);
      rows.push(['Bare ground', `${Math.round(view.layer('terrain.bareGround')[k] * 100)}% of the patch (rock, stones, bare soil)`]);
    }
    rows.push(['Bedrock', BEDROCK_NAMES[land.bedrock[k]] ?? '?']);
    rows.push(['Loose stone per hectare', loose.length > 0 ? loose.join(', ') : 'none']);
    const small = land.smallWood[k] / perHa;
    const long = land.longWood[k] / perHa;
    rows.push(['Fallen wood per hectare', small + long < 1 ? 'none' : `${Math.round(small).toLocaleString('en')} kg of sticks, ${Math.round(long).toLocaleString('en')} kg of poles and trunks`]);
    rows.push(...shelterHere(i, j));
    rows.push(...fireHere(k));
  }
  const near = animalsNear((i + 0.5) * land.cellSizeM, (j + 0.5) * land.cellSizeM, 500);
  rows.push(['Animals within 500 m', near.length > 0 ? near.join(', ') : 'none']);
  const w = view?.readings(climate.CLIMATE_PARTS.weather);
  if (sim && w) rows.push(['Air now', `${climate.airTemperatureC(sim.config, sim.state.tick, w, land.elevation[k]).toFixed(1)} °C`]);
  inspectPanel.innerHTML = `<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
}

// ---------------------------------------------------------------- people

/** The id of the person nearest a point (in cells) within `reach` cells, the living before the dead; -1 for none. */
function personNear(cx: number, cy: number, reach: number): number {
  if (!watch || !land) return -1;
  let best = -1;
  let bestD = reach;
  for (const alivePass of [true, false]) {
    for (const r of watch.people.values()) {
      if ((r.diedAt < 0) !== alivePass) continue;
      const d = Math.hypot(r.x / land.cellSizeM - cx, r.y / land.cellSizeM - cy);
      if (d <= bestD) {
        bestD = d;
        best = r.id;
      }
    }
    if (best >= 0) return best;
  }
  return -1;
}

/** Follow a person (or stop following, given its id again from the list). From the list, a whole-map view zooms in. */
function follow(id: number, fromList: boolean): void {
  selected = fromList && selected === id ? -1 : id;
  if (fromList && selected >= 0 && zoom === 1) {
    zoom = 8;
    zoomSelect.value = '8';
  }
  drawnTick = -1;
  peopleShownAt = -Infinity;
  draw(performance.now());
}

/** One row of the people list per person, made once and updated in place, so a tap always lands. */
const rows = new Map<number, { item: HTMLLIElement; button: HTMLButtonElement; dead: boolean }>();
const drivesNow = new Float64Array(DRIVE_NAMES.length);

function where(r: PersonRecord): string {
  return `${(r.x / 1000).toFixed(1)} km east, ${(r.y / 1000).toFixed(1)} km south`;
}

function escapeText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function deathLine(r: PersonRecord): string {
  if (!sim) return '';
  const age = Math.floor((r.diedAt - r.born) / clock.ticksPerYear(sim.config));
  const who = r.sex === metabolism.Sex.FEMALE ? (age < 15 ? 'girl' : 'woman') : age < 15 ? 'boy' : 'man';
  return `${who}, ${age} · died of ${causeWords(r.causes)} on ${momentWords(sim, r.diedAt)}`;
}

/** The people list and the card of the person followed, rewritten a few times a second at most. */
function showPeople(now: number): void {
  if (!sim || !view || !watch || !reader) return;
  if (now - peopleShownAt < 300) return;
  peopleShownAt = now;
  reader.refresh();
  const living = watch.living();
  const slotById = new Map<number, number>();
  for (const [slot, r] of living) slotById.set(r.id, slot);
  for (const r of watch.people.values()) {
    let row = rows.get(r.id);
    if (!row) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.id = String(r.id);
      item.append(button);
      livingList.append(item);
      row = { item, button, dead: false };
      rows.set(r.id, row);
    }
    const slot = slotById.get(r.id);
    if (r.diedAt >= 0 && !row.dead) {
      row.dead = true;
      row.button.classList.add('dead');
      deadList.prepend(row.item);
    }
    let html: string;
    if (slot === undefined) {
      html = `<b>#${r.id}</b> ${escapeText(deathLine(r))}`;
    } else {
      reader.drives(slot, drivesNow);
      const felt = driveWords(drivesNow);
      html = `<b>#${r.id}</b> ${escapeText(reader.who(slot))} · ${escapeText(reader.doing(slot))}${felt ? ` · <span class="felt">${escapeText(felt)}</span>` : ''}`;
    }
    if (row.button.innerHTML !== html) row.button.innerHTML = html;
    row.button.classList.toggle('on', r.id === selected);
  }
  deadHeading.hidden = deadList.childElementCount === 0;
  deadHeading.textContent = `Died (${deadList.childElementCount}), the latest first`;

  const record = selected >= 0 ? watch.people.get(selected) : undefined;
  if (!record) {
    personCard.innerHTML = '<p class="hint">Tap a person on the map, or one in the list, to follow them. White dots are awake, grey-blue ones lying down or asleep, red crosses where someone died.</p>';
    return;
  }
  const slot = slotById.get(record.id);
  if (slot === undefined) {
    personCard.innerHTML =
      `<h3>#${record.id}</h3><p class="doing">${escapeText(deathLine(record))}</p>` +
      `<dl><dt>Where</dt><dd>${where(record)}</dd></dl>` +
      '<p class="hint">Tap the same person in the list to stop following.</p>';
    return;
  }
  reader.drives(slot, drivesNow);
  const bars = DRIVE_NAMES.map((name, c) => {
    const v = Math.max(0, Math.min(1, drivesNow[c]));
    return `<div class="drive"><span>${name}</span><span class="bar"><span style="width:${(v * 100).toFixed(0)}%"></span></span><span class="v">${Math.round(v * 100)}</span></div>`;
  }).join('');
  const held = reader.holding(slot);
  const rowsHtml: Array<[string, string]> = [
    ['Holding', held.length > 0 ? held.join('; ') : 'nothing'],
    ['Where', where(record)],
    ...reader.body(slot),
    ['Has learned', reader.learned(slot)],
    ['Knows', reader.known(slot)],
    ['Words', reader.words(slot)],
  ];
  personCard.innerHTML =
    `<h3>#${record.id} · ${escapeText(reader.who(slot))}</h3>` +
    `<p class="doing">${escapeText(reader.doing(slot))}</p>` +
    `<div class="drives" aria-label="What it feels, 0 to 100">${bars}</div>` +
    `<dl>${rowsHtml.map(([a, b]) => `<dt>${a}</dt><dd>${escapeText(b)}</dd>`).join('')}</dl>`;
}

// ---------------------------------------------------------------- controls

playButton.addEventListener('click', () => {
  playing = !playing;
  playButton.textContent = playing ? '⏸ Pause' : '▶ Play';
  carry = 0;
});
zoomSelect.addEventListener('change', () => {
  zoom = Number(zoomSelect.value);
  drawnTick = -1;
  draw(performance.now());
});
for (const list of [livingList, deadList]) {
  list.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest('button');
    if (button && button.dataset.id) follow(Number(button.dataset.id), true);
  });
}
speedSelect.addEventListener('change', () => {
  ticksPerSecond = Number(speedSelect.value);
  if (fastSpeed()) flashes.length = 0;
  updateCalmNote();
  drawnTick = -1;
});
for (const toggle of [dayNightToggle, weatherToggle]) {
  toggle.addEventListener('change', () => {
    if (!weatherToggle.checked) flashes.length = 0;
    savePreferences();
    updateCalmNote();
    drawnTick = -1;
  });
}
for (const button of layerButtons) {
  button.addEventListener('click', () => {
    mode = button.dataset.layer as LayerMode;
    for (const other of layerButtons) other.classList.toggle('on', other === button);
    draw(performance.now());
  });
}
circInput.addEventListener('input', () => {
  circOut.textContent = Number(circInput.value).toFixed(2);
});
varInput.addEventListener('input', () => {
  varOut.textContent = Number(varInput.value).toFixed(2);
});
randomButton.addEventListener('click', () => {
  seedInput.value = String(Math.floor(Math.random() * 4294967296));
  buildWorld();
});
buildButton.addEventListener('click', buildWorld);
canvas.addEventListener('click', inspect);

// ---------------------------------------------------------------- start

const initial = readHash();
seedInput.value = String(initial.seed);
warmInput.checked = initial.warm;
circInput.value = String(initial.circumscription);
circOut.textContent = initial.circumscription.toFixed(2);
openAt = initial.tick;
loadPreferences();
updateCalmNote();
varInput.value = String(initial.variability);
varOut.textContent = initial.variability.toFixed(2);
element<HTMLSpanElement>('build-info').textContent =
  BUILD.commit === 'development' ? 'development build' : `built from ${BUILD.commit.slice(0, 7)}${BUILD.builtAt ? ` on ${BUILD.builtAt}` : ''}`;
buildWorld();
requestAnimationFrame(frame);

// The arithmetic self-check (docs/DESIGN.md §1.8): does this browser compute exactly what Node does?
setTimeout(() => {
  const started = performance.now();
  const problems = arithmeticProblems();
  const ms = Math.round(performance.now() - started);
  if (problems.length === 0) {
    selfcheckLine.textContent = `✓ This browser's arithmetic matches the recorded results exactly (checked in ${ms} ms), so a run seen here can be replayed anywhere.`;
    selfcheckLine.className = 'selfcheck ok';
  } else {
    selfcheckLine.textContent = `✗ This browser's arithmetic differs from the recorded results (${problems.length} of 8 checks). Runs seen here may not match other machines. Please report this.`;
    selfcheckLine.className = 'selfcheck bad';
  }
}, 600);
