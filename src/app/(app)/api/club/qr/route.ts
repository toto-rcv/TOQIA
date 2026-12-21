import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import qrcode from "qrcode-generator";

import { clubCards, db } from "@/db";
import { codigoCorto, tokenDeQr, VENTANA_QR_MS, ventanaActual } from "@/lib/club/cripto";
import { programaActivo, recompensasPendientes } from "@/lib/club/servicio";
import { renovarSesion, socioActual } from "@/lib/club/sesion";

/**
 * El QR del cliente, que cambia cada 30 segundos.
 *
 * La tarjeta lo pide cada pocos segundos mientras está abierto: así el QR se
 * renueva solo y, de paso, el cliente ve aparecer el sello en cuanto la caja
 * lo pone. Solo responde al dueño de la tarjeta.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const cardId = Number(new URL(request.url).searchParams.get("c"));
  if (!Number.isInteger(cardId) || cardId <= 0) {
    return NextResponse.json({ error: "tarjeta" }, { status: 400 });
  }

  const socio = await socioActual();
  if (!socio) return NextResponse.json({ error: "sesion" }, { status: 401 });

  const [tarjeta] = await db
    .select()
    .from(clubCards)
    .where(and(eq(clubCards.id, cardId), eq(clubCards.memberId, socio.id)))
    .limit(1);
  if (!tarjeta) return NextResponse.json({ error: "tarjeta" }, { status: 404 });

  const programa = await programaActivo(tarjeta.locationId);
  if (!programa) return NextResponse.json({ error: "apagado" }, { status: 409 });

  await renovarSesion();

  const ahora = Date.now();
  const token = tokenDeQr(cardId, ahora);
  const qr = qrcode(0, "M");
  qr.addData(token);
  qr.make();
  const tamano = qr.getModuleCount();
  let modulos = "";
  for (let fila = 0; fila < tamano; fila++) {
    for (let col = 0; col < tamano; col++) {
      if (qr.isDark(fila, col)) modulos += `M${col} ${fila}h1v1h-1z`;
    }
  }

  const recompensas = await recompensasPendientes(cardId);

  return NextResponse.json(
    {
      token,
      corto: codigoCorto(cardId, ventanaActual(ahora)),
      modulos,
      tamano,
      venceEn: VENTANA_QR_MS - (ahora % VENTANA_QR_MS),
      stamps: tarjeta.stamps,
      // Cuántas recompensas tiene sin usar: si sube, la tarjeta avisa.
      recompensas: recompensas.length,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
