/* Draft loading helper shared by views. */
import { api } from './api';
import { APP } from './store';
import type { Draft } from '../types';

export async function loadDrafts(bid: string): Promise<Draft[]> {
  try { APP.drafts[bid] = await api('/api/drafts?book=' + encodeURIComponent(bid)); }
  catch { APP.drafts[bid] = APP.drafts[bid] || []; }
  return APP.drafts[bid];
}
