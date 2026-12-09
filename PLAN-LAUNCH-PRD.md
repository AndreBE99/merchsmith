# Merchsmith — Plan de launch de PRD (beta con Mojo)

Fecha: 2026-12-05 · Última actualización: 2026-12-08 · Estado: **en ejecución** (resumen abajo). Es el único plan de PRD vigente: lo que seguía abierto de `PLAN-PRODUCCION.md`, `PENDIENTES-PRD.md`, `FASE5-LIMPIEZA-DATOS.md` y `GO-LIVE-MINIMO.md` (eliminados el 2026-12-09) está en la Fase G.

Objetivo: PRD limpio de punta a punta, con **Mojo Promotions como distribuidor real** y **Hundo P Merch como organización demo** (sin tocar datos de Mojo), servido en `merchsmith.com` (la página temporal actual en `/`, app en rutas por espacio) y `api.merchsmith.com`, con Stripe live funcionando.

Orden de fases: **A → B → C → D → E → F → G**. Las fases B (rutas) y C (datos) pueden avanzar en paralelo; D (DNS) solo después de B.

---

## Resumen al 2026-12-09

**Cerrado:** Fases A y B completas · C.1/C.2 (limpieza), feeds y validación de la tienda de Mojo · D.1–D.4, D.6, D.7 (DNS, certificado, LB, corte, rollback) · E.1, E.2 (webhooks y OAuth de Connect en api.merchsmith.com), E.5 (Bacs activo) · F: herramientas de dev, `min-instances`, cron de Impression Europe (verificado), canal de alertas, QA E2E (MS-1001), arreglos de sus bugs en `main` y QA repetido en PRD (2026-12-08) · buckets privados verificados · Switch profile con flag propio · 2FA sin aviso duplicado · Dominios propios de tienda (D.8): `hub.mojopromotions.co.uk` Live.

**Pendiente — nosotros/John:**
1. D.9 Postmark: cuenta aprobada y email de prueba enviado (2026-12-08); falta revisar DKIM/SPF/DMARC en "Mostrar original" y dar de alta el sending domain de Mojo.
2. D.5 (solo respaldo): grupo `notifications@` y "Send mail as" en Workspace.
3. F: bugs del QA E2E repetido arreglados y desplegados en PRD (2026-12-09); no se revalidaron en merchsmith.com (decisión: no hace falta). Quedan los menores (refresco de la lista de clientes, redondeo £769,23/£769,00, "from £" a MOQ).
4. E.6: decidir IVA de la comisión de tarjeta (Owner/contable); E.7: prueba real de £1.
5. Xoopar: revisar feed antes de sincronizar; Treats/Packaging en el menú de Mojo sin productos.
6. Preguntas al Owner: clientes y usuarios existentes (`josh@`, `tom@`).

**Pendiente — Mojo:** conectar Stripe (E.3), iniciar suscripción y ver Bacs en el checkout (E.4), contabilidad, mailbox y calendario (C.3), primer login propio.

**Después:** E.7 prueba real de pago (requiere cuenta conectada), Fase G (quitar private mode, acceso a Mojo, monitorización).

---

## Estado de partida (verificado en docs del 2026-11-30)

- Infra PRD creada en `merchsmith-production` (europe-west2): Cloud SQL `merchsmith-prd-pg` (BD `merchsmith`), `backend-prd` y `frontend-prd` en Cloud Run, balanceador creado y **sin uso**, bucket `merchsmith-production-assets`.
- Servicios accesibles hoy solo por URLs `*.run.app`. **No hay ningún registro DNS en GoDaddy** (`merchsmith.com` sigue en Netlify; ni `api` ni `_acme-challenge` creados; certificado del LB en `PROVISIONING`).
- Datos copiados de dev el 2026-11-29 con el criterio anterior: **2 distribuidores (Mojo + Hundo P), 5 clientes, 25 usuarios, 9 234 productos**, leads vaciados, conexiones de integraciones borradas.
- Stripe live: claves, webhooks (`merchsmith-prd-platform`, `merchsmith-prd-connect`) y Connect OAuth configurados con URLs de `run.app` y `api.merchsmith.com`.
- No pude consultar la BD de PRD desde local (la ADC impersona la cuenta de servicio de dev → 403 en `merchsmith-prd-pg`). Los conteos de arriba se revalidan en A.1.

---

## Fase A — Preparación y verificación

- [x] **A.1** Acceso de lectura a la BD de PRD desde local (ADC con permiso `cloudsql.client` en `merchsmith-production`) y snapshot de conteos por tabla (informe antes/después de C).
- [x] **A.2** Backup on-demand de `merchsmith-prd-pg` antes de cualquier limpieza; confirmar PITR activo y HA.
- [x] **A.3** Congelar cambios en dev que deban pasar a PRD (store layout, productos de Mojo, ajustes): a partir de aquí PRD es la fuente de verdad de esos datos.

**Resultado Fase A (2026-12-05):** acceso con `~/.config/gcloud/adc-prd.json` (usuario andre@, sin tocar la ADC de dev). Snapshot de conteos tomado (279 tablas, 114 con datos). Backup on-demand `pre-launch-cleanup-2026-12-05` OK; HA regional, 30 backups, PITR 7 días. `private_mode_enabled = true`. Dev/stg congelados para datos (confirmado por Andre). **Ojo:** PRD está en la migración `20261202090000`; faltan 17 migraciones de `dev` que se aplicarán con el próximo deploy de `main` (antes de la limpieza de la Fase C, para que el script vaya contra el esquema final).

## Fase B — Rutas coherentes por espacio (frontend + backend)

### B.0 Diagnóstico (inventario del 2026-12-05)

1. **La consola de plataforma está partida en dos prefijos**: `/admin/*` (overview, suppliers, users, subscriptions, team, sustainability, settings, permissions) y `/platform/*` (distributors, products, curated-range, store-layout, organisations/[id]). Proveedores en `/admin/suppliers` y distribuidores en `/platform/distributors`; el listado de organisations es el `/organisations` sin prefijo.
2. **Distribuidor y cliente no tienen prefijo**: comparten `/`, `/projects`, `/orders`, `/store`, `/finance`, `/settings`…; el contenido cambia según el layout.
3. **Mismo concepto con rutas distintas por rol**: users (`/admin/users` vs `/users`), team, sustainability (3 rutas), settings (5 rutas), organisations.
4. **`/store` mezcla** storefront del cliente, back-office del distribuidor (`/store/range`, `/store/settings`) y tienda por defecto de plataforma; `/platform/store-layout` está fuera de `/store`.
5. **Enlaces rotos**: `/supplier/distributors` (nav de proveedor), `/platform/suppliers` (backend, support-access), `/supplier/orders/{ref}` (emails de pedidos y facturas de proveedor → 404), redirects de `next.config` a `/products` y `/store-management` que no existen.
6. **`/` es el dashboard protegido** → hoy no puede alojar la página de marketing. El middleware solo comprueba sesión, no rol; `/leads`, `/check-details`, `/sustainability` y `/product-categories/*` no están en la lista protegida.
7. **No hay helper central de rutas**: ~400 rutas hardcodeadas en el frontend y ~40 sitios en el backend construyen URLs con `FRONTEND_APP_URL` (invitaciones, reset, pedidos, pagos, finanzas, calendario, emails, notificaciones).

### B.1 Esquema propuesto (a confirmar — ver pregunta 4)

| URL | Quién | Contenido |
|---|---|---|
| `/` | Público | Página de marketing (single page) |
| `/login`, `/forgot-password`, `/reset-password`, `/accept-invitation`, `/welcome-back`, `/auth/*` | Público | Sin cambios (los usan emails ya enviados) |
| `/pay/*`, `/book/*`, `/recommended-standard` | Público | Sin cambios |
| `/platform/*` | Admin de plataforma | **Toda** la consola: `/admin/*` se mueve aquí (`/platform`, `/platform/suppliers`, `/platform/users`, `/platform/team`, `/platform/settings`, `/platform/organisations`…). La tienda por defecto en `/platform/store/*` |
| `/distributor/*` | Distribuidor (admin y staff) | Dashboard, leads, organisations, projects, orders, finance, users, team, settings, brand-assets, store back-office (`/distributor/store/range`, `/settings`), catálogo/categorías/imports |
| `/customer/*` | Cliente | Dashboard, store, projects, orders, basket, checkout, check-details, finance, settings |
| `/supplier/*` | Proveedor | Portal actual + `/supplier/orders/[orderId]` (nuevo, cierra el 404) |
| `/chats`, `/calendar`, `/calls`, `/emails`, `/notifications`, `/profile`, `/search`, `/change-password` | Todos | Herramientas transversales sin prefijo (o bajo cada espacio, según pregunta 4) |

### B.2 Implementación

- [x] **B.2.1** Helper central de rutas en frontend (`lib/routes.ts`: `routes.platform.users()`, `routes.distributor.order(id)`…) y en backend (`common/frontend-urls.ts` con `FRONTEND_APP_URL` resuelto una sola vez). Sustituir todos los strings hardcodeados. — **Hecho** de otra forma: en vez de reescribir los literales, `AppLink` (sustituye a `next/link`) y `useAppRouter` (sustituye a `useRouter`) aplican `spaceHref()` al renderizar; backend sin helper nuevo, enlaces de email con prefijo directo.
- [x] **B.2.2** Mover las páginas al esquema nuevo (sin duplicar componentes: las páginas compartidas distribuidor/cliente reexportan la misma feature). — **Hecho**: `(protected)/[space]/*` sirve `/distributor` y `/customer`; `/admin` → `/platform`; espejos en `/platform/store`, `/platform/organisations`, `/supplier`, `/supplier/orders/*`.
- [x] **B.2.3** Raíz: **no se hace página de marketing** (ya existe una temporal en `merchsmith.com`, Netlify, que se sustituirá más adelante). La app deja de usar `/` como dashboard: post-login redirige a `/{espacio}` según rol (`/platform`, `/distributor`, `/customer`, `/supplier`) y se quita `/` de la lista protegida; los enlaces "Home" apuntan al dashboard del espacio. — **Hecho**.
- [x] **B.2.3b Convivencia con la página temporal (revisar)**: hoy `merchsmith.com` entero apunta a Netlify. Si el dominio pasa al LB, la página temporal deja de verse. Opciones a evaluar: (a) LB con *internet NEG* hacia Netlify para `/` y sus assets, y Cloud Run para las rutas de la app; (b) copiar la página temporal como estática dentro del frontend en `/`; (c) app en un subdominio hasta tener la página definitiva. Revisar también colisiones de rutas/assets (`/_next`, `/favicon.ico`, rutas de la página temporal) y su formulario/analytics. — **Decidido: opción (a)**, se implementa en D.2b.
- [x] **B.2.4** Middleware: guarda de rol por prefijo (además del guard de cliente) y completar la lista protegida (`/leads`, `/check-details`, `/sustainability`, `/product-categories`). — **Hecho**: la corrección por rol la hace el layout protegido (`correctSpacePath`); el middleware redirige rutas viejas a `/distributor` y completa la lista protegida.
- [x] **B.2.5** Redirects 301 en `next.config` de todas las rutas viejas → nuevas (emails ya enviados, favoritos). Eliminar los redirects rotos. — **Hecho** (`/admin/*` 308 y redirects `/settings/*`; rutas viejas sin prefijo vía middleware).
- [x] **B.2.6** Backend: actualizar los ~40 enlaces (emails, notificaciones, Stripe `return_url`/`refresh_url`, accounting OAuth callback, platform-subscription, support-access, subject-notes, feed-sync, evermerch, search) y corregir `/supplier/orders/{ref}` y `/platform/suppliers`. — **Hecho** (enlaces de notificaciones se resuelven en el frontend, no hacía falta tocarlos).
- [x] **B.2.7** Nav (`SystemAdminSidebar.navItems`, `Sidebar.navItems`, `PlatformStoreSidebar`, `NavRail`, `searchPages`, `pageTitles`) y `STORE_ADMIN_ROUTES` al esquema nuevo; quitar `/supplier/distributors`. — **Hecho** sin tocar los datos del menú (se resuelven al renderizar); `/supplier/distributors` se queda: es un elemento "próximamente" sin enlace. Además: pie de página oculto para proveedores (referencia).
- [x] **B.2.8** Validación: test que recorra todas las rutas del helper (200/redirect esperado por rol), grep de prefijos viejos = 0, tests backend de URLs de email, y QA en dev con las 4 personas (plataforma, distribuidor, cliente, proveedor): login → dashboard → cada item del menú → enlaces de un email real de cada tipo. — **Hecho**: `routes.test.ts`, tests actualizados, QA en navegador con los 4 perfiles (ver estado abajo).
- [x] **B.2.9** Deploy a staging (`dev`), QA, y luego a `main` → PRD. — **Hecho**: cambios mergeados en `dev` (frontend #52/#53, backend #90/#91). Limpieza final (2026-12-07): 7 enlaces `<a>`/MUI que se saltaban el prefijo (LinkRow de settings, AdminGhostButton, DomainTab, BrandAssetPickerDialog, ReceivePaymentTab, OrderSummary, LeadForm con `next/link`) pasan por `AppLink`/`spaceHref`; suite completa frontend 1284/1284 OK, typecheck limpio. Pendiente solo commit de esta limpieza y el paso de `dev` a `main`.

**Estado Fase B (2026-12-06, en `dev` local, sin commitear):**
- Hecho: `lib/routes.ts` (`spaceHref`, `stripSpace`, `correctSpacePath`, `useAppPathname`, `useAppRouter`) + `lib/routes-config.ts`; `AppLink` sustituye a `next/link` en todo el frontend y `useAppRouter` a `useRouter` (los enlaces se resuelven al espacio del usuario al renderizar, sin tocar los ~400 literales); páginas de distribuidor/cliente movidas a `(protected)/[space]/*`; `/admin/*` fusionado en `/platform/*`; espejos `/platform/store/*`, `/platform/organisations`, `/supplier` (dashboard) y `/supplier/orders/*` (cierra el 404 de los emails a proveedores); `/` redirige al espacio del rol; middleware: rutas viejas sin prefijo → 308 a `/distributor/...` y el layout corrige al espacio real (cliente, proveedor, plataforma); `next.config`: `/admin/*` → `/platform/*`, redirects viejos de `/settings/*` corregidos y los rotos eliminados; lista protegida completada. Backend: `/admin/*` → `/platform/*` en enlaces internos y prefijo de espacio en los enlaces absolutos de emails y Stripe (`/customer/orders`, `/customer/finance`, `/distributor/finance`, `/distributor/onboarding`, `/distributor/projects`).
- Verificado: typecheck y lint de los archivos nuevos limpios (frontend y backend); tests frontend actualizados a las URLs nuevas + `__tests__/lib/routes.test.ts`; 411 tests backend de los módulos tocados OK; navegador como distribuidor: `/` → `/distributor`, `/projects?x=1` → `/distributor/projects?x=1`, `/admin/users` → `/platform/users` → `/distributor`, `/customer/orders` → `/distributor/orders`, `/store` → `/distributor/store`, 404 en rutas inexistentes, todos los enlaces con prefijo.
- QA por rol (2026-12-06): **plataforma** `/` → `/platform`, 15 rutas de consola 200, `/store/settings` → `/platform/store/settings`, menú resaltado; **cliente** `/` → `/customer`, `/distributor/orders` → `/customer/orders`, `/platform/users` → `/customer`, tienda con enlaces `/customer/*`; **proveedor** `/` → `/supplier`, `/orders` → `/supplier/orders`, detalle `/supplier/orders/[id]` OK. Pie de página: el proveedor ya no lo ve, según la referencia (`Merchsmith Supplier Portal.html`: el pie de marketing del distribuidor pertenece a la tienda, no al portal del proveedor).
- ~~Pendiente~~ (resuelto 2026-12-07, ver B.2.9): commit, ejecutar la suite completa de tests del frontend, enlaces de MUI `href` sin `AppLink` funcionan vía redirección (un salto extra), limpiarlos poco a poco; deploy a staging y luego a `main`.

## Fase C — Datos de PRD: solo Mojo

Requisito del cliente: conservar **área Store completa (homepage, productos, branding), conexiones de proveedores, Settings e Integraciones (incl. finanzas) y a él como usuario**; borrar **usuarios, leads, brand assets, clientes, proyectos y pedidos**.

### C.0 Cumplimiento actual

| Requisito | Estado en PRD | Acción |
|---|---|---|
| Store (homepage, productos, branding) | ✅ copiado | Verificar hero de `/store` (sale gris, punto G de PENDIENTES) |
| Conexiones de proveedores | ✅ 20 proveedores, relaciones y feeds; credenciales re-cifradas | Verificar relaciones de Mojo |
| Settings | ✅ copiados | — |
| Integraciones (incl. finanzas) | ❌ **se borraron** (accounting, Stripe Connect, mailbox, calendar) | Reconectar en PRD (C.3) — no se pueden copiar: los tokens de dev son de cuentas de prueba (Xero Demo Company, Stripe test) |
| Usuarios | ⏳ 25 usuarios | Se mantienen; el Owner decide (preguntas al Owner) |
| Leads borrados | ✅ | — |
| Brand assets borrados | ❌ se conservaron | Borrar (C.2) |
| Clientes borrados | ⏳ 5 clientes | Se mantienen; el Owner decide (preguntas al Owner) |
| Proyectos / pedidos borrados | ✅ vaciados | Revalidar conteo = 0 |
| Hundo P | ✅ se conserva | Organización demo; nunca mezclar datos de Mojo en ella |

### C.1 Script

- [x] `merchsmith-backend/scripts/prd/clean-launch-mojo-only.sql`, en una transacción, ensayado primero sobre una copia (`merchsmith_staging_copy`) y con informe de conteos antes/después.
  - **Hecho (2026-12-07)**: script + runner `scripts/prd/run-clean-launch.js` (una transacción, ROLLBACK salvo `--commit`; borrado siguiendo el catálogo de FKs). Dry run en PRD (5 s, revertido): borra los 6 brand assets de Mojo (+5 ficheros, 1 tag; **los 7 de Hundo P se conservan**, decisión 2026-12-07) y el entorno "QA PRD Distributor" (rol con 53 permisos, dominio, fee, seat snapshot; sin usuarios propios). `file_assets` de PRD ya apuntan todos al bucket de PRD → la poda de filas del bucket de dev no borra nada. **Ejecutado en PRD (2026-12-07)** tras el deploy de `main` (244 migraciones) y backup on-demand `pre-launch-cleanup-2026-12-07`: 6 brand assets de Mojo + 5 ficheros (y sus 5 objetos GCS), 1 tag, entorno QA PRD Distributor (1 rol, 72 permisos, dominio, fee, seat snapshot). Quedan solo Mojo y Hundo P. `activity_logs` = 12 sin tocar.

### C.2 Qué borra

- [ ] **Clientes y usuarios: no se borran por ahora.** Quedan pendientes de la decisión del Owner (ver "Preguntas al Owner"). Si se decide borrar, se añaden al script con sus dependencias (direcciones, notas, flags, billing prefs, discount rules de cliente, memberships, roles e Identity Platform).
- [x] Distribuidor de prueba **"QA PRD Distributor"** (pendiente): borrarlo entero (entorno, org, memberships, settings, relaciones).
- [ ] Usuarios de Mojo `john@`, `josh@`, `tom@`: **se mantienen los tres**; más adelante se confirma si se borran `josh@` y `tom@`.
- [ ] Se conservan admins de plataforma (`john@merchsmith.com`, `andre@merchsmith.com`) y usuarios de proveedores.
- [x] **Brand assets** (salvo los de Hundo P, demo) (`organisation_brand_assets` + `_files`, `_tags`, `organisation_brand_tags`) y sus objetos GCS.
- [x] Revalidar a 0: leads, projects, orders, invoices, payments, notifications, chats, emails, activity_logs, invitations.
- [x] Podar `file_assets` sin referencia (293 005 filas que apuntan al bucket de dev) y los objetos de los brand assets borrados.
- [x] Respetar las guardas ocultas de `distributor_product_overrides` y los CHECK (no borrar a mano filas que el trigger reconstruye).

### C.3 Integraciones a reconectar en PRD (con la cuenta real de Mojo)

- [ ] Stripe Connect de Mojo (live).
- [ ] Contabilidad (Xero/QuickBooks real de Mojo — hoy solo hay Demo Company).
- [ ] Mailbox y Google Calendar del usuario de Mojo.
- [x] Verificar que los feeds de proveedor siguen OK ("Check feed" sin escritura, sync acotado ≤10 productos). — **Hecho (2026-12-07)**: Check feed OK en Impression Europe (2 654), Laltex (1 180; solo 2 importados en PRD), PF Concept (2 050; 2 sin precio; fuentes por http) y XD Connects (1 413). ⚠️ Xoopar: solo 123 productos (990 en PRD), 11 sin nombre, 14 sin imagen y URL de host dev (`xoopar.mw.dev.cotonea.com`) → no sincronizar hasta revisar. Sync acotado de PF Concept: 10/10, 0 errores. Impression Europe en cooldown ("synced too recently"); su cron diario (02:00) no corrió hoy (último 12-06 18:20). XD Connects: `syncing_since` y job "running" del 17-11 colgados → **liberados (2026-12-07)**: job marcado `cancelled`, bloqueo a null; sync acotado posterior 10/10, 0 errores, bloqueo liberado al terminar. La barra de la UI sigue en "Syncing…" tras terminar.

### C.4 Validación

- [x] Login del usuario de Mojo y de admin de plataforma; `/store` de Mojo idéntico a dev (homepage, secciones, productos visibles, precios, branding); conteos finales en informe. — **Hecho (2026-12-07)** como admin + ghost de Mojo: homepage completa con branding de Mojo, hero con imagen (ya no gris), precios visibles. BD PRD vs dev: settings, branding, tema, 13 markup y 4 discount rules idénticos; 1 349 productos visibles (dev 1 348). Diferencias: PRD conserva la sección **Packaging** (6 dptos, 60 subcats) que dev ya no tiene; **Treats y Packaging salen en el menú de Mojo sin ningún producto suyo** (los 1 347 visibles están en Essentials). Falta el login del propio usuario de Mojo (lo hará él). **Pendiente de revisar**: Treats y Packaging en el menú sin productos de Mojo; feed de Xoopar (URL de host dev).

## Fase D — Dominios y DNS (tras la Fase B)

Nada configurado aún en GoDaddy. TTL a 300 s 48 h antes del corte.

- [x] **D.1** Pre-validación sin afectar a la web actual:
  - CNAME `_acme-challenge.merchsmith.com` → `ccbd468c-1720-4764-a1a3-0d7febeda74e.12.authorize.certificatemanager.goog.` (y el de `www`/`api` si el certificado los incluye) → certificado `ACTIVE`.
  - A `api` → `136.68.210.52` (nombre libre, se puede hacer ya).
  - **Hecho (2026-12-07)**: CNAME `_acme-challenge` y A `api` creados por John; certificado ACTIVE.
- [x] **D.2** Doppler `prd`: `NEXT_PUBLIC_APP_URL`/`FRONTEND_APP_URL`/`FRONTEND_URL` = `https://merchsmith.com`, `NEXT_PUBLIC_BACKEND_API_URL`/`BACKEND_PUBLIC_URL` = `https://api.merchsmith.com` → rebuild frontend + nueva revisión backend. — **Hecho (2026-12-07)**: tras el paso 1 de John (CNAME `_acme-challenge` + A `api`), certificado ACTIVE; prueba con `curl --resolve` al LB OK (api → backend, rutas de Netlify → Netlify, resto → app). Doppler prd actualizado (`FRONTEND_URL` ya incluía merchsmith.com), sync a Secret Manager verificado y redeploy de `backend-prd` y `frontend-prd` desde `main` (workflow_dispatch). El bundle usa `https://api.merchsmith.com`; CORS OK. Siguiente: D.3 (paso 2 de John).
- [x] **D.2b** URL map del LB — **Hecho (2026-12-07)**, con el enrutado invertido respecto a lo previsto: a Netlify solo sus rutas (`/`, `/contact`, `/privacy`, `/terms` (+ `/`), `/styles.css`, `/motion.js`, `/.netlify/*`, `/images/merchsmith-logo-100.png` y `-750.png`) y **todo lo demás a `frontend-prd`** (así las rutas viejas de la app siguen redirigiendo). Creados `merchsmith-prd-netlify-neg` (internet NEG → `merchsmith.netlify.app:443`) y `merchsmith-prd-netlify-bs` (HTTPS, `Host: merchsmith.netlify.app`). Validado con `urlMaps.validate` (12 casos OK). Copia del URL map anterior en `merchsmith-backend/infra/prd/urlmap-merchsmith-prd-https.before-netlify.json`. Pendiente: prueba real con `curl --resolve` cuando el certificado esté ACTIVE. Plan original:
  - Backend nuevo: *internet NEG* → `merchsmith.netlify.app:443`, con cabecera `Host: merchsmith.netlify.app`.
  - Reglas de ruta → `frontend-prd` (Cloud Run): `/platform/*`, `/distributor/*`, `/customer/*`, `/supplier/*`, `/login`, `/forgot-password`, `/reset-password`, `/accept-invitation`, `/welcome-back`, `/auth/*`, `/pay/*`, `/book/*`, `/chats`, `/calendar`, `/calls`, `/emails`, `/notifications`, `/profile`, `/search`, `/change-password`, `/_next/*`, assets propios del frontend, y las rutas viejas que redirigen (301).
  - Todo lo demás (por defecto, incluido `/`) → Netlify.
  - Revisar colisiones con rutas/assets de la página temporal (`/favicon.ico`, `/images`, formularios).
  - Host `api.merchsmith.com` → `backend-prd`.
- [x] **D.3** Corte: `@` A `75.2.60.5` (Netlify) → `136.68.210.52`; `www` CNAME → A al LB (301 a la raíz). **No tocar MX, SPF, DMARC.** — **Hecho (verificado 2026-12-08)**: `@`, `www` y `api` → `136.68.210.52`; MX de Google, SPF, DKIM y DMARC intactos.
- [x] **D.4** Ingress `internal-and-cloud-load-balancing` en ambos servicios; quitar `run.app` de Identity Platform, CORS del bucket y `FRONTEND_URL`; añadir `merchsmith.com` en Identity Platform. — **Hecho (2026-12-07)**: webhooks live de Stripe (plataforma 8 eventos + Connect 4) movidos de `backend-prd-…run.app` a `https://api.merchsmith.com/api/webhooks/stripe` (mismo signing secret); ingress `INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER` en `backend-prd` y `frontend-prd` (las URLs run.app dan 404; el deploy de main lo conserva); quitados los 2 dominios run.app de Identity Platform, del CORS del bucket `merchsmith-production-assets` y de `FRONTEND_URL` (redeploy backend, revisión 00022). Pendiente: confirmar la primera entrega real de Stripe en el dashboard.
- [~] **D.5** Email (cuenta de plataforma): DKIM de Workspace activado, SPF revisado, remitente de PRD confirmado. — **Revisado (2026-12-07)**: SPF (`_spf.google.com` + `_spf.squarespace.com`), DKIM `google._domainkey` publicado, DMARC `p=none` (rua john@). PRD envía por API de Gmail (Postmark no configurado en prd). Remitente cambiado a `notifications@merchsmith.com` en Doppler prd (`GMAIL_OAUTH_SENDER_EMAIL`) + redeploy backend; el refresh token sigue siendo el de andre@. **Pendiente**: (1) crear el Google Group `notifications@merchsmith.com` con andre@ y john@ como miembros (un alias de usuario no puede ser de dos personas); (2) en Gmail de andre@ → Configuración → Cuentas → Enviar como → añadir `notifications@merchsmith.com` (verificar con el código que llega al grupo); hasta entonces Gmail reescribe el From a andre@; (3) confirmar en Admin → Gmail → Authenticate email que DKIM está "Authenticating"; (4) tras la fase G, enviar un email de prueba y revisar `DKIM: PASS` en "Mostrar original".
- [x] **D.6** Comprobar: `https://merchsmith.com` (marketing), `/login`, `https://www.merchsmith.com` (301), `https://api.merchsmith.com/api/docs`, reset de contraseña de prueba. — **Hecho (2026-12-08)**: `/`, `/contact`, `/privacy`, `/terms`, `/styles.css` 200 desde Netlify; `/login` y `/forgot-password` 200 desde la app; `/platform` y `/distributor` → `/login` (307); ruta vieja `/projects` → `/distributor/projects` (308); `www` y `http://` → 301 a `https://merchsmith.com` (el balanceador añade `:443` a la Location; inocuo); `api.merchsmith.com/api/docs` 200. El reset de contraseña con email real queda para la fase G (con `private_mode_enabled = true` no se envían emails).
- [x] **D.7** Rollback documentado: volver `@`/`www` a Netlify (≈5 min con TTL 300).
  - **Procedimiento**: en GoDaddy → DNS de `merchsmith.com`: (1) `@` A `136.68.210.52` → `75.2.60.5`; (2) `www` A `136.68.210.52` → CNAME `merchsmith.netlify.app`; (3) **no tocar** `api`, `_acme-challenge`, MX, SPF, DKIM ni DMARC (la API sigue en el LB y el certificado sigue válido). Hoy el TTL de `@` es 600 s → propagación ≈10 min. La app queda accesible solo vía `api` y, si hace falta, se puede abrir un host temporal en el LB. Si el rollback es por la app, alternativa más rápida sin DNS: en el URL map del LB enviar el `defaultService` a `merchsmith-prd-netlify-bs` (copia del mapa anterior en `merchsmith-backend/infra/prd/`).
- [x] **D.8 Dominios propios de tienda** — ✅ **Cerrado 2026-12-08**: `hub.mojopromotions.co.uk` Live (Check now → Securing → certificado ACTIVE → Live en ~10 min), login con la marca de Mojo verificado. (Settings → Domain; decidido 2026-12-08: dirección siempre activa `<slug>.merchsmith.com`, certificados automáticos, el dominio sirve la app completa con login con la marca del distribuidor).
  - **Código (en PRD)**: backend: estado `securing` entre DNS verificado y live; `store-hosting.client.ts` crea certificado gestionado (autorización por LB) + entrada en `merchsmith-prd-certmap` y añade el dominio a Identity Platform; `StoreDomainScheduler` (cada 2 min) lo pasa a live cuando el certificado está ACTIVE; liberación al quitar/cancelar/expirar redirect; `resolveStoreHost` (dominio live, redirect 90 días, `<slug>.merchsmith.com`, legado `distributor_domains`) usado por la marca del login, `GET /api/public-branding/host` y CORS dinámico. Frontend: estado "Securing" en la pestaña Domain (refresco cada 30 s) y redirección 308 en `proxy.ts` desde direcciones antiguas/siempre activas al dominio live.
  - **Infra pendiente**: (1) ✅ GoDaddy (John): A `stores` y A `*` → `136.68.210.52` (el certificado `*.merchsmith.com` ya existe; el LB ya manda cualquier otro host al frontend); (2) ✅ IAM de `backend-prd@` (2026-12-08): `roles/certificatemanager.editor` y `roles/identitytoolkit.admin`; (3) ✅ Doppler `prd`: `STORE_CERT_MAP`, `STORE_HOSTING_PROJECT`, montados en `backend-prd` (revisión 00026); (4) ✅ desplegado en PRD (2026-12-08: backend #99→#100, frontend #69→#70).
  - Mojo: `hub.mojopromotions.co.uk` en Cloudflare "DNS only" ✅ (no reactivar el proxy naranja).
  - Item "Domain" del menú de Settings ya no sale como "Soon": en PRD (frontend #71 → #72, 2026-12-08).
  - ✅ DNS de John creados (`stores` y `*` → LB); Mojo puso CNAME "DNS only" + TXT; primer alta real completada (Live).
- [~] **D.9 Emails desde el dominio del distribuidor** — **Avance 2026-12-08**: cuenta Postmark creada, `merchsmith.com` verificado (DKIM `20261208151902pm._domainkey` + Return-Path `pm-bounces`), webhook (Delivery/Bounce/Spam) a `api.merchsmith.com/api/webhooks/postmark` con Basic auth, 5 secretos montados en `backend-prd` (revisión 00028) → **PRD envía por Postmark**. Webhook probado OK (2026-12-08). **Cuenta aprobada (2026-12-08)**: servidor "Merchsmith PRD" en modo Live, `merchsmith.com` con SPF, DKIM y Return-Path verificados; email de prueba enviado a andre@. Pendiente: confirmar DKIM/SPF/DMARC pass en "Mostrar original" y alta del dominio de Mojo. Rollback: quitar los secretos POSTMARK_* del servicio. Original: (Emails → Sending domain): el código existe pero depende de **Postmark**, no configurado en PRD (`POSTMARK_SERVER_TOKEN`, `POSTMARK_FROM_EMAIL`, `POSTMARK_ACCOUNT_TOKEN` sin definir). Pasos: cuenta Postmark + servidor, verificar `merchsmith.com` como remitente, claves en Doppler `prd` y montarlas en `backend-prd`; después Mojo añade DKIM y Return-Path. ⚠️ Con Postmark activo **todos** los emails de la plataforma salen por Postmark (Gmail queda de respaldo). Hasta entonces los emails de Mojo salen como "Mojo Promotions via Merchsmith".

## Fase E — Stripe de punta a punta

- [x] **E.1** Tras D: webhooks live apuntando a `https://api.merchsmith.com/api/webhooks/stripe` (plataforma y Connect); quitar los de `run.app`; secretos en Doppler. — **Hecho (2026-12-07, en D.4)**: los 2 endpoints live (plataforma 8 eventos, Connect 4) apuntan a api.merchsmith.com; `STRIPE_WEBHOOK_SECRET` en prd con los 2 secretos.
- [x] **E.2** Connect OAuth: solo redirect `https://api.merchsmith.com/api/stripe/connect/callback`; `return_url`/`refresh_url` con las rutas nuevas de B. — **Revisado (2026-12-07)**: el backend construye el redirect desde `BACKEND_PUBLIC_URL` (= api.merchsmith.com) y `STRIPE_CONNECT_CLIENT_ID` de prd es distinto del de stg. Falta comprobar en Dashboard live → Settings → Connect → OAuth que el único redirect URI sea `https://api.merchsmith.com/api/stripe/connect/callback`. — **Hecho (2026-12-08)**: client ID live = Doppler prd; `api.merchsmith.com` puesta como predeterminada y eliminada la URI de `run.app`. Webhooks: 0 entregas aún (sin eventos suscritos desde el cambio); se confirmará con E.3/E.7.
- [ ] **E.3** Mojo conecta su cuenta Stripe en PRD (C.3). — Estado 2026-12-07: ningún entorno tiene `stripe_connections` en PRD.
- [ ] **E.4** Suscripción de plataforma de Mojo (**pendiente de validar con Mojo**: debe aparecer Bacs junto a tarjeta en el checkout; solo el Owner puede abrirlo): productos/precios live y IDs en BD. — **Revisado (2026-12-07)**: no hacen falta IDs de precio en BD; el checkout crea el producto y usa `price_data` con el precio del plan (Starter £250, Growth £750, Scale £1200). Mojo aún sin suscripción en PRD: la inicia desde Finance → Subscription.
- [x] **E.5** Bacs Direct Debit live aprobado (o plan B: BACS manual por proforma). — **Revisado (2026-12-08)**: Bacs **deshabilitado** en la cuenta de la plataforma (solo se usa en el checkout de la suscripción, tras `STRIPE_BACS_ENABLED`, hoy `false` en prd) y "desactivado por defecto" (no bloqueado) para cuentas conectadas. Para activarlo: Settings → Payment methods → cuenta de la plataforma → Débito BACS → Habilitar (Stripe puede pedir revisión), y luego `STRIPE_BACS_ENABLED=true` en Doppler prd + redeploy. **Habilitado en Stripe (2026-12-08)**: Débito BACS activo en la cuenta de la plataforma (límite inicial 10 000 GBP/semana). El backend ya trata el cobro diferido (`invoice.paid`/`invoice.payment_failed`). `STRIPE_BACS_ENABLED=true` en Doppler prd + redeploy de `backend-prd` (2026-12-08, run 48076252502 OK). Se verá en el checkout de la suscripción de Mojo (E.4).
- [ ] **E.6** IVA de la comisión de tarjeta (D-27) decidido.
- [ ] **E.7** (requiere una cuenta conectada: Mojo, o una cuenta Stripe propia conectada a Hundo P) Prueba real: pago con tarjeta de £1 (checkout y `/pay/[token]`) → webhook recibido → pedido "pagado" → reembolso → credit note. Verificar que un pago fallido **no** marca el pedido como pagado (T-100).
- [ ] **E.8** Stripe CLI/MCP: autorizar el plugin de Stripe en Claude Code (`/mcp`) si se quiere validar desde aquí.

## Fase F — QA end to end en PRD

- [x] Personas QA temporales (cliente de prueba de Mojo): flujo completo en PRD. — **Hecho (2026-12-08)**: proyecto `qa-prd-e2e` → precio aprobado → cesta → checkout a cuenta (PO) → MS-1001 → Check & send → acuse del proveedor → check OA → sin proof → producción → tracking → factura del proveedor → entregado; `INV-1001-01` emitida al despachar, email no enviado (`private_mode`). Ficheros de OA/factura inyectados (sintéticos). Sin validar: tarjeta (Stripe Connect sin conectar), sample/stock, cobro de la factura. **Bugs**: precio £62/u sobre coste £2 (regla de margen por unidad); caché persistida (`merchsmith.queryCache`) muestra estado viejo incluso tras recargar; `/distributor/orders/MS-1001` muestra la vista cliente (por UUID sí va bien); producto sin marca tratado como marcado (cesta "Branded", aviso de no reembolso, PO pack con proof/visual/artwork); vencimiento 26 feb en la confirmación vs 07 ene en la factura; productos manuales sin forma de activar variantes. **Limpieza (2026-12-08)**: borrado en transacción (dry run previo) de pedido, proyecto, producto, 2 usuarios (también en Identity Platform), orgs QA PRD Customer/Supplier/Distributor, relación Mojo↔proveedor, personas QA del switcher; contador `order_number_sequences` de Mojo reseteado → el primer pedido real será MS-1001. 19 `activity_logs` y 2 `file_assets` quedan sin actor/org (anonimizados).
- [x] Arreglos de los bugs del QA E2E. — **Desplegado en PRD (2026-12-08)**: backend #101→#102 (`3f13571`), frontend #75→#76 (`66f01fd`), versión `0.1.0-alpha.10.4`. Precio a cantidades fuera de los cortes recalculado con las bandas de margen (50 u con las bandas reales de Mojo = £3,48/u); caché persistida con generación por identidad e invalidación al restaurar; regla única de "marcado" (`isBrandedBuild`: no unbranded y al menos una posición activa) en cesta, PO pack y textos de UI; confirmación de pedido avisa "Emails not sent" con `private_mode` y el vencimiento se muestra como estimado desde despacho/entrega; activar un producto activa sus variantes en borrador; filas de coste provisional del proveedor sin PO; logo con fallback al wordmark; nombres de banda de margen únicos (Mojo tiene dos bandas llamadas "1": revisar con ellos). `/distributor/orders/MS-1001` y otros puntos resultaron efecto de la caché o comportamiento esperado. Tests: backend 3038/3038; frontend OK salvo 2 de `sidebar-nav-items` que ya fallaban en `dev`.
- [x] Repetir el QA E2E en PRD para validar los arreglos en merchsmith.com. — **Hecho (2026-12-08)** con Mojo, cliente QA y un proveedor QA en XD Connects: pedido a cuenta MS-1001 (2 paraguas × 50 u, £2.034) hasta entregado. Validado: precio a 50 u (margen 31 %), Unbranded en cesta y PO, confirmación con "Emails not sent" y vencimiento estimado, vista distribuidor de `/distributor/orders/MS-1001`, sin caché vieja entre perfiles, el proveedor solo ve coste. Acuses y facturas con PDF sintéticos. Sin validar: tarjeta (Mojo sin Stripe), sample/stock, aprobación de factura del proveedor, cobro al cliente y entrega real de emails (private mode).
  - Bugs nuevos: (1) el borrado del QA anterior dejó huérfanos (PO-1001-01 → 500 en Check & send; `INV-1001-01` → la línea 1 se despachó sin factura porque `invoiceOnDispatch` en `orders.service.ts` hace `return null` si el número existe: debería avisar o fallar); (2) "Deliver everything to one address" dice que no hay direcciones aunque existe "Head office"; (3) el color del proyecto (Black) no llega al PO ("No colour specified"); (4) en el menú del proveedor Finance y Sustainability apuntan a `/distributor/...`; menores: la lista de clientes no se refresca al crear uno, £769,23 en proyecto vs £769,00 en cesta, "from £15.83" (precio a MOQ) confunde.
  - **Arreglados y desplegados en PRD (2026-12-09)**: backend #103→#104 (`be5945b`), frontend #77→#78 (`6ef91ab`). (1) `invoiceOnDispatch` registra el error y devuelve 409 si el número de factura es de otra línea, en vez de omitirla; (2) la libreta de direcciones de la cesta se inicia, la primera vez, con las direcciones de la organización (`organisation_addresses` o `billing_address`); (3) las líneas sin marca toman el color de la línea, o el del brief si tiene uno solo, y llega a la cesta y al PO; (4) Finance y Sustainability del proveedor quedan en `/supplier/...` (nueva ruta `/supplier/finance`). Tests: backend orders+basket 276/276 + nuevos de color; frontend 46/46. No revalidado en merchsmith.com (decisión 2026-12-09). Pendientes los menores.
  - **Limpieza (2026-12-08)**: borrado en una transacción el pedido, proyecto, cliente QA PRD Customer, los 2 usuarios QA (también en Identity Platform) y todos los huérfanos del QA anterior (76 filas); 26 `activity_logs` anonimizados; contador de pedidos de Mojo a 1000 (el primer pedido real será MS-1001); personas QA quitadas del switcher. Quedan en GCS los PDF sintéticos.
- [x] Herramientas de dev apagadas (sin profile switcher, `/dev-auth-token` 404). — **Verificado (2026-12-07)**: `DEVELOPMENT_MODE`/`ENABLE_DEV_AUTH_TOKEN_ENDPOINT`/`NEXT_PUBLIC_DEVELOPMENT_MODE` = false, `NODE_ENV=production`; `POST /api/dev/auth/token` → 404 "disabled"; `/dev-auth-token` muestra la página 404; persona de dev inactiva (requiere flag + no-production).
- [x] Seguridad: CORS solo PRD, buckets privados, Cloud Run solo vía LB. — Cloud Run solo vía LB ✅ (D.4); CORS = `FRONTEND_URL` + dominios de tienda verificados (D.8) ✅; **buckets verificados (2026-12-08)**: `merchsmith-production-assets` y `-build-source` con public access prevention `enforced`, acceso uniforme y sin `allUsers`/`allAuthenticatedUsers` ✅.
- [x] Pendientes técnicos de PENDIENTES-PRD: `min-instances=1` en `backend-prd` (crons), crons sin duplicados, canal de alertas, feed "QA Test Supplier", sync diario de Impression Europe.
  - **Revisado (2026-12-07)**: `backend-prd` con `min-instances=1` y CPU siempre asignada ✅ (frontend también min 1). Crons en proceso (`@nestjs/schedule`, sin Cloud Scheduler); el feed-sync usa un bloqueo por config, así que varias instancias no duplican syncs. Impression Europe **sí corre a diario** (auto-sync activo), pero `computeNextImport` programa "fin anterior + 24 h" en vez de evaluar el cron → ya no corre a las 02:00 sino ~18:20 UTC y se retrasa unos minutos cada día (próximo: 2026-12-07 18:20). **Arreglado en local (2026-12-07, sin commitear)**: `computeNextImport` usa `nextCronRun` (cron evaluado en UTC) → tras el deploy, la siguiente ejecución vuelve a las 02:00 UTC. Identity Platform ya tiene `merchsmith.com`, `www` y `app` autorizados. **Desplegado en PRD (2026-12-08, backend #95→#96)**; **Verificado en BD (2026-12-08)**: import `completed` a las 02:00 UTC y `next_import_at` = 12-09 02:00 ✅. Feed "QA Test Supplier": ya no existe en PRD; queda un feed global duplicado **"Test Laltex"** (creado 11-04, nunca importado) junto a "Laltex Main Feed" → **archivado (2026-12-08)** (`archived_at` + `is_active=false`). Orgs vacías `QA PRD Supplier` y `QA PRD Distributor` (0 miembros, 0 productos) → reutilizables para el QA E2E o borrar. Canal de alertas: 4 políticas creadas (uptime, 5xx Cloud Run, CPU y disco de Cloud SQL) → **canal creado (2026-12-08)**: email `notifications@merchsmith.com` asociado a las 4 políticas. Solo llegará a andre@/john@ cuando exista el Google Group (D.5).

## Fase G — Go-live beta

- [ ] `private_mode_enabled = false` en PRD.
- [ ] Invitación/acceso al usuario de Mojo y aviso.
- [ ] Monitorización 48 h.

### Post go-live (traído de los planes anteriores)

- [ ] Netlify: dejar el sitio sin DNS 2–4 semanas como rollback y luego darlo de baja (preguntar a John si alguien lo usa). Supabase, Render, Vercel y AWS: apagarlos es una tarea aparte.
- [ ] Bajar staging/dev al mínimo: `backend-dev` con `min-instances=0` (o 1 si los crons lo exigen) y `max-instances=2`; `merchsmith-dev-pg` en `db-g1-small` sin HA, con backups; `frontend-dev` con `minInstances: 0`; apagar los crons de feed-sync en staging.
- [ ] Borrar la base temporal `merchsmith_staging_copy` y la base `postgres` (intento fallido) de la instancia de PRD.
- [ ] DMARC `p=quarantine` tras 2–4 semanas de informes limpios.
- [ ] Rotar las claves heredadas que se copiaron durante el proceso. Confirmar que `AI_API_KEY` en prd es una clave propia de producción.
- [ ] GitHub Team y ejecutar `scripts/github-protect-branches.sh` (PR obligatorio a `main`, 0 aprobaciones). Depende de John.
- [ ] Alerta de presupuesto en la facturación de GCP. Depende de John.
- [ ] Revisión de costes a los 30 días: tier de SQL y `min-instances`.
- [ ] Guía corta de uso para el distribuidor y canal para reportar errores.

---

## Decisiones (2026-12-05)

- Hundo P Merch **se conserva** como organización demo.
- Usuarios de Mojo `john@`, `josh@`, `tom@` se mantienen; luego se confirma si se borran `josh@` y `tom@`.
- Se conservan admins de plataforma y usuarios de proveedores.
- No se construye página de marketing; se mantiene la temporal existente (ver B.2.3b).
- Herramientas transversales (chats, calendar, calls, emails, notifications, profile, search) **sin prefijo**.
- Rutas: **un prefijo por rol** (`/platform`, `/distributor`, `/customer`, `/supplier`).
- Página temporal: **opción (a)**: no se toca Netlify; el balanceador de GCP envía a Netlify todo lo que no sea de la app.

## Preguntas al Owner del proyecto

1. **Clientes existentes** (Mojo: C-me, Crouch Recovery, Oh You Pretty Things, SMO UK Limited; Hundo P: Oh You Pretty Things): ¿se conservan, se borran o se mueven a la demo?
2. **Usuarios existentes** (25 en PRD): ¿cuáles se mantienen? En particular `josh@` y `tom@` de Mojo, `johnfayoung@gmail.com` y los usuarios de Hundo P.

## Preguntas abiertas

Ninguna por ahora.

## Recordatorios finales

- [x] **Profile switcher de desarrollo** — **Resuelto (2026-12-08)**: flag propio `NEXT_PUBLIC_ENABLE_PROFILE_SWITCHER` (frontend) y `ENABLE_DEV_PERSONA` (backend), los dos activos salvo `false`, independientes de DEVELOPMENT_MODE; desplegado en PRD (solo admins de plataforma). Original: revisar qué debe cumplirse para que en *Platform admin → Settings → Development* aparezca el apartado para añadir perfiles a la cuenta de admin de plataforma y cambiar entre ellos (flags `ENABLE_DEV_PERSONA` / `NEXT_PUBLIC_DEVELOPMENT_MODE`, persona en `users.metadata`). Decidir si en PRD debe estar disponible (hoy el plan lo apaga en F) y documentar los requisitos.
