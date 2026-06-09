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
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Building2, RotateCcw, Home, MapPin } from "lucide-react";
import { runRentPrediction } from "@/lib/rent.functions";
import { RENT_CITIES, FURNISHED_TYPES, PROPERTY_TYPES_RENT } from "@/lib/ml/rent-predict";

export const Route = createFileRoute("/rent-house")({
  head: () => ({
    meta: [
      { title: "Rent House Prediction · SmartHouse AI" },
      { name: "description", content: "Get AI-powered rental price estimates for properties across India's top 10 cities." },
    ],
  }),
  component: RentHousePage,
});

const DEFAULTS = {
  bedrooms: 2,
  bathrooms: 2,
  area: 1200,
  furnished: "Semi Furnished" as (typeof FURNISHED_TYPES)[number],
  parking: true,
  age: 5,
  floor: 3,
  city: "Bangalore" as (typeof RENT_CITIES)[number],
  locality: "",
  d_metro: 1.5,
  ptype: "Apartment" as (typeof PROPERTY_TYPES_RENT)[number],
};

function RentHousePage() {
  const navigate = useNavigate();
  const predict = useServerFn(runRentPrediction);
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
      sessionStorage.setItem("smarthouse:lastRentPrediction", JSON.stringify({ ...res, mode: "rent" }));
      navigate({ to: "/rent-results" });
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
            <Building2 className="h-3 w-3 text-emerald" /> Rent House Prediction
          </div>
          <h1 className="text-balance text-4xl font-bold sm:text-5xl">
            Estimate Your <span className="text-gradient-emerald">Monthly Rental Price</span>
          </h1>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            This uses a <strong>separate rental AI model</strong> — not the buying price model.
            It factors in furnishing level, floor, parking, and rental demand scores specific to each city.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          {/* Property Information */}
          <Section icon={Home} title="Property Information">
            <NumField label="Bedrooms" value={form.bedrooms} onChange={(v) => set("bedrooms", v)} min={1} max={15} />
            <NumField label="Bathrooms" value={form.bathrooms} onChange={(v) => set("bathrooms", v)} min={1} max={15} />
            <NumField label="Area (sq ft)" value={form.area} onChange={(v) => set("area", v)} min={100} max={50000} step={50} />
            <NumField label="Property Age (years)" value={form.age} onChange={(v) => set("age", v)} min={0} max={100} />
            <NumField label="Floor Number" value={form.floor} onChange={(v) => set("floor", v)} min={0} max={60} />
          </Section>

          {/* Property Type */}
          <Section icon={Building2} title="Property Type">
            <div className="sm:col-span-2 md:col-span-3">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {PROPERTY_TYPES_RENT.map((p) => {
                  const active = form.ptype === p;
                  return (
                    <button
                      type="button"
                      key={p}
                      onClick={() => set("ptype", p)}
                      className={`rounded-xl border p-4 text-left text-sm transition ${
                        active
                          ? "border-emerald bg-gradient-emerald text-emerald-foreground glow-emerald"
                          : "border-border bg-secondary/40 hover:border-emerald/60"
                      }`}
                    >
                      <div className="font-semibold">{p}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Section>

          {/* Furnished Status & Parking */}
          <div className="glass-card rounded-2xl p-6 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-emerald glow-emerald">
                <Home className="h-4 w-4 text-emerald-foreground" />
              </div>
              <h2 className="text-lg font-semibold">Furnishing & Amenities</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Furnished Status</Label>
                <Select value={form.furnished} onValueChange={(v) => set("furnished", v as typeof form.furnished)}>
                  <SelectTrigger className="mt-2 bg-secondary/40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FURNISHED_TYPES.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col justify-center">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Parking Available</Label>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={form.parking}
                    onCheckedChange={(v) => set("parking", v)}
                    id="parking-switch"
                  />
                  <Label htmlFor="parking-switch" className="text-sm">
                    {form.parking ? "Yes, parking available" : "No parking"}
                  </Label>
                </div>
              </div>
            </div>
          </div>

          {/* Location */}
          <Section icon={MapPin} title="Location">
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">City</Label>
              <Select value={form.city} onValueChange={(v) => set("city", v as typeof form.city)}>
                <SelectTrigger className="mt-2 bg-secondary/40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {RENT_CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Locality</Label>
              <Input className="mt-2 bg-secondary/40" placeholder="e.g. Koramangala"
                value={form.locality} onChange={(e) => set("locality", e.target.value)} />
            </div>
            <NumField label="Metro Distance (km)" value={form.d_metro} onChange={(v) => set("d_metro", v)} min={0} max={50} step={0.1} />
          </Section>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setForm(DEFAULTS)} className="border-border bg-secondary/40">
              <RotateCcw className="mr-2 h-4 w-4" /> Reset
            </Button>
            <Button type="submit" disabled={loading} size="lg" className="bg-gradient-emerald glow-emerald text-emerald-foreground">
              {loading
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Predicting…</>
                : <><Building2 className="mr-2 h-4 w-4" /> Predict Rental Price</>}
            </Button>
          </div>
        </form>

        {/* Buy vs Rent Calculator */}
        <div className="mt-16">
          <div className="text-center mb-8">
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald mb-2">Investment Analysis</div>
            <h2 className="text-3xl font-bold">Buy vs Rent Calculator</h2>
            <p className="mt-2 text-muted-foreground">Thinking about buying instead? See which makes more financial sense for you.</p>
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
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-emerald glow-emerald">
          <Icon className="h-4 w-4 text-emerald-foreground" />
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
