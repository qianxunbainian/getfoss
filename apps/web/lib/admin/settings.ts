import { store } from "./store";

/** Site-wide integrations the admin can switch on without a redeploy. */
export interface Settings {
  ga4: string;          // Google Analytics 4 measurement id, e.g. G-ABC123XYZ
  clarity: string;      // Microsoft Clarity project id
  googleVerify: string; // Search Console HTML-tag verification token
  bingVerify: string;   // Bing Webmaster verification token
  adsense: string;      // Google AdSense publisher id, e.g. ca-pub-1234567890123456
  adsenseSlot: string;  // ad unit id for the app page sidebar
  track: boolean;       // built-in privacy-friendly analytics (the Analytics page)
  announcementOn: boolean; // show the announcement bar above every public page
  announcement: string;    // announcement bar text
  announcementUrl: string; // optional link the announcement bar points to
  siteName: string;        // display name override (empty = the built-in name)
  tagline: string;         // short line shown in the footer (empty = hidden)
  contactEmail: string;    // public contact address (empty = the built-in one)
}

const DEFAULTS = (): Settings => ({
  ga4: process.env.NEXT_PUBLIC_GA_ID ?? "",
  clarity: process.env.NEXT_PUBLIC_CLARITY_ID ?? "",
  googleVerify: process.env.GOOGLE_SITE_VERIFICATION ?? "",
  bingVerify: process.env.BING_SITE_VERIFICATION ?? "",
  adsense: process.env.ADSENSE_PUBLISHER_ID ?? "",
  adsenseSlot: process.env.ADSENSE_SIDEBAR_SLOT ?? "",
  track: true,
  announcementOn: false,
  announcement: "",
  announcementUrl: "",
  siteName: "",
  tagline: "",
  contactEmail: "",
});

export const VALID = {
  adsenseSlot: /^\d{6,20}$/,
  adsense: /^ca-pub-\d{16}$/,
  ga4: /^G-[A-Z0-9]{4,14}$/,
  clarity: /^[a-z0-9]{6,16}$/,
  googleVerify: /^[\w-]{10,100}$/,
  bingVerify: /^[A-Fa-f0-9]{32}$/,
};

let cache: { at: number; v: Settings } | null = null;

/** Never throws: if storage is down the site keeps rendering with the defaults. */
export async function getSettings(): Promise<Settings> {
  if (cache && Date.now() - cache.at < 60_000) return cache.v;
  let v = DEFAULTS();
  try {
    const saved = await store.get<Partial<Settings>>("settings");
    if (saved) v = { ...v, ...saved };
  } catch { /* keep defaults */ }
  cache = { at: Date.now(), v };
  return v;
}

export async function saveSettings(s: Settings) {
  await store.set("settings", s);
  cache = null;
}
