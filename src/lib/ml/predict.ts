// Pure-TS inference for the exported scikit-learn GradientBoosting / Tree / Linear model.
// Loaded from model.json (trained in Python, sklearn).

import modelJson from "./model.json";

type Tree = {
  feature: number[];
  threshold: number[];
  children_left: number[];
  children_right: number[];
  value: number[];
};

type ModelExport = {
  type: string;
  best: string;
  features: string[];
  metrics: Record<string, { r2: number; mae: number; rmse: number }>;
  // Linear
  coef?: number[];
  intercept?: number;
  // Tree
  tree?: Tree;
  // RF / GBM
  trees?: Tree[];
  init?: number;
  learning_rate?: number;
};

export const MODEL = modelJson as ModelExport;

export const CITIES = [
  "Bangalore", "Mumbai", "Delhi", "Hyderabad", "Pune",
  "Chennai", "Kolkata", "Ahmedabad", "Gurgaon", "Noida",
] as const;

export const PROPERTY_TYPES = [
  "Apartment", "Villa", "Independent House", "Commercial Property",
] as const;

export type City = typeof CITIES[number];
export type PropertyType = typeof PROPERTY_TYPES[number];

export interface PredictionInput {
  bedrooms: number;
  bathrooms: number;
  area: number;
  floors: number;
  garage: number;
  age: number;
  d_school: number;
  d_hospital: number;
  d_metro: number;
  d_mall: number;
  city: City;
  ptype: PropertyType;
  locality?: string;
  zip?: string;
}

function vectorize(input: PredictionInput): number[] {
  const map: Record<string, number> = {
    bedrooms: input.bedrooms,
    bathrooms: input.bathrooms,
    area: input.area,
    floors: input.floors,
    garage: input.garage,
    age: input.age,
    d_school: input.d_school,
    d_hospital: input.d_hospital,
    d_metro: input.d_metro,
    d_mall: input.d_mall,
  };
  for (const c of CITIES) map[`city_${c}`] = input.city === c ? 1 : 0;
  for (const p of PROPERTY_TYPES) map[`ptype_${p}`] = input.ptype === p ? 1 : 0;
  return MODEL.features.map((f) => map[f] ?? 0);
}

function predictTree(tree: Tree, x: number[]): number {
  let node = 0;
  // sklearn convention: feature[node] === -2 marks a leaf
  while (tree.children_left[node] !== -1 && tree.feature[node] !== -2) {
    const f = tree.feature[node];
    node = x[f] <= tree.threshold[node]
      ? tree.children_left[node]
      : tree.children_right[node];
  }
  return tree.value[node];
}

export function predictPrice(input: PredictionInput): {
  price: number;
  confidence: number;
  low: number;
  high: number;
  model: string;
} {
  const x = vectorize(input);
  let raw = 0;
  const m = MODEL;
  if (m.type === "LinearRegression" && m.coef && m.intercept !== undefined) {
    raw = m.intercept + m.coef.reduce((s, c, i) => s + c * x[i], 0);
  } else if (m.type === "DecisionTree" && m.tree) {
    raw = predictTree(m.tree, x);
  } else if (m.type === "RandomForest" && m.trees) {
    raw = m.trees.reduce((s, t) => s + predictTree(t, x), 0) / m.trees.length;
  } else if (m.type === "GradientBoosting" && m.trees && m.init !== undefined && m.learning_rate !== undefined) {
    raw = m.init + m.learning_rate * m.trees.reduce((s, t) => s + predictTree(t, x), 0);
  } else {
    throw new Error(`Unsupported model export: ${m.type}`);
  }

  const price = Math.max(500_000, raw);
  const bestR2 = m.metrics[m.best]?.r2 ?? 0.9;
  const confidence = Math.round(bestR2 * 1000) / 10; // %
  const spread = 1 - bestR2;
  const low = Math.max(400_000, price * (1 - spread));
  const high = price * (1 + spread);
  return { price, confidence, low, high, model: m.best };
}
