import { currentAdmin } from "./auth";
import { store } from "./store";
import type { App } from "../github";

export interface Overrides {
  hidden: string[]; // fullName
  featured: string[]; // fullName, in display order
  blockedRepos: string[]; // fullName: never listed, even by the daily job
  blockedOwners: string[]; // login
  descriptions: Record<string, string>; // fullName -> replacement description
  notes: Record<string, string>; // fullName -> private admin note
  categories: Record<string, string[]>; // fullName -> admin-chosen category ids (replaces the automatic guess)
  sponsors: Sponsor[]; // paid placements
  allowedFiles: string[]; // SHA-256 of flagged files reviewed as false positives
}

/** A paid "sponsored listing": the app is shown first, with a Sponsored label, between start and end (inclusive, YYYY-MM-DD). */
export interface Sponsor {
  id: string;
  repo: string; // fullName
  sponsor: string; // who is paying
  start: string;
  end: string;
  amount?: string; // free text, e.g. "$49 / month" (admin only)
  note?: string; // admin only
}

export interface Submission {
  id: string;
  fullName: string;
  at: string;
  stars: number;
  license: string;
  status: "pending" | "approved" | "rejected";
  decidedAt?: string;
}

export interface AuditEntry { at: string; action: string; target?: string; by?: string }

export const EMPTY: Overrides = { hidden: [], featured: [], blockedRepos: [], blockedOwners: [], descriptions: {}, notes: {}, categories: {}, sponsors: [], allowedFiles: [] };

/** Reads never throw: a storage outage degrades to empty admin data instead of a 500. */
const read = async <T>(key: string): Promise<T | null> => {
  try {
    return await store.get<T>(key);
  } catch (e) {
    console.error(`admin store read failed (${key})`, e instanceof Error ? e.message : e);
    return null;
  }
};

export const getOverrides = async (): Promise<Overrides> => ({ ...EMPTY, ...((await read<Overrides>("overrides")) ?? {}) });
export const saveOverrides = (o: Overrides) => store.set("overrides", o);
export const getExtras = async (): Promise<App[]> => (await read<App[]>("extras")) ?? [];
export const saveExtras = (a: App[]) => store.set("extras", a);
export const getSubmissions = async (): Promise<Submission[]> => (await read<Submission[]>("submissions")) ?? [];
export const saveSubmissions = (s: Submission[]) => store.set("submissions", s.slice(-500));
export const getAudit = async (): Promise<AuditEntry[]> => (await read<AuditEntry[]>("audit")) ?? [];
export async function audit(action: string, target?: string, by?: string) {
  try {
    const list = await getAudit();
    list.unshift({ at: new Date().toISOString(), action, target, by: by ?? (await currentAdmin()) ?? undefined });
    await store.set("audit", list.slice(0, 100));
  } catch { /* the audit log must never break the action it records */ }
}
