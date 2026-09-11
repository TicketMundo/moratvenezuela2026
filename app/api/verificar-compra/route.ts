import { NextResponse } from "next/server";
import { EMAIL_RX, type ResultadoVerificacion } from "@/lib/verificacion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TOOLKIT = "https://toolkit.ticketmundo.com/api/enviar-eticket-por-evento";
const SITEVERIFY = "https://www.google.com/recaptcha/api/siteverify";

/** reCAPTCHA v3 returns a 0–1 score; below this the request is treated as a bot. */
const UMBRAL_SCORE = 0.5;

const VENTANA_MS = 10 * 60 * 1000;
const MAX_POR_IP = 6;

/**
 * Best-effort throttle. Memory is per serverless instance, so this is a speed
 * bump rather than a guarantee — which is the honest ceiling here anyway,
 * given the upstream endpoint is open to the world.
 */
const golpes = new Map<string, number[]>();

function limitado(ip: string): boolean {
  const ahora = Date.now();
  const recientes = (golpes.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  recientes.push(ahora);
  golpes.set(ip, recientes);

  // Keep the map from growing without bound on a long-lived instance.
  if (golpes.size > 5000) {
    for (const [k, v] of golpes) {
      if (v.every((t) => ahora - t >= VENTANA_MS)) golpes.delete(k);
    }
  }
  return recientes.length > MAX_POR_IP;
}

function ipDe(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "desconocida";
}

/**
 * Verifies the token with Google.
 *
 * With no secret configured it returns true and logs loudly: the feature stays
 * usable while the keys are still pending, and since the upstream endpoint is
 * already public this is no weaker than the status quo. It must not silently
 * look protected, hence the warning.
 */
async function captchaValido(token: string | undefined, ip: string): Promise<boolean> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    console.warn(
      "[verificar-compra] RECAPTCHA_SECRET_KEY sin configurar — el captcha NO se esta verificando."
    );
    return true;
  }
  if (!token) return false;

  try {
    const res = await fetch(SITEVERIFY, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      cache: "no-store",
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean; score?: number };
    return data.success === true && (data.score ?? 0) >= UMBRAL_SCORE;
  } catch {
    // Google unreachable: do not punish a buyer for an outage on our side.
    console.warn("[verificar-compra] siteverify no respondio — se deja pasar.");
    return true;
  }
}

function responder(r: ResultadoVerificacion, status = 200) {
  return NextResponse.json(r, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return responder({ estado: "error" }, 400);
  }

  const { email, eventoId, token } = (body ?? {}) as {
    email?: unknown;
    eventoId?: unknown;
    token?: unknown;
  };

  const correo = typeof email === "string" ? email.trim() : "";
  if (!EMAIL_RX.test(correo)) return responder({ estado: "email-invalido" }, 422);

  const evento = Number(eventoId);
  if (!Number.isInteger(evento) || evento <= 0) return responder({ estado: "error" }, 400);

  const ip = ipDe(req);
  if (limitado(ip)) return responder({ estado: "limite" }, 429);

  if (!(await captchaValido(typeof token === "string" ? token : undefined, ip))) {
    return responder({ estado: "captcha" }, 403);
  }

  try {
    const res = await fetch(TOOLKIT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: correo, evento_id: evento, idioma: "es" }),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => null)) as {
      message?: string;
      enviado?: boolean;
      desde_auditoria?: boolean;
      fecha_envio?: string;
    } | null;

    // Contract observed live against evento 3243:
    //   200 + enviado:true + desde_auditoria:true -> had already been sent
    //   200 + enviado:true                        -> sent just now
    //   404 + enviado:false                       -> no paid, approved orders
    //   422 + { email: [...] }                    -> malformed address
    if (res.status === 404) return responder({ estado: "sin-ordenes", mensaje: data?.message });
    if (res.status === 422) return responder({ estado: "email-invalido" }, 422);

    if (res.ok && data?.enviado) {
      return responder(
        data.desde_auditoria
          ? { estado: "ya-enviado", mensaje: data.message, fecha: data.fecha_envio }
          : { estado: "enviado", mensaje: data.message }
      );
    }

    console.error("[verificar-compra] respuesta inesperada", res.status, data);
    return responder({ estado: "error", mensaje: data?.message }, 502);
  } catch (err) {
    console.error("[verificar-compra]", err);
    return responder({ estado: "error" }, 502);
  }
}
