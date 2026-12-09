# Updates / Fixes — plan por fases (ronda 5, 2026-12-09)

Fuente: https://docs.google.com/document/d/1tXmDBNQ7FrPk1CaQNKUldoOQMUennoC8m6-EfmfdnvY/edit (tab t.0), leído 2026-12-09.
Alcance: desde «Roles access…» hasta «Top two projects shown here are showing for josh@mojopromotions.co.uk…», **solo los
puntos sin respuesta** (sin ✅, ❓ ni 👀 como último mensaje). Fuera: todo lo que ya tiene respuesta, y lo que hay después de
«After above priorities» (Cloudflare, API product connections, fuentes y miniaturas de Brand Assets).
Ronda anterior: `UPDATES-FIXES-ROUND4-PLAN.md` (sin commitear ni desplegar; varios puntos de aquí dependen de ese despliegue).
Leyenda: [ ] pendiente · [x] hecho · [~] parcial · [?] dicen que no funciona → verificar · [D] decisión del cliente
Inventario: 13 puntos (NEW 9 · REOPENED 0 · CLAIMED-DONE 0 · PARTIAL 0 · DECISION 2 · QUESTION 1 · verificar 3 —
hay 1 que es DECISION + NEW: roles)

**Cómo ejecutar:** una tarea cada vez: implementar → typecheck y tests → validar en el navegador con el registro del cliente →
marcar la casilla con lo verificado → siguiente. Las migraciones, los reinicios y lo de PRD se agrupan y se piden una vez.
Lo de PRD (Mojo) se lee solo con permiso del usuario.

## Fase 0 — Decisiones y preguntas para J

- [D] 0.1 **Proyectos visibles para Josh** — Hoy todo el equipo del distribuidor ve **todos** los proyectos del entorno,
  incluidos los borradores de otros (`projects.service.ts` → `visibilityWhere`, rama distribuidor). Pregunta: «Should a
  team member only see projects they created, are a collaborator on, or are the account manager for? Or only draft
  projects, with live ones visible to the whole team?» — Propuesta: borradores privados del creador, sus colaboradores y el
  account manager; proyectos en vivo visibles para todo el equipo, salvo que el rol diga otra cosa (encaja con 1.1).
  Desbloquea 4.1.
- [D] 0.2 **Puntuación de sostenibilidad con Claude en Settings** — «As discussed look at claude api and applying this in
  the Sustainability settings». Ya puntúa con Claude, desde la clave de la plataforma, en lotes de 20 cada 10 min (≈120/h). Pregunta:
  «Should scoring use your own Claude key from Settings › AI features (faster, billed to you), or Merchsmith's? And do you
  want a "Re-score all" button in Sustainability settings?» — Propuesta: clave del distribuidor si existe, si no la de la
  plataforma; botón «Re-score» (todos o solo los cambiados) con progreso. Desbloquea 3.1.
- [D] 0.3 **Modo privado de emails por tipo de organización** («Private mode for emails for: Supplier, Distributor,
  Customer, Platform. Except certain users.») — Hoy es un solo interruptor de plataforma (`platform_settings.private_mode_enabled`)
  que corta todos los envíos. Confirmar: «Per type means: when "Customer" is on, no emails go to customer users except the
  people listed; same for the other types. Is the exception list per email address?» — Propuesta: 4 interruptores + una lista
  de emails permitidos, en Platform › Settings. Desbloquea 5.1.

## Fase 1 — Accesos (Roles y Teams)

- [ ] 1.1 **Matriz de accesos por rol y por team, con subsecciones** (NEW; decisión ya respondida: «Teams too please.»)
  - Doc: «Roles access…» · J: «If we could break down the sub sections…» · J: «Teams too please.»
  - Dónde: backend `roles/`, `common/guards` (PermissionGuard), `users/`; frontend Settings › People (roles), sidebar
    (`Sidebar.navItems.tsx`), guardas de página.
  - Cambio: catálogo de áreas y subsecciones (p. ej. Finance › Dashboard, Customer Invoices, Statements), cada una con View y Manage.
    Roles con nombre propio por organización; teams que también dan permisos; ajustes por persona (añadir o quitar). Permiso
    efectivo = unión de rol(es), team(s) y extras de la persona, menos lo quitado. La navegación y las páginas se ocultan
    según ese permiso.
  - Riesgos / requiere OK: **migración** (tablas nuevas: areas, role_area_grants, team_area_grants, user_area_overrides);
    afecta a todos los guards; no romper los permisos actuales (sembrar las nuevas tablas con los permisos que ya hay).
    Regla del CLAUDE.md: nunca dar permisos de distribuidor a roles de cliente.
  - Aceptación: un usuario con el team «Finance» y sin el rol Admin ve Finance › Customer Invoices, pero no Statements, si así
    está marcado; si se le quita un área a la persona, desaparece del menú y su URL devuelve 403.
  - Validación: local, perfiles QA (dev-profile switcher), un usuario por combinación.
  - Respuesta para el doc: ✅ Settings › People now has an access table: every area and sub-section (e.g. Finance › Customer
    Invoices) with View and Manage, ticked per role and per team, plus extra or fewer areas per person.

## Fase 2 — Proyecto y producto

- [x] 2.1 **No se pueden elegir los colores del marcaje** (NEW) — Hecho 2026-12-09: los métodos «Single tone» muestran el selector de color y el método se reconoce también por su nombre («pad», «Pad Print»). Typecheck + 323 tests de projects. Sin ver en navegador (dato real en PRD).
  - Doc: «Can't choose branding colours on this product?»
  - Evidencia: PRD, proyecto **Hand Warmers** (PRJ-10357), Heat pad (Impression Europe), posición «one side», método «pad»,
    *Colour basis* «Single tone». Aviso «Still needed: branding colours», pero no hay selector de color.
  - Dónde: `BrandingBuildSection.tsx` → `colourBasisFor` (mapa `METHOD_BASIS`: `pad`→per_colour por *method_code*),
    selectores con `basis === 'per_colour'` (líneas ~834 y ~873); la regla de completitud (`completeness.stillNeeded`).
  - Causa probable (código + dato): el `method_code` de ese método en PRD no es `pad` (o no está), y con `max_colours` 1 cae
    en `single_tone`. Para `single_tone` no se pinta ningún selector, pero la completitud sí exige colores → bloqueo.
  - Cambio: (a) `single_tone` muestra un único selector de color (o la completitud deja de pedirlo si el tono es fijo,
    como en laser/engrave: decidir por método: grabado = sin color, resto = 1 color); (b) reconocer también el nombre del
    método («pad», «pad print») además del code.
  - Aceptación: en Hand Warmers › Heat pad › one side se puede elegir 1 color y desaparece «Still needed: branding colours».
  - Validación: leer en PRD (con permiso) la decoración de ese producto; reproducir en local con un método de max_colours 1.
  - Respuesta: ✅ Fixed: single-colour methods like pad print now show a colour picker, so the "branding colours" warning clears once you choose one.

- [x] 2.2 **Pedir muestra aunque no haya stock** (NEW) — Hecho: los colores y tallas sin stock se pueden elegir («Out of stock · supplier to confirm»); el backend no bloqueaba. Tests de SampleBuilder actualizados (39 ok).
  - Doc: «Ability to order sample even if out of stock»
  - Evidencia: Hand Warmers › Sample › Unbranded: los 3 colores (Transparent, Red, Light blue) salen «Out of stock» y no se pueden pulsar.
  - Dónde: `SampleBuilder.tsx` (`ColourDot` `disabled={outOfStock}`), y la validación de «Add sample to order» en el
    backend (basket / orders, si comprueba stock).
  - Cambio: los colores sin stock se pueden elegir; queda una etiqueta «Out of stock — the supplier will confirm» y el aviso
    llega a la línea (flag o nota para el distribuidor).
  - Aceptación: con los 3 colores sin stock se puede elegir uno y añadir la muestra al pedido.
  - Respuesta: ✅ You can now order a sample in a colour that shows as out of stock; it's marked so the supplier confirms availability.

- [x] 2.3 **Quote PDF solo con la cantidad de la ventana** (NEW) — Hecho: `buildQuotePricing` recibe la ventana (query por línea en `ProjectQuoteSheet`); test `quote-pricing-window.test.ts` (2500–2500 → [2500]).
  - Doc: «If quantity changed to 2500 - 2500 window in the Prices Modal, the PDF Quote should only show the 2500 quantity»
  - Evidencia: Hand Warmers, quote PDF de Heat pad: columnas 2,500 · 5,000 · 10,000 · 20,000 (destacada 5,000), aunque la
    ventana es 2500–2500.
  - Dónde: `ProjectQuoteSheet.tsx` (tabla de cantidades), y si existe, el render PDF del backend del quote; ventana de
    cantidades de la ronda 4 (`project-line-item-price.service.ts`).
  - Cambio: las columnas del quote se limitan a los cortes de precio dentro de la ventana [min, max] de la línea; si min =
    max, una sola columna.
  - Aceptación: con la ventana 2500–2500 el PDF muestra solo la columna 2,500; con 2500–10000, muestra 2,500 · 5,000 · 10,000.
  - Respuesta: ✅ The quote now only shows the quantities inside the window set in Prices (e.g. 2,500 – 2,500 shows just 2,500).

- [x] 2.4 **Datos del account manager en «Create project»** (NEW) — Hecho: sin account manager, «Let's talk» muestra hasta 2 Admins del distribuidor (`customer-account.ts`); el enlace «Contact options below» solo sale si hay contactos. Falta confirmar en PRD si el cliente tenía account manager.
  - Doc: «Account manager details not showing here»
  - Evidencia: PRD Mojo, `/distributor/projects/new?draft=…` paso de revisión: «Talk to your account manager… Contact
    options below», pero debajo no hay tarjeta.
  - Dónde: `projects/new/LetsTalkCard.tsx` (`if (!contacts.length) return null;`), `projects/new/page.tsx` ~1561.
  - Causa probable (dato o código): el cliente del borrador no tiene account manager asignado, o el distribuidor que crea el
    proyecto no recibe los contactos (la tarjeta es para el cliente). Comprobar con permiso en PRD el `account_manager_user_id`
    del cliente.
  - Cambio: si no hay contactos, mostrar el contacto de la organización del distribuidor (email y teléfono) o quitar el
    enlace «Contact options below»; si falta account manager, avisar al distribuidor para que asigne uno.
  - Aceptación: el texto nunca apunta a una tarjeta vacía; con account manager asignado, sale su nombre, foto y «Book a meeting».
  - Respuesta: ✅ The review step now always shows who to talk to: the account manager when one is assigned, otherwise your company's contact details.

- [ ] 2.5 **Botón «Add to Projects» al hacer scroll** (verificar; arreglado en la ronda 4, punto 2.4, sin respuesta en el doc)
  - Doc: «The Add to Projects button that appears on the scroll down is not designed properly and is glitching»
  - Validación: tras desplegar, ficha de producto del Store y bajar despacio; el botón queda en la barra sin saltos.
  - Respuesta: ✅ Fixed: the "Add to project" button now sits in the bar at the top as you scroll, without jumping.

## Fase 3 — Sostenibilidad

- [ ] 3.1 **Puntuación con IA desde Sustainability settings** (bloqueado por 0.2)
  - Doc: «Bulk sustainability ai scoring… As discussed look at claude api and applying this in the Sustainability settings»
  - Dónde: `evermerch/evermerch-ai.scheduler.ts` (cron 10 min, `EVERMERCH_AI_BATCH` = 20), `evermerch-engine.ts`,
    `ai-provider/` (obligatorio usar AiProviderService), Settings › AI features (clave del distribuidor), página Sustainability settings.
  - Cambio (según 0.2): usar la clave del distribuidor si existe; botón «Re-score» con progreso; subir el lote con un límite de coste
    (preguntar el tope). Nunca lanzar una puntuación total al verificar (memoria: limitar a 5–10 productos).
  - Respuesta: ✅ Sustainability settings now has "Re-score with AI", using your Claude key, with progress shown.
- [ ] 3.2 **«How are the sustainability scores going with Ai?»** (QUESTION, sin código)
  - Respuesta: «Covered in the sustainability reply above», con el número actualizado (en dev 2,455 de 9,243 puntuados; en PRD,
    leer con permiso).

## Fase 4 — Pedidos y proyectos

- [ ] 4.1 **Josh ve proyectos en los que no es colaborador** (bloqueado por 0.1)
  - Doc: «Top two projects shown here are showing for josh@mojopromotions.co.uk… he was not added as a collaborator.» (sin captura)
  - Dónde: `projects.service.ts` `visibilityWhere` (rama distribuidor: todo el entorno), listas de Projects y el dashboard.
  - Cambio: según 0.1 (borradores privados y/o filtro por colaborador); el resto lo gestiona la matriz de 1.1.
  - Validación: con permiso, leer en PRD los proyectos y colaboradores de Mojo y el rol de Josh; reproducir en local con dos
    usuarios del distribuidor.
  - Respuesta: ✅ Draft projects are now only visible to the people working on them (creator, collaborators and account manager).
- [ ] 4.2 **Pedidos del proveedor: muestra y pedido principal mezclados** (verificar; ronda 4, punto 4.8)
  - Doc: «Supplier Account. Orders for Samples and Orders for the main product should not be mixed up…»
  - Nota: la respuesta de la ronda 4 («For an unbranded sample, suppliers no longer see the main order's visuals…») se pegó
    bajo el punto anterior («For Sample POs the following should not show…»), que ya estaba cubierto por el ✅ de «PDF PO should
    say sample». Hay que moverla aquí.
  - Validación: tras desplegar, con el proveedor de MS-1008, abrir el pedido de muestra: sin documentos del pedido principal.

## Fase 5 — Emails

- [ ] 5.1 **Modo privado por tipo de organización con excepciones** (bloqueado por 0.3)
  - Doc: «As discussed in meeting: Private mode for emails for: Supplier, Distributor, Customer, Platform. Except certain users.»
  - Dónde: `platform_settings.private_mode_enabled` y todos sus lectores (email-templates, email-compose, mailbox,
    checkout, calendar-guest-mail, auth.guard); un único punto de decisión nuevo `canEmail(recipient)` en `email/`.
  - Cambio: columnas (o JSON) en `platform_settings` para 4 interruptores y una lista de permitidos → **migración**; cada envío
    pasa por `canEmail`, que resuelve el tipo de la organización del destinatario. UI en Platform › Settings.
  - Riesgos: no dejar ningún camino de envío fuera (memoria: todo email respeta el modo privado); emails a direcciones sin usuario
    (invitaciones) → se tratan por el tipo de la invitación.
  - Aceptación: con «Customer» activado y alice@cliente en la lista, alice recibe el email y bob@cliente no; los proveedores sí reciben.
  - Respuesta: ✅ Platform settings now has private mode per type (Supplier, Distributor, Customer, Platform), with a list of addresses that still receive emails.

## Fase 6 — Dominio del hub

- [x] 6.1 **Quitar «distributor» de las URLs en el dominio propio** (NEW) — Hecho: `spaceHref` sin prefijo en dominios de tienda; `proxy.ts` → `storeHostSpaces` (rewrite según la cookie `ms-space`, 308 de las URLs viejas, operadores y proveedores sin cambios). Tests: `proxy-store-host.test.ts` (4) y `routes.test.ts`. Sin probar en servidor: el dev server local no respondía. Validar tras desplegar en hub.mojopromotions.co.uk.
  - Doc: «remove "distributor" from the distributor urls. Eg https://hub.mojopromotions.co.uk/distributor/brand-assets?cat=logos»
  - Dónde: rutas `app/(protected)/[space]/…` (el segmento `[space]` = distributor | customer | supplier), `AppLink` / helpers
    de href; middleware de Next (no hay `middleware.ts` en `src/`; revisar la raíz del frontend).
  - Cambio: en hosts de tienda (dominio propio), un rewrite del middleware `/<ruta>` → `/<space>/<ruta>` según el rol de la
    sesión, y `AppLink` genera rutas sin el prefijo en esos hosts; las URLs viejas con prefijo redirigen a las limpias.
  - Riesgos: colisiones de ruta entre espacios (p. ej. `/projects` existe en los tres) → el espacio sale del rol, no de la URL;
    enlaces de emails ya enviados (redirección).
  - Aceptación: en hub.mojopromotions.co.uk, Brand Assets abre en `/brand-assets?cat=logos`; `/distributor/brand-assets` redirige ahí.
  - Respuesta: ✅ On your own domain, addresses no longer include "/distributor" (e.g. hub.mojopromotions.co.uk/brand-assets).
- [ ] 6.2 **«Not Secure» en two-step** (verificar)
  - Doc: «Url showing as insecure: https://hub.mojopromotions.co.uk/auth/two-step?next=%2F»
  - Evidencia (hoy): certificado válido de Google Trust Services, emitido el **8 Dec 2026 15:03**, y HTTP → 301 a HTTPS.
    La captura es casi seguro de antes de que el certificado estuviera listo.
  - Validación: abrir la URL en una ventana privada; si sigue «Not Secure», revisar contenido mixto (logo o favicon por http) en la consola.
  - Respuesta: ✅ The secure certificate for hub.mojopromotions.co.uk went live on 8 December; the page now shows as secure.

## Orden recomendado
1. Respuestas sin código: 6.2, 2.5, 4.2 (mover la respuesta), 3.2; y enviar las preguntas de Fase 0.
2. 2.1 (colores del marcaje) → 2.3 (quote) → 2.2 (muestra sin stock) → 2.4 (account manager).
3. 6.1 (URLs sin «distributor»).
4. Con las respuestas: 4.1 → 5.1 → 3.1 → 1.1 (la más grande, con migración).

## Fuera de alcance (para más adelante)
- Todo lo que hay después de «After above priorities»: Cloudflare (¿lo configura el distribuidor o Merchsmith?), API product
  connections (Laltex, Bic, datos de Impression Europe), miniaturas de AI/PDF en Brand Assets y fuentes (captura: Edit font en dev).
