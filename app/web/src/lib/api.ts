/* fetch wrapper like the original api() helper; attaches Authorization: Bearer
   <supabase access token> when signed in, or x-demo-user in demo mode. */
import { getAccessToken, demoUser } from './authStore';

export interface ApiOpts extends Omit<RequestInit, 'body'> { body?: unknown }
export async function api(url: string, opts: ApiOpts = {}): Promise<any> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...((opts.headers as Record<string, string>) || {}) };
  const token = getAccessToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  else if (demoUser()) headers['x-demo-user'] = demoUser()!;
  let body = opts.body;
  if (body !== undefined && typeof body !== 'string' && !(body instanceof Blob) && !(body instanceof FormData)) {
    body = JSON.stringify(body);
    headers['Content-Type'] = 'application/json';
  }
  if (body instanceof Blob || body instanceof FormData) delete headers['Content-Type'];
  const r = await fetch(url, { ...opts, body: body as BodyInit | undefined, headers });
  const ct = r.headers.get('content-type') || '';
  const data = ct.includes('json') ? await r.json() : await r.text();
  if (!r.ok) throw Object.assign(new Error((data && data.error) || r.statusText), { status: r.status, data });
  return data;
}

/* raw fetch with auth headers, for uploads (blobs) */
export async function authFetch(url: string, body: Blob | FormData): Promise<Response> {
  const headers: Record<string, string> = {};
  const token = getAccessToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  else if (demoUser()) headers['x-demo-user'] = demoUser()!;
  return fetch(url, { method: 'POST', body, headers });
}
