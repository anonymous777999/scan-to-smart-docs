import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";
import { Keyboard } from "@capacitor/keyboard";
import App from "./App.tsx";
import "./index.css";

// Capacitor platform setup
if (Capacitor.isNativePlatform()) {
  // Status bar
  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: "#0F172A" }).catch(() => {});

  // Keyboard
  Keyboard.setAccessoryBarVisible({ isVisible: true }).catch(() => {});

  // Hide splash after app mounts
  SplashScreen.hide().catch(() => {});

  // Safe area CSS variables
  document.documentElement.style.setProperty(
    "--safe-area-top",
    "env(safe-area-inset-top, 0px)"
  );
  document.documentElement.style.setProperty(
    "--safe-area-bottom",
    "env(safe-area-inset-bottom, 0px)"
  );
}

createRoot(document.getElementById("root")!).render(<App />);
