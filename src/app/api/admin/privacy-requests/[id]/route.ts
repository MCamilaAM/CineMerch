import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PaymentError, requireAdmin } from "@/lib/payment-http";
import { parsePrivacyUpdate } from "@/lib/privacy-request-validation";
import { privacyHistory, privacyFailure, privacyHeaders } from "@/lib/privacy-request-service";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    requireAdmin(request);
    const { id } = await params;
    const body: unknown = await request.json();
    const result = await prisma.$transaction(async (db) => {
      const current = await db.privacyRequest.findUnique({ where: { id } });
      if (!current) throw new PaymentError(404, "Solicitud no encontrada.");
      if (current.status === "RESPONDIDA") throw new PaymentError(409, "La solicitud ya fue respondida. Su registro se conserva para consulta.");
      const update = parsePrivacyUpdate(body, current.receivedAt);
      const changed = await db.privacyRequest.updateMany({
        where: { id, updatedAt: update.version },
        data: { ...update.data, updatedAt: new Date(Math.max(Date.now(), current.updatedAt.getTime() + 1)) },
      });
      if (!changed.count) throw new PaymentError(409, "La solicitud cambió. Actualiza el listado antes de continuar.");
      await db.privacyRequestEvent.create({ data: {
        requestId: id, status: update.data.status, identityVerified: update.data.identityVerified, dueDate: update.data.dueDate, note: update.note,
      } });
      return db.privacyRequest.findUniqueOrThrow({ where: { id }, include: { events: privacyHistory } });
    });
    return NextResponse.json({ success: true, request: result }, { headers: privacyHeaders });
  } catch (error) { return privacyFailure(error); }
}
