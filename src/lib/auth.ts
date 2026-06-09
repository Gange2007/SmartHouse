/**
 * SmartHouse AI — Auth utilities
 * Thin wrappers around Supabase Auth with human-readable error mapping.
 */

import { supabase } from "@/integrations/supabase/client";



// ─── Error message normaliser ─────────────────────────────────────────────────
const ERROR_MAP: Record<string, string> = {
  "Invalid login credentials":
    "Incorrect email or password. Please try again.",
  "Email not confirmed":
    "Please verify your email before signing in. Check your inbox.",
  "User already registered":
    "An account with this email already exists. Try signing in.",
  "Password should be at least 6 characters":
    "Password must be at least 8 characters.",
  "signup_disabled":
    "New registrations are currently disabled.",
  "over_email_send_rate_limit":
    "Too many requests. Please wait a few minutes and try again.",
  "email_address_invalid":
    "Please enter a valid email address.",
  "weak_password":
    "Password is too weak. Use at least 8 characters with letters and numbers.",
  "same_password":
    "New password must be different from your current password.",
  "Token has expired or is invalid":
    "This reset link has expired. Please request a new one.",
};

export function mapAuthError(raw: string): string {
  for (const [key, msg] of Object.entries(ERROR_MAP)) {
    if (raw.toLowerCase().includes(key.toLowerCase())) return msg;
  }
  return raw;
}

// ─── Validation helpers ───────────────────────────────────────────────────────
export function validateEmail(email: string): string | null {
  if (!email) return "Email is required.";
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) return "Please enter a valid email address.";
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return "Password is required.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  if (!/[a-zA-Z]/.test(password)) return "Password must contain at least one letter.";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number.";
  return null;
}

export function validateConfirmPassword(
  password: string,
  confirm: string,
): string | null {
  if (!confirm) return "Please confirm your password.";
  if (password !== confirm) return "Passwords do not match.";
  return null;
}

// ─── Auth actions ─────────────────────────────────────────────────────────────
export async function signUp(
  email: string,
  password: string,
  fullName: string,
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      data: { full_name: fullName },
    },
  });
  // If email-confirmation is enabled in Supabase, signUp() may succeed but
  // prevent immediate login. We only show a friendly message instead of
  // blocking the user flow with an explicit “check inbox” error.
  if (error) {
    // If email confirmation is enabled, Supabase may reject password login
    // until the user verifies their email. We still allow the UI to proceed
    // with a friendly message instead of showing a “check inbox” error.
    if (error.message?.toLowerCase().includes("email not confirmed")) {
      return data;
    }
    throw new Error(mapAuthError(error.message));
  }
  return data;
}


export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(mapAuthError(error.message));
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(mapAuthError(error.message));
}

export async function sendPasswordResetEmail(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  });
  if (error) throw new Error(mapAuthError(error.message));
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(mapAuthError(error.message));
}

export async function getProfile() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return {
    id: user.id,
    email: user.email ?? "",
    fullName:
      (user.user_metadata?.full_name as string | undefined) ?? "",
    avatarUrl:
      (user.user_metadata?.avatar_url as string | undefined) ?? null,
    createdAt: user.created_at,
  };
}
