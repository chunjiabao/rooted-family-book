/* Toast + modal context, and the two-step confirm helper. Port of app.js modal/toast code. */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { ReactNode as RN } from 'react';

interface ModalSpec { body: RN; label?: string }
interface UiCtx {
  toast: (msg: string, ms?: number) => void;
  toastMsg: string | null;
  openModal: (body: RN, label?: string) => void;
  closeModal: () => void;
  modal: ModalSpec | null;
}
const Ctx = createContext<UiCtx>(null as unknown as UiCtx);
export const useUi = () => useContext(Ctx);

export function UiProvider({ children }: { children: ReactNode }) {
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalSpec | null>(null);
  const tRef = useRef<number>(0);
  const toast = useCallback((msg: string, ms = 3200) => {
    setToastMsg(msg);
    window.clearTimeout(tRef.current);
    tRef.current = window.setTimeout(() => setToastMsg(null), ms);
  }, []);
  const openModal = useCallback((body: RN, label?: string) => setModal({ body, label }), []);
  const closeModal = useCallback(() => setModal(null), []);
  return <Ctx.Provider value={{ toast, toastMsg, openModal, closeModal, modal }}>{children}</Ctx.Provider>;
}

/* two-step confirm without browser dialogs — operates directly on the DOM button */
export function confirm2(btn: HTMLButtonElement | HTMLElement, label: string, fn: () => void) {
  const el = btn as HTMLButtonElement & { dataset: { armed?: string } };
  if (el.dataset.armed) { fn(); return; }
  el.dataset.armed = '1';
  const old = el.textContent;
  el.textContent = label;
  el.classList.add('red');
  setTimeout(() => {
    if (el.isConnected) { delete el.dataset.armed; el.textContent = old; el.classList.remove('red'); }
  }, 3500);
}
