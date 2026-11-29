import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/payment-http";
import { parsePrivacyRequest } from "@/lib/privacy-request-validation";
import { privacyContactEmail } from "@/lib/privacy-requests";
import { privacyFailure, privacyHistory, privacyHeaders } from "@/lib/privacy-request-service";

export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    requireAdmin(request);
    const requests = await prisma.privacyRequest.findMany({ orderBy: [{ receivedAt: "desc" }, { id: "desc" }], take: 100, include: { events: privacyHistory } });
    return NextResponse.json({ success: true, contactEmail: privacyContactEmail(), requests }, { headers: privacyHeaders });
  } catch (error) { return privacyFailure(error); }
}

export async function POST(request: NextRequest) {
  try {
    requireAdmin(request);
    const data = parsePrivacyRequest(await request.json());
    const reference = `PRV-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const record = await prisma.privacyRequest.create({ data: {
      ...data, reference,
      events: { create: { status: "RECIBIDA", identityVerified: false, dueDate: data.dueDate, note: "Solicitud recibida por correo y registrada por el administrador." } },
    }, include: { events: privacyHistory } });
    return NextResponse.json({ success: true, request: record }, { status: 201, headers: privacyHeaders });
  } catch (error) { return privacyFailure(error); }
}
