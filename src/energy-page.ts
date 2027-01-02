/**
 * The Energy page: what is drawn right now, and consumption, cost and where it went for today,
 * the last week, this month or this year. Everything comes from Home Assistant's own Energy
 * settings and long-term statistics; the card config only needs to name things differently.
 */
import { t, uiLocale } from './i18n';
import { el, icon, moreInfo, setChildren, setStyleProp, setText, type Hass } from './types';

export interface EnergyDevice { name: string; energy: string; power?: string; }
export interface Meter { entity: string; name?: string; }
export interface EnergyPageConfig { devices?: EnergyDevice[]; power?: string | (string | Meter)[]; price?: string; max_watts?: number; }
export type Period = 'day' | 'week' | 'month' | 'year';
export interface Point { start: number; change: number; }
export interface Grid { energy: string; cost: string; export?: string; price?: string; fixed?: number; }
export interface Setup { grid: Grid[]; solar: string[]; devices: EnergyDevice[]; }

const PERIODS: [Period, string][] = [['day', '24 h'], ['week', '7 days'], ['month', 'Month'], ['year', 'Year']];
const REFRESH_MS = 5 * 60_000;
const HOUR = 3_600_000;
/** The day view reads a week back, shows a day of it at a time and starts with the present three quarters across. */
const HISTORY_HOURS = 7 * 24, VISIBLE_HOURS = 24, AHEAD_HOURS = 6;

/** The meter's power sensor usually sits beside its energy sensor under a matching name. */
export function powerOf(states: Hass['states'], energy: string): string | undefined {
  const guesses = [energy.replace(/energy_(today|total)$/, 'energy_power'), energy.replace(/_energie(verbrauch)?$/, '_leistung'),
    energy.replace(/_energy(_today|_total)?$/, '_power'), energy.replace('energy', 'power')];
  return guesses.find(id => id !== energy && ['W', 'kW'].includes(states[id]?.attributes.unit_of_measurement));
}

export function watts(states: Hass['states'], id?: string): number | undefined {
  const e = id ? states[id] : undefined;
  const v = Number(e?.state);
  if (!e || e.state === '' || !Number.isFinite(v)) return undefined;
  return e.attributes.unit_of_measurement === 'kW' ? v * 1000 : v;
}

/** A draw in watts; `since` is set when it is an old one, shown because the sensor is silent now. */
export interface Reading { value: number; since?: number; }

/** The last number in a sensor's recent history (compact rows), and when it stopped coming. */
export function lastReading(rows: any[] | undefined, unit?: string): Reading | undefined {
  if (!rows?.length) return undefined;
  const u = rows[0]?.a?.unit_of_measurement ?? unit;
  for (let i = rows.length - 1; i >= 0; i--) {
    const v = Number(rows[i].s);
    if (rows[i].s === '' || !Number.isFinite(v)) continue;
    const gone = rows[i + 1] ?? rows[i];
    return { value: u === 'kW' ? v * 1000 : v, since: (gone.lu ?? gone.lc) * 1000 };
  }
  return undefined;
}

/** Meters may be given as plain entity ids or with a name of one's own. */
export function metersFrom(power: string | (string | Meter)[]): Meter[] {
  return (Array.isArray(power) ? power : [power]).map(m => typeof m === 'string' ? { entity: m } : m);
}

export function deviceName(states: Hass['states'], id: string): string {
  const name = String(states[id]?.attributes.friendly_name ?? id.replace(/^sensor\./, '').replace(/_/g, ' '));
  return name.replace(/\s*\bENERGY\b.*$/, '').replace(/^Tasmota[- ]/, '') || name;
}

export function setupFrom(prefs: any, states: Hass['states'], config: EnergyPageConfig): Setup {
  const grid: Grid[] = [], solar: string[] = [];
  for (const s of prefs?.energy_sources ?? []) {
    if (s.type === 'solar' && s.stat_energy_from) solar.push(s.stat_energy_from);
    if (s.type !== 'grid') continue;
    // Older Home Assistant versions list the meters in flow_from / flow_to.
    const flows = s.flow_from ? s.flow_from : [s];
    flows.forEach((f: any, i: number) => {
      if (!f.stat_energy_from) return;
      grid.push({ energy: f.stat_energy_from, cost: f.stat_cost || `${f.stat_energy_from}_cost`, export: f.stat_energy_to || s.flow_to?.[i]?.stat_energy_to || undefined,
        price: config.price || f.entity_energy_price || undefined, fixed: f.number_energy_price ?? undefined });
    });
  }
  const devices = config.devices ?? (prefs?.device_consumption ?? []).map((d: any) => ({ name: d.name || deviceName(states, d.stat_consumption), energy: d.stat_consumption }));
  return { grid, solar, devices: devices.map((d: EnergyDevice) => ({ ...d, power: d.power ?? powerOf(states, d.energy) })) };
}

/** Where a period starts, and the start of every bar in it. */
export function buckets(period: Period, now: number): number[] {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  const out: number[] = [];
  // The day view rolls: whole hours up to the running one, not since midnight.
  if (period === 'day') { const hour = new Date(now); hour.setMinutes(0, 0, 0); for (let i = HISTORY_HOURS - 1; i >= 0; i--) out.push(hour.getTime() - i * HOUR); }
  else if (period === 'year') for (let m = 0; m < 12; m++) out.push(new Date(d.getFullYear(), m, 1).getTime());
  else {
    const days = period === 'week' ? 7 : new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const first = new Date(d); if (period === 'week') first.setDate(first.getDate() - 6); else first.setDate(1);
    for (let i = 0; i < days; i++) { const x = new Date(first); x.setDate(first.getDate() + i); out.push(x.getTime()); }
  }
  return out;
}

/** Adds each reading to the bar it falls in. */
export function intoBuckets(points: Point[] | undefined, starts: number[]): number[] {
  const out = starts.map(() => 0);
  for (const p of points ?? []) {
    let i = starts.length - 1;
    while (i >= 0 && p.start < starts[i]) i--;
    if (i >= 0 && Number.isFinite(p.change)) out[i] += p.change;
  }
  return out;
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const oldest = (readings: Reading[]) => { const at = readings.flatMap(r => r.since === undefined ? [] : [r.since]); return at.length ? Math.min(...at) : undefined; };
/** A clock time, with the weekday once it is not today. */
const moment = (at: number, now: number) => new Intl.DateTimeFormat(uiLocale(), { ...(new Date(at).toDateString() === new Date(now).toDateString() ? {} : { weekday: 'short' }), hour: '2-digit', minute: '2-digit' }).format(at);

export interface Slot { start: number; end: number; price: number; }

/** Spot price integrations publish the coming prices in the sensor's `data` attribute (EPEX Spot: hourly or quarter-hourly). */
export function slotsFrom(data: unknown, from: number): Slot[] {
  if (!Array.isArray(data)) return [];
  return data.map((d: any) => ({ start: Date.parse(d?.start_time), end: Date.parse(d?.end_time), price: Number(d?.price_per_kwh) }))
    .filter(s => Number.isFinite(s.price) && s.end > from && Number.isFinite(s.start)).sort((a, b) => a.start - b.start);
}

/** The cheapest unbroken stretch of the given length that has not ended yet. */
export function cheapest(slots: Slot[], now: number, length = 3 * 3_600_000): { start: number; end: number; price: number } | undefined {
  let best: { start: number; end: number; price: number } | undefined;
  for (let i = 0; i < slots.length; i++) {
    if (slots[i].end <= now) continue;
    let j = i, weighted = 0;
    while (j < slots.length && slots[j].start - slots[i].start < length && (j === i || slots[j].start === slots[j - 1].end)) { weighted += slots[j].price * (slots[j].end - slots[j].start); j++; }
    const span = slots[j - 1].end - slots[i].start;
    if (span < length) continue;
    const price = weighted / span;
    if (!best || price < best.price) best = { start: slots[i].start, end: slots[j - 1].end, price };
  }
  return best;
}

export function totals(setup: Setup, stats: Record<string, Point[]>, starts: number[], price: number | undefined) {
  const series = (ids: (string | undefined)[]) => ids.reduce((acc, id) => intoBuckets(id ? stats[id] : undefined, starts).map((v, i) => v + acc[i]), starts.map(() => 0));
  const grid = series(setup.grid.map(g => g.energy)), solar = series(setup.solar), exported = series(setup.grid.map(g => g.export));
  const use = grid.map((v, i) => Math.max(0, v + solar[i] - exported[i]));
  // Home Assistant's cost statistics follow a changing price; without them today's price has to do.
  let estimated = false;
  const costs = starts.map(() => 0);
  for (const g of setup.grid) {
    const recorded = stats[g.cost];
    const values = recorded?.length ? intoBuckets(recorded, starts) : intoBuckets(stats[g.energy], starts).map(v => v * (g.fixed ?? price ?? 0));
    if (!recorded?.length && sum(values)) estimated = true;
    values.forEach((v, i) => { costs[i] += v; });
  }
  const devices = setup.devices.map(d => sum(intoBuckets(stats[d.energy], starts)));
  return { use, costs, estimated, grid: sum(grid), solar: sum(solar), exported: sum(exported), total: sum(use), cost: sum(costs), devices, rest: Math.max(0, sum(use) - sum(devices)) };
}

const number = (v: number, digits: number) => new Intl.NumberFormat(uiLocale(), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v);
const kwh = (v: number) => `${number(v, v < 10 ? 2 : v < 100 ? 1 : 0)} kWh`;
const power = (v?: number) => v === undefined ? '–' : v >= 1000 ? `${number(v / 1000, 2)} kW` : `${number(v, 0)} W`;

const NS = 'http://www.w3.org/2000/svg';
const ARC = 'M 20 110 A 90 90 0 0 1 200 110';

export class EnergyPage {
  readonly element = el('section', 'energy-page');
  private period: Period = 'day';
  private data?: Hass;
  private setup?: Setup;
  private prefs?: any;
  private stats: Record<string, Point[]> = {};
  private loaded?: { period: Period; at: number; start: number };
  private loading = false;
  /** Each power sensor's latest number, kept for the times it says nothing. */
  private last: Record<string, number> = {};
  private older: Record<string, Reading | null> = {};
  /** How far the history chart was scrolled back from its right end, as a share of its width, and the width it was shown at. */
  private back = 0;
  private width = 0;
  private picked?: number;
  private nodes: Record<string, HTMLElement> = {};
  private arc!: SVGPathElement;

  constructor(private config: EnergyPageConfig = {}, private now: () => number = () => Date.now()) { this.build(); }

  set hass(value: Hass) {
    this.data = value;
    this.live();
    const stale = !this.loaded || this.loaded.period !== this.period || this.now() - this.loaded.at > REFRESH_MS;
    if (stale) void this.load();
  }

  private card(name: string, title: string) {
    const card = el('article', `media-card energy-card energy-${name}`);
    const head = el('div', 'media-head');
    const h = el('h2'); setText(h, title); head.append(h);
    card.append(head);
    this.element.append(card);
    return card;
  }

  private build() {
    const meter = this.card('dial', 'Drawing now');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 220 120');
    svg.setAttribute('aria-hidden', 'true');
    for (const cls of ['e-track', 'e-arc']) {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', ARC); path.setAttribute('class', cls); path.setAttribute('pathLength', '100');
      svg.append(path);
      if (cls === 'e-arc') this.arc = path as SVGPathElement;
    }
    this.nodes.now = el('div', 'energy-now');
    this.nodes.rate = el('div', 'energy-rate');
    this.nodes.meters = el('div', 'energy-chips');
    this.nodes.dial = meter;
    meter.append(svg, this.nodes.now, this.nodes.rate, this.nodes.meters);

    const summary = this.card('summary', 'Consumption');
    const tabs = el('div', 'plan-switch energy-periods');
    for (const [id, label] of PERIODS) {
      const b = el('button'); b.type = 'button'; b.dataset.period = id; setText(b, label);
      b.setAttribute('aria-pressed', String(id === this.period));
      b.addEventListener('click', () => {
        this.period = id; this.picked = undefined; this.back = 0;
        for (const other of tabs.children) other.setAttribute('aria-pressed', String(other === b));
        void this.load(); this.render();
      });
      tabs.append(b);
    }
    this.nodes.tiles = el('div', 'energy-tiles');
    this.nodes.note = el('p', 'energy-note');
    summary.append(tabs, this.nodes.tiles, this.nodes.note);

    const tariff = this.card('price', 'Electricity price');
    tariff.hidden = true;
    this.nodes.tariff = tariff;
    this.nodes.priceCaption = el('div', 'energy-caption');
    this.nodes.priceBars = el('div', 'energy-bars energy-prices');
    this.nodes.priceAxis = el('div', 'energy-axis');
    tariff.append(this.nodes.priceCaption, this.nodes.priceBars, this.nodes.priceAxis);

    const history = this.card('history', 'Over time');
    this.nodes.caption = el('div', 'energy-caption');
    this.nodes.bars = el('div', 'energy-bars');
    this.nodes.axis = el('div', 'energy-axis');
    const scroller = el('div', 'energy-scroll');
    this.nodes.scroller = scroller;
    this.nodes.track = el('div', 'energy-track');
    this.nodes.track.append(this.nodes.bars, this.nodes.axis);
    scroller.append(this.nodes.track);
    this.scrollable(scroller);
    history.append(this.nodes.caption, scroller);

    const share = this.card('share', 'Where it went');
    this.nodes.stack = el('div', 'energy-stack');
    this.nodes.legend = el('div', 'energy-legend');
    share.append(this.nodes.stack, this.nodes.legend);

    const devices = this.card('list', 'Devices');
    this.nodes.devices = el('div', 'energy-devices');
    devices.append(this.nodes.devices);
  }

  /** Keeps the chart where it was left, counted from its right end, also after the page was away. */
  private place() {
    const s = this.nodes.scroller;
    if (!s.clientWidth) return;
    this.width = s.clientWidth;
    const left = s.scrollWidth - s.clientWidth - this.back * s.scrollWidth;
    if (Math.abs(left - s.scrollLeft) > 1) s.scrollLeft = left;
  }

  private scrollable(scroller: HTMLElement) {
    // Only a scroll of a shown chart says where the reader wants to be.
    // (The browser also scrolls when the window changes; then the width differs and the place is put back.)
    scroller.addEventListener('scroll', () => { if (scroller.clientWidth && scroller.clientWidth === this.width) this.back = Math.max(0, scroller.scrollWidth - scroller.clientWidth - scroller.scrollLeft) / scroller.scrollWidth; }, { passive: true });
    // A sideways swipe here scrolls the chart; it must not also turn Home Assistant's view.
    scroller.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.place()).observe(scroller);
    // With a mouse the chart is dragged.
    let drag: { x: number; left: number; moved: boolean } | undefined;
    scroller.addEventListener('pointerdown', e => { drag = e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, left: scroller.scrollLeft, moved: false } : undefined; });
    scroller.addEventListener('pointermove', e => {
      if (!drag || !(e.buttons & 1)) return;
      if (Math.abs(e.clientX - drag.x) > 5) drag.moved = true;
      if (drag.moved) scroller.scrollLeft = drag.left - (e.clientX - drag.x);
    });
    scroller.addEventListener('click', e => { if (drag?.moved) e.stopPropagation(); drag = undefined; }, true);
  }

  private async load() {
    const hass = this.data;
    if (!hass?.callWS || this.loading) return;
    this.loading = true;
    const period = this.period, starts = buckets(period, this.now());
    try {
      this.prefs ??= await hass.callWS({ type: 'energy/get_prefs' });
      this.setup = setupFrom(this.prefs, hass.states, this.config);
      const ids = [...new Set([...this.setup.grid.flatMap(g => [g.energy, g.cost, g.export]), ...this.setup.solar, ...this.setup.devices.map(d => d.energy)].filter((id): id is string => !!id))];
      const read = async (from: number, step: string) => {
        const result = ids.length ? await hass.callWS!({ type: 'recorder/statistics_during_period', start_time: new Date(from).toISOString(), statistic_ids: ids, period: step, types: ['change'], units: { energy: 'kWh' } }) : {};
        return Object.fromEntries(Object.entries(result ?? {}).map(([id, rows]: [string, any]) => [id, rows.map((r: any) => ({ start: new Date(r.start).getTime(), change: Number(r.change) }))])) as Record<string, Point[]>;
      };
      if (period === 'day') {
        // Hourly statistics end with the last full hour; the running one comes in five-minute steps.
        const running = starts[starts.length - 1];
        const [hours, latest] = await Promise.all([read(starts[0], 'hour'), read(running, '5minute')]);
        this.stats = Object.fromEntries(ids.map(id => [id, [...(hours[id] ?? []).filter(p => p.start < running), ...(latest[id] ?? [])]]));
      } else this.stats = await read(starts[0], period === 'year' ? 'month' : 'day');
      this.loaded = { period, at: this.now(), start: starts[0] };
    } catch {
      // Try again with the next refresh rather than on every state change.
      this.loaded = { period, at: this.now(), start: starts[0] };
      setText(this.nodes.note, 'Could not read the energy statistics.');
      return;
    } finally { this.loading = false; }
    // Another period was picked while this one was on its way.
    if (period !== this.period) return void this.load();
    this.render(); this.live();
  }

  private price(): number | undefined {
    const g = this.setup?.grid.find(x => x.price || x.fixed !== undefined);
    const v = g?.price ? Number(this.data?.states[g.price]?.state) : g?.fixed;
    return v !== undefined && Number.isFinite(v) ? v : undefined;
  }

  private meterPowers(): Meter[] {
    if (this.config.power) return metersFrom(this.config.power);
    return metersFrom((this.setup?.grid ?? []).map(g => powerOf(this.data!.states, g.energy)).filter((id): id is string => !!id));
  }

  /** The present draw, or else the last one known. */
  private reading(id: string | undefined): Reading | undefined {
    const states = this.data!.states;
    const value = watts(states, id);
    if (id && value !== undefined) { this.last[id] = value; delete this.older[id]; return { value }; }
    if (!id || !states[id]) return undefined;
    if (id in this.last) return { value: this.last[id], since: Date.parse((states[id] as any).last_changed) };
    return this.older[id] ?? undefined;
  }

  /** Asks the recorder once for sensors that were already silent when the page opened. */
  private recall(ids: (string | undefined)[]) {
    const states = this.data!.states;
    const missing = ids.filter((id): id is string => !!id && !!states[id] && watts(states, id) === undefined && !(id in this.last) && !(id in this.older));
    if (!missing.length || !this.data!.callWS) return;
    for (const id of missing) this.older[id] = null;
    void this.data!.callWS({ type: 'history/history_during_period', start_time: new Date(this.now() - 48 * HOUR).toISOString(), entity_ids: missing, minimal_response: true, significant_changes_only: false })
      .then((result: any) => {
        for (const id of missing) if (id in this.older) this.older[id] = lastReading(result?.[id], this.data?.states[id]?.attributes.unit_of_measurement) ?? null;
        this.live();
      }).catch(() => { for (const id of missing) delete this.older[id]; });
  }

  /** What changes with every state update: the dial and each device's present draw. */
  private live() {
    const states = this.data?.states;
    if (!states || !this.setup) return;
    const meters = this.meterPowers();
    const solarIds = this.setup.solar.map(id => powerOf(states, id));
    this.recall([...meters.map(m => m.entity), ...solarIds, ...this.setup.devices.map(d => d.power)]);
    const readings = meters.map(m => this.reading(m.entity));
    const known = readings.filter((r): r is Reading => !!r);
    const now = known.length ? sum(known.map(r => r.value)) : undefined;
    // The dial is only as current as its stalest meter.
    const since = oldest(known);
    const max = [this.config.max_watts ?? 6000, 12000, 25000, 50000].find(m => m >= (now ?? 0)) ?? 100000;
    setStyleProp(this.arc as unknown as HTMLElement, 'stroke-dasharray', `${Math.min(100, Math.max(0, (now ?? 0) / max * 100))} 100`);
    setText(this.nodes.now, power(now));
    this.nodes.dial.classList.toggle('energy-old', since !== undefined);
    const price = this.price();
    const rate = price === undefined ? '' : `${number(price * 100, 1)} ct/kWh · ${number((now ?? 0) / 1000 * price, 2)} €/h`;
    setText(this.nodes.rate, since === undefined ? rate : [`${t('Last value')} ${moment(since, this.now())}`, rate].filter(Boolean).join(' · '));
    const solar = solarIds.map(id => this.reading(id)).filter((r): r is Reading => !!r);
    const chips: [string, Reading | undefined, string | undefined][] = meters.length > 1 ? meters.map((m, i) => [m.name ?? deviceName(states, m.entity).replace(/\s*Power Consumed$/i, ''), readings[i], m.entity]) : [];
    if (solar.length) chips.push([t('Solar'), { value: sum(solar.map(r => r.value)), since: oldest(solar) }, solarIds[0]]);
    setChildren(this.nodes.meters, JSON.stringify(chips), () => chips.map(([name, r, id]) => {
      const b = el('button', 'energy-chip'); b.type = 'button'; b.append(el('span', '', name), el('strong', '', power(r?.value)));
      if (r?.since !== undefined) { b.classList.add('energy-old'); b.title = `${t('Last value')} ${moment(r.since, this.now())}`; }
      b.addEventListener('click', () => moreInfo(this.element, id!));
      return b;
    }));
    this.tariff();
    this.place();
    this.nodes.devices.querySelectorAll<HTMLElement>('[data-power]').forEach(n => {
      const r = this.reading(n.dataset.power);
      setText(n, power(r?.value));
      n.classList.toggle('energy-old', r?.since !== undefined);
      n.title = r?.since === undefined ? '' : `${t('Last value')} ${moment(r.since, this.now())}`;
    });
  }

  /** The coming prices as bars: green is cheap, red is dear, what has passed is faded. */
  private tariff() {
    const entity = this.setup?.grid.find(g => g.price)?.price;
    const now = this.now(), midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
    const slots = slotsFrom(entity ? this.data?.states[entity]?.attributes.data : undefined, midnight.getTime());
    this.nodes.tariff.hidden = !slots.length;
    if (!slots.length) return;
    const current = slots.findIndex(s => s.start <= now && s.end > now);
    const low = Math.min(...slots.map(s => s.price)), high = Math.max(...slots.map(s => s.price));
    const clock = (v: number) => new Intl.DateTimeFormat(uiLocale(), { hour: '2-digit', minute: '2-digit' }).format(v);
    const day = (v: number) => new Date(v).toDateString() === midnight.toDateString() ? t('Today') : t('Tomorrow');
    const ct = (v: number) => `${number(v * 100, 1)} ct`;
    const range = (a: number, b: number) => `${day(a)} ${clock(a)}–${clock(b)}`;
    const best = cheapest(slots, now);
    const summary = () => best ? `${t('Cheapest 3 hours')}: ${range(best.start, best.end)} · Ø ${ct(best.price)}` : `${ct(low)} – ${ct(high)}`;
    const key = JSON.stringify([current, uiLocale(), slots.map(s => [s.start, s.price])]);
    setChildren(this.nodes.priceBars, key, () => {
      setText(this.nodes.priceCaption, summary());
      return slots.map((slot, i) => {
        const bar = el('button', 'energy-bar'); bar.type = 'button';
        const level = high > low ? (slot.price - low) / (high - low) : 0;
        bar.dataset.level = level < 1 / 3 ? 'low' : level < 2 / 3 ? 'mid' : 'high';
        if (slot.end <= now) bar.dataset.past = '';
        if (i === current) bar.dataset.now = '';
        const label = `${range(slot.start, slot.end)}: ${ct(slot.price)}`;
        bar.setAttribute('aria-label', label);
        const fill = el('i'); fill.style.height = `${high > 0 ? Math.max(0, slot.price) / high * 100 : 0}%`; bar.append(fill);
        bar.addEventListener('click', () => setText(this.nodes.priceCaption, label));
        return bar;
      });
    });
    const perHour = Math.max(1, Math.round(3_600_000 / (slots[0].end - slots[0].start)));
    setChildren(this.nodes.priceAxis, key, () => slots.map((slot, i) => el('span', '', i % (6 * perHour) ? '' : clock(slot.start))));
  }

  private render() {
    const setup = this.setup;
    if (!setup || !this.loaded || this.loaded.period !== this.period) return;
    const starts = buckets(this.period, this.loaded.at), price = this.price();
    // Tiles, shares and devices cover the last 24 hours, the chart everything that can be scrolled to.
    const r = totals(setup, this.stats, this.period === 'day' ? starts.slice(-VISIBLE_HOURS) : starts, price);
    const chart = this.period === 'day' ? totals(setup, this.stats, starts, price) : r;
    const average = r.grid ? r.cost / r.grid : price ?? 0;
    const approx = r.estimated ? '≈ ' : '';
    const tiles: [string, string, string][] = [['mdi:home-lightning-bolt-outline', 'Used', kwh(r.total)], ['mdi:currency-eur', 'Cost', `${approx}${number(r.cost, 2)} €`],
      ['mdi:tag-outline', 'Average price', `${number(average * 100, 1)} ct`]];
    if (setup.solar.length) tiles.push(['mdi:solar-power-variant-outline', 'Solar', kwh(r.solar)]);
    if (setup.grid.some(g => g.export)) tiles.push(['mdi:transmission-tower-export', 'Fed in', kwh(r.exported)]);
    setChildren(this.nodes.tiles, JSON.stringify(tiles), () => tiles.map(([glyph, label, value]) => {
      const tile = el('div', 'energy-tile'); const name = el('span'); setText(name, label); tile.append(icon(glyph), el('strong', '', value), name); return tile;
    }));
    setText(this.nodes.note, setup.grid.length ? '' : 'Set up the Energy dashboard in Home Assistant first.');

    const day = this.period === 'day';
    const slots = day ? [...starts, ...Array.from({ length: AHEAD_HOURS }, (_, i) => starts[starts.length - 1] + (i + 1) * HOUR)] : starts;
    const format = (start: number, long: boolean) => new Intl.DateTimeFormat(uiLocale(), day ? (long ? { weekday: 'short', hour: '2-digit' } : { hour: '2-digit' })
      : this.period === 'year' ? { month: long ? 'long' : 'narrow' } : long ? { weekday: 'short', day: 'numeric', month: 'short' } : this.period === 'week' ? { weekday: 'short' } : { day: 'numeric' }).format(start);
    const top = Math.max(...chart.use, 0.001);
    const caption = () => this.picked === undefined ? `${t('Highest')}: ${kwh(Math.max(...chart.use))}` : `${format(starts[this.picked], true)}: ${kwh(chart.use[this.picked])} · ${approx}${number(chart.costs[this.picked], 2)} €`;
    setText(this.nodes.caption, caption());
    this.nodes.track.style.width = day ? `${slots.length / VISIBLE_HOURS * 100}%` : '100%';
    setChildren(this.nodes.bars, JSON.stringify([this.period, starts[0], chart.use.map(v => v.toFixed(3)), chart.costs.map(v => v.toFixed(3))]), () => slots.map((start, i) => {
      if (i >= starts.length) return el('span', 'energy-ahead');
      const bar = el('button', 'energy-bar'); bar.type = 'button';
      bar.setAttribute('aria-label', `${format(start, true)}: ${kwh(chart.use[i])}`);
      const fill = el('i'); fill.style.height = `${chart.use[i] / top * 100}%`; bar.append(fill);
      bar.addEventListener('click', () => { this.picked = i; setText(this.nodes.caption, caption()); });
      return bar;
    }));
    const every = this.period === 'month' ? 5 : 1;
    // Hours are labelled on the clock, with the weekday where a new day begins.
    const label = (start: number, i: number) => {
      if (!day) return i % every ? '' : format(start, false);
      const hour = new Date(start).getHours();
      return hour === 0 ? new Intl.DateTimeFormat(uiLocale(), { weekday: 'short' }).format(start) : hour % 4 ? '' : format(start, false);
    };
    setChildren(this.nodes.axis, `${this.period}${starts[0]}${uiLocale()}`, () => slots.map((start, i) => el('span', '', label(start, i))));
    this.place();

    const parts = [...setup.devices.map((d, i) => ({ name: d.name, value: r.devices[i], colour: i % 8 })).sort((a, b) => b.value - a.value), { name: t('Everything else'), value: r.rest, colour: -1 }];
    const whole = sum(parts.map(p => p.value));
    const percent = (v: number) => whole ? v / whole * 100 : 0;
    const key = JSON.stringify(parts.map(p => [p.name, p.value.toFixed(3)]));
    setChildren(this.nodes.stack, key, () => parts.filter(p => p.value > 0).map(p => { const i = el('i', p.colour < 0 ? 'e-rest' : `e-c${p.colour}`); i.style.flexGrow = String(percent(p.value)); /* grow values adding up to less than 1 would leave a gap */ i.title = p.name; return i; }));
    setChildren(this.nodes.legend, key, () => parts.map(p => {
      const row = el('div'); row.append(el('i', p.colour < 0 ? 'e-rest' : `e-c${p.colour}`), el('span', '', p.name), el('strong', '', `${number(percent(p.value), 0)} %`)); return row;
    }));
    const rows = setup.devices.map((d, i) => ({ d, value: r.devices[i], colour: i % 8 })).sort((a, b) => b.value - a.value);
    const most = Math.max(...r.devices, 0.001);
    setChildren(this.nodes.devices, JSON.stringify([rows.map(x => [x.d.name, x.d.energy, x.d.power, x.value.toFixed(3)]), average.toFixed(4)]), () => rows.map(({ d, value, colour }) => {
      const row = el('button', 'energy-device'); row.type = 'button';
      const live = el('span', 'energy-live'); if (d.power) live.dataset.power = d.power;
      const bar = el('span', 'energy-meter'); const fill = el('i', `e-c${colour}`); fill.style.width = `${value / most * 100}%`; bar.append(fill);
      row.append(el('span', 'energy-name', d.name), live, el('strong', '', kwh(value)), el('span', 'energy-cost', `≈ ${number(value * average, 2)} €`), bar);
      row.addEventListener('click', () => moreInfo(this.element, d.power ?? d.energy));
      return row;
    }));
    this.live();
  }
}
