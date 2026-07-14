import { Redis } from "@upstash/redis";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const TASKS_BASE = "https://tasks.googleapis.com/tasks/v1";
const REFRESH_TOKEN_KEY = "google_refresh_token";

// Reads KV_REST_API_URL / KV_REST_API_TOKEN (Vercel's Upstash integration names
// them with a KV_ prefix) — fall back to Upstash's own names in case you connect
// the store directly instead of through Vercel's marketplace integration.
const redis = new Redis({
  url: process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export async function saveRefreshToken(refreshToken: string) {
  await redis.set(REFRESH_TOKEN_KEY, refreshToken);
}

async function getAccessToken(): Promise<string> {
  const refreshToken = await redis.get<string>(REFRESH_TOKEN_KEY);
  if (!refreshToken) {
    throw new Error(
      "No Google refresh token on file. Visit /api/auth/login once to connect your Google account."
    );
  }

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to refresh Google access token: ${body}`);
  }

  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

/** Calls the Google Tasks API with a fresh access token. Throws on non-2xx. */
export async function tasksApi<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const accessToken = await getAccessToken();
  const res = await fetch(`${TASKS_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => res.statusText);
    const err = new Error(body || res.statusText) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
