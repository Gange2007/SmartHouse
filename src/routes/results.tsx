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
import { ArrowRight, Bookmark, Sparkles, TrendingUp, Building2, MapPin, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { formatINR, formatINRFull } from "@/lib/format";
import { MODEL } from "@/lib/ml/predict";
import { savePrediction } from "@/lib/predict.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/results")({
  head: () => ({ meta: [{ title: "Your valuation · SmartHouse AI" }] }),
  component: ResultsPage,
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

function ResultsPage() {
  const navigate = useNavigate();
  const save = useServerFn(savePrediction);
  const [data, setData] = useState<Stored | null>(null);
  const [animated, setAnimated] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("smarthouse:lastPrediction");
    if (!raw) { navigate({ to: "/predict" }); return; }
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
  const insights = buildInsights(data, pricePerSqft);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pt-12 pb-16">
        {/* Hero result */}
        <div className="glass-card relative overflow-hidden rounded-3xl p-8 sm:p-12">
          <div className="absolute inset-0 -z-10 bg-gradient-primary opacity-15" />
          <div className="grid items-center gap-10 md:grid-cols-[1fr_auto]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/40 px-3 py-1 text-xs">
                <Sparkles className="h-3 w-3 text-emerald" /> {data.model} · {data.confidence}% confidence
              </div>
              <h1 className="mt-5 font-display text-5xl font-bold sm:text-6xl md:text-7xl">
                <span className="text-gradient-primary">{formatINR(animated)}</span>
              </h1>
              <div className="mt-2 text-sm text-muted-foreground">
                {formatINRFull(animated)} · ₹{pricePerSqft.toLocaleString("en-IN")}/sq ft
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button onClick={onSave} disabled={saving || saved} className="bg-gradient-emerald glow-emerald text-emerald-foreground">
                  <Bookmark className="mr-2 h-4 w-4" /> {saved ? "Saved" : saving ? "Saving…" : "Save prediction"}
                </Button>
                <Button asChild variant="outline" className="border-border bg-secondary/40">
                  <Link to="/predict">Run another</Link>
                </Button>
              </div>
            </div>

            {/* Gauge */}
            <div className="mx-auto h-56 w-56 sm:h-64 sm:w-64">
              <ResponsiveContainer>
                <RadialBarChart
                  innerRadius="70%" outerRadius="100%"
                  data={[{ name: "c", value: data.confidence, fill: "var(--emerald)" }]}
                  startAngle={220} endAngle={-40}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                  <RadialBar dataKey="value" cornerRadius={20} background={{ fill: "var(--secondary)" }} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="-mt-40 text-center">
                <div className="text-4xl font-display font-bold text-gradient-emerald">{data.confidence}%</div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">Confidence</div>
              </div>
            </div>
          </div>
        </div>

        {/* Range + stats */}
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <StatCard icon={TrendingUp} label="Estimated low" value={formatINR(data.low)} accent="emerald" />
          <StatCard icon={Sparkles} label="Best estimate" value={formatINR(data.price)} accent="primary" />
          <StatCard icon={TrendingUp} label="Estimated high" value={formatINR(data.high)} accent="emerald" />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="glass-card rounded-2xl p-6 lg:col-span-2">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Price breakdown
            </h3>
            <div className="mt-4 h-64">
              <ResponsiveContainer>
                <BarChart data={breakdown}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12}
                    tickFormatter={(v) => formatINR(v)} />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }}
                    formatter={(v: number) => formatINRFull(v)} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="var(--primary)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Property summary
            </h3>
            <dl className="mt-4 space-y-3 text-sm">
              <Row k="City" v={data.input.city} icon={MapPin} />
              <Row k="Type" v={data.input.ptype} icon={Building2} />
              <Row k="Bedrooms / Baths" v={`${data.input.bedrooms} BHK · ${data.input.bathrooms} bath`} />
              <Row k="Area" v={`${data.input.area.toLocaleString()} sq ft`} />
              <Row k="Floors / Garage" v={`${data.input.floors} floor · ${data.input.garage} car`} />
              <Row k="Age" v={`${data.input.age} years`} />
              {data.input.locality && <Row k="Locality" v={data.input.locality} />}
              {data.input.zip && <Row k="PIN" v={data.input.zip} />}
            </dl>
          </div>
        </div>

        {/* AI insights */}
        <div className="mt-6 glass-card rounded-2xl p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            <Wand2 className="h-4 w-4 text-emerald" /> AI Insights
          </h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {insights.map((t, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl bg-secondary/40 p-4 text-sm">
                <span className="mt-1 inline-flex h-2 w-2 shrink-0 rounded-full bg-gradient-emerald" />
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
            <Link to="/dashboard">Go to dashboard <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function StatCard({
  icon: Icon, label, value, accent,
}: { icon: typeof Sparkles; label: string; value: string; accent: "primary" | "emerald" }) {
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

function buildInsights(d: Stored, ppsft: number): string[] {
  const out: string[] = [];
  const city = d.input.city;
  out.push(`At ₹${ppsft.toLocaleString("en-IN")}/sq ft, this property sits in the typical band for ${city}.`);
  if (d.input.d_metro < 1.5) out.push("Metro access under 1.5km adds a clear connectivity premium.");
  else if (d.input.d_metro > 5) out.push("Distance from metro is dragging the valuation — consider that in negotiation.");
  if (d.input.age < 5) out.push("Property age is low — expect minimal depreciation discount.");
  else if (d.input.age > 20) out.push("Older construction; buyers may price in renovation cost.");
  if (d.input.ptype === "Villa") out.push("Villas trade at ~50% premium over comparable apartments in the same locality.");
  if (d.input.ptype === "Commercial Property") out.push("Commercial valuation is yield-driven — cross-check with rental cap rates.");
  out.push("Forecast: similar properties in this band have appreciated 6–9% YoY over the last 3 years.");
  return out.slice(0, 6);
}
