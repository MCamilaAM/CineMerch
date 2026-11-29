import type { Metadata } from "next";
import { privacyVersion } from "@/lib/store-policy";
import AnalyticsPreference from "@/components/AnalyticsPreference";
import { privacyContactEmail, privacyRequestKinds, privacyRequestMailto, type PrivacyRequestKind } from "@/lib/privacy-requests";

export const metadata: Metadata = { title: "Política de tratamiento de datos | CineMerch" };

export default function PrivacyPage() {
  const contact = privacyContactEmail();

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-6 py-12 leading-relaxed text-zinc-800">
      <header>
        <h1 className="font-serif text-3xl font-bold text-cine-900">Política de tratamiento de datos</h1>
        <p>Versión {privacyVersion} · Demostración académica local</p>
      </header>
      <section>
        <h2 className="text-xl font-bold">Responsable de la demostración</h2>
        <p>Equipo académico de CineMerch, Ingeniería de Sistemas de la Universidad de Cartagena. Usa únicamente datos ficticios para el registro y la compra.</p>
        <p>Solicitudes de privacidad por correo a <a className="break-words underline" href={"mailto:" + contact}>{contact}</a>.</p>
      </section>
      <section>
        <h2 className="text-xl font-bold">Datos y finalidades</h2>
        <p>La lista de espera guarda nombre, correo y teléfono para registrar el interés y mostrar un cupón. El checkout añade ciudad, departamento y dirección para registrar la entrega de prueba. Guardamos la fecha y versión de la autorización. La demo utiliza el correo y teléfono como datos de contacto del pedido y no envía avisos comerciales.</p>
        <p>La base SQLite guarda registros e intentos de pago para verificar la demo. El panel restringe la consulta administrativa por token. El navegador guarda el carrito y el último pedido con su token de acceso para recuperarlo tras recargar. El sistema conserva los registros durante la evaluación local y el equipo puede suprimirlos junto con sus copias de respaldo al terminar el ejercicio.</p>
        <p>Al solicitar el ejercicio de tus derechos, utilizamos tu nombre, correo, referencia del registro y detalle de la solicitud para verificar tu identidad, atenderla y conservar constancia de su seguimiento y respuesta. El registro de atención está restringido al administrador.</p>
      </section>
      <section id="solicitudes" className="scroll-mt-28 space-y-3">
        <h2 className="text-xl font-bold">Derechos y solicitudes</h2>
        <p>Puedes conocer, actualizar o rectificar tus datos, solicitar prueba de la autorización e información sobre su uso, y pedir la revocación o supresión cuando proceda. La atención de estas solicitudes es gratuita.</p>
        <p>Escribe a <a className="break-words font-semibold underline" href={"mailto:" + contact}>{contact}</a>. Incluye tu nombre, el correo asociado al registro, la referencia del pedido si corresponde y una explicación de lo que solicitas. Si actúas como representante, indícalo para que el equipo pueda comprobar tu autorización.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(privacyRequestKinds) as PrivacyRequestKind[]).map((kind) => (
            <a key={kind} className="flex min-h-11 items-center rounded-xl border border-cine-700 px-4 py-3 font-semibold text-cine-900 underline hover:bg-parchment-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cine-700"
              href={privacyRequestMailto(contact, kind)}>{privacyRequestKinds[kind]}</a>
          ))}
        </div>
        <p className="text-sm">Estos enlaces abren tu aplicación de correo con una plantilla. Revisa el mensaje y envíalo para radicarlo por correo; abrir la plantilla no envía una solicitud. Si no tienes una aplicación configurada, copia la dirección y escribe desde Gmail u otro servicio.</p>
        <ol className="list-decimal space-y-2 pl-6">
          <li>El equipo registra el correo recibido y te comunica una referencia de seguimiento en su respuesta.</li>
          <li>Antes de entregar información o tramitar cambios, comprueba que seas el titular o su representante. Puede pedirte una confirmación desde el correo registrado o información mínima para localizar el registro.</li>
          <li>La respuesta se envía por correo. Puedes continuar el seguimiento respondiendo al mismo hilo e indicando la referencia.</li>
        </ol>
        <p className="text-sm">No envíes contraseñas, CVV, números completos de tarjeta ni copias de documentos de identidad en el mensaje inicial. Si se necesita información adicional para acreditar tu identidad, el equipo explicará qué dato mínimo requiere y para qué.</p>
        <p>Las consultas se atienden en un máximo general de 10 días hábiles desde su recepción; los reclamos, en 15 días hábiles desde el día siguiente a su recepción. Si procede una prórroga, se informan los motivos y la nueva fecha antes de vencer el término, con los límites legales de 5 y 8 días hábiles adicionales, respectivamente. Si faltan datos para tramitar un reclamo, se solicitará completarlo según el procedimiento legal.</p>
        <p>La supresión o revocación se evalúa según las obligaciones legales o contractuales que exijan conservar determinados registros; no implica borrar automáticamente todos los pedidos.</p>
        <p>Si corresponde, puedes presentar una queja ante la Superintendencia de Industria y Comercio después de agotar el trámite de consulta o reclamo. <a className="underline" href="https://jurinfo.jep.gov.co/normograma/compilacion/docs/ley_1581_2012.htm">Ley 1581 de 2012, artículos 14 a 16</a>.</p>
        <p><a className="underline" href="https://sedeelectronica.sic.gov.co/">Superintendencia de Industria y Comercio (SIC)</a></p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Analítica opcional</h2>
        <p>El monitor administrativo registra eventos de la demo en memoria de la página. La analítica externa está activada por defecto y puedes desactivarla con la opción siguiente. Respetamos las preferencias de rechazo ya guardadas en este navegador. Mientras esté habilitada, las etiquetas de Google Analytics 4 configuradas mediante Google Tag Manager pueden recibir interacciones del embudo, el canal de campaña y datos técnicos de uso. CineMerch excluye correo, teléfono, dirección y cupones individuales de los eventos.</p>
        <AnalyticsPreference />
      </section>
    </article>
  );
}
