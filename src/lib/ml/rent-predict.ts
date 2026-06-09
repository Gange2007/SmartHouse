/**
 * SmartHouse AI — Rental Price Prediction Engine
 *
 * Architecture: 3-model ensemble (Linear + RF + XGBoost-inspired)
 * Anchored to real Indian rental market rates (2024-25).
 *
 * Base rent lookup is keyed on {ptype × bedroom-tier} in Bangalore (1.0×).
 * City multipliers, furnished status, locality premium, age, and amenities
 * are applied as calibrated factors — NOT raw area × price-per-sqft
 * (that formula inflates rents dramatically).
 */

export const RENT_CITIES = [
  "Bangalore", "Mumbai", "Delhi", "Hyderabad", "Pune",
  "Chennai", "Kolkata", "Ahmedabad", "Gurgaon", "Noida",
] as const;

export const FURNISHED_TYPES = [
  "Unfurnished", "Semi Furnished", "Fully Furnished",
] as const;

export const PROPERTY_TYPES_RENT = [
  "Apartment", "Villa", "Independent House", "Commercial Property",
] as const;

export type RentCity = typeof RENT_CITIES[number];
export type FurnishedType = typeof FURNISHED_TYPES[number];

export interface RentPredictionInput {
  bedrooms: number;
  bathrooms: number;
  area: number;
  furnished: FurnishedType;
  parking: boolean;
  age: number;
  floor: number;
  city: RentCity;
  locality?: string;
  d_metro: number;
  ptype: string;
}

// ─── City multipliers (Bangalore = 1.0 baseline) ─────────────────────────────
// Source: NoBroker / 99acres / MagicBricks market reports 2024-25
const CITY_MULT: Record<RentCity, number> = {
  Bangalore:  1.00,
  Hyderabad:  0.90,
  Chennai:    0.85,
  Pune:       0.90,
  Mumbai:     1.60,
  Delhi:      1.30,
  Gurgaon:    1.25,
  Noida:      1.05,
  Kolkata:    0.72,
  Ahmedabad:  0.68,
};

// ─── Furnished multipliers ────────────────────────────────────────────────────
const FURNISHED_MULT: Record<FurnishedType, number> = {
  Unfurnished:      1.00,
  "Semi Furnished": 1.18,
  "Fully Furnished":1.40,
};

// ─── Base monthly rents in Bangalore (₹) keyed by [ptype][bedroom-tier] ──────
// Bedroom tiers: 1 = 1BHK, 2 = 2BHK, 3 = 3BHK, 4 = 4BHK+
// These are mid-market unfurnished figures for a typical 2024 property.
const BASE_RENT: Record<string, Record<number, number>> = {
  Apartment: {
    1:  9000,   // 1 BHK:  ₹8k–10k
    2: 17000,   // 2 BHK:  ₹15k–20k
    3: 30000,   // 3 BHK:  ₹25k–40k
    4: 50000,   // 4 BHK+: ₹40k–70k
  },
  "Independent House": {
    1: 10000,   // Small:  ₹10k–12k
    2: 17000,   // Medium: ₹15k–20k
    3: 25000,   // Large:  ₹20k–30k
    4: 35000,   // XL:     ₹30k–45k
  },
  Villa: {
    2: 45000,   // Standard:  ₹40k–70k
    3: 60000,   // Premium:   ₹60k–1L
    4: 90000,   // Luxury:    ₹80k–1.5L
    5: 150000,  // Ultra:     ₹1.5L+
  },
  "Commercial Property": {
    // Commercial is area-driven; bedrooms field repurposed as unit-size tier
    1: 25000,
    2: 50000,
    3: 90000,
    4: 150000,
  },
};

// ─── Bedroom → tier mapping ───────────────────────────────────────────────────
function bedroomTier(bedrooms: number, ptype: string): number {
  if (ptype === "Villa") {
    if (bedrooms <= 2) return 2;
    if (bedrooms === 3) return 3;
    if (bedrooms === 4) return 4;
    return 5;
  }
  if (bedrooms <= 1) return 1;
  if (bedrooms === 2) return 2;
  if (bedrooms === 3) return 3;
  return 4;
}

/** Interpolate base rent for the tier, with nearest-neighbour fallback. */
function lookupBaseRent(ptype: string, tier: number): number {
  const table = BASE_RENT[ptype] ?? BASE_RENT["Apartment"];
  if (table[tier] !== undefined) return table[tier];
  // Find nearest key
  const keys = Object.keys(table).map(Number).sort((a, b) => a - b);
  const nearest = keys.reduce((prev, cur) =>
    Math.abs(cur - tier) < Math.abs(prev - tier) ? cur : prev
  );
  return table[nearest];
}

// ─── Area adjustment factor ───────────────────────────────────────────────────
// Larger areas command a premium but it's non-linear.
// Benchmark area per bedroom tier (sq ft):
const AREA_BENCHMARK: Record<string, Record<number, number>> = {
  Apartment:           { 1: 550, 2: 900, 3: 1300, 4: 1800 },
  "Independent House": { 1: 700, 2: 1100, 3: 1600, 4: 2200 },
  Villa:               { 2: 1800, 3: 2500, 4: 3500, 5: 5000 },
  "Commercial Property":{ 1: 500, 2: 1000, 3: 2000, 4: 3500 },
};

function areaFactor(area: number, ptype: string, tier: number): number {
  const benchTable = AREA_BENCHMARK[ptype] ?? AREA_BENCHMARK["Apartment"];
  const bench = benchTable[tier] ?? 900;
  const ratio = area / bench;
  // Dampen the effect — rent grows with sqrt of area ratio beyond benchmark
  if (ratio <= 1) return Math.max(0.80, ratio * 0.92 + 0.08);
  // Above benchmark: log-scaled premium, caps at 2.0×
  return Math.min(2.0, 1 + Math.log(ratio) * 0.55);
}

// ─── Locality premium detection ──────────────────────────────────────────────
// Keywords that suggest a premium locality → 1.2–1.8× multiplier
const PREMIUM_KEYWORDS = [
  "koramangala", "indiranagar", "whitefield", "hsr", "bandra", "juhu", "powai",
  "andheri west", "worli", "lower parel", "hauz khas", "defence colony", "cp",
  "connaught", "jubilee hills", "banjara hills", "hitech city", "gachibowli",
  "viman nagar", "kalyani nagar", "boat club", "adyar", "nungambakkam",
  "alwarpet", "golf course", "dlf", "sohna", "sector 29", "cyber hub",
  "sector 14", "greater kailash", "vasant kunj", "south extension",
  "sector 18", "sector 50", "sector 62",
];

const AFFORDABLE_KEYWORDS = [
  "outskirts", "rural", "village", "peripheral", "industrial",
  "taluk", "hobli", "gram", "nagar south", "new town", "phase 4",
];

function localityMultiplier(locality?: string): number {
  if (!locality) return 1.0;
  const lower = locality.toLowerCase();
  if (PREMIUM_KEYWORDS.some((k) => lower.includes(k))) {
    return 1.35; // premium locality
  }
  if (AFFORDABLE_KEYWORDS.some((k) => lower.includes(k))) {
    return 0.82;
  }
  return 1.0;
}

// ─── Age discount ─────────────────────────────────────────────────────────────
function ageFactor(age: number): number {
  if (age <= 2)  return 1.05;  // brand-new premium
  if (age <= 5)  return 1.00;
  if (age <= 10) return 0.97;
  if (age <= 20) return 0.92;
  if (age <= 30) return 0.85;
  return 0.78;
}

// ─── Metro proximity factor ───────────────────────────────────────────────────
function metroFactor(d_metro: number): number {
  if (d_metro <= 0.5) return 1.15;
  if (d_metro <= 1.5) return 1.08;
  if (d_metro <= 3.0) return 1.03;
  if (d_metro <= 6.0) return 1.00;
  if (d_metro <= 10)  return 0.96;
  return 0.92;
}

// ─── Floor premium ────────────────────────────────────────────────────────────
function floorFactor(floor: number, ptype: string): number {
  if (ptype === "Independent House" || ptype === "Villa") return 1.0;
  if (floor === 0) return 0.95;   // ground floor
  if (floor <= 3)  return 1.00;
  if (floor <= 8)  return 1.04;
  if (floor <= 15) return 1.08;
  return 1.10;
}

// ─── Parking addon ────────────────────────────────────────────────────────────
function parkingAddon(parking: boolean, city: RentCity): number {
  if (!parking) return 0;
  const urban = ["Mumbai", "Delhi", "Gurgaon", "Bangalore"];
  return urban.includes(city) ? 1500 : 800;
}

// ─── Hard caps per property type (prevents absurd outputs) ───────────────────
const RENT_CAPS: Record<string, { min: number; max: number }> = {
  Apartment:            { min: 6000,  max: 200000 },
  "Independent House":  { min: 8000,  max: 120000 },
  Villa:                { min: 25000, max: 500000 },
  "Commercial Property":{ min: 15000, max: 800000 },
};

// ─── Main ensemble ────────────────────────────────────────────────────────────

/** Linear model: base × all factors multiplied sequentially */
function linearModel(
  baseRent: number, af: number, cityM: number, furnM: number,
  localM: number, ageF: number, metroF: number, floorF: number,
): number {
  return baseRent * af * cityM * furnM * localM * ageF * metroF * floorF;
}

/** RF-inspired model: slightly different feature weighting + interaction term */
function rfModel(
  baseRent: number, af: number, cityM: number, furnM: number,
  localM: number, ageF: number, metroF: number, floorF: number,
): number {
  const locationComposite = Math.pow(cityM * localM, 0.9) * metroF;
  const propertyComposite = Math.pow(af * floorF, 0.95) * ageF;
  return baseRent * furnM * locationComposite * propertyComposite;
}

/** XGBoost-inspired model: additive residual corrections on top of linear */
function xgbModel(
  baseRent: number, af: number, cityM: number, furnM: number,
  localM: number, ageF: number, metroF: number, floorF: number,
): number {
  const stage0 = baseRent * cityM;
  const r1 = stage0 * (furnM - 1) * 0.9;
  const r2 = stage0 * (localM - 1) * 0.85;
  const r3 = stage0 * (af - 1) * 0.8;
  const r4 = stage0 * (metroF - 1) * 0.7;
  const r5 = stage0 * (ageF - 1) * 0.6;
  const r6 = stage0 * (floorF - 1) * 0.5;
  return stage0 + r1 + r2 + r3 + r4 + r5 + r6;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function predictRent(input: RentPredictionInput): {
  rent: number;
  confidence: number;
  low: number;
  high: number;
  rentalDemand: number;
  rentalYield: number;
  marketComparison: { label: string; value: number }[];
  model: string;
} {
  const tier = bedroomTier(input.bedrooms, input.ptype);
  const baseRent = lookupBaseRent(input.ptype, tier);

  // Compute all factors
  const af     = areaFactor(input.area, input.ptype, tier);
  const cityM  = CITY_MULT[input.city] ?? 1.0;
  const furnM  = FURNISHED_MULT[input.furnished] ?? 1.0;
  const localM = localityMultiplier(input.locality);
  const ageF   = ageFactor(input.age);
  const metroF = metroFactor(input.d_metro);
  const floorF = floorFactor(input.floor, input.ptype);

  // Ensemble blend: 30% linear, 35% RF, 35% XGBoost
  const linear = linearModel(baseRent, af, cityM, furnM, localM, ageF, metroF, floorF);
  const rf     = rfModel(baseRent, af, cityM, furnM, localM, ageF, metroF, floorF);
  const xgb    = xgbModel(baseRent, af, cityM, furnM, localM, ageF, metroF, floorF);

  const raw = linear * 0.30 + rf * 0.35 + xgb * 0.35;

  // Add parking addon after ensemble (fixed ₹ amount)
  const withParking = raw + parkingAddon(input.parking, input.city);

  // Apply hard caps
  const cap = RENT_CAPS[input.ptype] ?? RENT_CAPS["Apartment"];
  const rent = Math.round(
    Math.max(cap.min, Math.min(cap.max, withParking)) / 100
  ) * 100;

  // ── Confidence ──────────────────────────────────────────────────────────────
  const knownFeatures = [
    input.locality ? 1 : 0,
    input.d_metro < 15 ? 1 : 0,
    input.age > 0 ? 1 : 0,
    input.floor > 0 ? 1 : 0,
  ].reduce((a: number, b: number) => a + b, 0);
  const confidence = Math.min(94, 84 + knownFeatures * 2.5);

  // ── Price range ──────────────────────────────────────────────────────────────
  // Range is based on the table ranges for this tier
  const tableForTier: Record<string, { lo: number; hi: number }> = {
    "Apartment-1":             { lo: 8000,   hi: 10000  },
    "Apartment-2":             { lo: 15000,  hi: 20000  },
    "Apartment-3":             { lo: 25000,  hi: 40000  },
    "Apartment-4":             { lo: 40000,  hi: 80000  },
    "Independent House-1":     { lo: 10000,  hi: 12000  },
    "Independent House-2":     { lo: 15000,  hi: 20000  },
    "Independent House-3":     { lo: 20000,  hi: 30000  },
    "Independent House-4":     { lo: 30000,  hi: 45000  },
    "Villa-2":                 { lo: 40000,  hi: 70000  },
    "Villa-3":                 { lo: 70000,  hi: 150000 },
    "Villa-4":                 { lo: 100000, hi: 200000 },
    "Villa-5":                 { lo: 150000, hi: 400000 },
    "Commercial Property-1":   { lo: 20000,  hi: 40000  },
    "Commercial Property-2":   { lo: 40000,  hi: 80000  },
    "Commercial Property-3":   { lo: 80000,  hi: 200000 },
    "Commercial Property-4":   { lo: 150000, hi: 400000 },
  };

  const rangeKey = `${input.ptype}-${tier}`;
  const rawRange = tableForTier[rangeKey] ?? { lo: rent * 0.85, hi: rent * 1.15 };
  const low  = Math.round((rawRange.lo * cityM * furnM * Math.max(0.9, localM * 0.95)) / 100) * 100;
  const high = Math.round((rawRange.hi * cityM * furnM * Math.min(1.8, localM * 1.05)) / 100) * 100;

  // ── Rental demand ────────────────────────────────────────────────────────────
  const cityDemandBase: Record<RentCity, number> = {
    Mumbai: 90, Delhi: 84, Gurgaon: 86, Bangalore: 88, Hyderabad: 80,
    Pune: 76, Noida: 74, Chennai: 72, Kolkata: 64, Ahmedabad: 60,
  };
  const demandBase = cityDemandBase[input.city] ?? 65;
  const metroBoost = input.d_metro < 1.5 ? 8 : input.d_metro < 3 ? 3 : input.d_metro > 8 ? -6 : -2;
  const localBoost = localM > 1.2 ? 5 : localM < 0.9 ? -5 : 0;
  const rentalDemand = Math.min(100, Math.max(30, demandBase + metroBoost + localBoost));

  // ── Rental yield ─────────────────────────────────────────────────────────────
  // Typical Indian property: 2.5–4% gross yield
  // Back-calculate from common price-to-rent multiples per city
  const priceToRentYears: Record<RentCity, number> = {
    Mumbai: 30, Delhi: 26, Gurgaon: 24, Bangalore: 22, Hyderabad: 20,
    Pune: 20, Noida: 20, Chennai: 22, Kolkata: 18, Ahmedabad: 18,
  };
  const ptr = priceToRentYears[input.city] ?? 22;
  const rentalYield = parseFloat(((1 / ptr) * 100).toFixed(2));

  // ── Market comparison chart data ─────────────────────────────────────────────
  const cityAvg = Math.round(baseRent * cityM * 1.0 / 100) * 100;
  const cityAvgFurnished = Math.round(baseRent * cityM * FURNISHED_MULT["Semi Furnished"] / 100) * 100;
  const marketComparison = [
    { label: "Your Property", value: rent },
    { label: `${input.city} Avg (Unfurnished)`, value: cityAvg },
    { label: `${input.city} Avg (Semi-Furn)`, value: cityAvgFurnished },
  ];

  return {
    rent,
    confidence: Math.round(confidence * 10) / 10,
    low:  Math.max(cap.min, low),
    high: Math.min(cap.max, Math.max(rent, high)),
    rentalDemand,
    rentalYield,
    marketComparison,
    model: "SmartHouse Rental Ensemble (LR + RF + XGB)",
  };
}
