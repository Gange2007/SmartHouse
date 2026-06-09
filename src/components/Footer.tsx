import { Link } from "@tanstack/react-router";
import { Home, Mail, Shield, FileText } from "lucide-react";

export function Footer() {
  return (
    <footer className="mx-auto mt-24 max-w-7xl px-4 pb-10">
      <div className="glass-card rounded-2xl p-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-primary">
                <Home className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-display text-base font-semibold">SmartHouse AI</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              India's most advanced AI-powered Real Estate Intelligence Platform for buying and renting homes.
            </p>
            <div className="mt-4 flex gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Shield className="h-3 w-3 text-emerald" /> Bank-grade privacy
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Platform</div>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/" className="hover:text-emerald transition-colors">Home</Link></li>
              <li><Link to="/buy-house" className="hover:text-emerald transition-colors">Buy House</Link></li>
              <li><Link to="/rent-house" className="hover:text-emerald transition-colors">Rent House</Link></li>
              <li><Link to="/dashboard" className="hover:text-emerald transition-colors">Dashboard</Link></li>
              <li><Link to="/about" className="hover:text-emerald transition-colors">About</Link></li>
            </ul>
          </div>

          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">AI Models</div>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Linear Regression</li>
              <li>Random Forest</li>
              <li>Gradient Boosting</li>
              <li>XGBoost Ensemble</li>
              <li>Auto Model Selection</li>
            </ul>
          </div>

          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Cities Covered</div>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Bangalore · Mumbai · Delhi</li>
              <li>Hyderabad · Pune · Chennai</li>
              <li>Kolkata · Ahmedabad</li>
              <li>Gurgaon · Noida</li>
            </ul>
            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <Mail className="h-3 w-3 text-emerald" />
              <span>support@smarthouseai.in</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} SmartHouse AI · Predictions are estimates, not appraisals.</span>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <FileText className="h-3 w-3" /> Privacy Policy
            </span>
            <span className="flex items-center gap-1">
              <FileText className="h-3 w-3" /> Terms of Use
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
