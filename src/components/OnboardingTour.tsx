import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Sparkles, Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "docsnap_onboarding_seen";

const steps = [
  {
    icon: Upload,
    title: "1. Upload anything",
    body: "Snap a photo, pick from gallery, or drop multiple files at once. Invoices, receipts, handwritten notes — all welcome.",
  },
  {
    icon: Sparkles,
    title: "2. AI extracts the data",
    body: "Our AI reads text, tables, and structure in 10+ languages. Pick a document type for even better results.",
  },
  {
    icon: Download,
    title: "3. Edit & download",
    body: "Fix any cell inline, then export as Excel or PDF — or copy as CSV / Markdown for your favorite tool.",
  },
];

const OnboardingTour = () => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEY)) {
      const t = setTimeout(() => setOpen(true), 600);
      return () => clearTimeout(t);
    }
  }, []);

  const close = () => {
    localStorage.setItem(STORAGE_KEY, "1");
    setOpen(false);
  };

  const next = () => {
    if (step < steps.length - 1) setStep(step + 1);
    else close();
  };

  const current = steps[step];
  const Icon = current.icon;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center px-4"
          onClick={close}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl bg-card border border-border shadow-2xl p-8"
          >
            <button
              onClick={close}
              className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-accent flex items-center justify-center text-muted-foreground transition-colors"
              aria-label="Close tour"
            >
              <X className="w-4 h-4" />
            </button>

            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center"
            >
              <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-lg shadow-primary/25">
                <Icon className="w-8 h-8 text-primary-foreground" />
              </div>
              <h2 className="text-2xl font-extrabold text-foreground tracking-tight mb-2">
                {current.title}
              </h2>
              <p className="text-muted-foreground text-base leading-relaxed">{current.body}</p>
            </motion.div>

            <div className="flex items-center justify-center gap-2 mt-8">
              {steps.map((_, i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === step ? "w-8 bg-primary" : "w-1.5 bg-border"
                  }`}
                />
              ))}
            </div>

            <div className="flex gap-2 mt-8">
              <Button variant="ghost" onClick={close} className="flex-1">
                Skip
              </Button>
              <Button onClick={next} className="flex-1">
                {step < steps.length - 1 ? "Next" : "Get started"}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OnboardingTour;