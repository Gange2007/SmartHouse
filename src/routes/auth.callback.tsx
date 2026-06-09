import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle, AlertTriangle, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({ meta: [{ title: "Verify Account · SmartHouse AI" }] }),
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState<string>("Verifying your account...");

  useEffect(() => {
    const url = new URL(window.location.href);
    const searchParams = new URLSearchParams(url.search);
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));

    const accessToken = searchParams.get("access_token") ?? hashParams.get("access_token");
    const refreshToken = searchParams.get("refresh_token") ?? hashParams.get("refresh_token");

    if (!accessToken || !refreshToken) {
      setStatus("error");
      setMessage("Unable to verify your account. Please sign in manually.");
      return;
    }

    supabase.auth
      .setSession({ access_token: accessToken, refresh_token: refreshToken })
      .then(({ error }) => {
        if (error) {
          setStatus("error");
          setMessage("Unable to verify your account. Please try signing in again.");
          return;
        }
        setStatus("success");
        setMessage("Your email is verified. Redirecting to sign in...");
        window.setTimeout(() => {
          navigate({ to: "/auth", search: { tab: "signin" as const } });
        }, 1200);
      });
  }, [navigate]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-16">
      <div className="glass-card w-full rounded-2xl p-8 text-center">
        {status === "loading" ? (
          <>
            <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-emerald" />
            <h1 className="text-xl font-bold">Verifying your account</h1>
            <p className="mt-2 text-sm text-muted-foreground">Please wait while we confirm your email address.</p>
          </>
        ) : status === "success" ? (
          <>
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-emerald-500 text-white">
              <CheckCircle className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-bold">Verified!</h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
            <Button
              className="mt-6 w-full"
              onClick={() => navigate({ to: "/auth", search: { tab: "signin" as const } })}
            >
              Back to Sign In <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </>
        ) : (
          <>
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-destructive text-white">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-bold">Verification failed</h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
            <Button
              className="mt-6 w-full"
              onClick={() => navigate({ to: "/auth", search: { tab: "signin" as const } })}
            >
              Return to Sign In
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
