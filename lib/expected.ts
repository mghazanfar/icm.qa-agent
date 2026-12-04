import { promises as fs } from "fs";
import path from "path";

// Expected figures typed on the dashboard (Expected values page). Stored as data/expected.json on the results branch; the runner reads it at the
// start of every run (consistency check): a page whose leverage, instrument count or minimum deposit differs from the matching rule is flagged.
export type ExpectedRule = { entity: string; product: string; leverage: string; instruments: string; min_deposit: string };
export type ExpectedFile = { rules: ExpectedRule[]; updatedAt?: string; updatedBy?: string };

export const ENTITIES = ["FSA", "CYSEC", "ASIC", "CMA", "SCB", "*"] as const;
export const MAX_RULES = 200;

const REPO = () => process.env.GITHUB_REPO || "ICMarkets/icm.qa-agent";
const BRANCH = () => process.env.RESULTS_BRANCH || "main";
const token = () => process.env.GITHUB_TOKEN;
const localFile = () => path.join(process.env.DATA_DIR || path.join(process.cwd(), "..", "data"), "expected.json");
const gh = () => ({ Authorization: `Bearer ${token()}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" });

const text = (v: unknown, max = 60) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Keeps only well-formed rules; unknown entities become "*" (any). */
export function cleanRules(input: unknown): ExpectedRule[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, MAX_RULES).filter((r) => r && typeof r === "object").map((r) => {
    const o = r as Record<string, unknown>;
    const entity = text(o.entity, 12).toUpperCase();
    return {
      entity: (ENTITIES as readonly string[]).includes(entity) ? entity : "*",
      product: text(o.product) || "*",
      leverage: text(o.leverage, 20),
      instruments: text(o.instruments, 20),
      min_deposit: text(o.min_deposit, 20),
    };
  });
}

export async function readExpected(): Promise<ExpectedFile> {
  try {
    if (token()) {
      const r = await fetch(`https://api.github.com/repos/${REPO()}/contents/data/expected.json?ref=${BRANCH()}`, {
        headers: { ...gh(), Accept: "application/vnd.github.raw+json" },
        cache: "no-store",
      });
      if (!r.ok) return { rules: [] };
      const j = await r.json();
      return { ...j, rules: cleanRules(j?.rules) };
    }
    const j = JSON.parse(await fs.readFile(localFile(), "utf-8"));
    return { ...j, rules: cleanRules(j?.rules) };
  } catch {
    return { rules: [] };
  }
}

export async function saveExpected(input: unknown): Promise<{ ok: true; file: ExpectedFile } | { ok: false; error: string }> {
  const file: ExpectedFile = { rules: cleanRules(input), updatedAt: new Date().toISOString(), updatedBy: "dashboard" };
  const body = JSON.stringify(file, null, 1) + "\n";
  if (!token()) {
    try {
      await fs.mkdir(path.dirname(localFile()), { recursive: true });
      await fs.writeFile(localFile(), body, "utf-8");
      return { ok: true, file };
    } catch (e) {
      return { ok: false, error: `Could not save locally: ${(e as Error).message}` };
    }
  }
  const url = `https://api.github.com/repos/${REPO()}/contents/data/expected.json`;
  const cur = await fetch(`${url}?ref=${BRANCH()}`, { headers: gh(), cache: "no-store" });
  const sha = cur.ok ? (await cur.json()).sha : undefined;
  if (!cur.ok && cur.status !== 404) return { ok: false, error: `GitHub refused (${cur.status}). Does the token have Contents access to ${REPO()}?` };
  const put = await fetch(url, {
    method: "PUT",
    headers: gh(),
    body: JSON.stringify({
      message: `expected values: ${file.rules.length} rule(s) (set from dashboard) [skip ci] [skip netlify]`,
      content: Buffer.from(body).toString("base64"),
      branch: BRANCH(),
      ...(sha ? { sha } : {}),
    }),
  });
  if (!put.ok) {
    const t = await put.text();
    const hint = put.status === 404 ? ` The "${BRANCH()}" branch may not exist yet: run the workflow once.` : put.status === 403 || put.status === 401 ? " The token needs Contents: Read and write." : "";
    return { ok: false, error: `GitHub refused to save the values (${put.status}).${hint} ${t.slice(0, 120)}` };
  }
  return { ok: true, file };
}
