import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { signIn, sendPasswordResetEmail, validateEmail, validatePassword, validateConfirmPassword } from "@/lib/auth";
import { createUser } from "@/lib/auth.functions";
import {
  Loader2, Home, Eye, EyeOff, ShieldCheck, CheckCircle,
  Mail, Lock, User, ArrowRight, ArrowLeft,
} from "lucide-react";

// Accept ?tab=signin|signup|forgot as a search param
const searchSchema = z.object({
  tab: z.enum(["signin", "signup", "forgot"]).optional().default("signin"),
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: "Sign In · SmartHouse AI" }] }),
  component: AuthPage,
});

// ─── Field-level error display ────────────────────────────────────────────────
function FieldError({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs text-destructive">{msg}</p>;
}

// ─── Password input with show/hide toggle ─────────────────────────────────────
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
      <Input
        id={id}
        type={show ? "text" : "password"}
        className="bg-secondary/40 pr-10"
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

// ─── Password strength meter ──────────────────────────────────────────────────
function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;

  const checks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Contains a letter", ok: /[a-zA-Z]/.test(password) },
    { label: "Contains a number", ok: /[0-9]/.test(password) },
    { label: "Contains a special char", ok: /[^a-zA-Z0-9]/.test(password) },
  ];
  const score = checks.filter((c) => c.ok).length;
  const color =
    score <= 1 ? "bg-destructive" : score === 2 ? "bg-chart-3" : score === 3 ? "bg-primary" : "bg-emerald";

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i < score ? color : "bg-secondary"
            }`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {checks.map((c) => (
          <span
            key={c.label}
            className={`flex items-center gap-1 text-[10px] ${c.ok ? "text-emerald" : "text-muted-foreground"}`}
          >
            <CheckCircle className={`h-2.5 w-2.5 ${c.ok ? "text-emerald" : "opacity-40"}`} />
            {c.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Main Auth Page ───────────────────────────────────────────────────────────
function AuthPage() {
  const navigate = useNavigate();
  const search = useSearch({ from: "/auth" });
  const [tab, setTab] = useState<"signin" | "signup" | "forgot">(
    search.tab ?? "signin",
  );

  // If already signed in, redirect away from auth page
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: search.redirect ?? "/dashboard" });
    });
  }, [navigate, search.redirect]);

  return (
    <div className="min-h-screen">

      <Navbar />
      <main className="mx-auto flex min-h-[calc(100vh-180px)] max-w-md items-center px-4 py-16">
        <div className="w-full">
          {/* Logo */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-primary glow-primary">
              <Home className="h-7 w-7 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold">SmartHouse AI</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {tab === "signin" && "Welcome back — sign in to your account"}
              {tab === "signup" && "Create your free account"}
              {tab === "forgot" && "Reset your password"}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-8">
            {tab === "signin" && (
              <SignInForm
                onSwitch={setTab}
                redirect={search.redirect}
              />
            )}
            {tab === "signup" && (
              <SignUpForm onSwitch={setTab} />
            )}
            {tab === "forgot" && (
              <ForgotPasswordForm onSwitch={setTab} />
            )}
          </div>

          {/* Trust badges */}
          <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald" /> Bank-grade encryption
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle className="h-3.5 w-3.5 text-emerald" /> Powered by Supabase Auth
            </span>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

// ─── Sign In Form ─────────────────────────────────────────────────────────────
function SignInForm({
  onSwitch,
  redirect,
}: {
  onSwitch: (t: "signup" | "forgot") => void;
  redirect?: string;
}) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    const e: typeof errors = {};
    e.email = validateEmail(email) ?? undefined;
    if (!password) e.password = "Password is required.";
    setErrors(e);
    return !e.email && !e.password;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await signIn(email, password);
      toast.success("Welcome back!");
      navigate({ to: redirect ?? "/dashboard" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign-in failed";
      // "Incorrect email or password" is a combined credential error — show it
      // as a general message rather than under a single field
      if (
        msg.toLowerCase().includes("incorrect") ||
        msg.toLowerCase().includes("invalid") ||
        msg.toLowerCase().includes("credentials")
      ) {
        setErrors({ general: msg });
      } else if (msg.toLowerCase().includes("email")) {
        setErrors((e) => ({ ...e, email: msg }));
      } else if (msg.toLowerCase().includes("password")) {
        setErrors((e) => ({ ...e, password: msg }));
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    const r = await lovable.auth.signInWithOAuth("google", {
      // UX: Google sign-in should land on home page.
      redirect_uri: `${window.location.origin}/`,
    });
    if (r.error) toast.error("Google sign-in failed. Please try again.");
    if (!r.redirected && !r.error) navigate({ to: redirect ?? "/dashboard" });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Google */}
      <Button
        type="button"
        onClick={handleGoogle}
        variant="outline"
        className="w-full border-border bg-secondary/40"
      >
        <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 35.5 24 35.5c-6.4 0-11.5-5.1-11.5-11.5S17.6 12.5 24 12.5c2.9 0 5.6 1.1 7.7 2.9l5.7-5.7C33.8 6.5 29.1 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5c10.4 0 19.5-8 19.5-19.5 0-1.3-.1-2.3-.4-3.5z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12.5 24 12.5c2.9 0 5.6 1.1 7.7 2.9l5.7-5.7C33.8 6.5 29.1 4.5 24 4.5 16.4 4.5 9.8 8.8 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 43.5c5 0 9.6-1.9 13-5l-6-5.1c-1.9 1.3-4.3 2.1-7 2.1-5.3 0-9.7-3.4-11.3-8l-6.5 5C8.9 39.1 15.9 43.5 24 43.5z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.3 5.4l6 5.1c-.4.4 6.4-4.7 6.4-14 0-1.3-.1-2.3-.4-4z" />
        </svg>
        Continue with Google
      </Button>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <div className="h-px flex-1 bg-border" /> or sign in with email <div className="h-px flex-1 bg-border" />
      </div>

      {/* General credential error */}
      {errors.general && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {errors.general}
        </div>
      )}

      {/* Email */}
      <div>
        <Label htmlFor="signin-email" className="text-xs uppercase tracking-wider text-muted-foreground">
          Email address
        </Label>
        <div className="relative mt-1">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="signin-email"
            type="email"
            className={`bg-secondary/40 pl-9 ${errors.email ? "border-destructive" : ""}`}
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((x) => ({ ...x, email: undefined, general: undefined })); }}
          />
        </div>
        <FieldError msg={errors.email ?? null} />
      </div>

      {/* Password */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <Label htmlFor="signin-password" className="text-xs uppercase tracking-wider text-muted-foreground">
            Password
          </Label>
          <button
            type="button"
            onClick={() => onSwitch("forgot")}
            className="text-xs text-emerald hover:underline"
          >
            Forgot password?
          </button>
        </div>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
          <div className="pl-9">
            <PasswordInput
              id="signin-password"
              value={password}
              onChange={(v) => { setPassword(v); setErrors((x) => ({ ...x, password: undefined, general: undefined })); }}
              placeholder="Your password"
              autoComplete="current-password"
            />
          </div>
        </div>
        <FieldError msg={errors.password ?? null} />
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-gradient-primary glow-primary"
      >
        {loading ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Signing in…</>
        ) : (
          <>Sign in <ArrowRight className="ml-2 h-4 w-4" /></>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Don't have an account?{" "}
        <button
          type="button"
          onClick={() => onSwitch("signup")}
          className="font-semibold text-emerald hover:underline"
        >
          Create one free
        </button>
      </p>
    </form>
  );
}

// ─── Sign Up Form ─────────────────────────────────────────────────────────────
function SignUpForm({ onSwitch }: { onSwitch: (t: "signin" | "forgot") => void }) {
  const navigate = useNavigate();
  const signUpServer = useServerFn(createUser);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{
    name?: string; email?: string; password?: string; confirm?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  function validate(): boolean {
    const e: typeof errors = {};
    if (!name.trim()) e.name = "Full name is required.";
    e.email = validateEmail(email) ?? undefined;
    e.password = validatePassword(password) ?? undefined;
    e.confirm = validateConfirmPassword(password, confirm) ?? undefined;
    setErrors(e);
    return !e.name && !e.email && !e.password && !e.confirm;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await signUpServer({ data: { fullName: name.trim(), email, password } });
      // Attempt auto sign-in after registration. This may fail if email
      // confirmation is required — in that case, show a message to check inbox.
      try {
        await signIn(email, password);
        toast.success("Account created! Welcome to SmartHouse AI.");
        navigate({ to: "/dashboard" });
      } catch {
        toast.success(
          "Account created! Please check your email to confirm your account, then sign in.",
        );
        onSwitch("signin");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed";
      if (msg.toLowerCase().includes("email")) {
        setErrors((e) => ({ ...e, email: msg }));
      } else if (msg.toLowerCase().includes("password")) {
        setErrors((e) => ({ ...e, password: msg }));
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Full name */}
      <div>
        <Label htmlFor="reg-name" className="text-xs uppercase tracking-wider text-muted-foreground">
          Full name
        </Label>
        <div className="relative mt-1">
          <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="reg-name"
            type="text"
            className={`bg-secondary/40 pl-9 ${errors.name ? "border-destructive" : ""}`}
            placeholder="Aarav Sharma"
            autoComplete="name"
            value={name}
            onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: undefined })); }}
          />
        </div>
        <FieldError msg={errors.name ?? null} />
      </div>

      {/* Email */}
      <div>
        <Label htmlFor="reg-email" className="text-xs uppercase tracking-wider text-muted-foreground">
          Email address
        </Label>
        <div className="relative mt-1">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="reg-email"
            type="email"
            className={`bg-secondary/40 pl-9 ${errors.email ? "border-destructive" : ""}`}
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((x) => ({ ...x, email: undefined })); }}
          />
        </div>
        <FieldError msg={errors.email ?? null} />
      </div>

      {/* Password */}
      <div>
        <Label htmlFor="reg-password" className="text-xs uppercase tracking-wider text-muted-foreground">
          Password
        </Label>
        <div className="relative mt-1">
          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
          <div className="pl-9">
            <PasswordInput
              id="reg-password"
              value={password}
              onChange={(v) => { setPassword(v); setErrors((x) => ({ ...x, password: undefined })); }}
              placeholder="Min. 8 characters"
              autoComplete="new-password"
            />
          </div>
        </div>
        <FieldError msg={errors.password ?? null} />
        <PasswordStrength password={password} />
      </div>

      {/* Confirm password */}
      <div>
        <Label htmlFor="reg-confirm" className="text-xs uppercase tracking-wider text-muted-foreground">
          Confirm password
        </Label>
        <div className="relative mt-1">
          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
          <div className="pl-9">
            <PasswordInput
              id="reg-confirm"
              value={confirm}
              onChange={(v) => { setConfirm(v); setErrors((x) => ({ ...x, confirm: undefined })); }}
              placeholder="Repeat your password"
              autoComplete="new-password"
            />
          </div>
        </div>
        <FieldError msg={errors.confirm ?? null} />
        {confirm && password === confirm && (
          <p className="mt-1 flex items-center gap-1 text-xs text-emerald">
            <CheckCircle className="h-3 w-3" /> Passwords match
          </p>
        )}
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-gradient-emerald glow-emerald text-emerald-foreground"
      >
        {loading ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating account…</>
        ) : (
          <>Create account <ArrowRight className="ml-2 h-4 w-4" /></>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <button
          type="button"
          onClick={() => onSwitch("signin")}
          className="font-semibold text-emerald hover:underline"
        >
          Sign in
        </button>
      </p>

      <p className="text-center text-[10px] text-muted-foreground">
        By registering you agree to our{" "}
        <Link to="/" className="hover:underline">Terms of Service</Link> and{" "}
        <Link to="/" className="hover:underline">Privacy Policy</Link>.
      </p>
    </form>
  );
}

// ─── Forgot Password Form ─────────────────────────────────────────────────────
function ForgotPasswordForm({
  onSwitch,
}: {
  onSwitch: (t: "signin") => void;
}) {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    const err = validateEmail(email);
    if (err) { setEmailError(err); return; }
    setEmailError(null);
    setLoading(true);
    try {
      await sendPasswordResetEmail(email);
      setSent(true);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to send reset email";
      // Don't leak whether the email exists — show success anyway
      if (msg.toLowerCase().includes("not found") || msg.toLowerCase().includes("no user")) {
        setSent(true);
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="text-center py-4 space-y-4">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-primary glow-primary">
          <Mail className="h-8 w-8 text-primary-foreground" />
        </div>
        <h2 className="text-xl font-bold">Reset link sent</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          If <strong className="text-foreground">{email}</strong> has an account, you'll receive a
          password reset link within a minute.
        </p>
        <p className="text-xs text-muted-foreground">Check your spam folder if you don't see it.</p>
        <Button
          variant="outline"
          className="border-border bg-secondary/40"
          onClick={() => onSwitch("signin")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Sign In
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="text-center mb-2">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl bg-gradient-primary glow-primary">
          <Lock className="h-6 w-6 text-primary-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">
          Enter your email address and we'll send you a link to reset your password.
        </p>
      </div>

      <div>
        <Label htmlFor="reset-email" className="text-xs uppercase tracking-wider text-muted-foreground">
          Email address
        </Label>
        <div className="relative mt-1">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="reset-email"
            type="email"
            className={`bg-secondary/40 pl-9 ${emailError ? "border-destructive" : ""}`}
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setEmailError(null); }}
          />
        </div>
        <FieldError msg={emailError} />
      </div>

      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-gradient-primary glow-primary"
      >
        {loading ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending…</>
        ) : (
          <>Send reset link <ArrowRight className="ml-2 h-4 w-4" /></>
        )}
      </Button>

      <button
        type="button"
        onClick={() => onSwitch("signin")}
        className="flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" /> Back to Sign In
      </button>
    </form>
  );
}
