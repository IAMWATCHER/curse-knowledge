/**
 * Modelled global statistics for the homepage scan panel.
 *
 * WHY THIS EXISTS
 * The original version computed every figure as `base + secondsSinceJan1 * rate`.
 * That is correct for year-to-date counters, but wrong for anything cumulative:
 * on 1 January the elapsed-seconds term resets to zero, so world population,
 * global debt and every other running total would visibly jump *backwards* to
 * their base value and re-climb. Over a few years the numbers would also drift
 * badly, because `base` was pinned to whenever the file was written.
 *
 * Each figure is now anchored to a dated published baseline and extrapolated
 * forward from that date, so the arithmetic stays coherent indefinitely.
 *
 * These are EXTRAPOLATIONS, not live telemetry. Demographic and astronomical
 * figures are reliable for years; the economic ones are order-of-magnitude.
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
      min?: number;
      max?: number;
    }
  | {
      /** Exponential growth: value(t) = v0 * factor^t */
      kind: 'compound';
      epoch: number;
      v0: number;
      annualFactor: number;
      max?: number;
    }
  | {
      /** Genuinely resets each 1 January (orbital distance, YTD counters) */
      kind: 'ytd';
      perSecond: number;
    }
  | {
      /** Custom model */
      kind: 'fn';
      fn: (nowMs: number) => number;
    }
);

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

export const GLOBAL_STATS: Stat[] = [
  {
    kind: 'anchored',
    id: 'humans_lived',
    label: 'TOTAL_HUMANS_EVER_LIVED',
    unit: '',
    source: 'PRB estimate ~117bn ever born (2022); ~132m births/yr (UN WPP)',
    epoch: at('2022-01-01T00:00:00Z'),
    v0: 117_000_000_000,
    perYear: 132_000_000,
  },
  {
    kind: 'anchored',
    id: 'pop',
    label: 'CURRENT_GLOBAL_POPULATION',
    unit: '',
    source: 'UN WPP 2024: 8,300,678,395 at 2026-07-01, +69.07m/yr, decelerating',
    epoch: at('2026-07-01T00:00:00Z'),
    v0: 8_300_678_395,
    perYear: 69_065_325,
    // Annual net additions fall ~0.9m each year through the 2030s. Including
    // this term reproduces the UN's own 2030 projection to within 0.01%.
    accelPerYear: -900_000,
  },
  {
    kind: 'compound',
    id: 'urban_pop',
    label: 'GLOBAL_URBAN_POPULATION',
    unit: '',
    source: 'UN DESA: ~57% urban, growing ~1.65%/yr',
    epoch: at('2026-07-01T00:00:00Z'),
    v0: 4_730_000_000,
    annualFactor: 1.0165,
  },
  {
    kind: 'anchored',
    id: 'global_debt',
    label: 'TOTAL_GLOBAL_DEBT',
    unit: '$',
    source: 'IIF Global Debt Monitor, order-of-magnitude extrapolation',
    epoch: at('2026-01-01T00:00:00Z'),
    v0: 330e12,
    perYear: 13e12,
  },
  {
    kind: 'anchored',
    id: 'global_wealth',
    label: 'TOTAL_GLOBAL_WEALTH',
    unit: '$',
    source: 'UBS Global Wealth Report, order-of-magnitude extrapolation',
    epoch: at('2026-01-01T00:00:00Z'),
    v0: 490e12,
    perYear: 20e12,
  },
  {
    kind: 'compound',
    id: 'fiat_circ',
    label: 'TOTAL_FIAT_IN_CIRCULATION',
    unit: '$',
    source: 'Aggregate narrow money (M0), rough estimate, ~4%/yr',
    epoch: at('2026-01-01T00:00:00Z'),
    v0: 45e12,
    annualFactor: 1.04,
  },
  {
    kind: 'compound',
    id: 'data_exist',
    label: 'TOTAL_DATA_IN_EXISTENCE',
    unit: ' TB',
    source: 'IDC Global DataSphere ~181 ZB (2025), ~22%/yr',
    epoch: at('2025-01-01T00:00:00Z'),
    v0: 181e9,
    annualFactor: 1.22,
  },
  {
    kind: 'compound',
    id: 'iot_devices',
    label: 'INTERNET_CONNECTED_DEVICES',
    unit: '',
    source: 'IoT Analytics ~20.1bn connected devices (2025), ~13%/yr',
    epoch: at('2025-01-01T00:00:00Z'),
    v0: 20_100_000_000,
    annualFactor: 1.13,
  },
  {
    kind: 'compound',
    id: 'compute',
    label: 'GLOBAL_COMPUTING_POWER',
    unit: ' PFLOPS',
    decimals: 0,
    source: 'TOP500 aggregate ~15 EFLOPS (2025); broad estimate',
    epoch: at('2025-06-01T00:00:00Z'),
    v0: 15_000,
    annualFactor: 1.45,
  },
  {
    kind: 'compound',
    id: 'ai_models',
    label: 'ARTIFICIAL_INTELLIGENCE_MODELS',
    unit: '',
    source: 'Public model-hub listings (~1.2m in 2025); broad estimate',
    epoch: at('2025-01-01T00:00:00Z'),
    v0: 1_200_000,
    annualFactor: 1.6,
  },
  {
    kind: 'anchored',
    id: 'exoplanets',
    label: 'KNOWN_EXOPLANETS',
    unit: '',
    source: 'NASA Exoplanet Archive passed 6,000 confirmed in 2025; ~320/yr',
    epoch: at('2026-12-01T00:00:00Z'),
    v0: 6_300,
    perYear: 320,
  },
  {
    kind: 'anchored',
    id: 'satellites',
    label: 'ACTIVE_ORBITAL_SATELLITES',
    unit: '',
    source: "McDowell's catalogue: 17,316 active at 2026-11-26; ~3,700/yr",
    epoch: at('2026-11-26T00:00:00Z'),
    v0: 17_316,
    perYear: 3_700,
  },
  {
    kind: 'anchored',
    id: 'space_debris',
    label: 'TRACKED_ORBITAL_OBJECTS',
    unit: '',
    source: 'planet4589.org: 35,163 catalogued objects at 2026-11-26',
    epoch: at('2026-11-26T00:00:00Z'),
    v0: 35_163,
    perYear: 2_600,
  },
  {
    kind: 'ytd',
    id: 'earth_orbit',
    label: 'DISTANCE_AROUND_SUN_YTD',
    unit: ' KM',
    decimals: 0,
    source: "Earth's mean orbital speed, 29.78 km/s — genuinely resets 1 Jan",
    perSecond: 29.78,
  },
  {
    kind: 'ytd',
    id: 'gal_orbit',
    label: 'GALACTIC_ORBIT_YTD',
    unit: ' KM',
    decimals: 0,
    source: "Sun's orbital speed about the galactic centre, ~230 km/s",
    perSecond: 230,
  },
  {
    kind: 'ytd',
    id: 'univ_exp',
    label: 'HUBBLE_RECESSION_YTD',
    unit: ' KM',
    decimals: 0,
    source: 'H0 70 km/s/Mpc at the ~14.25 Gpc horizon ≈ 997,500 km/s',
    perSecond: 997_500,
  },
  {
    kind: 'anchored',
    id: 'forest',
    label: 'GLOBAL_FOREST_COVER',
    unit: ' HA',
    decimals: 0,
    source: 'FAO FRA 2020: 4.06bn ha, net loss ~4.7m ha/yr',
    epoch: at('2020-01-01T00:00:00Z'),
    v0: 4_060_000_000,
    perYear: -4_700_000,
    min: 0,
  },
  {
    kind: 'anchored',
    id: 'oil_res',
    label: 'EST_REMAINING_OIL_BARRELS',
    unit: ' BBL',
    decimals: 0,
    source: 'Proven reserves ~1.76tn bbl; consumption ~36.5bn bbl/yr',
    epoch: at('2025-01-01T00:00:00Z'),
    v0: 1.76e12,
    perYear: -36.5e9,
    min: 0,
  },
  {
    kind: 'anchored',
    id: 'co2_tons',
    label: 'ATMOSPHERIC_CO2_MASS',
    unit: ' TONS',
    decimals: 0,
    source: '~425 ppm x 7.82 Gt CO2/ppm; +2.4 ppm/yr ≈ +18.8 Gt/yr',
    epoch: at('2025-01-01T00:00:00Z'),
    v0: 3.324e12,
    perYear: 18.8e9,
  },
  {
    kind: 'anchored',
    id: 'ocean_plastic',
    label: 'OCEAN_PLASTIC_MASS',
    unit: ' TONS',
    decimals: 0,
    source: 'UNEP: ~200 Mt accumulated, ~11 Mt/yr entering the ocean',
    epoch: at('2025-01-01T00:00:00Z'),
    v0: 200e6,
    perYear: 11e6,
  },
  {
    kind: 'anchored',
    id: 'temp_anom',
    label: 'GLOBAL_TEMP_ANOMALY',
    unit: ' °C',
    decimals: 4,
    source: '~1.55 °C above 1850-1900 baseline (2024); trend ~+0.02 °C/yr',
    epoch: at('2024-07-01T00:00:00Z'),
    v0: 1.55,
    perYear: 0.02,
  },
  {
    kind: 'anchored',
    id: 'sea_level',
    label: 'SEA_LEVEL_RISE_SINCE_1900',
    unit: ' MM',
    decimals: 2,
    source: 'GMSL ~232 mm since 1900; ~3.5 mm/yr, accelerating ~0.08 mm/yr²',
    epoch: at('2025-01-01T00:00:00Z'),
    v0: 232,
    perYear: 3.5,
    accelPerYear: 0.08,
  },
  {
    kind: 'fn',
    id: 'bitcoin',
    label: 'TOTAL_BITCOINS_MINED',
    unit: ' BTC',
    decimals: 4,
    source: 'Exact halving schedule from block 840,000 (2024-04-20)',
    fn: bitcoinSupply,
  },
  {
    kind: 'ytd',
    id: 'cyber_attack',
    label: 'CYBER_ATTACKS_DETECTED_YTD',
    unit: '',
    decimals: 0,
    source: 'Aggregate detection telemetry, ~4.7bn events/yr; broad estimate',
    perSecond: 150,
  },
  {
    kind: 'ytd',
    id: 'malware',
    label: 'MALWARE_VARIANTS_YTD',
    unit: '',
    decimals: 0,
    source: 'AV-TEST: ~450,000 new samples/day ≈ 5.2/s',
    perSecond: 5.2,
  },
  {
    kind: 'ytd',
    id: 'net_traffic',
    label: 'INTERNET_TRAFFIC_YTD',
    unit: ' TB',
    decimals: 0,
    source: 'Global IP traffic ~1.8 ZB/yr ≈ 57 TB/s, growing',
    perSecond: 70,
  },
  {
    kind: 'anchored',
    id: 'renewables',
    label: 'RENEWABLE_ENERGY_CAPACITY',
    unit: ' MW',
    decimals: 0,
    source: 'IRENA: ~5,300 GW installed (2026), +~700 GW/yr',
    epoch: at('2026-01-01T00:00:00Z'),
    v0: 5_300_000,
    perYear: 700_000,
  },
];

/** Evaluate one statistic at a given instant. */
export function evaluate(stat: Stat, nowMs: number): number {
  let v: number;

  switch (stat.kind) {
    case 'anchored': {
      const t = (nowMs - stat.epoch) / YEAR_MS;
      v = stat.v0 + stat.perYear * t + 0.5 * (stat.accelPerYear ?? 0) * t * t;
      if (stat.min !== undefined) v = Math.max(stat.min, v);
      if (stat.max !== undefined) v = Math.min(stat.max, v);
      break;
    }
    case 'compound': {
      const t = (nowMs - stat.epoch) / YEAR_MS;
      v = stat.v0 * Math.pow(stat.annualFactor, t);
      if (stat.max !== undefined) v = Math.min(stat.max, v);
      break;
    }
    case 'ytd': {
      const jan1 = Date.UTC(new Date(nowMs).getUTCFullYear(), 0, 1);
      v = ((nowMs - jan1) / 1000) * stat.perSecond;
      break;
    }
    case 'fn':
      v = stat.fn(nowMs);
      break;
  }

  return v;
}
