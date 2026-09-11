"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { VerificacionCompra } from "@/lib/types";
import { EMAIL_RX, tokenRecaptcha, type ResultadoVerificacion } from "@/lib/verificacion";

interface Props {
  config: VerificacionCompra;
}

type Fase = { tipo: "form" } | { tipo: "enviando" } | { tipo: "listo"; r: ResultadoVerificacion };

/**
 * "2026-09-10 22:43:50" becomes "10/09/2026 a las 22:43". Parsed by hand so the
 * output cannot drift with the locale.
 */
function fechaLegible(raw?: string): string | null {
  if (!raw) return null;
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (!m) return null;
  const [, a, mes, d, h, min] = m;
  return `${d}/${mes}/${a} a las ${h}:${min}`;
}

/** Copy per outcome, and whether support should be offered alongside it. */
function textoDe(
  r: ResultadoVerificacion,
  email: string
): { titulo: string; cuerpo: string; soporte: boolean } {
  switch (r.estado) {
    case "enviado":
      return {
        titulo: "Listo, ya salió",
        cuerpo: `Enviamos tus entradas a ${email}. Revisa tu bandeja de entrada y también la carpeta de spam o correo no deseado.`,
        soporte: true,
      };
    case "ya-enviado": {
      const f = fechaLegible(r.fecha);
      return {
        titulo: "Ya te las habíamos enviado",
        cuerpo: `Tus entradas fueron enviadas a ${email}${
          f ? ` el ${f}` : ""
        }. Revisa tu bandeja de entrada y la carpeta de spam o correo no deseado.`,
        soporte: true,
      };
    }
    case "sin-ordenes":
      return {
        titulo: "No encontramos compras con ese correo",
        cuerpo:
          "No hay compras aprobadas asociadas a ese correo para este evento. Verifica que sea el mismo correo con el que hiciste el pago.",
        soporte: true,
      };
    case "email-invalido":
      return {
        titulo: "Revisa el correo",
        cuerpo: "Ese correo no tiene un formato válido.",
        soporte: false,
      };
    case "captcha":
      return {
        titulo: "No pudimos validar la solicitud",
        cuerpo: "Recarga la página e intenta de nuevo.",
        soporte: false,
      };
    case "limite":
      return {
        titulo: "Demasiados intentos",
        cuerpo: "Espera unos minutos antes de volver a intentar.",
        soporte: false,
      };
    default:
      return {
        titulo: "No pudimos completar la verificación",
        cuerpo: "Ocurrió un problema al consultar tu compra. Intenta de nuevo en unos minutos.",
        soporte: true,
      };
  }
}

export function VerificacionSection({ config }: Props) {
  const [abierta, setAbierta] = useState(false);
  const [contenedor, setContenedor] = useState<Element | null>(null);
  const [email, setEmail] = useState("");
  const [fase, setFase] = useState<Fase>({ tipo: "form" });

  useEffect(() => {
    setContenedor(document.querySelector(".mt-page") ?? document.body);
  }, []);

  useEffect(() => {
    if (!abierta) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierta(false);
    };
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previo;
      window.removeEventListener("keydown", onKey);
    };
  }, [abierta]);

  function abrir() {
    setEmail("");
    setFase({ tipo: "form" });
    setAbierta(true);
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const correo = email.trim();
    if (!EMAIL_RX.test(correo)) {
      setFase({ tipo: "listo", r: { estado: "email-invalido" } });
      return;
    }

    setFase({ tipo: "enviando" });

    // With no site key the token is skipped; the route logs that the captcha is
    // going unverified rather than pretending otherwise.
    const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
    const token = siteKey ? await tokenRecaptcha(siteKey) : null;

    try {
      const res = await fetch("/api/verificar-compra", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: correo, eventoId: config.eventoId, token }),
      });
      const r = (await res.json()) as ResultadoVerificacion;
      setFase({ tipo: "listo", r });
    } catch {
      setFase({ tipo: "listo", r: { estado: "error" } });
    }
  }

  const soporte = config.emailSoporte.trim();
  const enviando = fase.tipo === "enviando";

  return (
    <>
      <section className="mt-sec mt-verif">
        <h3 className="mt-verif-title">{config.titulo}</h3>
        <div className="mt-prism-bar" />
        {config.texto && <p className="mt-verif-text">{config.texto}</p>}
        <button type="button" className="mt-buy mt-buy-big" onClick={abrir}>
          {config.labelBoton || "Verifica tu compra"}
        </button>
      </section>

      {abierta &&
        contenedor &&
        createPortal(
          <div
            className="mt-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mt-verif-titulo"
          >
            <div className="mt-modal-fondo" onClick={() => setAbierta(false)} />

            <div className="mt-modal-box">
              <button
                type="button"
                className="mt-modal-cerrar"
                onClick={() => setAbierta(false)}
                aria-label="Cerrar"
              >
                ×
              </button>

              {fase.tipo === "listo" ? (
                <ResultadoVista
                  r={fase.r}
                  email={email.trim()}
                  soporte={soporte}
                  onReintentar={() => setFase({ tipo: "form" })}
                />
              ) : (
                <>
                  <h3 className="mt-modal-title" id="mt-verif-titulo">
                    Verifica tu compra
                  </h3>
                  <div className="mt-prism-bar" />
                  <p className="mt-verif-msg">
                    Escribe el correo con el que hiciste el pago y te reenviamos las entradas.
                  </p>

                  <form className="mt-verif-form" onSubmit={enviar} noValidate>
                    <label className="mt-verif-label" htmlFor="mt-verif-email">
                      Correo electrónico
                    </label>
                    <input
                      id="mt-verif-email"
                      className="mt-verif-input"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="tucorreo@ejemplo.com"
                      value={email}
                      onChange={(ev) => setEmail(ev.target.value)}
                      disabled={enviando}
                      required
                    />
                    <button
                      type="submit"
                      className={
                        enviando ? "mt-buy mt-buy-big mt-buy-esperando" : "mt-buy mt-buy-big"
                      }
                      disabled={enviando}
                      aria-busy={enviando || undefined}
                    >
                      {enviando ? "Verificando…" : "Verificar"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>,
          contenedor
        )}
    </>
  );
}

function ResultadoVista({
  r,
  email,
  soporte,
  onReintentar,
}: {
  r: ResultadoVerificacion;
  email: string;
  soporte: string;
  onReintentar: () => void;
}) {
  const t = textoDe(r, email);
  return (
    <>
      <h3 className="mt-modal-title" id="mt-verif-titulo">
        {t.titulo}
      </h3>
      <div className="mt-prism-bar" />
      <p className="mt-verif-msg">{t.cuerpo}</p>

      {t.soporte && soporte && (
        <p className="mt-verif-soporte">
          Si necesitas ayuda, escríbenos a <a href={`mailto:${soporte}`}>{soporte}</a>
        </p>
      )}

      <button type="button" className="mt-buy mt-buy-big" onClick={onReintentar}>
        Probar con otro correo
      </button>
    </>
  );
}
