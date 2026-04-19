import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.dea0ef3704cb4fc78f8406aa09487533',
  appName: 'DocSnap',
  webDir: 'dist',
  // NOTE: For local development with hot-reload, temporarily add:
  // server: { url: 'https://dea0ef37-04cb-4fc7-8f84-06aa09487533.lovableproject.com?forceHideBadge=true', cleartext: true }
  // REMOVE before building for Play Store — production must bundle the web assets.
  android: {
    allowMixedContent: false,
    minWebViewVersion: 60,
    buildOptions: {
      releaseType: 'AAB', // Play Store requires Android App Bundle
    },
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#0F172A',
      showSpinner: false,
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0F172A',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
