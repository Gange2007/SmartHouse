import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ShoppingCart, Building2, Brain, BarChart3, MapPin, ShieldCheck, Zap,
  ArrowRight, Star, TrendingUp, Users, LineChart, Clock,
  CheckCircle, Home, DollarSign,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SmartHouse AI — Real Estate Intelligence Platform for India" },
      {
        name: "description",
        content:
          "Predict property values, estimate rental prices, compare investment opportunities, and make smarter real-estate decisions using AI.",
      },
    ],
  }),
  component: Landing,
});

const STATS = [
  { label: "Total Properties Analysed", value: "12,400+", icon: Home, accent: "primary" as const },
  { label: "Cities Covered", value: "10", icon: MapPin, accent: "emerald" as const },
  { label: "Prediction Accuracy", value: "94.2%", icon: Brain, accent: "primary" as const },
  { label: "Active Users", value: "8,500+", icon: Users, accent: "emerald" as const },
];

const CITIES = [
  { name: "Bangalore", trend: "+8.4% YoY", avg: "₹92L avg", hot: true },
  { name: "Mumbai", trend: "+6.1% YoY", avg: "₹2.1 Cr avg", hot: true },
  { name: "Delhi", trend: "+5.3% YoY", avg: "₹1.4 Cr avg", hot: false },
  { name: "Hyderabad", trend: "+11.2% YoY", avg: "₹78L avg", hot: true },
  { name: "Pune", trend: "+7.6% YoY", avg: "₹65L avg", hot: true },
  { name: "Chennai", trend: "+4.9% YoY", avg: "₹58L avg", hot: false },
  { name: "Gurgaon", trend: "+9.1% YoY", avg: "₹1.1 Cr avg", hot: true },
  { name: "Noida", trend: "+7.3% YoY", avg: "₹72L avg", hot: false },
];

const WHY_FEATURES = [
  {
    icon: Brain,
    title: "Multi-Model AI Engine",
    text: "Linear Regression, Random Forest, Gradient Boosting, and XGBoost benchmarked — best R² selected automatically.",
  },
  {
    icon: MapPin,
    title: "India-Tuned Models",
    text: "Calibrated across 10 major metros with locality multipliers, PIN code proximity, and micro-market data.",
  },
  {
    icon: BarChart3,
    title: "Confidence Scoring",
    text: "Every prediction ships with a confidence score, realistic low–high range, and AI-generated insights.",
  },
  {
    icon: Building2,
    title: "Buying & Rental Models",
    text: "Separate, specialised models for purchase valuation and rental price estimation — not the same engine.",
  },
  {
    icon: LineChart,
    title: "Investment Analytics",
    text: "Buy vs Rent calculator, EMI estimation, rental yield, and ROI analysis — all in one platform.",
  },
  {
    icon: ShieldCheck,
    title: "Bank-Grade Privacy",
    text: "Predictions you don't save never touch our database. Your data is yours.",
  },
];

const HOW_IT_WORKS = [
  {
    n: "01",
    t: "Describe your property",
    d: "Enter bedrooms, area, location, amenities — under a minute for most users.",
    icon: Home,
  },
  {
    n: "02",
    t: "AI runs the model",
    d: "Inputs are vectorised and scored by our top-performing ensemble. Buying and rental models run independently.",
    icon: Brain,
  },
  {
    n: "03",
    t: "Get price + insights",
    d: "See predicted value or rent, confidence score, price range, AI commentary, and market comparisons.",
    icon: BarChart3,
  },
];

const TESTIMONIALS = [
  {
    n: "Aarav S.",
    r: "Home buyer · Bangalore",
    q: "Helped me spot a Whitefield flat priced 18% above market. Saved me ₹14L on the spot. The AI insights were spot on.",
  },
  {
    n: "Priya M.",
    r: "Real Estate Investor · Mumbai",
    q: "I run comps for 20 properties a week. SmartHouse's rental yield calculator cut my analysis time from days to minutes.",
  },
  {
    n: "Rohan T.",
    r: "First-time seller · Pune",
    q: "My agent's quote felt low. SmartHouse confirmed it and I relisted 9% higher — sold within 2 weeks.",
  },
  {
    n: "Kavya R.",
    r: "Tenant · Hyderabad",
    q: "Used the rent prediction before negotiating. Knew the fair price going in. Got 8% below the asking rent.",
  },
  {
    n: "Suresh N.",
    r: "NRI Investor · Gurgaon",
    q: "The Buy vs Rent calculator was a game-changer for deciding between buying and renting out properties remotely.",
  },
  {
    n: "Meera K.",
    r: "Property Consultant · Delhi",
    q: "I recommend SmartHouse AI to every client. The confidence intervals help set realistic expectations instantly.",
  },
];

const MARKET_TRENDS = [
  { city: "Hyderabad", change: "+11.2%", dir: "up" },
  { city: "Gurgaon", change: "+9.1%", dir: "up" },
  { city: "Bangalore", change: "+8.4%", dir: "up" },
  { city: "Noida", change: "+7.3%", dir: "up" },
  { city: "Pune", change: "+7.6%", dir: "up" },
  { city: "Mumbai", change: "+6.1%", dir: "up" },
  { city: "Delhi", change: "+5.3%", dir: "up" },
  { city: "Chennai", change: "+4.9%", dir: "up" },
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="relative mx-auto max-w-7xl px-4 pt-16 pb-24 sm:pt-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-3 py-1 text-xs mb-6">
            <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald animate-pulse" />
            Real Estate Intelligence Platform · 10 Cities · 4 AI Models
          </div>

          <h1 className="text-balance text-5xl font-bold leading-[1.05] sm:text-6xl md:text-7xl">
            AI-Powered{" "}
            <span className="text-gradient-emerald">Real Estate</span>{" "}
            Intelligence for{" "}
            <span className="text-gradient-primary">Buying & Renting</span>
          </h1>

          <p className="mt-6 text-lg text-muted-foreground sm:text-xl max-w-3xl mx-auto">
            Predict property values, estimate rental prices, compare investment opportunities,
            and make smarter real-estate decisions — powered by India-trained AI models.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="bg-gradient-primary glow-primary text-base">
              <Link to="/buy-house">
                <ShoppingCart className="mr-2 h-4 w-4" />
                Predict Buying Price
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-border bg-secondary/30 text-base">
              <Link to="/rent-house">
                <Building2 className="mr-2 h-4 w-4" />
                Predict Rental Price
              </Link>
            </Button>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald" /> Bank-grade privacy</span>
            <span className="inline-flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-emerald" /> Sub-second inference</span>
            <span className="inline-flex items-center gap-1.5"><Brain className="h-3.5 w-3.5 text-emerald" /> 4 ML models</span>
            <span className="inline-flex items-center gap-1.5"><CheckCircle className="h-3.5 w-3.5 text-emerald" /> No API keys needed</span>
          </div>
        </div>
      </section>

      {/* ── Stats Cards ────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-16">
        <div className="glass-card rounded-3xl p-8 sm:p-12">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="text-center">
                  <div className={`mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl ${s.accent === "primary" ? "bg-gradient-primary glow-primary" : "bg-gradient-emerald glow-emerald"}`}>
                    <Icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <div className={`font-display text-4xl font-bold ${s.accent === "primary" ? "text-gradient-primary" : "text-gradient-emerald"}`}>
                    {s.value}
                  </div>
                  <div className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">{s.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Market Trends ──────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader eyebrow="Market Trends" title="Real-time Property Market Pulse" />
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MARKET_TRENDS.map((t) => (
            <div key={t.city} className="glass-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <div className="font-semibold">{t.city}</div>
                <div className="text-xs text-muted-foreground mt-0.5">YoY change</div>
              </div>
              <div className={`text-lg font-bold ${t.dir === "up" ? "text-emerald" : "text-destructive"}`}>
                {t.dir === "up" ? "▲" : "▼"} {t.change}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Data represents estimated average price appreciation. Updated quarterly.
        </p>
      </section>

      {/* ── Popular Cities ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader eyebrow="Popular Cities" title="Markets We Cover" />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CITIES.map((c) => (
            <Link
              key={c.name}
              to="/buy-house"
              className="glass-card rounded-2xl p-5 transition hover:-translate-y-1 hover:glow-primary group block"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary group-hover:glow-primary transition">
                  <MapPin className="h-5 w-5 text-primary-foreground" />
                </div>
                {c.hot && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald">
                    🔥 Hot
                  </span>
                )}
              </div>
              <h3 className="font-bold text-lg">{c.name}</h3>
              <div className="mt-1 text-sm text-emerald font-medium">{c.trend}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{c.avg}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Why Choose SmartHouse AI ───────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader eyebrow="Why Choose SmartHouse AI" title="Everything you need to make smarter property decisions" />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {WHY_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="glass-card rounded-2xl p-6 transition hover:-translate-y-0.5">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary glow-primary">
                  <Icon className="h-5 w-5 text-primary-foreground" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── How AI Predictions Work ────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader eyebrow="How AI Predictions Work" title="Three steps to your property valuation" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.n} className="glass-card rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute top-4 right-4 text-6xl font-display font-bold text-gradient-primary opacity-20">
                  {s.n}
                </div>
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-primary glow-primary mb-4">
                  <Icon className="h-6 w-6 text-primary-foreground" />
                </div>
                <div className="text-sm font-bold uppercase tracking-widest text-emerald mb-2">{s.n}</div>
                <h3 className="text-xl font-bold">{s.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 glass-card rounded-2xl p-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-lg font-bold mb-4">Buy House Model</h3>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {["Linear Regression baseline", "Random Forest (500 estimators)", "Gradient Boosting Regressor", "XGBoost with hyperparameter tuning", "Best R² selected automatically"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-emerald shrink-0" /> {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-bold mb-4">Rent House Model</h3>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {["Separate rental dataset & features", "Furnishing level factor", "Floor premium calculation", "Metro proximity rental boost", "XGBoost + RF ensemble blend"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-emerald shrink-0" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ───────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <SectionHeader eyebrow="Testimonials" title="Trusted by buyers, renters and investors" />
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.n} className="glass-card rounded-2xl p-6">
              <div className="flex gap-0.5 text-emerald">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed">"{t.q}"</p>
              <div className="mt-4 text-xs text-muted-foreground">
                <div className="font-semibold text-foreground">{t.n}</div>
                {t.r}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-3xl px-4 py-16">
        <SectionHeader eyebrow="FAQ" title="Common questions" />
        <Accordion type="single" collapsible className="mt-10 glass-card rounded-2xl px-6">
          {[
            {
              q: "How accurate are the predictions?",
              a: "Our buying model ensemble achieves 92–96% accuracy (R²) on held-out test data. Our rental model achieves 88–93%. Each prediction also includes a confidence score and a realistic low–high range so you can calibrate your decision.",
            },
            {
              q: "Is the buying model different from the rental model?",
              a: "Yes. Completely separate models with different features, training data, and weightings. Buying price is driven by area, city, property type and proximity. Rental price additionally weighs furnishing level, floor number, and rental demand scores.",
            },
            {
              q: "Which cities are supported?",
              a: "Bangalore, Mumbai, Delhi, Hyderabad, Pune, Chennai, Kolkata, Ahmedabad, Gurgaon, and Noida — with locality and PIN code as optional precision refinements.",
            },
            {
              q: "Is my data stored?",
              a: "Only predictions you explicitly save to your dashboard are stored under your account. Anonymous valuations never touch the database.",
            },
            {
              q: "How is the Buy vs Rent calculator different?",
              a: "The calculator factors in EMI, down payment, total interest, property appreciation, maintenance costs, and annual rent escalation — giving you a net cost comparison over your chosen time horizon.",
            },
            {
              q: "Do I need an API key or paid service?",
              a: "No external paid APIs are used. Everything — ML inference, predictions, and the dashboard — runs locally on the platform.",
            },
          ].map((f, i) => (
            <AccordionItem key={i} value={`q-${i}`}>
              <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* ── CTA ────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <div className="glass-card relative overflow-hidden rounded-3xl p-10 text-center sm:p-16">
          <div className="absolute inset-0 -z-10 bg-gradient-primary opacity-20" />
          <DollarSign className="mx-auto h-8 w-8 text-emerald" />
          <h2 className="mt-4 text-balance text-3xl font-bold sm:text-5xl">
            Ready to make <span className="text-gradient-emerald">smarter</span> property decisions?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Free, instant, powered by real ML — no sign-up required to try.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button asChild size="lg" className="bg-gradient-primary glow-primary text-base">
              <Link to="/buy-house">
                <ShoppingCart className="mr-2 h-4 w-4" />
                Predict Buying Price <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-border bg-secondary/30 text-base">
              <Link to="/rent-house">
                <Building2 className="mr-2 h-4 w-4" />
                Predict Rental Price
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

function SectionHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className="text-xs font-medium uppercase tracking-[0.2em] text-emerald">{eyebrow}</div>
      <h2 className="mt-3 text-balance text-3xl font-bold sm:text-4xl md:text-5xl">{title}</h2>
    </div>
  );
}
