import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CITIES, PROPERTY_TYPES, predictPrice, type PredictionInput } from "@/lib/ml/predict";

const InputSchema = z.object({
  bedrooms: z.number().int().min(1).max(15),
  bathrooms: z.number().int().min(1).max(15),
  area: z.number().min(200).max(50000),
  floors: z.number().int().min(1).max(50),
  garage: z.number().int().min(0).max(10),
  age: z.number().min(0).max(100),
  d_school: z.number().min(0).max(50),
  d_hospital: z.number().min(0).max(50),
  d_metro: z.number().min(0).max(50),
  d_mall: z.number().min(0).max(50),
  city: z.enum(CITIES as unknown as [string, ...string[]]),
  ptype: z.enum(PROPERTY_TYPES as unknown as [string, ...string[]]),
  locality: z.string().max(120).optional(),
  zip: z.string().max(20).optional(),
});

export const runPrediction = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data }) => {
    const result = predictPrice(data as PredictionInput);
    return { ...result, input: data };
  });

export const savePrediction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({
      input: InputSchema,
      predicted_price: z.number(),
      confidence: z.number(),
      price_low: z.number(),
      price_high: z.number(),
      model_name: z.string(),
      label: z.string().max(120).optional(),
      saved: z.boolean().optional(),
    }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { error, data: row } = await context.supabase
      .from("predictions")
      .insert({
        user_id: context.userId,
        input: data.input,
        predicted_price: data.predicted_price,
        confidence: data.confidence,
        price_low: data.price_low,
        price_high: data.price_high,
        model_name: data.model_name,
        saved: data.saved ?? false,
        label: data.label ?? null,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const listPredictions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("predictions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return { predictions: data ?? [] };
  });

export const toggleSavedPrediction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), saved: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("predictions")
      .update({ saved: data.saved })
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deletePrediction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("predictions")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
