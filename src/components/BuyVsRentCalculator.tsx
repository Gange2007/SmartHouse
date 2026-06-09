import { useState, useMemo } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { formatINR, formatINRFull } from "@/lib/format";
import { Calculator, TrendingUp, Home, Building2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function BuyVsRentCalculator() {
  const [purchasePrice, setPurchasePrice] = useState(8000000);
  const [monthlyRent, setMonthlyRent] = useState(30000);
  const [downPayment, setDownPayment] = useState(20);
  const [loanInterest, setLoanInterest] = useState(8.5);
  const [years, setYears] = useState(20);
  const [appreciation, setAppreciation] = useState(7);

  const calc = useMemo(() => {
    const dp = purchasePrice * (downPayment / 100);
    const loanAmt = purchasePrice - dp;
    const monthlyRate = loanInterest / 100 / 12;
    const nMonths = years * 12;

    // EMI formula
    const emi = monthlyRate > 0
      ? (loanAmt * monthlyRate * Math.pow(1 + monthlyRate, nMonths)) /
        (Math.pow(1 + monthlyRate, nMonths) - 1)
      : loanAmt / nMonths;

    const totalEMI = emi * nMonths;
    const totalInterest = totalEMI - loanAmt;
    const totalOwnership = dp + totalEMI + purchasePrice * 0.06; // 6% for taxes/maintenance

    const totalRent = monthlyRent * nMonths * 1.05; // 5% annual rent hike average

    // Future value of property
    const futureValue = purchasePrice * Math.pow(1 + appreciation / 100, years);
    const netOwnershipCost = totalOwnership - (futureValue - purchasePrice);

    const chartData = Array.from({ length: Math.min(years, 25) }, (_, i) => {
      const y = i + 1;
      const rentCost = monthlyRent * 12 * y * (1 + 0.05 * y * 0.5);
      const ownCost = dp + emi * 12 * y + purchasePrice * 0.03 * y;
      const propertyValue = purchasePrice * Math.pow(1 + appreciation / 100, y);
      return {
        year: `Y${y}`,
        "Rent Cost": Math.round(rentCost / 100000),
        "Ownership Cost": Math.round(ownCost / 100000),
        "Property Value": Math.round(propertyValue / 100000),
      };
    }).filter((_, i) => i === 0 || (i + 1) % 5 === 0 || i === years - 1);

    return {
      emi: Math.round(emi),
      totalEMI: Math.round(totalEMI),
      totalInterest: Math.round(totalInterest),
      totalOwnership: Math.round(totalOwnership),
      totalRent: Math.round(totalRent),
      netOwnershipCost: Math.round(netOwnershipCost),
      futureValue: Math.round(futureValue),
      breakeven: Math.round(totalRent < totalOwnership ? -1 : netOwnershipCost / (monthlyRent * 12)),
      recommendation: netOwnershipCost < totalRent ? "BUY" : "RENT",
      chartData,
    };
  }, [purchasePrice, monthlyRent, downPayment, loanInterest, years, appreciation]);

  return (
    <div className="glass-card rounded-2xl p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary glow-primary">
          <Calculator className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Buy vs Rent Calculator</h2>
          <p className="text-sm text-muted-foreground">Compare the true cost of buying versus renting</p>
        </div>
      </div>

      {/* Inputs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        <Field label="House Purchase Price (₹)" value={purchasePrice} onChange={setPurchasePrice} step={100000} min={500000} max={100000000} />
        <Field label="Monthly Rent (₹)" value={monthlyRent} onChange={setMonthlyRent} step={1000} min={3000} max={500000} />
        <Field label="Down Payment (%)" value={downPayment} onChange={setDownPayment} step={1} min={5} max={80} />
        <Field label="Home Loan Interest (%)" value={loanInterest} onChange={setLoanInterest} step={0.1} min={5} max={20} />
        <Field label="Loan Tenure (years)" value={years} onChange={setYears} step={1} min={5} max={30} />
        <Field label="Property Appreciation (%/yr)" value={appreciation} onChange={setAppreciation} step={0.5} min={1} max={20} />
      </div>

      {/* Results */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <ResultCard icon={Home} label="Monthly EMI" value={formatINR(calc.emi)} accent="primary" />
        <ResultCard icon={TrendingUp} label="Total Rent Cost" value={formatINR(calc.totalRent)} accent="emerald" />
        <ResultCard icon={Building2} label="Total Ownership Cost" value={formatINR(calc.totalOwnership)} accent="primary" />
        <ResultCard icon={TrendingUp} label="Future Property Value" value={formatINR(calc.futureValue)} accent="emerald" />
      </div>

      {/* Recommendation Banner */}
      <div
        className={`mb-6 rounded-xl p-4 text-center ${
          calc.recommendation === "BUY"
            ? "bg-gradient-primary/20 border border-primary/30"
            : "bg-gradient-emerald/20 border border-emerald/30"
        }`}
      >
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">AI Investment Recommendation</div>
        <div className={`text-2xl font-bold ${calc.recommendation === "BUY" ? "text-gradient-primary" : "text-gradient-emerald"}`}>
          {calc.recommendation === "BUY"
            ? "✓ Buying is more cost-effective over this period"
            : "✓ Renting is more cost-effective over this period"}
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          {calc.recommendation === "BUY"
            ? `Net ownership cost after appreciation: ${formatINR(calc.netOwnershipCost)} vs total rent: ${formatINR(calc.totalRent)}`
            : `Renting saves you ${formatINR(calc.totalOwnership - calc.totalRent - (calc.futureValue - purchasePrice))} over ${years} years vs buying`}
        </p>
      </div>

      {/* Chart */}
      <div className="h-72">
        <div className="mb-3 text-xs uppercase tracking-widest text-muted-foreground">Cost comparison over time (₹ Lakhs)</div>
        <ResponsiveContainer>
          <BarChart data={calc.chartData} barSize={20}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="year" stroke="var(--muted-foreground)" fontSize={12} />
            <YAxis stroke="var(--muted-foreground)" fontSize={12} tickFormatter={(v) => `${v}L`} />
            <Tooltip
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12 }}
              formatter={(v: number) => [`₹${v}L`, ""]}
            />
            <Legend />
            <Bar dataKey="Rent Cost" fill="var(--emerald)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Ownership Cost" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Property Value" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* EMI Breakdown */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3 text-sm">
        <div className="rounded-xl bg-secondary/40 p-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Principal</div>
          <div className="mt-1 font-bold">{formatINRFull(purchasePrice * (1 - downPayment / 100))}</div>
        </div>
        <div className="rounded-xl bg-secondary/40 p-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Total Interest Paid</div>
          <div className="mt-1 font-bold text-destructive">{formatINR(calc.totalInterest)}</div>
        </div>
        <div className="rounded-xl bg-secondary/40 p-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Down Payment</div>
          <div className="mt-1 font-bold">{formatINR(purchasePrice * (downPayment / 100))}</div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange, step, min, max,
}: {
  label: string; value: number; onChange: (n: number) => void;
  step?: number; min?: number; max?: number;
}) {
  return (
    <div>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      <Input
        type="number"
        className="mt-2 bg-secondary/40"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function ResultCard({
  icon: Icon, label, value, accent,
}: {
  icon: typeof Home; label: string; value: string; accent: "primary" | "emerald";
}) {
  return (
    <div className="rounded-xl bg-secondary/40 p-4">
      <div className="flex items-center gap-2 mb-2">
        <div className={`grid h-7 w-7 place-items-center rounded-lg ${accent === "primary" ? "bg-gradient-primary" : "bg-gradient-emerald"}`}>
          <Icon className="h-3.5 w-3.5 text-primary-foreground" />
        </div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      </div>
      <div className={`font-bold text-lg ${accent === "primary" ? "text-gradient-primary" : "text-gradient-emerald"}`}>
        {value}
      </div>
    </div>
  );
}
