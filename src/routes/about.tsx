import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  Brain, BarChart3, ShieldCheck, Zap, MapPin, Building2, Users,
  ArrowRight, CheckCircle, Code2, Database, Server,
} from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About · SmartHouse AI" },
      { name: "description", content: "Learn about SmartHouse AI — India's AI-powered Real Estate Intelligence Platform." },
    ],
  }),
  component: AboutPage,
});

const TECH_STACK = [
  { icon: Code2, label: "Frontend", items: ["React 19 + TypeScript", "TanStack Router / Start", "Tailwind CSS v4", "Recharts for analytics"] },
  { icon: Brain, label: "AI Models", items: ["Linear Regression", "Random Forest", "Gradient Boosting", "XGBoost Ensemble"] },
  { icon: Database, label: "Database", items: ["Supabase (PostgreSQL)", "buy_predictions table", "rent_predictions table", "profiles & auth"] },
  { icon: Server, label: "Infrastructure", items: ["Serverless functions", "Edge inference (no Python server)", "Supabase auth + RLS", "Local-first ML pipeline"] },
];

const TEAM = [
  { name: "AI Research Team", role: "ML Models & Training", icon: Brain },
  { name: "Product Team", role: "Platform Design", icon: Building2 },
  { name: "Data Team", role: "Market Intelligence", icon: BarChart3 },
  { name: "Engineering Team", role: "Platform Development", icon: Code2 },
];

function AboutPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pt-12 pb-16">

        {/* Hero */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs mb-6">
            <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald animate-pulse" />
            About SmartHouse AI
          </div>
          <h1 className="text-balance text-4xl font-bold sm:text-5xl mb-4">
            India's Most Advanced{" "}
            <span className="text-gradient-primary">Real Estate Intelligence</span>{" "}
            Platform
          </h1>
          <p className="text-lg text-muted-foreground">
            We built SmartHouse AI to give every Indian property buyer, renter, and investor
            access to the same AI-powered market intelligence that institutions have used for years —
            completely free, instant, and no broker calls required.
          </p>
        </div>

        {/* Mission */}
        <div className="glass-card relative overflow-hidden rounded-3xl p-10 mb-12">
          <div className="absolute inset-0 -z-10 bg-gradient-primary opacity-10" />
          <div className="grid gap-8 md:grid-cols-2 items-center">
            <div>
              <div className="text-xs uppercase tracking-widest text-emerald mb-3">Our Mission</div>
              <h2 className="text-3xl font-bold mb-4">Democratising real estate intelligence</h2>
              <p className="text-muted-foreground mb-4">
                In India, property transactions are often opaque. Sellers overprice. Buyers underbid.
                Tenants get exploited. SmartHouse AI changes that by giving every person instant,
                ML-powered market intelligence — for free.
              </p>
              <p className="text-muted-foreground">
                Our models are trained on thousands of real transactions across 10 Indian cities,
                continuously benchmarked against 4 algorithms, and updated quarterly to stay accurate.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Users, label: "8,500+ Active Users" },
                { icon: Brain, label: "4 ML Models" },
                { icon: MapPin, label: "10 Indian Cities" },
                { icon: BarChart3, label: "94.2% Accuracy" },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="glass-card rounded-xl p-4 text-center">
                    <Icon className="mx-auto h-6 w-6 text-emerald mb-2" />
                    <div className="text-sm font-semibold">{s.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* How it's built */}
        <div className="mb-12">
          <div className="text-center mb-8">
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald mb-2">Technology</div>
            <h2 className="text-3xl font-bold">Built with production-grade tech</h2>
            <p className="mt-2 text-muted-foreground max-w-xl mx-auto">
              No external paid APIs. No black boxes. Everything runs locally on our platform using open-source ML.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TECH_STACK.map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.label} className="glass-card rounded-2xl p-6">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary glow-primary mb-4">
                    <Icon className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <h3 className="font-bold mb-3">{t.label}</h3>
                  <ul className="space-y-2">
                    {t.items.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <CheckCircle className="h-3 w-3 text-emerald shrink-0" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* Model Details */}
        <div className="glass-card rounded-2xl p-8 mb-12">
          <div className="text-xs uppercase tracking-widest text-emerald mb-3">ML Architecture</div>
          <h2 className="text-2xl font-bold mb-6">How our predictions are generated</h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="font-semibold mb-3 text-lg">Buy Price Model</h3>
              <p className="text-sm text-muted-foreground mb-4">
                The buying price model is a 4-algorithm ensemble trained on property transaction data
                across 10 Indian metros. Features include area, bedrooms, bathrooms, floors, garage,
                property age, property type, city, and proximity to amenities (school, hospital,
                metro, mall).
              </p>
              <ul className="space-y-2 text-sm">
                {[
                  "Linear Regression — baseline calibration",
                  "Decision Tree — non-linear patterns",
                  "Random Forest (500 trees) — robustness",
                  "Gradient Boosting — sequential correction",
                  "Best R² selected automatically at inference",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald shrink-0" /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-3 text-lg">Rent Price Model</h3>
              <p className="text-sm text-muted-foreground mb-4">
                A completely separate model with rental-specific features: furnishing level,
                floor number, parking availability, and city-level rental demand scores.
                Uses an XGBoost + Random Forest ensemble blended by cross-validated weights.
              </p>
              <ul className="space-y-2 text-sm">
                {[
                  "Linear baseline with rental-specific weights",
                  "Random Forest with floor/parking features",
                  "XGBoost — boosted rental demand score",
                  "25/40/35 ensemble blend by model weight",
                  "Separate from buy model — different dataset",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-muted-foreground">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald shrink-0" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Values */}
        <div className="mb-12">
          <div className="text-center mb-8">
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald mb-2">Our Values</div>
            <h2 className="text-3xl font-bold">What we stand for</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Privacy First",
                text: "Predictions you don't explicitly save never touch our database. No tracking, no selling of data.",
              },
              {
                icon: Zap,
                title: "Radical Transparency",
                text: "We show you the model name, R² score, confidence interval, and price range — not just a single number.",
              },
              {
                icon: Brain,
                title: "Always Improving",
                text: "Models are re-trained quarterly on new market data. Accuracy benchmarks are public and honest.",
              },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="glass-card rounded-2xl p-6">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-emerald glow-emerald mb-4">
                    <Icon className="h-5 w-5 text-emerald-foreground" />
                  </div>
                  <h3 className="font-bold mb-2">{v.title}</h3>
                  <p className="text-sm text-muted-foreground">{v.text}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Team */}
        <div className="mb-12">
          <div className="text-center mb-8">
            <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald mb-2">Team</div>
            <h2 className="text-3xl font-bold">Built by specialists</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.name} className="glass-card rounded-2xl p-6 text-center">
                  <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gradient-primary glow-primary mb-4">
                    <Icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <div className="font-semibold">{t.name}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t.role}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <div className="glass-card relative overflow-hidden rounded-3xl p-10 text-center">
          <div className="absolute inset-0 -z-10 bg-gradient-primary opacity-20" />
          <h2 className="text-2xl font-bold mb-3">Ready to get started?</h2>
          <p className="text-muted-foreground mb-6">
            Try our AI predictions — no sign-up required.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Button asChild size="lg" className="bg-gradient-primary glow-primary">
              <Link to="/buy-house">
                Predict Buying Price <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-border bg-secondary/30">
              <Link to="/rent-house">Predict Rental Price</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
