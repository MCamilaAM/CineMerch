export const defaultPrivacyEmail = "cinemerchsolicitudes@gmail.com";

export const privacyRequestKinds = {
  CONSULTA: "Consulta o prueba de autorización",
  RECTIFICACION: "Rectificación o actualización",
  SUPRESION: "Supresión de datos",
  REVOCACION: "Revocación de autorización",
} as const;

export const privacyRequestStatuses = {
  RECIBIDA: "Recibida",
  PENDIENTE_IDENTIDAD: "Pendiente de verificar identidad",
  EN_REVISION: "En revisión",
  RESPONDIDA: "Respondida por correo",
} as const;

export type PrivacyRequestKind = keyof typeof privacyRequestKinds;
export type PrivacyRequestStatus = keyof typeof privacyRequestStatuses;

export interface PrivacyCase {
  id: string;
  reference: string;
  kind: PrivacyRequestKind;
  requesterName: string;
  requesterEmail: string;
  summary: string;
  receivedAt: string;
  dueDate: string;
  status: PrivacyRequestStatus;
  identityVerified: boolean;
  verificationNote: string | null;
  responseSummary: string | null;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  events: { id: string; status: PrivacyRequestStatus; identityVerified: boolean; dueDate: string; note: string; createdAt: string }[];
}

export function privacyContactEmail() {
  const configured = process.env.CINEMERCH_PRIVACY_EMAIL?.trim();
  return configured && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configured) ? configured : defaultPrivacyEmail;
}

export function privacyMailto(email: string, subject: string, body: string) {
  return `mailto:${encodeURIComponent(email).replace(/%40/g, "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function privacyRequestMailto(email: string, kind: PrivacyRequestKind) {
  return privacyMailto(email, `[Privacidad CineMerch] ${privacyRequestKinds[kind]}`,
    `Tipo de solicitud: ${privacyRequestKinds[kind]}\nNombre del titular:\nCorreo asociado al registro:\nReferencia del pedido o registro (si aplica):\nDetalle de la solicitud:\n\nNo incluyas contraseñas, CVV ni números completos de tarjeta.`);
}

export function colombiaDate(value: Date | string = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}
