import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const SignUpSchema = z.object({
  fullName: z.string().min(1, "Full name is required."),
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const createUser = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => SignUpSchema.parse(data))
  .handler(async ({ data }) => {
    // Use the regular Supabase Auth signup flow (publishable key + RLS).
    // This avoids requiring SUPABASE_SERVICE_ROLE_KEY on the server.
    const { data: result, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        // Store profile fields alongside the user
        data: { full_name: data.fullName },
        // If your Supabase project is configured to auto-confirm emails,
        // the user will be created immediately.
        // Otherwise, Supabase will still create the user but mark it as unconfirmed.
        emailRedirectTo: `${globalThis.location?.origin ?? ""}/auth/callback`,
      },
    });

    if (error) {
      throw new Error(error.message ?? "Failed to create user.");
    }

    return { user: result.user };
  });

