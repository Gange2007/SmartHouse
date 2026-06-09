import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Home, ShoppingCart, Building2, LayoutDashboard, Info, LogOut, User, Menu, X,
} from "lucide-react";

export function Navbar() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserEmail(session?.user?.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
    setMobileOpen(false);
  }

  const links = [
    { to: "/", label: "Home", icon: Home },
    { to: "/buy-house", label: "Buy House", icon: ShoppingCart },
    { to: "/rent-house", label: "Rent House", icon: Building2 },
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/about", label: "About", icon: Info },
  ] as const;

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="mx-auto max-w-7xl px-4 pt-4">
        <nav className="glass-card flex items-center justify-between rounded-2xl px-4 py-2.5">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2" onClick={() => setMobileOpen(false)}>
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-primary glow-primary">
              <Home className="h-4 w-4 text-primary-foreground" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-display text-base font-semibold tracking-tight">SmartHouse</span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-emerald">AI</span>
            </div>
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-1 lg:flex">
            {links.map((l) => {
              const active = pathname === l.to || (l.to !== "/" && pathname.startsWith(l.to));
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  className={`rounded-lg px-3 py-1.5 text-sm transition ${
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>

          {/* Desktop auth */}
          <div className="hidden items-center gap-2 lg:flex">
            {userEmail ? (
              <>
                <div className="flex items-center gap-2 rounded-lg bg-secondary/60 px-3 py-1.5 text-xs">
                  <User className="h-3.5 w-3.5 text-emerald" />
                  <span className="max-w-[140px] truncate">{userEmail}</span>
                </div>
                <Button size="sm" variant="ghost" onClick={signOut}>
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/auth">Sign in</Link>
                </Button>
                <Button size="sm" asChild className="bg-gradient-primary glow-primary">
                  <Link to="/buy-house">Get Started</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <Button
            size="icon"
            variant="ghost"
            className="lg:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </nav>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="glass-card mt-2 rounded-2xl p-4 lg:hidden">
            <div className="flex flex-col gap-1">
              {links.map((l) => {
                const active = pathname === l.to || (l.to !== "/" && pathname.startsWith(l.to));
                const Icon = l.icon;
                return (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                      active
                        ? "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {l.label}
                  </Link>
                );
              })}
              <div className="my-2 h-px bg-border" />
              {userEmail ? (
                <>
                  <div className="flex items-center gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-xs">
                    <User className="h-3.5 w-3.5 text-emerald" />
                    <span className="truncate">{userEmail}</span>
                  </div>
                  <Button size="sm" variant="ghost" onClick={signOut} className="justify-start">
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </Button>
                </>
              ) : (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" asChild className="flex-1">
                    <Link to="/auth" onClick={() => setMobileOpen(false)}>Sign in</Link>
                  </Button>
                  <Button size="sm" asChild className="flex-1 bg-gradient-primary">
                    <Link to="/buy-house" onClick={() => setMobileOpen(false)}>Get Started</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
