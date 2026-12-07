const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") || "";

export function getCookie(name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

let csrfToken: string | null = null;

function syncCsrfFromResponse(res: Response): void {
  const nextToken = res.headers.get("X-CSRF-Token");
  if (nextToken) {
    csrfToken = nextToken;
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_BASE}${url}`;
}

export function getLatestContactLinks(
  profile?: {
    github_url?: string | null;
    linkedin_url?: string | null;
    location?: string | null;
    updated_at?: string;
  } | null,
  contact?: {
    github_url?: string | null;
    linkedin_url?: string | null;
    location?: string | null;
    updated_at?: string;
  } | null
): {
  githubUrl: string | null;
  linkedinUrl: string | null;
  location: string | null;
} {
  const profileTime = profile?.updated_at ? Date.parse(profile.updated_at) : 0;
  const contactTime = contact?.updated_at ? Date.parse(contact.updated_at) : 0;
  const preferProfile = profileTime >= contactTime;

  return {
    githubUrl: preferProfile
      ? profile?.github_url || contact?.github_url || null
      : contact?.github_url || profile?.github_url || null,
    linkedinUrl: preferProfile
      ? profile?.linkedin_url || contact?.linkedin_url || null
      : contact?.linkedin_url || profile?.linkedin_url || null,
    location: preferProfile
      ? profile?.location || contact?.location || null
      : contact?.location || profile?.location || null,
  };
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail)) {
      return data.detail
        .map((e: { loc?: string[]; msg?: string }) =>
          e.loc ? `${e.loc.slice(-1)[0]}: ${e.msg}` : e.msg
        )
        .join("; ");
    }
    if (typeof data?.message === "string") return data.message;
  } catch {
    // ignore non-json error response
  }
  return `Request failed with status ${res.status}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;

  if (!isFormData && !headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = csrfToken || getCookie("portfolio_csrf_token");
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    cache: options.cache ?? "no-store",
  });

  syncCsrfFromResponse(res);

  if (
    res.status === 401 &&
    retryOnAuth &&
    !path.includes("/auth/login") &&
    !path.includes("/auth/refresh")
  ) {
    const refreshRes = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (refreshRes.ok) {
      syncCsrfFromResponse(refreshRes);
      return apiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res), res.status);
  }

  if (path.includes("/auth/logout")) {
    csrfToken = null;
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}
