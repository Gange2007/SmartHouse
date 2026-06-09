import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BuyVsRentCalculator } from "@/components/BuyVsRentCalculator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, ShoppingCart, RotateCcw, Home, MapPin, TreePine, Building2 } from "lucide-react";
import { runPrediction } from "@/lib/predict.functions";
import { CITIES, PROPERTY_TYPES } from "@/lib/ml/predict";

export const Route = createFileRoute("/buy-house")({
  head: () => ({
    meta: [
      { title: "Buy House Prediction · SmartHouse AI" },
      { name: "description", content: "Get AI-powered buying price estimates for properties across India's top 10 cities." },
    ],
  }),
  component: BuyHousePage,
});

const DEFAULTS = {
  bedrooms: 3,
  bathrooms: 2,
  area: 1800,
  floors: 2,
  garage: 1,
  age: 5,
  d_school: 1.2,
  d_hospital: 2.0,
  d_metro: 1.5,
  d_mall: 2.5,
  city: "Bangalore" as (typeof CITIES)[number],
  ptype: "Apartment" as (typeof PROPERTY_TYPES)[number],
  locality: "",
  zip: "",
};

function BuyHousePage() {
  const navigate = useNavigate();
  const predict = useServerFn(runPrediction);
  const [form, setForm] = useState(DEFAULTS);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await predict({ data: form });
      sessionStorage.setItem("smarthouse:lastBuyPrediction", JSON.stringify({ ...res, mode: "buy" }));
      navigate({ to: "/buy-results" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Prediction failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pt-12 pb-16">
        {/* Page header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs mb-4">
            <ShoppingCart className="h-3 w-3 text-emerald" /> Buy House Prediction
          </div>
          <h1 className="text-balance text-4xl font-bold sm:text-5xl">
            Estimate Your <span className="text-gradient-primary">Property Buying Price</span>
          </h1>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            Fill in the property details below. Our AI ensemble of Linear Regression, Random Forest,
            Gradient Boosting, and XGBoost will predict the fair market value.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          {/* Property Information */}
          <Section icon={Home} title="Property Information">
            <NumField label="Bedrooms" value={form.bedrooms} onChange={(v) => set("bedrooms", v)} min={1} max={15} />
            <NumField label="Bathrooms" value={form.bathrooms} onChange={(v) => set("bathrooms", v)} min={1} max={15} />
            <NumField label="Area (sq ft)" value={form.area} onChange={(v) => set("area", v)} min={200} max={50000} step={50} />
            <NumField label="Floors" value={form.floors} onChange={(v) => set("floors", v)} min={1} max={50} />
            <NumField label="Garage spaces" value={form.garage} onChange={(v) => set("garage", v)} min={0} max={10} />
            <NumField label="Property Age (years)" value={form.age} onChange={(v) => set("age", v)} min={0} max={100} />
          </Section>

          {/* Property Type */}
          <Section icon={Building2} title="Property Type">
            <div className="sm:col-span-2 md:col-span-3">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {PROPERTY_TYPES.map((p) => {
                  const active = form.ptype === p;
                  return (
                    <button
                      type="button"
                      key={p}
                      onClick={() => set("ptype", p)}
                      className={`rounded-xl border p-4 text-left text-sm transition ${
                        active
                          ? "border-primary bg-gradient-primary text-primary-foreground glow-primary"
                          : "border-border bg-secondary/40 hover:border-primary/60"
                      }`}
                    >
                      <div className="font-semibold">{p}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Section>

          {/* Location */}
          <Section icon={MapPin} title="Location">
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">City</Label>
              <Select value={form.city} onValueChange={(v) => set("city", v as typeof form.city)}>
                <SelectTrigger className="mt-2 bg-secondary/40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Locality</Label>
              <Input className="mt-2 bg-secondary/40" placeholder="e.g. Whitefield"
                value={form.locality} onChange={(e) => set("locality", e.target.value)} />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">PIN Code</Label>
              <Input className="mt-2 bg-secondary/40" placeholder="e.g. 560066"
                value={form.zip} onChange={(e) => set("zip", e.target.value)} />
            </div>
          </Section>

          {/* Proximity */}
          <Section icon={TreePine} title="Proximity (km away)">
            <NumField label="School Distance (km)" value={form.d_school} onChange={(v) => set("d_school", v)} min={0} max={50} step={0.1} />
            <NumField label="Hospital Distance (km)" value={form.d_hospital} onChange={(v) => set("d_hospital", v)} min={0} max={50} step={0.1} />
            <NumField label="Metro Distance (km)" value={form.d_metro} onChange={(v) => set("d_metro", v)} min={0} max={50} step={0.1} />
            <NumField label="Shopping Mall (km)" value={form.d_mall} onChange={(v) => set("d_mall", v)} min={0} max={50} step={0.1} />
          </Section>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setForm(DEFAULTS)} className="border-border bg-secondary/40">
              <RotateCcw className="mr-2 h-4 w-4" /> Reset
            </Button>
            <Button type="submit" disabled={loading} size="lg" className="bg-gradient-primary glow-primary">
              {loading
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Predicting…</>
                : <><ShoppingCart className="mr-2 h-4 w-4" /> Predict Buying Price</>}
            </Button>
          </div>
        </form>

        {/* Buy vs Rent Calculator */}
        <div className="mt-16">
          <div className="text-center mb-8">
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald mb-2">Investment Analysis</div>
            <h2 className="text-3xl font-bold">Buy vs Rent Calculator</h2>
            <p className="mt-2 text-muted-foreground">Compare the true cost of buying vs renting to make the best financial decision.</p>
          </div>
          <BuyVsRentCalculator />
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Section({
  icon: Icon, title, children,
}: { icon: typeof Home; title: string; children: React.ReactNode }) {
  return (
    <div className="glass-card rounded-2xl p-6 sm:p-8">
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-primary glow-primary">
          <Icon className="h-4 w-4 text-primary-foreground" />
        </div>
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">{children}</div>
    </div>
  );
}

function NumField({
  label, value, onChange, min, max, step = 1,
}: {
  label: string; value: number; onChange: (n: number) => void;
  min?: number; max?: number; step?: number;
}) {
  return (
    <div>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      <Input
        type="number" inputMode="decimal" className="mt-2 bg-secondary/40"
        value={value} min={min} max={max} step={step}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
