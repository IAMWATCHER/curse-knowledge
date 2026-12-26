/**
 * Data for the homepage scan panel: 10 live counters, then a list of facts
 * that never change.
 *
 * COUNTERS are extrapolations from a dated, published baseline — not live
 * telemetry. Only figures whose rate is well known are allowed in here. The
 * earlier list also had world debt, cyber attacks, AI model counts, ocean
 * plastic and similar; published estimates for those disagree with each other
 * by large margins, so a counter ticking in single units was false precision.
 *
 * CONSTANTS are defined values, physical properties or dates in history.
 * They are printed once and never recalculated.
 *
 * To add a row, copy an existing one. Always fill in `source`.
 */

const YEAR_MS = 365.2425 * 24 * 60 * 60 * 1000;

const at = (iso: string) => Date.parse(iso);

export type Stat = {
  id: string;
  label: string;
  unit: string;
  decimals?: number;
  /** Short provenance note, shown on hover */
  source: string;
} & (
  | {
      /**
       * Linear or quadratic growth from a dated baseline.
       * value(t) = v0 + perYear*t + 0.5*accelPerYear*t^2   (t in years)
       */
      kind: 'anchored';
      epoch: number;
      v0: number;
      perYear: number;
      accelPerYear?: number;
    }
  | {
      /** Starts again from zero each 1 January (UTC) */
      kind: 'ytd';
      perSecond: number;
    }
  | {
      /** Custom model */
      kind: 'fn';
      fn: (nowMs: number) => number;
    }
);

export type Constant = {
  id: string;
  label: string;
  value: string;
  source: string;
};

/**
 * Bitcoin supply from the real halving schedule rather than a flat rate.
 * At block 840,000 (the April 2024 halving) supply was 19,687,500 BTC and the
 * block subsidy became 3.125 BTC. Blocks target 10 minutes, and the subsidy
 * halves every 210,000 blocks until it rounds to zero.
 */
function bitcoinSupply(nowMs: number): number {
  const HALVING_MS = at('2024-04-20T00:00:00Z');
  const SUPPLY_AT_HALVING = 19_687_500;
  const BLOCK_MS = 10 * 60 * 1000;
  const BLOCKS_PER_ERA = 210_000;
  const MAX = 20_999_999.98;

  let blocks = Math.max(0, (nowMs - HALVING_MS) / BLOCK_MS);
  let supply = SUPPLY_AT_HALVING;
  let reward = 3.125;

  while (blocks > 0 && reward > 1e-8) {
    const inEra = Math.min(blocks, BLOCKS_PER_ERA);
    supply += inEra * reward;
    blocks -= inEra;
    reward /= 2;
  }
  return Math.min(supply, MAX);
}

/** The rows that keep counting. Exactly ten. */
export const GLOBAL_STATS: Stat[] = [
  {
    /*
     * Distance from the SUN, not from Earth. The Earth distance falls for
     * about three months every year (we orbit faster than Voyager flies),
     * which would make this counter run backwards from January to April.
     *
     * Baseline solved from NASA's published milestone: exactly one light-day
     * (25,902,068,356 km) from Earth at 2026-11-18 10:16:07 UTC, with Earth's
     * position on that date taken out. The same geometry reproduces the
     * published 21 Jan 2027 peak and late-April low in Earth distance.
     */
    kind: 'fn',
    id: 'voyager1',
    label: 'VOYAGER_1_FROM_SUN',
    unit: ' KM',
    source: 'Derived from NASA: one light-day from Earth on 18 Nov 2026; ~16.9 km/s',
    fn: (now) => 25_789_229_639 + ((now - at('2026-11-18T10:16:07Z')) / 1000) * 16.88,
  },
  {
    kind: 'anchored',
    id: 'pop',
    label: 'WORLD_POPULATION',
    unit: '',
    source: 'UN WPP 2024: 8,300,678,395 at 2026-07-01, +69.07m/yr, slowing',
    epoch: at('2026-07-01T00:00:00Z'),
    v0: 8_300_678_395,
    perYear: 69_065_325,
    // Annual net additions fall ~0.9m each year through the 2030s. Including
    // this term reproduces the UN's own 2030 projection to within 0.01%.
    accelPerYear: -900_000,
  },
  {
    kind: 'anchored',
    id: 'humans_born',
    label: 'HUMANS_EVER_BORN_EST',
    unit: '',
    source: 'PRB estimate, ~117bn ever born (2022); ~132m births/yr (UN WPP 2024)',
    epoch: at('2022-01-01T00:00:00Z'),
    v0: 117_000_000_000,
    perYear: 132_000_000,
  },
  {
    kind: 'ytd',
    id: 'earth_orbit',
    label: 'EARTH_TRAVEL_THIS_YEAR',
    unit: ' KM',
    source: "Earth's mean orbital speed, 29.78 km/s. Restarts each 1 January",
    perSecond: 29.78,
  },
  {
    kind: 'ytd',
    id: 'sun_mass',
    label: 'SUN_MASS_LOST_THIS_YEAR',
    unit: ' T',
    source: 'Mass the Sun turns into light: 3.828e26 W / c² = 4.26 million tonnes/s',
    perSecond: 4.2592e6,
  },
  {
    // Seven decimals so the drift (about 1.2 nanometres a second) is visible.
    kind: 'anchored',
    id: 'moon_drift',
    label: 'MOON_DRIFT_SINCE_1969',
    unit: ' CM',
    decimals: 7,
    source: 'NASA lunar laser ranging: the Moon recedes 3.8 cm/yr; since Apollo 11',
    epoch: at('1969-07-21T00:00:00Z'),
    v0: 0,
    perYear: 3.8,
  },
  {
    kind: 'ytd',
    id: 'lightning',
    label: 'LIGHTNING_THIS_YEAR',
    unit: ' FLASHES',
    source: 'NASA Optical Transient Detector: 44 ± 5 flashes per second worldwide',
    perSecond: 44,
  },
  {
    kind: 'ytd',
    id: 'co2',
    label: 'FOSSIL_CO2_THIS_YEAR',
    unit: ' T',
    source: 'Global Carbon Budget 2026: 38.2 billion tonnes/yr from fossil sources',
    perSecond: 1211,
  },
  {
    kind: 'fn',
    id: 'bitcoin',
    label: 'BITCOINS_MINED',
    unit: ' BTC',
    decimals: 3,
    source: 'Halving schedule from block 840,000 (2024-04-20), 10-minute blocks',
    fn: bitcoinSupply,
  },
  {
    kind: 'fn',
    id: 'unix',
    label: 'UNIX_TIME',
    unit: ' S',
    source: 'Seconds since 1 January 1970 UTC. The clock most computers count by',
    fn: (now) => Math.floor(now / 1000),
  },
];

/** The rows that never change. */
export const CONSTANTS: Constant[] = [
  { id: 'c', label: 'SPEED_OF_LIGHT', value: '299,792,458 M/S', source: 'Exact, by definition of the metre' },
  { id: 'zero', label: 'ABSOLUTE_ZERO', value: '-273.15 °C', source: 'Exact, by definition of the Celsius scale' },
  { id: 'avogadro', label: 'ATOMS_IN_12G_OF_CARBON', value: '6.022 × 10²³', source: 'Avogadro constant, 6.02214076e23 per mole' },
  { id: 'ly', label: 'ONE_LIGHT_YEAR', value: '9,460,730,472,581 KM', source: 'Speed of light × one Julian year' },
  { id: 'au', label: 'EARTH_TO_SUN_AVERAGE', value: '149,597,871 KM', source: 'One astronomical unit (IAU 2012)' },
  { id: 'sunlight', label: 'SUNLIGHT_REACHES_US_IN', value: '8 MIN 19 S', source: 'One astronomical unit ÷ speed of light = 499 s' },
  { id: 'universe', label: 'AGE_OF_UNIVERSE', value: '13.8 BILLION YR', source: 'Planck 2018: 13.787 ± 0.020 billion years' },
  { id: 'earth', label: 'AGE_OF_EARTH', value: '4.54 BILLION YR', source: 'Radiometric dating, ± 0.05 billion years' },
  { id: 'equator', label: 'EARTH_EQUATOR_LENGTH', value: '40,075 KM', source: 'WGS 84 ellipsoid: 40,075.017 km' },
  { id: 'escape', label: 'EARTH_ESCAPE_VELOCITY', value: '11.19 KM/S', source: 'NASA planetary fact sheet: 11.186 km/s' },
  { id: 'everest', label: 'MOUNT_EVEREST_HEIGHT', value: '8,848.86 M', source: 'Joint Nepal–China survey, announced December 2020' },
  { id: 'constantinople', label: 'FALL_OF_CONSTANTINOPLE', value: '29 MAY 1453', source: 'End of the Byzantine Empire' },
  { id: 'sputnik', label: 'FIRST_SATELLITE_SPUTNIK', value: '4 OCT 1957', source: 'Launch date of Sputnik 1' },
  { id: 'moon', label: 'FIRST_MOON_LANDING', value: '20 JUL 1969', source: 'Apollo 11 touchdown, 20:17 UTC' },
  { id: 'ipv4', label: 'IPV4_ADDRESSES_POSSIBLE', value: '4,294,967,296', source: '2 to the power 32' },
  { id: 'btccap', label: 'BITCOIN_HARD_LIMIT', value: '21,000,000 BTC', source: 'Fixed by the Bitcoin protocol' },
  { id: 'rubik', label: 'RUBIKS_CUBE_STATES', value: '43,252,003,274,489,856,000', source: 'Exact number of reachable positions of a 3×3×3 cube' },
];

/** Evaluate one counter at a given instant. */
export function evaluate(stat: Stat, nowMs: number): number {
  switch (stat.kind) {
    case 'anchored': {
      const t = (nowMs - stat.epoch) / YEAR_MS;
      return stat.v0 + stat.perYear * t + 0.5 * (stat.accelPerYear ?? 0) * t * t;
    }
    case 'ytd': {
      const jan1 = Date.UTC(new Date(nowMs).getUTCFullYear(), 0, 1);
      return ((nowMs - jan1) / 1000) * stat.perSecond;
    }
    case 'fn':
      return stat.fn(nowMs);
  }
}
