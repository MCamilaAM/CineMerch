"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  colombiaDate, defaultPrivacyEmail, privacyMailto, privacyRequestKinds, privacyRequestStatuses,
  type PrivacyCase, type PrivacyRequestStatus,
} from "@/lib/privacy-requests";

const input = "w-full min-w-0 rounded-xl border border-zinc-600 bg-zinc-900 p-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400";
const button = "min-h-11 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-cine-950 hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:opacity-50";
const dateTime = (value: string) => new Date(value).toLocaleString("es-CO", { timeZone: "America/Bogota" });
const localDateTime = (value = new Date()) => new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

class AdminRequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function api(url: string, token: string, options: RequestInit = {}) {
  const response = await fetch(url, { ...options, cache: "no-store", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
  const data = await response.json();
  if (!response.ok || !data.success) throw new AdminRequestError(data.error || "No se pudo consultar el registro de privacidad.", response.status);
  return data;
}

function CaseEditor({ record, token, onSaved, onAccessDenied }: { record: PrivacyCase; token: string; onSaved: (value: PrivacyCase) => void; onAccessDenied: () => void }) {
  const [status, setStatus] = useState<PrivacyRequestStatus>(record.status);
  const [verified, setVerified] = useState(record.identityVerified);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const readOnly = record.status === "RESPONDIDA";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = new FormData(event.currentTarget);
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await api(`/api/admin/privacy-requests/${record.id}`, token, { method: "PATCH", body: JSON.stringify({
        version: record.updatedAt, status, identityVerified: verified,
        verificationNote: form.get("verificationNote"), responseSummary: form.get("responseSummary"),
        dueDate: form.get("dueDate"), note: form.get("note"),
        respondedAt: status === "RESPONDIDA" ? new Date(String(form.get("respondedAt"))).toISOString() : null,
      }) });
      onSaved(response.request);
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) onAccessDenied();
      setError(error instanceof Error ? error.message : "Error de conexión al guardar el seguimiento.");
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally { lock.current = false; setBusy(false); }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-700 bg-zinc-950 p-4 sm:p-6" aria-label={`Detalle ${record.reference}`}>
      <h4 className="break-all font-serif text-xl font-bold text-amber-300">{record.reference}</h4>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-zinc-400">Titular</dt><dd className="break-words">{record.requesterName} · {record.requesterEmail}</dd></div>
        <div><dt className="text-zinc-400">Tipo</dt><dd>{privacyRequestKinds[record.kind]}</dd></div>
        <div><dt className="text-zinc-400">Recepción del correo</dt><dd>{dateTime(record.receivedAt)}</dd></div>
        <div><dt className="text-zinc-400">Estado actual</dt><dd>{privacyRequestStatuses[record.status]}</dd></div>
      </dl>
      <p className="whitespace-pre-wrap break-words rounded-xl bg-zinc-900 p-3 text-sm">{record.summary}</p>
      <a className="inline-flex min-h-11 items-center rounded-lg border border-amber-500 px-3 py-2 text-sm font-semibold text-amber-300 underline"
        href={privacyMailto(record.requesterEmail, `[Privacidad CineMerch] ${record.reference}`, `Referencia: ${record.reference}\n\nHola,\n\n[Escribe aquí la solicitud de verificación o la respuesta correspondiente.]\n\nEquipo CineMerch`)}>Redactar correo al solicitante</a>
      <p className="text-xs text-zinc-300">El enlace abre tu aplicación de correo. Envía la respuesta desde el buzón oficial. Guardar este registro no envía mensajes ni modifica o elimina pedidos.</p>
      {readOnly ? (
        <div className="space-y-2 text-sm">
          <p>Identidad verificada: {record.verificationNote}</p>
          <p>Respuesta enviada: {record.respondedAt && dateTime(record.respondedAt)}</p>
          <p className="whitespace-pre-wrap break-words">{record.responseSummary}</p>
        </div>
      ) : (
        <form onSubmit={save} className="space-y-3" aria-label={`Seguimiento ${record.reference}`}>
          <p ref={errorRef} role="alert" tabIndex={-1} hidden={!error} className="rounded-lg bg-rose-950 p-3 text-sm text-rose-200">{error}</p>
          <fieldset disabled={busy} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">Estado de atención
                <select className={input} value={status} onChange={(event) => setStatus(event.target.value as PrivacyRequestStatus)}>
                  {Object.entries(privacyRequestStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm">Fecha límite de respuesta
                <input className={input} name="dueDate" type="date" required defaultValue={record.dueDate} />
              </label>
            </div>
            <p className="text-xs text-zinc-300">Comprueba días hábiles, festivos y cualquier prórroga aplicable. Si cambias la fecha límite, explica el motivo en la observación.</p>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={verified} onChange={(event) => setVerified(event.target.checked)} />Verifiqué que es el titular o su representante autorizado
            </label>
            <label className="grid gap-1 text-sm">Cómo se verificó la identidad
              <textarea className={input} name="verificationNote" required={verified} minLength={8} maxLength={1000} rows={2} defaultValue={record.verificationNote ?? ""} />
            </label>
            <p className="text-xs text-zinc-300">Anota el procedimiento realizado, por ejemplo confirmación desde el correo del pedido. No copies documentos de identidad, tokens ni credenciales.</p>
            <label className="grid gap-1 text-sm">Resumen de la respuesta
              <textarea className={input} name="responseSummary" required={status === "RESPONDIDA"} minLength={10} maxLength={4000} rows={3} defaultValue={record.responseSummary ?? ""} />
            </label>
            {status === "RESPONDIDA" && <label className="grid gap-1 text-sm">Fecha y hora del correo de respuesta
              <input className={input} name="respondedAt" type="datetime-local" required defaultValue={localDateTime()} />
            </label>}
            <p className="text-xs text-zinc-300">Marca «Respondida por correo» solo después de verificar la identidad y enviar la respuesta. Esa versión del registro quedará cerrada para edición.</p>
            <label className="grid gap-1 text-sm">Observación de seguimiento
              <textarea className={input} name="note" required minLength={8} maxLength={2000} rows={2} />
            </label>
            <button className={button} type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar seguimiento"}</button>
          </fieldset>
        </form>
      )}
      <details className="rounded-xl border border-zinc-700 p-3">
        <summary className="min-h-8 cursor-pointer text-sm font-semibold">Historial de atención</summary>
        <ol className="mt-3 space-y-3 text-sm">
          {record.events.map((entry) => <li key={entry.id} className="space-y-1 border-t border-zinc-700 pt-2">
            <p>{dateTime(entry.createdAt)} · {privacyRequestStatuses[entry.status]}</p>
            <p className="text-xs text-zinc-300">Identidad {entry.identityVerified ? "verificada" : "pendiente"} · Fecha límite {entry.dueDate}</p>
            <p className="whitespace-pre-wrap break-words">{entry.note}</p>
          </li>)}
        </ol>
        <p className="mt-3 text-xs text-zinc-400">Se muestran los últimos 30 movimientos de esta solicitud.</p>
      </details>
    </section>
  );
}

export default function AdminPrivacyRequests({ token }: { token: string }) {
  const [records, setRecords] = useState<PrivacyCase[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [contact, setContact] = useState(defaultPrivacyEmail);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  const receive = useCallback((data: { requests: PrivacyCase[]; contactEmail: string }) => {
    setRecords(data.requests);
    setContact(data.contactEmail);
    setAuthorized(true);
  }, []);
  const fail = useCallback((error: unknown) => {
    setRecords([]);
    setAuthorized(false);
    setError(error instanceof Error ? error.message : "Error de conexión al consultar las solicitudes.");
  }, []);

  async function load() {
    try { receive(await api("/api/admin/privacy-requests", token)); }
    catch (error) { fail(error); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    const controller = new AbortController();
    void api("/api/admin/privacy-requests", token, { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) receive(data); })
      .catch((error: unknown) => { if (!controller.signal.aborted) fail(error); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, receive, fail]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await api("/api/admin/privacy-requests", token, { method: "POST", body: JSON.stringify({
        kind: form.get("kind"), requesterName: form.get("requesterName"), requesterEmail: form.get("requesterEmail"),
        summary: form.get("summary"), receivedAt: new Date(String(form.get("receivedAt"))).toISOString(), dueDate: form.get("dueDate"),
      }) });
      setRecords((current) => [data.request, ...current].slice(0, 100));
      setSelectedId(data.request.id);
      setMessage(`Solicitud registrada con referencia ${data.request.reference}.`);
      element.reset();
    } catch (error) {
      if (error instanceof AdminRequestError && error.status === 401) { setRecords([]); setAuthorized(false); }
      setError(error instanceof Error ? error.message : "Error de conexión al registrar la solicitud.");
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally { lock.current = false; setBusy(false); }
  }

  const selected = records.find((record) => record.id === selectedId);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-serif text-xl font-bold">Solicitudes de privacidad</h3>
        <button type="button" className={button} disabled={loading} onClick={() => { setLoading(true); setError(""); void load(); }}>Actualizar solicitudes</button>
      </div>
      <p className="break-words text-sm text-zinc-300">Canal oficial: <a className="underline" href={`mailto:${contact}`}>{contact}</a>. Registra aquí los correos recibidos; el buzón no se sincroniza automáticamente.</p>
      <p ref={errorRef} role="alert" tabIndex={-1} hidden={!error} className="rounded-lg bg-rose-950 p-3 text-sm text-rose-200">{error}</p>
      {loading && <p role="status">Consultando solicitudes…</p>}
      {message && <p role="status" className="rounded-lg border border-emerald-700 p-3 text-sm text-emerald-200">{message}</p>}
      {authorized && <>
        <details className="rounded-2xl border border-zinc-700 bg-zinc-900 p-4">
          <summary className="min-h-8 cursor-pointer font-semibold text-amber-300">Registrar solicitud recibida por correo</summary>
          <form onSubmit={create} aria-label="Registrar solicitud de privacidad" className="mt-4 space-y-3">
            <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">Nombre del titular<input className={input} name="requesterName" required maxLength={120} /></label>
              <label className="grid gap-1 text-sm">Correo del solicitante<input className={input} name="requesterEmail" type="email" required maxLength={254} /></label>
              <label className="grid gap-1 text-sm">Tipo de solicitud<select className={input} name="kind">{Object.entries(privacyRequestKinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label className="grid gap-1 text-sm">Fecha y hora de recepción<input className={input} name="receivedAt" type="datetime-local" required defaultValue={localDateTime()} /></label>
              <label className="grid gap-1 text-sm">Fecha límite de respuesta<input className={input} name="dueDate" type="date" required /></label>
              <p className="self-center text-xs text-zinc-300">Registra la recepción real del correo y calcula el plazo según el tipo de solicitud, los festivos y las prórrogas aplicables. Consultas: 10 días hábiles; reclamos: 15, con las reglas de la política.</p>
              <label className="grid gap-1 text-sm sm:col-span-2">Detalle de la solicitud<textarea className={input} name="summary" required minLength={10} maxLength={4000} rows={3} /></label>
              <p className="text-xs text-zinc-300 sm:col-span-2">Guarda solo los datos necesarios para atenderla. No pegues documentos completos, contraseñas, tokens ni información de tarjeta.</p>
              <button type="submit" disabled={busy} className={button}>{busy ? "Registrando…" : "Registrar solicitud"}</button>
            </fieldset>
          </form>
        </details>
        <div className="space-y-3" aria-label="Listado de solicitudes">
          <p className="text-sm text-zinc-300">Últimas {records.length} solicitudes registradas (máximo 100).</p>
          {!records.length && <p role="status">No hay solicitudes registradas.</p>}
          {records.map((record) => <button key={record.id} type="button" aria-pressed={record.id === selectedId} onClick={() => { setSelectedId(record.id); setMessage(""); }}
            className={`w-full space-y-1 rounded-xl border p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 ${record.id === selectedId ? "border-amber-400 bg-zinc-800" : "border-zinc-700 bg-zinc-900 hover:bg-zinc-800"}`}>
            <span className="block break-all font-mono font-bold text-amber-300">{record.reference}</span>
            <span className="block break-words text-sm">{record.requesterName} · {privacyRequestKinds[record.kind]}</span>
            <span className="block text-xs text-zinc-300">{privacyRequestStatuses[record.status]} · Fecha límite {record.dueDate}{record.status !== "RESPONDIDA" && record.dueDate < colombiaDate() ? " · Plazo vencido" : ""}</span>
          </button>)}
        </div>
        {selected && <CaseEditor key={`${selected.id}:${selected.updatedAt}`} record={selected} token={token} onAccessDenied={() => {
          setRecords([]); setAuthorized(false); setError("Vuelve a aplicar un token administrativo válido para consultar las solicitudes.");
        }} onSaved={(value) => {
          setRecords((current) => current.map((record) => record.id === value.id ? value : record));
          setMessage(`Seguimiento guardado: ${value.reference}.`);
        }} />}
      </>}
    </div>
  );
}
