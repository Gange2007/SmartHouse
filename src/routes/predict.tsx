// Legacy route — now redirects to /buy-house
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Sparkles, RotateCcw, Home, MapPin, TreePine } from "lucide-react";
import { runPrediction } from "@/lib/predict.functions";
import { CITIES, PROPERTY_TYPES } from "@/lib/ml/predict";

export const Route = createFileRoute("/predict")({
  beforeLoad: () => {
    throw redirect({ to: "/buy-house" });
  },
  component: () => null,
});

const DEFAULTS = {
  bedrooms: 3, bathrooms: 2, area: 1800, floors: 2, garage: 1, age: 5,
  d_school: 1.2, d_hospital: 2.0, d_metro: 1.5, d_mall: 2.5,
  city: "Bangalore" as (typeof CITIES)[number],
  ptype: "Apartment" as (typeof PROPERTY_TYPES)[number],
  locality: "",
  zip: "",
};

function PredictPage() {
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
      sessionStorage.setItem("smarthouse:lastPrediction", JSON.stringify(res));
      navigate({ to: "/results" });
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
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs">
            <Sparkles className="h-3 w-3 text-emerald" /> AI Valuation
          </div>
          <h1 className="mt-5 text-balance text-4xl font-bold sm:text-5xl">
            Tell us about <span className="text-gradient-primary">your property</span>
          </h1>
          <p className="mt-3 text-muted-foreground">
            Fill in what you know — defaults are fine for the rest.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-10 space-y-6">
          <Section icon={Home} title="Property information">
            <NumField label="Bedrooms" value={form.bedrooms} onChange={(v) => set("bedrooms", v)} min={1} max={15} />
            <NumField label="Bathrooms" value={form.bathrooms} onChange={(v) => set("bathrooms", v)} min={1} max={15} />
            <NumField label="Area (sq ft)" value={form.area} onChange={(v) => set("area", v)} min={200} max={50000} step={50} />
            <NumField label="Floors" value={form.floors} onChange={(v) => set("floors", v)} min={1} max={50} />
            <NumField label="Garage spaces" value={form.garage} onChange={(v) => set("garage", v)} min={0} max={10} />
            <NumField label="Property age (years)" value={form.age} onChange={(v) => set("age", v)} min={0} max={100} />
          </Section>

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
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">ZIP / PIN</Label>
              <Input className="mt-2 bg-secondary/40" placeholder="e.g. 560066"
                value={form.zip} onChange={(e) => set("zip", e.target.value)} />
            </div>
          </Section>

          <Section icon={TreePine} title="Amenities (km away)">
            <NumField label="School" value={form.d_school} onChange={(v) => set("d_school", v)} min={0} max={50} step={0.1} />
            <NumField label="Hospital" value={form.d_hospital} onChange={(v) => set("d_hospital", v)} min={0} max={50} step={0.1} />
            <NumField label="Metro" value={form.d_metro} onChange={(v) => set("d_metro", v)} min={0} max={50} step={0.1} />
            <NumField label="Shopping mall" value={form.d_mall} onChange={(v) => set("d_mall", v)} min={0} max={50} step={0.1} />
          </Section>

          <Section icon={Home} title="Property type">
            <div className="sm:col-span-3">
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

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setForm(DEFAULTS)} className="border-border bg-secondary/40">
              <RotateCcw className="mr-2 h-4 w-4" /> Reset
            </Button>
            <Button type="submit" disabled={loading} size="lg" className="bg-gradient-primary glow-primary">
              {loading
                ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Predicting…</>
                : <><Sparkles className="mr-2 h-4 w-4" /> Predict price</>}
            </Button>
          </div>
        </form>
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
