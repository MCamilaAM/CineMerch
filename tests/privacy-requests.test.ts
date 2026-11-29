import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { NextRequest } from "next/server";
import { GET as list, POST as create } from "../src/app/api/admin/privacy-requests/route";
import { PATCH as update } from "../src/app/api/admin/privacy-requests/[id]/route";
import { prisma } from "../src/lib/prisma";
import { colombiaDate, defaultPrivacyEmail, privacyContactEmail, privacyMailto, privacyRequestMailto } from "../src/lib/privacy-requests";

const admin = process.env.ADMIN_ACCESS_TOKEN;
const receivedAt = "2026-01-10T15:00:00.000Z";
const valid = { kind: "CONSULTA", requesterName: "Persona de prueba", requesterEmail: "titular@example.test", summary: "Solicito conocer los datos asociados a mi registro de prueba.", receivedAt, dueDate: "2026-01-26" };
function request(method: string, body?: unknown, token = admin) {
  return new NextRequest("http://localhost/api/admin/privacy-requests", {
    method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });
async function newCase(extra = {}) {
  const response = await create(request("POST", { ...valid, ...extra }));
  assert.equal(response.status, 201, await response.clone().text());
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  return (await response.json()).request;
}
const edit = (record: { updatedAt: string }, extra = {}) => ({ version: record.updatedAt, status: "EN_REVISION", identityVerified: false,
  verificationNote: "", responseSummary: "", respondedAt: null, dueDate: valid.dueDate, note: "Solicitud en revisión por el administrador.", ...extra });

after(() => prisma.$disconnect());

test("Las solicitudes privadas exigen administrador en consulta, registro y seguimiento", async () => {
  const record = await newCase();
  for (const token of ["", "incorrecto", randomUUID()]) {
    const responses = [await list(request("GET", undefined, token)), await create(request("POST", valid, token)), await update(request("PATCH", edit(record), token), context(record.id))];
    for (const response of responses) {
      assert.equal(response.status, 401);
      assert.equal(response.headers.get("Cache-Control"), "private, no-store");
      assert.ok(!(await response.text()).includes(valid.requesterEmail));
    }
  }
  assert.equal((await prisma.privacyRequest.findUniqueOrThrow({ where: { id: record.id } })).status, "RECIBIDA");
  assert.equal(await prisma.privacyRequestEvent.count({ where: { requestId: record.id } }), 1);
});

test("Cada correo registrado recibe referencia e historial, sin dar por verificada la identidad", async () => {
  const first = await newCase({ identityVerified: true, status: "RESPONDIDA" });
  const second = await newCase({ kind: "SUPRESION", requesterEmail: "other@example.test" });
  assert.match(first.reference, /^PRV-\d{4}-[A-F0-9]{8}$/);
  assert.notEqual(first.reference, second.reference);
  assert.equal(first.identityVerified, false);
  assert.equal(first.status, "RECIBIDA");
  assert.equal(first.respondedAt, null);
  assert.equal(first.events.length, 1);
  const response = await list(request("GET"));
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.ok(payload.requests.some((entry: { id: string }) => entry.id === first.id));
  assert.equal(payload.contactEmail, privacyContactEmail());
});

test("Rechaza registros incompletos, fechas imposibles y correos con saltos de línea", async () => {
  const initial = await prisma.privacyRequest.count();
  for (const invalid of [
    { kind: "OTRO" }, { requesterName: " " }, { requesterEmail: "incorrecto" }, { requesterEmail: "x@example.test\nBcc:otro@example.test" },
    { summary: "corto" }, { summary: "x".repeat(4001) }, { receivedAt: "sin-fecha" }, { receivedAt: "2026-02-30T15:00:00.000Z" },
    { receivedAt: new Date(Date.now() + 3600000).toISOString() }, { dueDate: "2026-02-30" }, { dueDate: "2026-01-09" },
  ]) assert.equal((await create(request("POST", { ...valid, ...invalid }))).status, 400);
  assert.equal(await prisma.privacyRequest.count(), initial);
});

test("No marca respondida sin identidad verificada, evidencia y fecha de respuesta", async () => {
  const record = await newCase();
  for (const invalid of [
    { status: "RESPONDIDA" },
    { identityVerified: true },
    { status: "RESPONDIDA", identityVerified: true, verificationNote: "Confirmación desde el correo del pedido." },
    { status: "RESPONDIDA", identityVerified: true, verificationNote: "Confirmación desde el correo del pedido.", responseSummary: "Respuesta enviada al titular por el canal registrado.", respondedAt: "2026-01-09T15:00:00.000Z" },
    { status: "RESPONDIDA", identityVerified: true, verificationNote: "Confirmación desde el correo del pedido.", responseSummary: "Respuesta enviada al titular por el canal registrado.", respondedAt: new Date(Date.now() + 3600000).toISOString() },
    { status: "ESTADO_INVENTADO" }, { note: "" }, { version: "incorrecta" },
  ]) assert.equal((await update(request("PATCH", edit(record, invalid)), context(record.id))).status, 400);
  assert.equal(await prisma.privacyRequestEvent.count({ where: { requestId: record.id } }), 1);
});

test("Conserva la trazabilidad, rechaza versiones viejas y cierra el registro tras responder", async () => {
  const record = await newCase();
  const response = await update(request("PATCH", edit(record, { status: "PENDIENTE_IDENTIDAD" })), context(record.id));
  assert.equal(response.status, 200);
  const pending = (await response.json()).request;
  assert.equal(pending.events.length, 2);
  assert.equal((await update(request("PATCH", edit(record)), context(record.id))).status, 409);
  const reviewed = await update(request("PATCH", edit(pending, { identityVerified: true, verificationNote: "Confirmación recibida desde el correo previamente registrado.", dueDate: "2026-01-29", note: "Prórroga informada al titular por correo antes del vencimiento." })), context(record.id));
  assert.equal(reviewed.status, 200);
  const current = (await reviewed.json()).request;
  const answered = await update(request("PATCH", edit(current, { status: "RESPONDIDA", identityVerified: true, verificationNote: current.verificationNote,
    responseSummary: "Se remitió por correo el detalle de los datos del registro de prueba.", respondedAt: "2026-01-20T15:00:00.000Z", note: "Respuesta remitida por correo tras verificar la identidad." })), context(record.id));
  assert.equal(answered.status, 200, await answered.clone().text());
  const saved = (await answered.json()).request;
  assert.equal(saved.events.length, 4);
  assert.equal(saved.respondedAt, "2026-01-20T15:00:00.000Z");
  assert.equal((await update(request("PATCH", edit(saved)), context(record.id))).status, 409);
  assert.equal((await update(request("PATCH", edit(record)), context("no-existe"))).status, 404);
});

test("El correo de contacto tiene fallback y las plantillas escapan el asunto y el destinatario", () => {
  const original = process.env.CINEMERCH_PRIVACY_EMAIL;
  try {
    delete process.env.CINEMERCH_PRIVACY_EMAIL;
    assert.equal(privacyContactEmail(), "cinemerchsolicitudes@gmail.com");
    process.env.CINEMERCH_PRIVACY_EMAIL = "";
    assert.equal(privacyContactEmail(), defaultPrivacyEmail);
    process.env.CINEMERCH_PRIVACY_EMAIL = "bad\nBcc:x@example.test";
    assert.equal(privacyContactEmail(), defaultPrivacyEmail);
    process.env.CINEMERCH_PRIVACY_EMAIL = "project@example.test";
    assert.equal(privacyContactEmail(), "project@example.test");
    const link = new URL(privacyRequestMailto(defaultPrivacyEmail, "SUPRESION"));
    assert.equal(decodeURIComponent(link.pathname), defaultPrivacyEmail);
    assert.ok(link.searchParams.get("subject")?.includes("Supresión"));
    assert.ok(link.searchParams.get("body")?.includes("Correo asociado al registro"));
    assert.ok(privacyMailto("x?subject=evil@example.test", "normal", "cuerpo").startsWith("mailto:x%3Fsubject%3Devil@example.test?subject=normal"));
  } finally {
    if (original === undefined) delete process.env.CINEMERCH_PRIVACY_EMAIL;
    else process.env.CINEMERCH_PRIVACY_EMAIL = original;
  }
});

test("Las fechas de vencimiento se comparan con el día de Colombia", () => {
  assert.equal(colombiaDate("2026-11-29T03:00:00.000Z"), "2026-11-28");
});
