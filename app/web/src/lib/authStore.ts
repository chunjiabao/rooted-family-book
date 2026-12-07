/* Minimal module-level token store so api.ts can attach auth headers without a React import cycle. */
let accessToken: string | null = null;
let demo: string | null = null;

export function setAccessToken(t: string | null) { accessToken = t; }
export function getAccessToken() { return accessToken; }
export function setDemoUser(u: string | null) { demo = u; }
export function demoUser() { return demo; }
