import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Tiny JSON key-value store for admin data (overrides, extra apps, submissions, audit log).
 *  - Cloudflare D1 binding ADMIN_DB present -> table getfoss_kv in that database
 *  - SUPABASE_URL and SUPABASE_SECRET_KEY set -> Supabase table getfoss_kv (see deploy/cloudflare/schema.sql)
 *  - otherwise      -> .data/admin.json on local disk (dev, or a VPS)
 */
export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  /** Several keys in one go: a free Worker may only make 50 requests while answering one. */
  getMany<T>(keys: string[]): Promise<Map<string, T>>;
  kind: "d1" | "supabase" | "file";
}

const FILE = join(process.cwd(), ".data", "admin.json");

const fileStore: Store = {
  kind: "file",
  async get<T>(key: string) {
    try {
      return (JSON.parse(readFileSync(FILE, "utf8"))[key] ?? null) as T | null;
    } catch {
      return null;
    }
  },
  async getMany<T>(keys: string[]) {
    try {
      const all = JSON.parse(readFileSync(FILE, "utf8"));
      return new Map<string, T>(keys.filter((k) => all[k] != null).map((k) => [k, all[k] as T]));
    } catch {
      return new Map<string, T>();
    }
  },
  async set(key, value) {
    let all: Record<string, unknown> = {};
    try {
      all = JSON.parse(readFileSync(FILE, "utf8"));
    } catch { /* first write */ }
    all[key] = value;
    mkdirSync(dirname(FILE), { recursive: true });
    writeFileSync(FILE, JSON.stringify(all, null, 1));
  },
};

function supabaseStore(url: string, key: string): Store {
  const base = `${url.replace(/\/$/, "")}/rest/v1/getfoss_kv`;
  // New-format sb_secret_ keys are opaque, not JWTs: they go in the apikey header alone,
  // a Bearer copy can be rejected as an invalid JWT. Legacy service_role JWTs go in both.
  const headers: Record<string, string> = key.startsWith("sb_")
    ? { apikey: key, "Content-Type": "application/json" }
    : { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  // No cache option on purpose: "no-store" would turn the static pages that read admin data into dynamic ones.
  const call = async (query: string, init?: RequestInit) => {
    const res = await fetch(base + query, { ...init, headers: { ...headers, ...init?.headers }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res;
  };
  return {
    kind: "supabase",
    // Reads never throw: a storage outage degrades to empty admin data instead of a 500.
    async get<T>(k: string) {
      try {
        const rows = (await (await call(`?select=value&pk=eq.${encodeURIComponent(k)}`)).json()) as { value: T }[];
        return rows[0]?.value ?? null;
      } catch (e) {
        console.error(`admin store read failed (${k})`, e instanceof Error ? e.message : e);
        return null;
      }
    },
    async getMany<T>(keys: string[]) {
      try {
        const list = encodeURIComponent(keys.map((k) => `"${k}"`).join(","));
        const rows = (await (await call(`?select=pk,value&pk=in.(${list})`)).json()) as { pk: string; value: T }[];
        return new Map(rows.map((r) => [r.pk, r.value]));
      } catch (e) {
        console.error("admin store read failed (getMany)", e instanceof Error ? e.message : e);
        return new Map<string, T>();
      }
    },
    async set(k, value) {
      await call("?on_conflict=pk", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ pk: k, value, updated_at: new Date().toISOString() }),
      });
    },
  };
}

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const fallback: Store = SUPABASE_URL && SUPABASE_SECRET_KEY ? supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY) : fileStore;

/** Minimal shape of a D1 database binding, so no workers-types dependency is needed. */
interface D1Like {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      first<T>(): Promise<T | null>;
      all<T>(): Promise<{ results: T[] }>;
      run(): Promise<unknown>;
    };
  };
}

let tableReady = false;
function d1Store(db: D1Like): Store {
  const ensureTable = async () => {
    if (tableReady) return;
    await db.prepare("CREATE TABLE IF NOT EXISTS getfoss_kv (pk TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)").bind().run();
    tableReady = true;
  };
  return {
    kind: "d1",
    async get<T>(k: string) {
      try {
        await ensureTable();
        const row = await db.prepare("SELECT value FROM getfoss_kv WHERE pk = ?").bind(k).first<{ value: string }>();
        return row ? (JSON.parse(row.value) as T) : null;
      } catch (e) {
        console.error(`admin store read failed (${k})`, e instanceof Error ? e.message : e);
        return null;
      }
    },
    async getMany<T>(keys: string[]) {
      try {
        await ensureTable();
        const marks = keys.map(() => "?").join(",");
        const { results } = await db.prepare(`SELECT pk, value FROM getfoss_kv WHERE pk IN (${marks})`).bind(...keys).all<{ pk: string; value: string }>();
        return new Map(results.map((r) => [r.pk, JSON.parse(r.value) as T]));
      } catch (e) {
        console.error("admin store read failed (getMany)", e instanceof Error ? e.message : e);
        return new Map<string, T>();
      }
    },
    async set(k, value) {
      await ensureTable();
      await db
        .prepare("INSERT INTO getfoss_kv (pk, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(pk) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
        .bind(k, JSON.stringify(value), new Date().toISOString())
        .run();
    },
  };
}

/** The D1 binding only exists inside a Worker request, so the backend is resolved per call. */
async function backend(): Promise<Store> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const db = (getCloudflareContext().env as Record<string, unknown>).ADMIN_DB as D1Like | undefined;
    if (db) return d1Store(db);
  } catch { /* not running on Cloudflare */ }
  return fallback;
}

export const store: Store = {
  kind: "d1",
  get: async (key) => (await backend()).get(key),
  set: async (key, value) => (await backend()).set(key, value),
  getMany: async (keys) => (await backend()).getMany(keys),
};
