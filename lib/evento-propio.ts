import { NextResponse } from "next/server";
import { eventFolder } from "@/lib/s3-client";

/**
 * The one event this deployment serves. Same expression as the landing page and
 * the admin dashboard, so the admin API can only ever touch that event's folder.
 */
export function eventoPropio(): string {
  return process.env.DEFAULT_EVENTO_ID || "MORAT";
}

/** Folder prefix (with trailing slash) this deployment may write and delete in. */
export function prefijoEventoPropio(): string {
  return `${eventFolder(eventoPropio())}/`;
}

/** 403 unless `id` is this deployment's event. */
export function rechazarOtroEvento(id: string): NextResponse | null {
  if (id === eventoPropio()) return null;
  return NextResponse.json(
    { error: "Evento no permitido" },
    { status: 403, headers: { "Cache-Control": "no-store" } }
  );
}
