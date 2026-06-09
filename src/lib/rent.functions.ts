import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { RENT_CITIES, FURNISHED_TYPES, PROPERTY_TYPES_RENT, predictRent, type RentPredictionInput } from "@/lib/ml/rent-predict";

const RentInputSchema = z.object({
  bedrooms: z.number().int().min(1).max(15),
  bathrooms: z.number().int().min(1).max(15),
  area: z.number().min(100).max(50000),
  furnished: z.enum(FURNISHED_TYPES as unknown as [string, ...string[]]),
  parking: z.boolean(),
  age: z.number().min(0).max(100),
  floor: z.number().int().min(0).max(60),
  city: z.enum(RENT_CITIES as unknown as [string, ...string[]]),
  locality: z.string().max(120).optional(),
  d_metro: z.number().min(0).max(50),
  ptype: z.enum(PROPERTY_TYPES_RENT as unknown as [string, ...string[]]),
});

export const runRentPrediction = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => RentInputSchema.parse(data))
  .handler(async ({ data }) => {
    const result = predictRent(data as RentPredictionInput);
    return { ...result, input: data };
  });

export const saveRentPrediction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({
      input: RentInputSchema,
      predicted_rent: z.number(),
      confidence: z.number(),
      rent_low: z.number(),
      rent_high: z.number(),
      rental_demand: z.number(),
      rental_yield: z.number(),
      model_name: z.string(),
      saved: z.boolean().optional(),
      label: z.string().max(120).optional(),
    }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { error, data: row } = await context.supabase
      .from("rent_predictions")
      .insert({
        user_id: context.userId,
        input: data.input,
        predicted_rent: data.predicted_rent,
        confidence: data.confidence,
        rent_low: data.rent_low,
        rent_high: data.rent_high,
        rental_demand: data.rental_demand,
        rental_yield: data.rental_yield,
        model_name: data.model_name,
        saved: data.saved ?? false,
        label: data.label ?? null,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const listRentPredictions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("rent_predictions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return { predictions: data ?? [] };
  });

export const deleteRentPrediction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("rent_predictions")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
