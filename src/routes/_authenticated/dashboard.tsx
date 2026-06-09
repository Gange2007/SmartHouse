import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { listPredictions, toggleSavedPrediction, deletePrediction } from "@/lib/predict.functions";
import { listRentPredictions, deleteRentPrediction } from "@/lib/rent.functions";
import { getProfile, signOut } from "@/lib/auth";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, AreaChart, Area,
} from "recharts";
import { formatINR, formatINRFull } from "@/lib/format";
import {
  Bookmark, BookmarkCheck, Trash2, ShoppingCart, Building2, MapPin,
  TrendingUp, History, Download, BarChart3, Home, User, Mail, Calendar,
  LogOut, Settings,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · SmartHouse AI" }] }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const fetchBuyList = useServerFn(listPredictions);
  const fetchRentList = useServerFn(listRentPredictions);
  const toggleSave = useServerFn(toggleSavedPrediction);
  const removeBuy = useServerFn(deletePrediction);
  const removeRent = useServerFn(deleteRentPrediction);
  const qc = useQueryClient();

  // ── User profile ────────────────────────────────────────────────────────────
  const [profile, setProfile] = useState<{
    id: string; email: string; fullName: string; createdAt: string;
  } | null>(null);

  useEffect(() => {
    getProfile().then((p) => { if (p) setProfile(p); });
  }, []);

  async function handleSignOut() {
    try {
      await signOut();
      toast.success("Signed out successfully");
      navigate({ to: "/" });
    } catch {
      toast.error("Failed to sign out");
    }
  }

  const { data: buyData, isLoading: buyLoading } = useQuery({
    queryKey: ["buy-predictions"],
    queryFn: () => fetchBuyList(),
  });
  const { data: rentData, isLoading: rentLoading } = useQuery({
    queryKey: ["rent-predictions"],
    queryFn: () => fetchRentList(),
  });

  const toggleMut = useMutation({
    mutationFn: (vars: { id: string; saved: boolean }) => toggleSave({ data: vars }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["buy-predictions"] }),
  });
  const deleteBuyMut = useMutation({
    mutationFn: (id: string) => removeBuy({ data: { id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["buy-predictions"] });
      toast.success("Prediction deleted");
    },
  });
  const deleteRentMut = useMutation({
    mutationFn: (id: string) => removeRent({ data: { id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rent-predictions"] });
      toast.success("Prediction deleted");
    },
  });

  const buyPreds = buyData?.predictions ?? [];
  const rentPreds = (rentData?.predictions ?? []) as Array<{
    id: string; predicted_rent: number; confidence: number;
    input: unknown; created_at: string; saved: boolean;
  }>;

  const totalBuy = buyPreds.length;
  const totalRent = rentPreds.length;
  const savedCount = buyPreds.filter((p) => p.saved).length;
  const avgBuy = totalBuy ? buyPreds.reduce((s, p) => s + Number(p.predicted_price), 0) / totalBuy : 0;

  // Charts
  const buyTrend = [...buyPreds].reverse().map((p, i) => ({
    name: `#${i + 1}`,
    price: Number(p.predicted_price),
  }));

  const rentTrend = [...rentPreds].reverse().map((p, i) => ({
    name: `#${i + 1}`,
    rent: Number(p.predicted_rent),
  }));

  const cityAgg = Object.entries(
    buyPreds.reduce<Record<string, { sum: number; count: number }>>((acc, p) => {
      const city = (p.input as { city?: string })?.city ?? "Unknown";
      const e = acc[city] || { sum: 0, count: 0 };
      e.sum += Number(p.predicted_price); e.count += 1;
      acc[city] = e;
      return acc;
    }, {}),
  ).map(([city, v]) => ({ city, avg: Math.round(v.sum / v.count) }));

  function downloadReport() {
    const lines = [
      "SmartHouse AI - Prediction Report",
      `Generated: ${new Date().toLocaleString("en-IN")}`,
      "",
      "=== BUY PREDICTIONS ===",
      ...buyPreds.map((p) => {
        const inp = p.input as { city?: string; ptype?: string; bedrooms?: number; area?: number };
        return `${new Date(p.created_at).toLocaleDateString()} | ${inp.bedrooms}BHK ${inp.ptype} | ${inp.city} | ${formatINR(Number(p.predicted_price))} | Conf: ${p.confidence}%`;
      }),
      "",
      "=== RENT PREDICTIONS ===",
      ...rentPreds.map((p) => {
        const inp = p.input as { city?: string; ptype?: string; bedrooms?: number; area?: number };
        return `${new Date(p.created_at).toLocaleDateString()} | ${inp.bedrooms}BHK ${inp.ptype} | ${inp.city} | ${formatINR(Number(p.predicted_rent))}/mo | Conf: ${p.confidence}%`;
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `smarthouse-report-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pt-12 pb-16">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs uppercase tracking-widest text-emerald">Your Dashboard</div>
            <h1 className="mt-2 text-4xl font-bold sm:text-5xl">
              {profile?.fullName
                ? <>Welcome back, <span className="text-gradient-primary">{profile.fullName.split(" ")[0]}</span></>
                : <>Predictions <span className="text-gradient-primary">Overview</span></>}
            </h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={downloadReport} className="border-border bg-secondary/40">
              <Download className="mr-2 h-4 w-4" /> Download Report
            </Button>
            <Button asChild className="bg-gradient-primary glow-primary">
              <Link to="/buy-house"><ShoppingCart className="mr-2 h-4 w-4" /> New Prediction</Link>
            </Button>
          </div>
        </div>

        {/* User profile card */}
        {profile && (
          <div className="glass-card rounded-2xl p-6 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div className="grid h-14 w-14 place-items-center rounded-full bg-gradient-primary glow-primary text-primary-foreground font-bold text-xl shrink-0">
                  {profile.fullName
                    ? profile.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
                    : profile.email[0].toUpperCase()}
                </div>
                <div>
                  {profile.fullName && (
                    <div className="flex items-center gap-2 font-semibold text-lg">
                      <User className="h-4 w-4 text-emerald" />
                      {profile.fullName}
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
                    <Mail className="h-3.5 w-3.5 text-emerald" />
                    {profile.email}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                    <Calendar className="h-3 w-3 text-emerald" />
                    Member since {new Date(profile.createdAt).toLocaleDateString("en-IN", { year: "numeric", month: "long" })}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-border bg-secondary/40"
                  onClick={() => navigate({ to: "/auth", search: { tab: "signin" } })}
                >
                  <Settings className="mr-2 h-4 w-4" /> Account Settings
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20"
                  onClick={handleSignOut}
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign Out
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Overview KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <KPI icon={History} label="Total Predictions" value={String(totalBuy + totalRent)} accent="primary" />
          <KPI icon={ShoppingCart} label="Buy Predictions" value={String(totalBuy)} accent="emerald" />
          <KPI icon={Building2} label="Rent Predictions" value={String(totalRent)} accent="primary" />
          <KPI icon={BookmarkCheck} label="Saved Properties" value={String(savedCount)} accent="emerald" />
        </div>

        {/* Charts */}
        <div className="grid gap-4 lg:grid-cols-2 mb-6">
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Property Price Trends (Buy)
            </h3>
            <div className="h-64">
              {buyTrend.length === 0 ? <Empty /> : (
                <ResponsiveContainer>
                  <AreaChart data={buyTrend}>
                    <defs>
                      <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickFormatter={(v) => formatINR(v)} />
                    <Tooltip
                      contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }}
                      formatter={(v: number) => [formatINRFull(v), "Price"]}
                    />
                    <Area type="monotone" dataKey="price" stroke="var(--primary)" fill="url(#priceGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Rental Trends
            </h3>
            <div className="h-64">
              {rentTrend.length === 0 ? <Empty /> : (
                <ResponsiveContainer>
                  <AreaChart data={rentTrend}>
                    <defs>
                      <linearGradient id="rentGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--emerald)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="var(--emerald)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickFormatter={(v) => formatINR(v)} />
                    <Tooltip
                      contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }}
                      formatter={(v: number) => [formatINRFull(v) + "/mo", "Rent"]}
                    />
                    <Area type="monotone" dataKey="rent" stroke="var(--emerald)" fill="url(#rentGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* City Comparison */}
        <div className="glass-card rounded-2xl p-6 mb-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            <BarChart3 className="h-4 w-4 text-emerald" /> City Comparisons (Average Buy Price)
          </h3>
          <div className="h-64">
            {cityAgg.length === 0 ? <Empty /> : (
              <ResponsiveContainer>
                <BarChart data={cityAgg}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="city" stroke="var(--muted-foreground)" fontSize={11} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickFormatter={(v) => formatINR(v)} />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }}
                    formatter={(v: number) => [formatINRFull(v), "Avg Price"]}
                  />
                  <Bar dataKey="avg" radius={[8, 8, 0, 0]} fill="var(--emerald)" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Prediction Tables */}
        <Tabs defaultValue="buy" className="glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Recent Predictions
            </h3>
            <TabsList>
              <TabsTrigger value="buy" className="gap-2">
                <ShoppingCart className="h-3.5 w-3.5" /> Buy ({totalBuy})
              </TabsTrigger>
              <TabsTrigger value="rent" className="gap-2">
                <Building2 className="h-3.5 w-3.5" /> Rent ({totalRent})
              </TabsTrigger>
              <TabsTrigger value="saved" className="gap-2">
                <Bookmark className="h-3.5 w-3.5" /> Saved ({savedCount})
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Buy predictions tab */}
          <TabsContent value="buy">
            {buyLoading ? (
              <div className="py-10 text-center text-muted-foreground">Loading…</div>
            ) : buyPreds.length === 0 ? (
              <EmptyState label="buy prediction" to="/buy-house" />
            ) : (
              <ul className="divide-y divide-border">
                {buyPreds.map((p) => {
                  const inp = p.input as { city?: string; ptype?: string; bedrooms?: number; area?: number };
                  return (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary glow-primary">
                          <ShoppingCart className="h-4 w-4 text-primary-foreground" />
                        </div>
                        <div>
                          <div className="text-sm font-medium">
                            {inp.bedrooms} BHK {inp.ptype} · {inp.area?.toLocaleString()} sq ft
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-emerald" /> {inp.city}
                            · {new Date(p.created_at).toLocaleDateString("en-IN")}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="font-display text-lg font-bold text-gradient-primary">
                            {formatINR(Number(p.predicted_price))}
                          </div>
                          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                            {Number(p.confidence).toFixed(1)}% conf
                          </div>
                        </div>
                        <Button size="icon" variant="ghost"
                          onClick={() => toggleMut.mutate({ id: p.id, saved: !p.saved })}>
                          {p.saved
                            ? <BookmarkCheck className="h-4 w-4 text-emerald" />
                            : <Bookmark className="h-4 w-4" />}
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteBuyMut.mutate(p.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>

          {/* Rent predictions tab */}
          <TabsContent value="rent">
            {rentLoading ? (
              <div className="py-10 text-center text-muted-foreground">Loading…</div>
            ) : rentPreds.length === 0 ? (
              <EmptyState label="rent prediction" to="/rent-house" />
            ) : (
              <ul className="divide-y divide-border">
                {rentPreds.map((p) => {
                  const inp = p.input as { city?: string; ptype?: string; bedrooms?: number; area?: number; furnished?: string };
                  return (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-emerald glow-emerald">
                          <Building2 className="h-4 w-4 text-emerald-foreground" />
                        </div>
                        <div>
                          <div className="text-sm font-medium">
                            {inp.bedrooms} BHK {inp.ptype} · {inp.furnished}
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-emerald" /> {inp.city}
                            · {new Date(p.created_at).toLocaleDateString("en-IN")}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="font-display text-lg font-bold text-gradient-emerald">
                            {formatINR(Number(p.predicted_rent))}/mo
                          </div>
                          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                            {Number(p.confidence).toFixed(1)}% conf
                          </div>
                        </div>
                        <Button size="icon" variant="ghost" onClick={() => deleteRentMut.mutate(p.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>

          {/* Saved properties tab */}
          <TabsContent value="saved">
            {buyPreds.filter((p) => p.saved).length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">
                <Bookmark className="mx-auto h-8 w-8 mb-3 opacity-40" />
                <p>No saved properties yet.</p>
                <p className="text-xs mt-1">Bookmark predictions to see them here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {buyPreds.filter((p) => p.saved).map((p) => {
                  const inp = p.input as { city?: string; ptype?: string; bedrooms?: number; area?: number };
                  return (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary glow-primary">
                          <Home className="h-4 w-4 text-primary-foreground" />
                        </div>
                        <div>
                          <div className="text-sm font-medium">
                            {inp.bedrooms} BHK {inp.ptype} · {inp.area?.toLocaleString()} sq ft
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-emerald" /> {inp.city}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <div className="font-display text-lg font-bold text-gradient-primary">
                            {formatINR(Number(p.predicted_price))}
                          </div>
                        </div>
                        <Button size="icon" variant="ghost"
                          onClick={() => toggleMut.mutate({ id: p.id, saved: false })}>
                          <BookmarkCheck className="h-4 w-4 text-emerald" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => deleteBuyMut.mutate(p.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>
        </Tabs>

        {/* Stats summary */}
        {totalBuy > 0 && (
          <div className="mt-6 glass-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald" /> Your Prediction Summary
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-secondary/40 p-4">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Avg Buy Price</div>
                <div className="mt-1 font-bold text-lg text-gradient-primary">{formatINR(avgBuy)}</div>
              </div>
              <div className="rounded-xl bg-secondary/40 p-4">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Most Active City</div>
                <div className="mt-1 font-bold text-lg">
                  {cityAgg.sort((a, b) => b.avg - a.avg)[0]?.city ?? "—"}
                </div>
              </div>
              <div className="rounded-xl bg-secondary/40 p-4">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Total Predictions</div>
                <div className="mt-1 font-bold text-lg">{totalBuy + totalRent}</div>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

function KPI({
  icon: Icon, label, value, accent,
}: { icon: typeof History; label: string; value: string; accent: "primary" | "emerald" }) {
  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="flex items-center gap-3">
        <div className={`grid h-9 w-9 place-items-center rounded-lg ${accent === "primary" ? "bg-gradient-primary glow-primary" : "bg-gradient-emerald glow-emerald"}`}>
          <Icon className="h-4 w-4 text-primary-foreground" />
        </div>
        <div className="text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
      </div>
      <div className={`mt-4 font-display text-3xl font-bold ${accent === "primary" ? "text-gradient-primary" : "text-gradient-emerald"}`}>
        {value}
      </div>
    </div>
  );
}

function Empty() {
  return (
    <div className="grid h-full place-items-center text-sm text-muted-foreground">
      No data yet — make a prediction to see charts populate.
    </div>
  );
}

function EmptyState({ label, to }: { label: string; to: string }) {
  return (
    <div className="py-16 text-center text-muted-foreground">
      <p>No {label}s yet.</p>
      <div className="mt-4">
        <Button asChild className="bg-gradient-primary glow-primary">
          <Link to={to}>Make your first {label}</Link>
        </Button>
      </div>
    </div>
  );
}
