/**
 * Self-service e-ticket resend.
 *
 * The browser never calls Ticketmundo's toolkit endpoint directly. It goes
 * through `/api/verificar-compra`, which is where the reCAPTCHA token gets
 * verified and the rate limit applied — a captcha checked in the browser
 * proves nothing.
 *
 * Worth being clear about what this buys: the toolkit endpoint is already
 * public with `Access-Control-Allow-Origin: *`, so anyone can call it straight
 * from a terminal. The captcha only stops abuse funnelled through this form.
 * Real protection would have to live in that API.
 */

export type EstadoVerificacion =
  /** Orders found and the e-ticket was just sent. */
  | "enviado"
  /** Orders found, but the e-ticket had already gone out earlier. */
  | "ya-enviado"
  /** No paid, approved orders for that email on this event. */
  | "sin-ordenes"
  | "email-invalido"
  | "captcha"
  | "limite"
  | "error";

export interface ResultadoVerificacion {
  estado: EstadoVerificacion;
  /** Message from the upstream API, when it sent one worth showing. */
  mensaje?: string;
  /** When the e-ticket was originally sent, on the "ya-enviado" path. */
  fecha?: string;
}

/** Deliberately loose — the upstream API is the authority on validity. */
export const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, opts: { action: string }) => Promise<string>;
    };
  }
}

/**
 * Injects the reCAPTCHA script the first time it is needed.
 *
 * Loaded on demand rather than on every page view: the form lives well below
 * the fold, and most visitors never open it, so there is no reason to hand
 * Google a request for all of them.
 */
export function cargarRecaptcha(siteKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("sin window"));
    if (window.grecaptcha) return resolve();

    const existente = document.querySelector<HTMLScriptElement>("script[data-recaptcha]");
    if (existente) {
      existente.addEventListener("load", () => resolve(), { once: true });
      existente.addEventListener("error", () => reject(new Error("no cargo")), { once: true });
      return;
    }

    const s = document.createElement("script");
    s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    s.async = true;
    s.defer = true;
    s.dataset.recaptcha = "1";
    s.addEventListener("load", () => resolve(), { once: true });
    s.addEventListener("error", () => reject(new Error("no cargo")), { once: true });
    document.head.appendChild(s);
  });
}

/** Runs reCAPTCHA v3 and returns its token, or null if it could not run. */
export async function tokenRecaptcha(siteKey: string): Promise<string | null> {
  try {
    await cargarRecaptcha(siteKey);
    const g = window.grecaptcha;
    if (!g) return null;
    await new Promise<void>((r) => g.ready(() => r()));
    return await g.execute(siteKey, { action: "verificar_compra" });
  } catch {
    return null;
  }
}
