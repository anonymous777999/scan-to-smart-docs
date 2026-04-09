import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Scan, FileSpreadsheet, FileText, Languages, Zap, Shield, Sparkles, ArrowRight, Check, Camera, Upload, Table } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Camera,
    title: "Smart Capture",
    desc: "Snap a photo or upload any document — invoices, tables, handwritten notes.",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Extraction",
    desc: "Understands layout, columns, and context — not just raw text.",
  },
  {
    icon: FileSpreadsheet,
    title: "Excel & PDF Export",
    desc: "Download perfectly formatted spreadsheets or clean PDF reports.",
  },
  {
    icon: Languages,
    title: "10+ Languages",
    desc: "Auto-detects language. Supports English, Hindi, Marathi, and more.",
  },
  {
    icon: Table,
    title: "Table Reconstruction",
    desc: "Detects and rebuilds broken tables from messy scans automatically.",
  },
  {
    icon: Shield,
    title: "Secure & Private",
    desc: "Files are encrypted and auto-deleted. Your data stays yours.",
  },
];

const plans = [
  {
    name: "Free",
    price: "₹0",
    period: "forever",
    desc: "For occasional use",
    badge: null,
    features: [
      "5 scans per day",
      "Basic AI model (Haiku)",
      "Excel & PDF export",
      "10+ language support",
    ],
    cta: "Get Started",
    variant: "outline" as const,
  },
  {
    name: "Pro",
    price: "₹499",
    period: "/month",
    desc: "For professionals",
    badge: "Most Popular",
    features: [
      "100 scans per day",
      "Advanced AI (Sonnet + Opus)",
      "Priority processing",
      "Batch upload",
      "File history & re-download",
      "Edit before export",
    ],
    cta: "Start Free Trial",
    variant: "hero" as const,
  },
  {
    name: "Business",
    price: "₹1,999",
    period: "/month",
    desc: "For teams & enterprises",
    badge: null,
    features: [
      "Unlimited scans",
      "All AI models",
      "API access",
      "Shared workspace",
      "Bulk processing",
      "Dedicated support",
      "Custom integrations",
    ],
    cta: "Contact Sales",
    variant: "outline" as const,
  },
];

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-50 backdrop-blur-lg bg-background/80 border-b border-border/50">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center">
              <Scan className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="text-base font-bold text-foreground tracking-tight">DocScan AI</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/auth")}>
              Log in
            </Button>
            <Button size="sm" onClick={() => navigate("/auth")}>
              Try Free
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-[0.03]" />
        <motion.div
          initial="hidden"
          animate="visible"
          variants={stagger}
          className="max-w-2xl mx-auto px-4 pt-16 pb-20 text-center relative"
        >
          <motion.div variants={fadeUp} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent text-accent-foreground text-xs font-semibold mb-6">
            <Zap className="w-3 h-3" />
            AI-Powered Document Conversion
          </motion.div>

          <motion.h1 variants={fadeUp} className="text-4xl sm:text-5xl font-extrabold text-foreground tracking-tight leading-[1.1] mb-4">
            Turn any image into{" "}
            <span className="text-gradient-primary">Excel & PDF</span>
          </motion.h1>

          <motion.p variants={fadeUp} className="text-muted-foreground text-base sm:text-lg max-w-md mx-auto mb-8">
            Upload a photo of any document, invoice, or handwritten note.
            AI extracts and structures it instantly.
          </motion.p>

          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button variant="hero" size="lg" onClick={() => navigate("/app")} className="w-full sm:w-auto">
              Start Converting <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
            <Button variant="outline" size="lg" onClick={() => document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" })} className="w-full sm:w-auto">
              View Pricing
            </Button>
          </motion.div>

          <motion.div variants={fadeUp} className="flex items-center justify-center gap-5 mt-10 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-primary" /> No credit card
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-primary" /> 5 free scans/day
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-primary" /> Instant results
            </span>
          </motion.div>
        </motion.div>
      </section>

      {/* How it Works */}
      <section className="py-16 bg-surface-sunken">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-foreground text-center mb-10">Three simple steps</h2>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={stagger}
            className="grid grid-cols-1 sm:grid-cols-3 gap-6"
          >
            {[
              { step: "1", icon: Upload, title: "Upload", desc: "Snap a photo or drop an image" },
              { step: "2", icon: Sparkles, title: "AI Processes", desc: "Data is extracted & structured" },
              { step: "3", icon: FileText, title: "Download", desc: "Get your Excel or PDF file" },
            ].map((item) => (
              <motion.div key={item.step} variants={fadeUp} className="text-center p-6 rounded-xl bg-card shadow-soft border border-border/50">
                <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center mx-auto mb-3">
                  <item.icon className="w-5 h-5 text-accent-foreground" />
                </div>
                <h3 className="font-bold text-foreground mb-1">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-foreground text-center mb-3">Powerful features</h2>
          <p className="text-muted-foreground text-center mb-10 max-w-md mx-auto">
            Everything you need to digitize documents quickly and accurately.
          </p>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={stagger}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {features.map((f) => (
              <motion.div key={f.title} variants={fadeUp} className="p-5 rounded-xl border border-border/50 bg-card hover:shadow-card transition-shadow">
                <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center mb-3">
                  <f.icon className="w-4.5 h-4.5 text-accent-foreground" />
                </div>
                <h3 className="font-semibold text-foreground mb-1 text-sm">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16 bg-surface-sunken">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-foreground text-center mb-3">Simple pricing</h2>
          <p className="text-muted-foreground text-center mb-10 max-w-sm mx-auto">
            Start free. Upgrade when you need more power.
          </p>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={stagger}
            className="grid grid-cols-1 sm:grid-cols-3 gap-5"
          >
            {plans.map((plan) => (
              <motion.div
                key={plan.name}
                variants={fadeUp}
                className={`relative p-6 rounded-2xl border bg-card flex flex-col ${
                  plan.badge ? "border-primary shadow-elevated ring-1 ring-primary/20" : "border-border/50 shadow-soft"
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                    {plan.badge}
                  </span>
                )}
                <h3 className="font-bold text-foreground text-lg">{plan.name}</h3>
                <p className="text-xs text-muted-foreground mb-4">{plan.desc}</p>
                <div className="mb-5">
                  <span className="text-3xl font-extrabold text-foreground">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </div>
                <ul className="space-y-2 mb-6 flex-1">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-sm text-foreground">
                      <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      {feat}
                    </li>
                  ))}
                </ul>
                <Button
                  variant={plan.variant as any}
                  className="w-full"
                  onClick={() => navigate("/app")}
                >
                  {plan.cta}
                </Button>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="max-w-lg mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold text-foreground mb-3">Ready to digitize your documents?</h2>
          <p className="text-muted-foreground mb-6">Start converting images to Excel & PDF for free. No signup required.</p>
          <Button variant="hero" size="lg" onClick={() => navigate("/app")}>
            Get Started Free <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Scan className="w-4 h-4 text-primary" />
            <span className="font-semibold text-foreground">DocScan AI</span>
          </div>
          <p>© {new Date().getFullYear()} DocScan AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
