import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import {
  ArrowRight, Bookmark, Building2, TrendingUp, MapPin, Wand2, BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { formatINR, formatINRFull } from "@/lib/format";
import { saveRentPrediction } from "@/lib/rent.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/rent-results")({
  head: () => ({ meta: [{ title: "Rent Price Prediction · SmartHouse AI" }] }),
  component: RentResultsPage,
});

type RentStored = {
  rent: number;
  confidence: number;
  low: number;
  high: number;
  rentalDemand: number;
  rentalYield: number;
  marketComparison?: { label: string; value: number }[];
  model: string;
  input: {
    bedrooms: number;
    bathrooms: number;
    area: number;
    furnished: string;
    parking: boolean;
    age: number;
    floor: number;
    city: string;
    locality?: string;
    d_metro: number;
    ptype: string;
  };
};

function RentResultsPage() {
  const navigate = useNavigate();
  const save = useServerFn(saveRentPrediction);
  const [data, setData] = useState<RentStored | null>(null);
  const [animated, setAnimated] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("smarthouse:lastRentPrediction");
    if (!raw) { navigate({ to: "/rent-house" }); return; }
    setData(JSON.parse(raw));
  }, [navigate]);

  useEffect(() => {
    if (!data) return;
    const start = performance.now();
    const dur = 900;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setAnimated(data.rent * (0.2 + 0.8 * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [data]);

  async function onSave() {
    if (!data) return;
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      toast.info("Sign in to save predictions");
      navigate({ to: "/auth" });
      return;
    }
    setSaving(true);
    try {
      await save({
        data: {
          input: data.input,
          predicted_rent: data.rent,
          confidence: data.confidence,
          rent_low: data.low,
          rent_high: data.high,
          rental_demand: data.rentalDemand,
          rental_yield: data.rentalYield,
          model_name: data.model,
          saved: true,
        },
      });
      setSaved(true);
      toast.success("Saved to your dashboard");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (!data) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="grid place-items-center p-20 text-muted-foreground">Loading…</div>
      </div>
    );
  }

  const rentPerSqft = (data.rent / data.input.area).toFixed(1);
  const annualRent = data.rent * 12;

  // Market comparison chart data — use model-provided values, no random numbers
  const marketData = (data.marketComparison ?? [
    { label: "Your Property", value: data.rent },
    { label: `${data.input.city} Avg (Unfurnished)`, value: Math.round(data.rent / (data.input.furnished === "Fully Furnished" ? 1.4 : data.input.furnished === "Semi Furnished" ? 1.18 : 1.0)) },
    { label: `${data.input.city} Avg (Semi-Furn)`, value: Math.round(data.rent / (data.input.furnished === "Fully Furnished" ? 1.19 : 1.0)) },
  ]).map((d, i) => ({
    ...d,
    fill: i === 0 ? "var(--emerald)" : i === 1 ? "var(--primary)" : "var(--chart-3)",
  }));

  const insights = buildRentInsights(data, Number(rentPerSqft));

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pt-12 pb-16">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs mb-4">
            <Building2 className="h-3 w-3 text-emerald" /> Rent House Prediction Result
          </div>
          <h1 className="text-3xl font-bold">Your Rental <span className="text-gradient-emerald">Estimate</span></h1>
        </div>

        {/* Hero result */}
        <div className="glass-card relative overflow-hidden rounded-3xl p-8 sm:p-12 mb-6">
          <div className="absolute inset-0 -z-10 bg-gradient-emerald opacity-15" />
          <div className="grid items-center gap-10 md:grid-cols-[1fr_auto]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/40 px-3 py-1 text-xs">
                <Building2 className="h-3 w-3 text-emerald" /> {data.model} · {data.confidence}% confidence
              </div>
              <div className="mt-3 text-sm uppercase tracking-widest text-muted-foreground">Predicted Monthly Rent</div>
              <h2 className="mt-2 font-display text-5xl font-bold sm:text-6xl md:text-7xl">
                <span className="text-gradient-emerald">{formatINRFull(animated)}</span>
                <span className="text-2xl text-muted-foreground">/mo</span>
              </h2>
              <div className="mt-2 text-sm text-muted-foreground">
                ₹{rentPerSqft}/sq ft · {formatINR(annualRent)}/yr
              </div>

              {/* Rent range */}
              <div className="mt-4 flex items-center gap-4">
                <div className="text-xs text-muted-foreground">
                  Low: <span className="text-emerald font-medium">{formatINRFull(data.low)}</span>
                </div>
                <div className="h-1 flex-1 rounded-full bg-secondary/60 relative">
                  <div className="absolute inset-y-0 rounded-full bg-gradient-emerald" style={{ width: "60%", left: "20%" }} />
                </div>
                <div className="text-xs text-muted-foreground">
                  High: <span className="text-emerald font-medium">{formatINRFull(data.high)}</span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button onClick={onSave} disabled={saving || saved} className="bg-gradient-emerald glow-emerald text-emerald-foreground">
                  <Bookmark className="mr-2 h-4 w-4" /> {saved ? "Saved" : saving ? "Saving…" : "Save Prediction"}
                </Button>
                <Button asChild variant="outline" className="border-border bg-secondary/40">
                  <Link to="/rent-house">Run another</Link>
                </Button>
              </div>
            </div>

            {/* Demand Gauge */}
            <div className="mx-auto h-56 w-56 sm:h-64 sm:w-64">
              <ResponsiveContainer>
                <RadialBarChart
                  innerRadius="70%" outerRadius="100%"
                  data={[{ name: "d", value: data.rentalDemand, fill: "var(--emerald)" }]}
                  startAngle={220} endAngle={-40}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                  <RadialBar dataKey="value" cornerRadius={20} background={{ fill: "var(--secondary)" }} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="-mt-40 text-center">
                <div className="text-4xl font-display font-bold text-gradient-emerald">{data.rentalDemand}</div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">Rental Demand Score</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="mt-6 grid gap-4 md:grid-cols-4 mb-6">
          <StatCard icon={TrendingUp} label="Confidence Score" value={`${data.confidence}%`} accent="emerald" />
          <StatCard icon={Building2} label="Rental Demand" value={`${data.rentalDemand}/100`} accent="primary" />
          <StatCard icon={TrendingUp} label="Rental Yield" value={`${data.rentalYield}%`} accent="emerald" />
          <StatCard icon={TrendingUp} label="Annual Rent" value={formatINR(annualRent)} accent="primary" />
        </div>

        {/* Market Comparison + Summary */}
        <div className="grid gap-4 lg:grid-cols-3 mb-6">
          <div className="glass-card rounded-2xl p-6 lg:col-span-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              <BarChart3 className="h-4 w-4 text-emerald" /> Market Comparison
            </h3>
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={marketData} barSize={60}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={11} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={11} tickFormatter={(v) => formatINR(v)} />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }}
                    formatter={(v: number) => [formatINRFull(v) + "/mo", ""]}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="var(--emerald)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Property Summary
            </h3>
            <dl className="space-y-3 text-sm">
              <Row k="City" v={data.input.city} icon={MapPin} />
              <Row k="Type" v={data.input.ptype} icon={Building2} />
              <Row k="Bedrooms / Baths" v={`${data.input.bedrooms} BHK · ${data.input.bathrooms} bath`} />
              <Row k="Area" v={`${data.input.area.toLocaleString()} sq ft`} />
              <Row k="Furnished" v={data.input.furnished} />
              <Row k="Floor / Parking" v={`Floor ${data.input.floor} · ${data.input.parking ? "Yes" : "No"} parking`} />
              <Row k="Age" v={`${data.input.age} years`} />
              {data.input.locality && <Row k="Locality" v={data.input.locality} />}
            </dl>
          </div>
        </div>

        {/* Rental Yield Info */}
        <div className="glass-card rounded-2xl p-6 mb-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            <TrendingUp className="h-4 w-4 text-emerald" /> Rental Yield Analysis
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-secondary/40 p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Gross Rental Yield</div>
              <div className="mt-1 font-bold text-lg text-gradient-emerald">{data.rentalYield}%</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {data.rentalYield >= 3.5 ? "Above market average" : "Below market average"}
              </div>
            </div>
            <div className="rounded-xl bg-secondary/40 p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Annual Rental Income</div>
              <div className="mt-1 font-bold text-lg">{formatINR(annualRent)}</div>
              <div className="mt-1 text-xs text-muted-foreground">Before maintenance deductions</div>
            </div>
            <div className="rounded-xl bg-secondary/40 p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Market Demand Score</div>
              <div className={`mt-1 font-bold text-lg ${data.rentalDemand >= 75 ? "text-emerald" : data.rentalDemand >= 50 ? "text-chart-3" : "text-destructive"}`}>
                {data.rentalDemand}/100 — {data.rentalDemand >= 75 ? "High" : data.rentalDemand >= 50 ? "Moderate" : "Low"}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">Based on city and metro proximity</div>
            </div>
          </div>
        </div>

        {/* AI Insights */}
        <div className="glass-card rounded-2xl p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            <Wand2 className="h-4 w-4 text-emerald" /> AI Insights
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {insights.map((t, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl bg-secondary/40 p-4 text-sm">
                <span className="mt-1 inline-flex h-2 w-2 shrink-0 rounded-full bg-gradient-emerald" />
                <span className="text-muted-foreground">{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 text-center">
          <Button asChild size="lg" className="bg-gradient-emerald glow-emerald text-emerald-foreground">
            <Link to="/dashboard">Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function StatCard({
  icon: Icon, label, value, accent,
}: { icon: typeof Building2; label: string; value: string; accent: "primary" | "emerald" }) {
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

function Row({ k, v, icon: Icon }: { k: string; v: string; icon?: typeof MapPin }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="flex items-center gap-2 text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5 text-emerald" />} {k}
      </dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}

function buildRentInsights(d: RentStored, rpsft: number): string[] {
  const out: string[] = [];
  out.push(`At ₹${rpsft}/sq ft/month, this property sits in the ${rpsft > 40 ? "premium" : rpsft > 25 ? "mid-range" : "affordable"} rental band for ${d.input.city}.`);
  if (d.input.furnished === "Fully Furnished") out.push("Fully furnished properties command a 40–50% rental premium over unfurnished counterparts.");
  if (d.input.furnished === "Semi Furnished") out.push("Semi-furnished rentals strike the best balance between tenant appeal and owner investment.");
  if (d.input.d_metro < 1.5) out.push("Metro proximity under 1.5 km significantly boosts rental demand and reduces vacancy periods.");
  else if (d.input.d_metro > 5) out.push("Metro distance over 5 km can extend vacancy periods — price competitively.");
  if (d.input.parking) out.push("Parking availability increases rental value by 5–15% in dense urban areas.");
  if (d.input.floor > 10) out.push("Higher floors typically command a 5–10% premium for views and reduced noise.");
  if (d.rentalDemand >= 80) out.push(`${d.input.city} shows very high rental demand — expect quick tenant placement.`);
  out.push(`Similar ${d.input.bedrooms} BHK properties in ${d.input.city} have seen rent appreciation of 4–7% annually.`);
  return out.slice(0, 6);
}
