"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminEnabled, clearFails, COOKIE, createToken, loginBlocked, isAdminUser, passwordOk, recordFail, requireAdmin } from "@/lib/admin/auth";
import { audit, getExtras, getOverrides, getSubmissions, saveExtras, saveOverrides, saveSubmissions } from "@/lib/admin/data";
import { addExtra, dispatchIngest, REPO_RE } from "@/lib/admin/ops";
import { catalogEverything, isBlocked } from "@/lib/catalog";
import { ensureRuntime } from "@/lib/admin/runtime";
import { isCategory, MAX_CATEGORIES } from "@/lib/categories";
import { getFlagged } from "@/lib/scans";
import { invalidateRuntime } from "@/lib/admin/runtime";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const toggle = (list: string[], v: string) => (list.some((x) => x.toLowerCase() === v.toLowerCase()) ? list.filter((x) => x.toLowerCase() !== v.toLowerCase()) : [...list, v]);

/** After any change: drop the snapshot and re-render every public page. */
function changed() {
  invalidateRuntime();
  revalidatePath("/", "layout");
}

export async function login(_prev: { error?: string } | undefined, f: FormData): Promise<{ error?: string }> {
  if (!adminEnabled()) return { error: "Admin is disabled: set ADMIN_PASSWORD on the server." };
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (loginBlocked(ip)) return { error: "Too many attempts. Try again in 15 minutes." };
  const user = str(f, "user");
  // same message for unknown id and wrong password: don't reveal who is an admin
  if (!isAdminUser(user) || !passwordOk(str(f, "password"))) {
    recordFail(ip);
    return { error: "Wrong admin ID or password." };
  }
  clearFails(ip);
  (await cookies()).set(COOKIE, createToken(user), { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 12 * 3600 });
  await audit("login", undefined, user);
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/admin/login");
}

export async function toggleHidden(f: FormData) {
  await requireAdmin();
  const app = str(f, "app");
  if (!REPO_RE.test(app)) return;
  const o = await getOverrides();
  o.hidden = toggle(o.hidden, app);
  await saveOverrides(o);
  await audit(o.hidden.includes(app) ? "hide" : "unhide", app);
  changed();
}

export async function toggleFeatured(f: FormData) {
  await requireAdmin();
  const app = str(f, "app");
  if (!REPO_RE.test(app)) return;
  const o = await getOverrides();
  o.featured = toggle(o.featured, app);
  await saveOverrides(o);
  await audit(o.featured.includes(app) ? "feature" : "unfeature", app);
  changed();
}

export async function saveDetails(f: FormData) {
  await requireAdmin();
  const app = str(f, "app");
  if (!REPO_RE.test(app)) return;
  const o = await getOverrides();
  const d = str(f, "description").slice(0, 400);
  const n = str(f, "note").slice(0, 500);
  if (d) o.descriptions[app] = d; else delete o.descriptions[app];
  if (n) o.notes[app] = n; else delete o.notes[app];
  // only present when the form shows category boxes; none ticked = back to the automatic guess
  if (f.has("categories-shown")) {
    const cats = [...new Set(f.getAll("category").map(String).filter(isCategory))].slice(0, MAX_CATEGORIES);
    o.categories ??= {};
    if (cats.length) o.categories[app] = cats; else delete o.categories[app];
  }
  await saveOverrides(o);
  await audit("edit", app);
  changed();
}

export async function addBlock(f: FormData) {
  await requireAdmin();
  const kind = str(f, "kind");
  const value = str(f, "value").replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
  const o = await getOverrides();
  if (kind === "repo" && REPO_RE.test(value) && !o.blockedRepos.includes(value)) o.blockedRepos.push(value);
  else if (kind === "owner" && /^[\w.-]+$/.test(value) && !o.blockedOwners.includes(value)) o.blockedOwners.push(value);
  else return;
  await saveOverrides(o);
  await audit(`block-${kind}`, value);
  changed();
}

export async function removeBlock(f: FormData) {
  await requireAdmin();
  const kind = str(f, "kind");
  const value = str(f, "value");
  const o = await getOverrides();
  if (kind === "repo") o.blockedRepos = o.blockedRepos.filter((x) => x !== value);
  else o.blockedOwners = o.blockedOwners.filter((x) => x !== value);
  await saveOverrides(o);
  await audit(`unblock-${kind}`, value);
  changed();
}

/** "release": the flagged files are false positives, so offer downloads again. "hold": take that back. */
export async function reviewFlag(f: FormData) {
  await requireAdmin();
  const app = str(f, "app");
  const decision = str(f, "decision");
  if (!REPO_RE.test(app)) return;
  const hashes = (await getFlagged())[app.toLowerCase()]?.files.map((x) => x.sha256) ?? [];
  if (!hashes.length) return;
  const o = await getOverrides();
  if (decision === "release") o.allowedFiles = [...new Set([...o.allowedFiles, ...hashes])];
  else if (decision === "hold") o.allowedFiles = o.allowedFiles.filter((h) => !hashes.includes(h));
  else return;
  await saveOverrides(o);
  await audit(decision === "release" ? "scan-false-positive" : "scan-hold", app);
  changed();
}

export async function addApp(_prev: { ok?: string; error?: string } | undefined, f: FormData): Promise<{ ok?: string; error?: string }> {
  await requireAdmin();
  const repo = str(f, "repo").replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
  if (!REPO_RE.test(repo)) return { error: "Enter a repository as owner/name." };
  try {
    const app = await addExtra(repo);
    changed();
    return { ok: `Added ${app.fullName}${app.downloads ? ` (${Object.keys(app.downloads).join(", ")})` : " (no installers found, listed as a repository)"}.` };
  } catch (e) {
    return { error: e instanceof Error && /404/.test(e.message) ? "Repository not found (or private)." : "GitHub didn't answer. Try again in a minute." };
  }
}

export async function removeExtra(f: FormData) {
  await requireAdmin();
  const app = str(f, "app");
  await saveExtras((await getExtras()).filter((a) => a.fullName !== app));
  await audit("remove-app", app);
  changed();
}

export async function decideSubmission(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const approve = str(f, "decision") === "approve";
  const list = await getSubmissions();
  const s = list.find((x) => x.id === id);
  if (!s || s.status !== "pending") return;
  if (approve) {
    try {
      await addExtra(s.fullName);
    } catch {
      return; // couldn't fetch it: leave pending so it can be retried
    }
  }
  s.status = approve ? "approved" : "rejected";
  s.decidedAt = new Date().toISOString();
  await saveSubmissions(list);
  await audit(approve ? "approve" : "reject", s.fullName);
  changed();
}

export async function runIngest(_prev: { ok?: boolean; message?: string } | undefined): Promise<{ ok?: boolean; message?: string }> {
  await requireAdmin();
  const r = await dispatchIngest();
  await audit(r.ok ? "ingest-started" : "ingest-failed");
  return r;
}

export async function saveIntegrations(_prev: { ok?: string; error?: string } | undefined, f: FormData): Promise<{ ok?: string; error?: string }> {
  await requireAdmin();
  const { VALID, getSettings, saveSettings } = await import("@/lib/admin/settings");
  const ga4 = str(f, "ga4").toUpperCase(), clarity = str(f, "clarity").toLowerCase(), bingVerify = str(f, "bingVerify");
  const adsense = str(f, "adsense").toLowerCase().replace(/^pub-/, "ca-pub-");
  // accept a pasted <meta ... content="TOKEN"> as well as the bare token
  const googleVerify = (str(f, "googleVerify").match(/content="([^"]+)"/)?.[1] ?? str(f, "googleVerify")).trim();
  const adsenseSlot = str(f, "adsenseSlot");
  const bad = [
    adsenseSlot && !VALID.adsenseSlot.test(adsenseSlot) && "AdSense ad unit id is digits only.",
    adsense && !VALID.adsense.test(adsense) && "AdSense publisher id looks like ca-pub- followed by 16 digits.",
    ga4 && !VALID.ga4.test(ga4) && "Google Analytics id looks like G-XXXXXXXXXX.",
    clarity && !VALID.clarity.test(clarity) && "Clarity project id is 6-16 lowercase letters/digits.",
    googleVerify && !VALID.googleVerify.test(googleVerify) && "Search Console token: paste the content value of the meta tag.",
    bingVerify && !VALID.bingVerify.test(bingVerify) && "Bing token is 32 hex characters.",
  ].find(Boolean);
  if (bad) return { error: String(bad) };
  await saveSettings({ ...(await getSettings()), adsense, adsenseSlot, ga4, clarity, googleVerify, bingVerify, track: f.get("track") === "on" });
  await audit("integrations");
  changed();
  return { ok: "Saved. Public pages pick this up within a minute." };
}

export async function saveSiteInfo(_prev: { ok?: string; error?: string } | undefined, f: FormData): Promise<{ ok?: string; error?: string }> {
  await requireAdmin();
  const { getSettings, saveSettings } = await import("@/lib/admin/settings");
  const announcement = str(f, "announcement").slice(0, 300);
  const announcementUrl = str(f, "announcementUrl");
  const siteName = str(f, "siteName").slice(0, 60);
  const tagline = str(f, "tagline").slice(0, 160);
  const contactEmail = str(f, "contactEmail");
  const bad = [
    announcementUrl && !/^https?:\/\/\S+$/.test(announcementUrl) && "Announcement link must start with http:// or https://.",
    contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) && "Contact email does not look like an email address.",
  ].find(Boolean);
  if (bad) return { error: String(bad) };
  await saveSettings({
    ...(await getSettings()),
    announcementOn: f.get("announcementOn") === "on",
    announcement,
    announcementUrl,
    siteName,
    tagline,
    contactEmail,
  });
  await audit("site-info");
  changed();
  return { ok: "Saved. Public pages pick this up within a minute." };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function addSponsor(_prev: { ok?: string; error?: string } | undefined, f: FormData): Promise<{ ok?: string; error?: string }> {
  await requireAdmin();
  const repo = str(f, "repo").replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
  const sponsor = str(f, "sponsor").slice(0, 80);
  const start = str(f, "start"), end = str(f, "end");
  if (!REPO_RE.test(repo)) return { error: "Enter the app as owner/name." };
  if (!sponsor) return { error: "Who is paying? Enter the sponsor name." };
  if (!DATE_RE.test(start) || !DATE_RE.test(end) || end < start) return { error: "Pick a start date and an end date on or after it." };
  await ensureRuntime();
  if (isBlocked(repo)) return { error: "That app or developer is blocked. Unblock it first." };
  // the app must exist on the site: add it by hand if the daily catalog doesn't have it
  if (!catalogEverything().some((a) => a.fullName.toLowerCase() === repo.toLowerCase())) {
    try { await addExtra(repo); } catch { return { error: "Repository not found (or it is private)." }; }
  }
  const o = await getOverrides();
  o.sponsors = [...o.sponsors, { id: crypto.randomUUID(), repo, sponsor, start, end, amount: str(f, "amount").slice(0, 60) || undefined, note: str(f, "note").slice(0, 300) || undefined }];
  await saveOverrides(o);
  await audit("sponsor-add", `${repo} · ${sponsor} · ${start} → ${end}`);
  changed();
  return { ok: `${repo} is sponsored ${start} → ${end}.` };
}

export async function removeSponsor(f: FormData) {
  await requireAdmin();
  const id = str(f, "id");
  const o = await getOverrides();
  const s = o.sponsors.find((x) => x.id === id);
  if (!s) return;
  o.sponsors = o.sponsors.filter((x) => x.id !== id);
  await saveOverrides(o);
  await audit("sponsor-remove", s.repo);
  changed();
}
