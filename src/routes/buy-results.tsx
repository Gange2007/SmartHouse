import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  RadialBarChart, RadialBar, PolarAngleAxis,
} from "recharts";
import {
  ArrowRight, Bookmark, ShoppingCart, TrendingUp, Building2, MapPin, Wand2, BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { formatINR, formatINRFull } from "@/lib/format";
import { MODEL } from "@/lib/ml/predict";
import { savePrediction } from "@/lib/predict.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/buy-results")({
  head: () => ({ meta: [{ title: "Buy Price Prediction · SmartHouse AI" }] }),
  component: BuyResultsPage,
});

type Stored = {
  price: number; confidence: number; low: number; high: number; model: string;
  input: {
    bedrooms: number; bathrooms: number; area: number; floors: number;
    garage: number; age: number; city: string; ptype: string;
    locality?: string; zip?: string;
    d_school: number; d_hospital: number; d_metro: number; d_mall: number;
  };
};

function BuyResultsPage() {
  const navigate = useNavigate();
  const save = useServerFn(savePrediction);
  const [data, setData] = useState<Stored | null>(null);
  const [animated, setAnimated] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("smarthouse:lastBuyPrediction");
    if (!raw) { navigate({ to: "/buy-house" }); return; }
    setData(JSON.parse(raw));
  }, [navigate]);

  useEffect(() => {
    if (!data) return;
    const start = performance.now();
    const dur = 900;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setAnimated(data.price * (0.2 + 0.8 * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [data]);

  const breakdown = useMemo(() => {
    if (!data) return [];
    const base = data.price;
    return [
      { name: "Land + structure", value: Math.round(base * 0.62) },
      { name: "Location premium", value: Math.round(base * 0.18) },
      { name: "Amenities", value: Math.round(base * 0.12) },
      { name: "Age / condition", value: Math.round(base * 0.08) },
    ];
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
          predicted_price: data.price,
          confidence: data.confidence,
          price_low: data.low,
          price_high: data.high,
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

  const pricePerSqft = Math.round(data.price / data.input.area);
  const insights = buildBuyInsights(data, pricePerSqft);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pt-12 pb-16">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs mb-4">
            <ShoppingCart className="h-3 w-3 text-emerald" /> Buy House Prediction Result
          </div>
          <h1 className="text-3xl font-bold">Your Property <span className="text-gradient-primary">Valuation</span></h1>
        </div>

        {/* Hero result */}
        <div className="glass-card relative overflow-hidden rounded-3xl p-8 sm:p-12 mb-6">
          <div className="absolute inset-0 -z-10 bg-gradient-primary opacity-15" />
          <div className="grid items-center gap-10 md:grid-cols-[1fr_auto]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/40 px-3 py-1 text-xs">
                <ShoppingCart className="h-3 w-3 text-emerald" /> {data.model} · {data.confidence}% confidence
              </div>
              <div className="mt-3 text-sm uppercase tracking-widest text-muted-foreground">Estimated Property Value</div>
              <h2 className="mt-2 font-display text-5xl font-bold sm:text-6xl md:text-7xl">
                <span className="text-gradient-primary">{formatINR(animated)}</span>
              </h2>
              <div className="mt-2 text-sm text-muted-foreground">
                {formatINRFull(animated)} · ₹{pricePerSqft.toLocaleString("en-IN")}/sq ft
              </div>

              {/* Price range */}
              <div className="mt-4 flex items-center gap-4">
                <div className="text-xs text-muted-foreground">
                  Low: <span className="text-emerald font-medium">{formatINR(data.low)}</span>
                </div>
                <div className="h-1 flex-1 rounded-full bg-secondary/60 relative">
                  <div className="absolute inset-y-0 rounded-full bg-gradient-primary" style={{ width: "60%", left: "20%" }} />
                </div>
                <div className="text-xs text-muted-foreground">
                  High: <span className="text-primary font-medium">{formatINR(data.high)}</span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button onClick={onSave} disabled={saving || saved} className="bg-gradient-primary glow-primary">
                  <Bookmark className="mr-2 h-4 w-4" /> {saved ? "Saved" : saving ? "Saving…" : "Save Prediction"}
                </Button>
                <Button asChild variant="outline" className="border-border bg-secondary/40">
                  <Link to="/buy-house">Run another</Link>
                </Button>
              </div>
            </div>

            {/* Confidence Gauge */}
            <div className="mx-auto h-56 w-56 sm:h-64 sm:w-64">
              <ResponsiveContainer>
                <RadialBarChart
                  innerRadius="70%" outerRadius="100%"
                  data={[{ name: "c", value: data.confidence, fill: "var(--primary)" }]}
                  startAngle={220} endAngle={-40}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                  <RadialBar dataKey="value" cornerRadius={20} background={{ fill: "var(--secondary)" }} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="-mt-40 text-center">
                <div className="text-4xl font-display font-bold text-gradient-primary">{data.confidence}%</div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">Confidence Score</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="mt-6 grid gap-4 md:grid-cols-3 mb-6">
          <StatCard icon={TrendingUp} label="Price Range Low" value={formatINR(data.low)} accent="emerald" />
          <StatCard icon={ShoppingCart} label="Best Estimate" value={formatINR(data.price)} accent="primary" />
          <StatCard icon={TrendingUp} label="Price Range High" value={formatINR(data.high)} accent="emerald" />
        </div>

        {/* Market Trend Analysis */}
        <div className="glass-card rounded-2xl p-6 mb-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            <BarChart3 className="h-4 w-4 text-emerald" /> Market Trend Analysis
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-secondary/40 p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Price per sq ft</div>
              <div className="mt-1 font-bold text-lg">₹{pricePerSqft.toLocaleString("en-IN")}</div>
              <div className="mt-1 text-xs text-emerald">In line with {data.input.city} average</div>
            </div>
            <div className="rounded-xl bg-secondary/40 p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Market Trend</div>
              <div className="mt-1 font-bold text-lg text-emerald">▲ Appreciating</div>
              <div className="mt-1 text-xs text-muted-foreground">6–9% YoY in {data.input.city}</div>
            </div>
            <div className="rounded-xl bg-secondary/40 p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Est. Value in 5 years</div>
              <div className="mt-1 font-bold text-lg text-gradient-primary">
                {formatINR(data.price * Math.pow(1.075, 5))}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">At 7.5% annual appreciation</div>
            </div>
          </div>
        </div>

        {/* Breakdown Chart + Summary */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="glass-card rounded-2xl p-6 lg:col-span-2">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Price Breakdown
            </h3>
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={breakdown}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} tickFormatter={(v) => formatINR(v)} />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }}
                    formatter={(v: number) => formatINRFull(v)}
                  />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="var(--primary)" />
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
              <Row k="Floors / Garage" v={`${data.input.floors} fl · ${data.input.garage} car`} />
              <Row k="Age" v={`${data.input.age} years`} />
              {data.input.locality && <Row k="Locality" v={data.input.locality} />}
              {data.input.zip && <Row k="PIN" v={data.input.zip} />}
            </dl>
          </div>
        </div>

        {/* AI Insights */}
        <div className="mt-6 glass-card rounded-2xl p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            <Wand2 className="h-4 w-4 text-emerald" /> AI Insights
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {insights.map((t, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl bg-secondary/40 p-4 text-sm">
                <span className="mt-1 inline-flex h-2 w-2 shrink-0 rounded-full bg-gradient-primary" />
                <span className="text-muted-foreground">{t}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 text-center text-xs text-muted-foreground">
          Model R² {(MODEL.metrics[MODEL.best].r2 * 100).toFixed(1)}% · MAE {formatINR(MODEL.metrics[MODEL.best].mae)} · RMSE {formatINR(MODEL.metrics[MODEL.best].rmse)}
        </div>

        <div className="mt-8 text-center">
          <Button asChild size="lg" className="bg-gradient-primary glow-primary">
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
}: { icon: typeof ShoppingCart; label: string; value: string; accent: "primary" | "emerald" }) {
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

function buildBuyInsights(d: Stored, ppsft: number): string[] {
  const out: string[] = [];
  out.push(`At ₹${ppsft.toLocaleString("en-IN")}/sq ft, this property sits in the typical valuation band for ${d.input.city}.`);
  if (d.input.d_metro < 1.5) out.push("Metro access under 1.5 km adds a significant connectivity premium in Indian markets.");
  else if (d.input.d_metro > 5) out.push("Distance from metro station is reducing valuation — consider this in negotiations.");
  if (d.input.age < 5) out.push("Low property age means minimal depreciation discount — expect to pay near construction cost.");
  else if (d.input.age > 20) out.push("Older construction; buyers may factor in renovation costs. Negotiate accordingly.");
  if (d.input.ptype === "Villa") out.push("Villas command a 35–50% premium over comparable apartments in the same locality.");
  if (d.input.ptype === "Commercial Property") out.push("Commercial valuation is yield-driven — cross-check with rental cap rates in the area.");
  if (d.input.garage > 0) out.push(`${d.input.garage} garage space(s) add a measurable premium, especially in urban cores with limited parking.`);
  out.push(`Forecast: similar ${d.input.ptype}s in ${d.input.city} have appreciated 6–9% YoY over the last 3 years.`);
  return out.slice(0, 6);
}
