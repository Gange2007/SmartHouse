import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { updatePassword, validatePassword, validateConfirmPassword } from "@/lib/auth";
import {
  Loader2, Lock, CheckCircle, Eye, EyeOff, ArrowRight, Home,
} from "lucide-react";

export const Route = createFileRoute("/auth/reset-password")({
  head: () => ({ meta: [{ title: "Reset Password · SmartHouse AI" }] }),
  ssr: false,
  component: ResetPasswordPage,
});

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        className="flex h-9 w-full rounded-md border border-input bg-secondary/40 px-3 py-1 pr-10 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setShow((s) => !s)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Supabase injects the recovery session via the URL fragment on redirect
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        setReady(true);
      }
    });

    // Also handle if session already established
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
      else setTimeout(() => setInvalid(true), 2000);
    });
  }, []);

  function validate(): boolean {
    const e: typeof errors = {};
    e.password = validatePassword(password) ?? undefined;
    e.confirm = validateConfirmPassword(password, confirm) ?? undefined;
    setErrors(e);
    return !e.password && !e.confirm;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await updatePassword(password);
      setDone(true);
      toast.success("Password updated successfully.");
      setTimeout(() => navigate({ to: "/dashboard" }), 2000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update password";
      if (msg.toLowerCase().includes("password")) {
        setErrors((e) => ({ ...e, password: msg }));
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto flex min-h-[calc(100vh-180px)] max-w-md items-center px-4 py-16">
        <div className="w-full">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-primary glow-primary">
              <Home className="h-7 w-7 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold">Set new password</h1>
            <p className="mt-1 text-sm text-muted-foreground">Choose a strong, unique password</p>
          </div>

          <div className="glass-card rounded-2xl p-8">
            {done ? (
              <div className="text-center py-4 space-y-4">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-emerald glow-emerald">
                  <CheckCircle className="h-8 w-8 text-emerald-foreground" />
                </div>
                <h2 className="text-xl font-bold">Password updated!</h2>
                <p className="text-sm text-muted-foreground">
                  Redirecting you to your dashboard…
                </p>
                <Loader2 className="mx-auto h-5 w-5 animate-spin text-emerald" />
              </div>
            ) : invalid && !ready ? (
              <div className="text-center py-4 space-y-4">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-destructive/20">
                  <Lock className="h-8 w-8 text-destructive" />
                </div>
                <h2 className="text-xl font-bold">Link expired</h2>
                <p className="text-sm text-muted-foreground">
                  This reset link has expired or is invalid. Please request a new one.
                </p>
                <Button
                  variant="outline"
                  className="border-border bg-secondary/40"
                  onClick={() => navigate({ to: "/auth", search: { tab: "forgot" } })}
                >
                  Request new link
                </Button>
              </div>
            ) : !ready ? (
              <div className="py-12 text-center">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald" />
                <p className="mt-3 text-sm text-muted-foreground">Verifying reset link…</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* New password */}
                <div>
                  <Label htmlFor="new-password" className="text-xs uppercase tracking-wider text-muted-foreground">
                    New password
                  </Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
                    <div className="pl-9">
                      <PasswordInput
                        id="new-password"
                        value={password}
                        onChange={(v) => { setPassword(v); setErrors((e) => ({ ...e, password: undefined })); }}
                        placeholder="Min. 8 characters"
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-destructive">{errors.password}</p>
                  )}
                </div>

                {/* Confirm password */}
                <div>
                  <Label htmlFor="confirm-password" className="text-xs uppercase tracking-wider text-muted-foreground">
                    Confirm new password
                  </Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
                    <div className="pl-9">
                      <PasswordInput
                        id="confirm-password"
                        value={confirm}
                        onChange={(v) => { setConfirm(v); setErrors((e) => ({ ...e, confirm: undefined })); }}
                        placeholder="Repeat new password"
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                  {errors.confirm && (
                    <p className="mt-1 text-xs text-destructive">{errors.confirm}</p>
                  )}
                  {confirm && password === confirm && !errors.confirm && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-emerald">
                      <CheckCircle className="h-3 w-3" /> Passwords match
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-primary glow-primary"
                >
                  {loading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating…</>
                  ) : (
                    <>Update password <ArrowRight className="ml-2 h-4 w-4" /></>
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
