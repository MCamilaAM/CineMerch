import { failure } from "./payment-http";

export const privacyHistory = { orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }], take: 30 };
export const privacyHeaders = { "Cache-Control": "private, no-store" };

export function privacyFailure(error: unknown) {
  const response = failure(error);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
