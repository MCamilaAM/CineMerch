import { objectBody, PaymentError } from "./payment-http";
import { colombiaDate, privacyRequestKinds, privacyRequestStatuses } from "./privacy-requests";

function text(value: unknown, label: string, max: number, min = 1) {
  if (typeof value !== "string" || value.trim().length < min || value.length > max) throw new PaymentError(400, `${label}: verifica el contenido y su longitud.`);
  return value.trim();
}

function timestamp(value: unknown, label: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(value) || !Number.isFinite(new Date(value).getTime()) || new Date(value).toISOString() !== value) throw new PaymentError(400, `${label} inválida.`);
  return new Date(value);
}

export function deadline(value: unknown, receivedAt: Date) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !Number.isFinite(new Date(value + "T12:00:00Z").getTime()) || new Date(value + "T12:00:00Z").toISOString().slice(0, 10) !== value || value < colombiaDate(receivedAt)) {
    throw new PaymentError(400, "La fecha límite debe ser válida y no anterior a la recepción.");
  }
  return value;
}

export function parsePrivacyRequest(input: unknown) {
  const body = objectBody(input);
  if (typeof body.kind !== "string" || !Object.prototype.hasOwnProperty.call(privacyRequestKinds, body.kind)) throw new PaymentError(400, "Tipo de solicitud inválido.");
  const requesterEmail = text(body.requesterEmail, "Correo", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requesterEmail)) throw new PaymentError(400, "Correo inválido.");
  const receivedAt = timestamp(body.receivedAt, "Fecha de recepción");
  if (receivedAt.getTime() > Date.now() + 60_000) throw new PaymentError(400, "La recepción no puede estar en el futuro.");
  return {
    kind: body.kind,
    requesterName: text(body.requesterName, "Nombre", 120), requesterEmail,
    summary: text(body.summary, "Detalle", 4000, 10), receivedAt,
    dueDate: deadline(body.dueDate, receivedAt),
  };
}

export function parsePrivacyUpdate(input: unknown, receivedAt: Date) {
  const body = objectBody(input);
  if (typeof body.status !== "string" || !Object.prototype.hasOwnProperty.call(privacyRequestStatuses, body.status)) throw new PaymentError(400, "Estado inválido.");
  if (typeof body.identityVerified !== "boolean") throw new PaymentError(400, "Indica si verificaste la identidad.");
  const verificationNote = body.verificationNote === "" || body.verificationNote == null ? null : text(body.verificationNote, "Verificación", 1000, 8);
  if (body.identityVerified && !verificationNote) throw new PaymentError(400, "Describe cómo verificaste la identidad, sin copiar documentos ni credenciales.");
  const responseSummary = body.responseSummary === "" || body.responseSummary == null ? null : text(body.responseSummary, "Resumen de respuesta", 4000, 10);
  let respondedAt: Date | null = null;
  if (body.status === "RESPONDIDA") {
    if (!body.identityVerified || !responseSummary) throw new PaymentError(400, "Verifica la identidad y registra la respuesta antes de marcar la solicitud como respondida.");
    respondedAt = timestamp(body.respondedAt, "Fecha de respuesta");
    if (respondedAt < receivedAt || respondedAt.getTime() > Date.now() + 60_000) throw new PaymentError(400, "La fecha de respuesta no puede ser anterior a la recepción ni estar en el futuro.");
  }
  return {
    version: timestamp(body.version, "Versión"),
    note: text(body.note, "Observación de seguimiento", 2000, 8),
    data: { status: body.status, identityVerified: body.identityVerified, verificationNote, responseSummary, respondedAt, dueDate: deadline(body.dueDate, receivedAt) },
  };
}
