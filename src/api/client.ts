// Fetch wrapper for nutriPrep-api:
// - adds the bearer token to every request,
// - unwraps the { success, data, meta } envelope,
// - on 401 refreshes the access token once (shared between parallel requests) and retries,
// - when the refresh fails, clears the session and announces it with SESSION_EXPIRED_EVENT.

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:5000/api";
export const CLIENT_ID = (import.meta.env.VITE_OAUTH_CLIENT_ID as string | undefined) ?? "nutriprep-web";

export const SESSION_EXPIRED_EVENT = "nutriprep:session-expired";
const STORAGE_KEY = "nutriprep.tokens";

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Used when the API sends no message of its own.
const FALLBACK_MESSAGES: Record<number, string> = {
  0: "Can't reach NutriPrep. Check your connection and try again.",
  400: "Some of the information is not valid.",
  401: "Please sign in to continue.",
  403: "You don't have permission to do that.",
  404: "We couldn't find what you were looking for.",
  409: "That conflicts with something that already exists.",
  500: "Something went wrong on our side. Please try again.",
};

const fallbackMessage = (status: number) => FALLBACK_MESSAGES[status] ?? FALLBACK_MESSAGES[500];

export const tokenStore = {
  get(): Tokens | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Tokens) : null;
    } catch {
      return null;
    }
  },
  set(tokens: Tokens | null) {
    if (tokens) localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
    else localStorage.removeItem(STORAGE_KEY);
  },
};

const readError = async (res: Response): Promise<ApiError> => {
  let message: string | undefined;
  try {
    const body = await res.json();
    message = body.message ?? body.error_description;
  } catch {
    // Body was not JSON.
  }
  return new ApiError(res.status, message || fallbackMessage(res.status));
};

/** fetch that turns network failures into an ApiError with status 0. */
const safeFetch = async (input: string, init: RequestInit) => {
  try {
    return await fetch(input, init);
  } catch {
    throw new ApiError(0, fallbackMessage(0));
  }
};

const formPost = (path: string, params: Record<string, string>) =>
  safeFetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID, ...params }),
  });

const requestToken = async (params: Record<string, string>): Promise<Tokens> => {
  const res = await formPost("/oauth/token", params);
  if (!res.ok) throw await readError(res);
  const body = (await res.json()) as { access_token: string; refresh_token: string };
  const tokens = { accessToken: body.access_token, refreshToken: body.refresh_token };
  tokenStore.set(tokens);
  return tokens;
};

export const loginWithPassword = (email: string, password: string) =>
  requestToken({ grant_type: "password", username: email, password });

/** Revokes the refresh token on the API and forgets both tokens locally. */
export const logoutSession = async () => {
  const tokens = tokenStore.get();
  tokenStore.set(null);
  if (tokens) await formPost("/oauth/revoke", { token: tokens.refreshToken }).catch(() => undefined);
};

// Each refresh token works only once, so parallel 401s share a single refresh.
let refreshing: Promise<Tokens | null> | null = null;

const refreshTokens = (): Promise<Tokens | null> => {
  const current = tokenStore.get();
  if (!current) return Promise.resolve(null);
  refreshing ??= requestToken({ grant_type: "refresh_token", refresh_token: current.refreshToken })
    .catch(() => {
      tokenStore.set(null);
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
};

type QueryValue = string | number | boolean | string[] | undefined;

const buildUrl = (path: string, query?: Record<string, QueryValue>) => {
  const url = new URL(`${API_URL}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) continue;
    url.searchParams.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  return url.toString();
};

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  query?: object;
  signal?: AbortSignal;
}

const send = ({ method = "GET", body, query, signal }: RequestOptions, path: string, token?: string) =>
  safeFetch(buildUrl(path, query as Record<string, QueryValue>), {
    method,
    signal,
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

/** Returns the whole JSON body, for list endpoints that also send `meta`. */
export async function apiRaw<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const hadToken = tokenStore.get() !== null;
  let res = await send(options, path, tokenStore.get()?.accessToken);

  if (res.status === 401 && hadToken) {
    const tokens = await refreshTokens();
    // Public routes still work without a token, so retry signed out if the refresh failed.
    res = await send(options, path, tokens?.accessToken);
  }

  if (!res.ok) throw await readError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Returns only the `data` field of the response envelope. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const body = await apiRaw<{ data: T } | undefined>(path, options);
  return body?.data as T;
}
