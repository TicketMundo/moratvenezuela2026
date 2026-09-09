"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { SuiteDestacada } from "@/lib/types";
import { isUrl, formatearPrecio } from "@/lib/morat-render";

interface Props {
  suite: SuiteDestacada;
}

/**
 * Headline hospitality card. Sits above the regular tickets and spans both
 * grid columns; its button opens the detail in a modal instead of leaving for
 * a purchase link.
 *
 * The modal is portaled into `.mt-page` for the same reason the queue overlay
 * is: every `.mt-sec` opens a stacking context with z-index 1, so a modal left
 * inside the tickets section would be painted over by every later section
 * whatever its z-index. Portaling there rather than to document.body also
 * keeps the font custom properties inheriting.
 */
export function SuiteCard({ suite }: Props) {
  const [abierta, setAbierta] = useState(false);
  const [contenedor, setContenedor] = useState<Element | null>(null);

  useEffect(() => {
    setContenedor(document.querySelector(".mt-page") ?? document.body);
  }, []);

  // Escape closes, and the page behind stops scrolling. Both only while open.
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

  const beneficios = suite.beneficios.filter((b) => b.trim().length > 0);

  return (
    <>
      {/* Centred like the regular ticket cards, with the action pinned to the
          bottom by `.mt-tgroup-action { margin-top: auto }`. */}
      <div className="mt-tgroup mt-suite">
        {suite.kicker && <p className="mt-suite-kicker">{suite.kicker}</p>}
        <h4 className="mt-suite-name">{suite.nombre}</h4>
        {suite.subtitulo && <p className="mt-suite-sub">{suite.subtitulo}</p>}
        {/* Price lives in the modal only — the card just invites the click. */}

        <div className="mt-tgroup-action">
          <button type="button" className="mt-buy" onClick={() => setAbierta(true)}>
            {suite.labelBoton || "Ver Información"}
          </button>
        </div>
      </div>

      {abierta &&
        contenedor &&
        createPortal(
          <div className="mt-modal" role="dialog" aria-modal="true" aria-labelledby="mt-suite-titulo">
            {/* Backdrop is its own node so a click on the panel does not close. */}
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

              {suite.kicker && (
                <p className="mt-eyebrow">
                  <span className="mt-dot" />
                  <span>{suite.kicker}</span>
                </p>
              )}

              <h3 className="mt-modal-title" id="mt-suite-titulo">
                {suite.nombre}
              </h3>
              <div className="mt-prism-bar" />

              {beneficios.length > 0 && (
                <ul className="mt-suite-list">
                  {beneficios.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}

              {suite.cierre && <p className="mt-suite-cierre">{suite.cierre}</p>}

              {suite.precio && (
                <p className="mt-suite-costo">
                  <span className="mt-suite-costo-label">Costo por suite</span>
                  <span className="mt-suite-costo-valor">{formatearPrecio(suite.precio)}</span>
                </p>
              )}

              {isUrl(suite.linkReserva) ? (
                <a
                  className="mt-buy mt-buy-big"
                  href={suite.linkReserva}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {suite.labelReserva || "Reservar Suite"}
                </a>
              ) : (
                // No form link yet — same look, inert, like the other CTAs.
                <span className="mt-buy mt-buy-big mt-buy-off">
                  {suite.labelReserva || "Reservar Suite"}
                </span>
              )}
            </div>
          </div>,
          contenedor
        )}
    </>
  );
}
