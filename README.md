# CineMerch

Tienda de ediciones físicas y coleccionables con Next.js, Prisma y SQLite. Wompi funciona como simulación académica, sin cobros ni conexiones bancarias.

## Entrega académica

Consulta la [matriz de requisitos, el backlog y el guion de sustentación](docs/evidencia-entrega.md). La tienda incluye política de datos y condiciones en el pie de página. El registro de interés y los pedidos nuevos requieren aceptar el tratamiento de datos. Actualiza el esquema con el procedimiento de respaldo antes de probar los formularios.

El monitor local de eventos solo es visible para administradores. Google Tag Manager usa el contenedor `GTM-T6QZZ4X9`, configurable mediante `NEXT_PUBLIC_GTM_ID`. Su inicialización está en la cabecera compartida de todas las páginas. La analítica externa se activa por defecto cuando no hay una preferencia guardada; el visitante puede desactivarla en `/privacidad`. Una preferencia `denied` existente se respeta y bloquea la carga. No se guarda una autorización ficticia para visitantes nuevos. Usa `NEXT_PUBLIC_SITE_URL` solo para un origen HTTPS autorizado y configura los enlaces sociales oficiales en las variables de `.env.example`.

Cuando hay un contenedor GTM activo, este controla las etiquetas y no se carga GA4 por separado, aunque exista `NEXT_PUBLIC_GA_ID`. Los eventos de la tienda se envían mediante `gtag('event', ...)` al destino GA4; si hay un ID de medición válido, se especifica en `send_to`. Esto evita depender de disparadores de eventos personalizados que no existen en el contenedor publicado. Para usar solamente GA4 directo, configura `NEXT_PUBLIC_GTM_ID` como cadena vacía y define un `NEXT_PUBLIC_GA_ID` válido. Si cambias estas variables públicas, vuelve a compilar y desplegar.

La integración aplica la preferencia de analítica antes de iniciar Google; publicidad y personalización permanecen denegadas. Si el visitante la desactiva, se detienen los eventos de la aplicación y el contenedor no se carga al recargar. Si no puede leerse el almacenamiento del navegador, la analítica permanece desactivada. Con GTM, las vistas iniciales y de navegación las registra la medición automática del destino publicado; mantenla habilitada, porque la aplicación no duplica esos eventos. Con GA4 directo, la aplicación controla las vistas manualmente. Los eventos propios de `/admin` no se envían. La instalación local no modifica ni publica el contenedor de tu cuenta de Google. Prueba con Tag Assistant y comprueba que el ID de medición de tu propiedad coincida con el destino del contenedor (`G-TR9X0SHDHB` en la configuración pública revisada).

El monitor, su botón flotante y la captura local de eventos se habilitan únicamente después de aplicar un token administrativo válido en `/admin`. El servidor valida el token antes de mostrar el monitor y vuelve a validarlo antes de limpiar. Al retirar o invalidar el token, o si falla su verificación, el monitor completo se oculta. La limpieza afecta solo los eventos en memoria de esa página; no modifica pedidos, SQLite ni GA4. La preferencia de analítica externa es independiente del acceso administrativo al monitor.

## Solicitudes de privacidad por correo

El contacto predeterminado es **cinemerchsolicitudes@gmail.com**, configurable mediante `CINEMERCH_PRIVACY_EMAIL`. `/privacidad#solicitudes` ofrece plantillas para consulta, rectificación, supresión y revocación. Los enlaces `mailto:` abren el cliente del usuario: la solicitud solo se envía cuando este la manda desde su correo. La versión de la política vigente es `2026-11-28`; los registros históricos mantienen su versión anterior.

En `/admin`, aplica el token y abre **Solicitudes de privacidad**. El administrador registra cada correo recibido, su fecha real de recepción y la fecha límite que corresponda. La aplicación asigna una referencia, registra los cambios y muestra los plazos vencidos según el día de Colombia. El cálculo del vencimiento es manual para considerar días hábiles, festivos, solicitudes incompletas y prórrogas; el panel no sustituye esa evaluación. Las consultas tienen un plazo general de 10 días hábiles y los reclamos de 15, con las condiciones y prórrogas de los artículos 14 y 15 de la Ley 1581 de 2012.

El buzón se atiende en Gmail: no hay sincronización, lectura ni envío automático de correos. El operador debe comunicar la referencia, verificar la identidad o representación con información mínima y enviar la respuesta desde el correo oficial. El enlace **Redactar correo al solicitante** prepara un borrador. Para marcar una solicitud **Respondida por correo**, el servidor exige indicar cómo se verificó la identidad, resumir la respuesta y registrar cuándo se envió. Después conserva el caso como consulta sin permitir reescribirlo. No se adjuntan documentos de identidad ni se modifican o eliminan pedidos automáticamente.

Todos los endpoints de seguimiento requieren token administrativo y devuelven `Cache-Control: private, no-store`; no existe un listado público de solicitudes. La migración `20261128180000_privacy_requests` agrega dos tablas a SQLite sin modificar las anteriores. Se muestran las últimas 100 solicitudes y los últimos 30 movimientos por caso. `npm run test:payments` incluye las pruebas de este flujo.

## Preparación local

1. Usa Node.js 24 y ejecuta `npm ci`. El cliente Prisma se genera automáticamente.
2. Si es una instalación nueva, copia `.env.example` a `.env.local`. Si ya tienes `.env`, conserva su configuración. Next.js y los scripts de base cargan `.env.local` mediante `@next/env`. Las variables de la terminal tienen prioridad.
3. Genera dos valores independientes con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y guárdalos en `.env.local` como `MOCK_WOMPI_EVENT_SECRET` y `ADMIN_ACCESS_TOKEN`. Conserva `PAYMENT_PROVIDER=WOMPI_SIMULATED` y `PAYMENT_SIMULATION_ENABLED=true` para activar la demo.
4. Prepara SQLite y ejecuta `npm run db:seed` si necesitas los datos de demostración.
5. Inicia con `npm run dev` y abre `http://localhost:3000`.

### Preparar SQLite

Usa `npm run db:setup` si la base es nueva. La URL `file:./dev.db` se resuelve desde `prisma/`. Para una base existente, detén la aplicación y cualquier otro cliente SQLite. Si no tiene historial de migraciones, ejecuta una sola vez `npm run db:baseline -- --app-stopped`. Después ejecuta `npm run db:setup -- --app-stopped`. Los scripts rechazan archivos `-wal` o `-journal`, guardan un respaldo fechado y aplican las migraciones sin reiniciar los datos. Conserva el respaldo hasta verificar la actualización.

El seed agrega el catálogo y los accesorios faltantes, inserta reseñas iniciales si la tabla está vacía y agrega leads de ejemplo por correo. Conserva pedidos, precios y existencias previas.

## Producción

Consulta [la configuración de producción y SQLite persistente](docs/produccion.md). Compila con `npm run build` y arranca con `npm start`. Prisma se genera durante la instalación y la compilación. El arranque exige una URL SQLite absoluta, aplica las migraciones y escucha en `0.0.0.0` y `PORT`. Configura un volumen persistente y las variables de `.env.production.example`; los datos de demostración no se cargan automáticamente.

### Probar el checkout

Agrega un producto y selecciona Tarjeta, Nequi, PSE, Bancolombia o Bre-B. El comprador solo consulta el estado del pago; los controles **Aprobar**, **Cancelar** y **Dejar pendiente** están únicamente en `/admin`, en **Órdenes de Compra**, para intentos pendientes. La API exige el token administrativo para resolverlos y rechaza el token del pedido. Después de una cancelación o error, el comprador puede crear un nuevo intento sobre el mismo pedido. Tras recargar, abre el carrito y selecciona **Consultar último pedido de prueba guardado**. Un pago aprobado muestra una proforma imprimible. La contraentrega solo está disponible en Cartagena, Bolívar y queda pendiente.

En `/admin`, aplica el valor local de `ADMIN_ACCESS_TOKEN`. El navegador lo guarda en `sessionStorage`. Las ventas cobradas y el ticket promedio incluyen los pedidos con pago aprobado. La logística permite pasar de pagado a enviado y luego a entregado.

Bre-B, PSE, Bancolombia y Nequi requieren adjuntar una imagen JPG o JPEG válida de hasta 5 MB. El comprobante se asocia al intento actual y se guarda en SQLite, dentro del volumen persistente de producción. Se verifica y procesa la imagen sin conservar sus metadatos. No se comprueba su contenido bancario ni se aprueba automáticamente: el administrador puede verla con **Ver comprobante** y después aprobar. Sin comprobante, tanto la API administrativa como el receptor de eventos rechazan la aprobación. Cada nuevo intento requiere su propio comprobante. Un archivo recibido no se reemplaza y su acceso está limitado al comprador de esa orden y al administrador.

Tarjeta muestra un formulario obligatorio de titular, número (13 a 19 dígitos), CVV (3 o 4 dígitos ocultos) y vencimiento (MM/AA). Usa datos ficticios: solo se comprueba el formato, sin Luhn, validación de vigencia ni conexión bancaria. Los campos no tienen `name`, permanecen únicamente en el formulario y se vacían al continuar; no se incluyen en solicitudes, analítica, almacenamiento del navegador ni SQLite. Cambiar de método, volver o cerrar desmonta los campos y descarta su contenido. Cada reintento pide los datos de nuevo, conserva el pedido y deja la aprobación en manos del administrador.

La migración `20261128150000_payment_receipts` agrega una tabla sin modificar los datos existentes. En local, detén la aplicación y usa `npm run db:setup -- --app-stopped`; en Railway, `npm start` la aplica durante el arranque. Los comprobantes se incluyen en los respaldos de la base SQLite.

## API local

| Ruta | Acceso | Comportamiento |
| --- | --- | --- |
| `GET /api/admin/access` | Bearer administrativo | Verifica el token sin devolver datos personales ni permitir caché. |
| `GET /api/admin/privacy-requests` | Bearer administrativo | Consulta las últimas 100 solicitudes recibidas por correo y su historial de atención. |
| `POST /api/admin/privacy-requests` | Bearer administrativo | Registra una solicitud recibida en Gmail y asigna una referencia. No envía correos. |
| `PATCH /api/admin/privacy-requests/:id` | Bearer administrativo | Registra seguimiento e identidad verificada. Exige la versión actual y evidencia de respuesta para cerrar. |
| `POST /api/orders` | Público, con UUID privado por checkout | Recibe entrega, método, IDs, cantidades y cupón. Calcula importes del catálogo y devuelve la orden, su token y el primer intento, si aplica. |
| `GET /api/orders` | Bearer administrativo | Lista pedidos con su último intento. |
| `PATCH /api/orders/:id` | Bearer administrativo | Admite `status`, `carrier` y `trackingNumber` para logística de pedidos aprobados. |
| `GET /api/orders/:id/payment-status` | Bearer del pedido | Devuelve el estado y el último intento, sin datos personales. |
| `POST /api/orders/:id/payment-attempt` | Bearer del pedido | Devuelve el intento pendiente o crea uno tras rechazo o error. |
| `POST /api/orders/:id/payment-receipt` | Bearer del pedido | Recibe `receipt` (JPG) y `transactionId` como formulario multipart para un intento pendiente por Bre-B, PSE, Bancolombia o Nequi. |
| `GET /api/orders/:id/payment-receipt` | Bearer del pedido o administrativo | Devuelve el JPG del intento actual, sin caché y sin publicarlo en una carpeta pública. |
| `POST /api/wompi/simulate` | Bearer administrativo | Recibe `transactionId` y `scenario`. Genera y aplica el evento localmente. |
| `POST /api/wompi/webhook` | Firma local | Verifica y aplica `transaction.updated` en entorno `test`. |
| `POST /api/products` | Bearer administrativo | Crea productos. |
| `GET /api/waitlist` | Público, bearer administrativo para datos personales | Publica cantidades y cupos. La lista de leads requiere el token. |
| `POST /api/waitlist` | Público | Registra interesados. |

Los importes de transacciones se devuelven como cadenas de centavos COP. Para la firma ficticia se concatenan los valores de `signature.properties` en el orden indicado, el `timestamp` numérico del cuerpo y `MOCK_WOMPI_EVENT_SECRET`. Se calcula SHA-256 hexadecimal. Se admite `X-Event-Checksum` o `signature.checksum`. Si se envían ambos, los dos deben coincidir. El receptor compara también el ID, la referencia, la moneda y el importe persistidos.

## Límites de la demo

- El inventario se descuenta al aprobar. Antes de ese momento no se reserva.
- Los puntos son una proyección de la orden. No hay saldo de cliente verificable ni canje activo.
- La contraentrega queda pendiente. La demo no registra su cobro ni permite despacharla.
- Los cupones públicos demo no tienen canje único por cliente. Los códigos individuales deben existir y estar vigentes.
- El token administrativo es una protección mínima para la demo local.
- El navegador deduplica el evento de compra con una marca en `localStorage`. Borrar esa marca permite una nueva emisión.
- El último pedido y su token se guardan en `localStorage`. Usa datos ficticios y limpia el almacenamiento en equipos compartidos.

## Verificación

`npm run test:payments` crea una base aislada en `work/`, aplica el esquema, ejecuta las pruebas y elimina su propia carpeta temporal. Incluye 27 pruebas de pagos, comprobantes y solicitudes de privacidad: Bre-B, PSE, Bancolombia y Nequi no se aprueban sin un JPG válido, la subida no altera inventario ni aprueba el pago, y cada reintento exige otro comprobante. El seguimiento de privacidad exige acceso administrativo y evidencia de verificación y respuesta, conserva historial y rechaza versiones antiguas. Un visitante o comprador con token de pedido no puede resolver pagos; sí puede consultar el resultado. Los nuevos defaults de pedido son `PENDING` y `PENDIENTE`.

El flujo móvil a 390 × 844 confirmó que un PSE pendiente se recupera tras recargar, que el reintento mantiene el número de pedido y que la aprobación muestra la proforma y vacía el carrito. La consola no registró errores durante el recorrido.

También pasaron `npm run typecheck`, `npm run build` y `node scripts/run-local.mjs npx prisma validate`.
