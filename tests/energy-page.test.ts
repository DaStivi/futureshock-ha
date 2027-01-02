import { describe, expect, test } from 'bun:test';
import { buckets, deviceName, intoBuckets, powerOf, slotsFrom, cheapest, metersFrom, lastReading, setupFrom, totals } from '../src/energy-page';

const state = (unit: string, extra = {}) => ({ entity_id: '', state: '1', attributes: { unit_of_measurement: unit, ...extra } });
const states: any = { 'sensor.power_consumed': state('kW'), 'sensor.pc_energy_power': state('W'), 'sensor.pc_energy_today': state('kWh', { friendly_name: 'Tasmota-PC ENERGY Today' }) };
const prefs = { energy_sources: [{ type: 'grid', stat_energy_from: 'sensor.energy_consumed', entity_energy_price: 'sensor.price', stat_energy_to: 'sensor.energy_produced' }, { type: 'solar', stat_energy_from: 'sensor.pv' }],
  device_consumption: [{ stat_consumption: 'sensor.pc_energy_today' }] };

describe('energy page', () => {
  test('finds the power sensor beside an energy sensor and names the device', () => {
    expect(powerOf(states, 'sensor.energy_consumed')).toBe('sensor.power_consumed');
    expect(powerOf(states, 'sensor.pc_energy_today')).toBe('sensor.pc_energy_power');
    expect(powerOf(states, 'sensor.nothing')).toBeUndefined();
    expect(deviceName(states, 'sensor.pc_energy_today')).toBe('PC');
  });
  test('takes meters, price and devices from the Energy settings', () => {
    const setup = setupFrom(prefs, states, {});
    expect(setup.grid).toEqual([{ energy: 'sensor.energy_consumed', cost: 'sensor.energy_consumed_cost', export: 'sensor.energy_produced', price: 'sensor.price', fixed: undefined }]);
    expect(setup.solar).toEqual(['sensor.pv']);
    expect(setup.devices).toEqual([{ name: 'PC', energy: 'sensor.pc_energy_today', power: 'sensor.pc_energy_power' }]);
  });
  test('a period has a bar for each hour, day or month', () => {
    const now = new Date(2027, 1, 10, 15).getTime();
    expect(buckets('day', now).length).toBe(168);
    expect(buckets('day', now + 25 * 60_000).at(-1)).toBe(now);
    expect(buckets('week', now).length).toBe(7);
    expect(buckets('month', now).length).toBe(28);
    expect(buckets('year', now).length).toBe(12);
    const starts = buckets('day', now);
    expect(intoBuckets([{ start: starts[2] + 60_000, change: 1 }, { start: starts[2] + 120_000, change: 2 }, { start: starts[0] - 1, change: 9 }], starts)[2]).toBe(3);
  });
  test('adds solar, takes off what was fed in and leaves the rest over', () => {
    const setup = setupFrom(prefs, states, {}), starts = buckets('day', Date.now());
    const at = (change: number) => [{ start: starts[0], change }];
    const r = totals(setup, { 'sensor.energy_consumed': at(10), 'sensor.pv': at(2), 'sensor.energy_produced': at(1), 'sensor.energy_consumed_cost': at(3), 'sensor.pc_energy_today': at(4) }, starts, 0.5);
    expect([r.total, r.cost, r.rest, r.estimated]).toEqual([11, 3, 7, false]);
    const without = totals(setup, { 'sensor.energy_consumed': at(10) }, starts, 0.5);
    expect([without.cost, without.estimated]).toEqual([5, true]);
  });
  test('reads the spot prices and finds the cheapest three hours still to come', () => {
    const data = [1, 1, 5, 4, 2, 2, 2, 6].map((p, h) => ({ start_time: new Date(2027, 0, 2, h).toISOString(), end_time: new Date(2027, 0, 2, h + 1).toISOString(), price_per_kwh: p / 100 }));
    const slots = slotsFrom(data, new Date(2027, 0, 2).getTime());
    expect(slots.length).toBe(8);
    const best = cheapest(slots, new Date(2027, 0, 2, 2, 30).getTime())!;
    expect([new Date(best.start).getHours(), new Date(best.end).getHours()]).toEqual([4, 7]);
    expect(slotsFrom(undefined, 0)).toEqual([]);
  });
  test('takes meters with or without a name of their own', () => {
    expect(metersFrom('sensor.a')).toEqual([{ entity: 'sensor.a' }]);
    expect(metersFrom(['sensor.a', { entity: 'sensor.b', name: 'Hot water' }])).toEqual([{ entity: 'sensor.a' }, { entity: 'sensor.b', name: 'Hot water' }]);
  });
  test('finds the last value of a silent sensor and since when it is silent', () => {
    expect(lastReading([{ s: '0.4', a: { unit_of_measurement: 'kW' }, lu: 100 }, { s: '0.5', lu: 160 }, { s: 'unavailable', lu: 200 }, { s: 'unavailable', lu: 300 }])).toEqual({ value: 500, since: 200000 });
    expect(lastReading([{ s: 'unavailable', lu: 100 }])).toBeUndefined();
  });
});
