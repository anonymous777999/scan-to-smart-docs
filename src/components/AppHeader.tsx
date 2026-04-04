import { Scan } from "lucide-react";

const AppHeader = () => (
  <header className="w-full px-4 py-4 flex items-center justify-between">
    <div className="flex items-center gap-2.5">
      <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center shadow-soft">
        <Scan className="w-5 h-5 text-primary-foreground" />
      </div>
      <span className="text-lg font-bold text-foreground tracking-tight">DocScan AI</span>
    </div>
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
        <span className="text-xs font-semibold text-muted-foreground">?</span>
      </div>
    </div>
  </header>
);

export default AppHeader;
