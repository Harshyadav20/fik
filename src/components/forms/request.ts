export type ApiResult = {
  ok: boolean;
  status: number;
  data: { message?: string; error?: string; fields?: Record<string, string>; link?: string; redirectTo?: string; url?: string };
};

/** Calls an endpoint and always resolves, so callers only handle one shape of failure. */
export async function request(url: string, method: string, body?: FormData | object): Promise<ApiResult> {
  try {
    const isForm = body instanceof FormData;
    const res = await fetch(url, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({ error: "The server sent an unexpected reply. Please try again." }));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "We could not reach the server. Check your connection and try again." } };
  }
}
