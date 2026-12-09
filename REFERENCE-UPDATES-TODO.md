# Reference updates → sistema real
> Fuente: `Merchsmith Platform Design/` · Índice: `Merchsmith Developer Index.html`
> Último check: 2026-12-04 · Ventana analizada: 2026-12-02 → 2026-12-04 (desde el último check) · Baseline: `cd78cd9` (export revisado en este check, ya en git; cambios frente a `9345a59`: `git diff -w --stat`: 423 archivos, 3787 inserciones / 1712 borrados; nuevos: `cust-gate.js`, `org-onboard.js`, `welcome-back.js`, `doc-name.js`, `assets/modal-review/`, páginas Project Statuses, Product Modal Consistency, Tab Header Options, Customer Welcome Back y las 3 "Team Member" ya archivadas)
> Cómo usar: ver "Handoff" al final. Al terminar una tarea (verificada en código), moverla a Completadas.
> Detalle del check anterior: `git show 9345a59:REFERENCE-UPDATES-TODO.md` (check 2026-12-02, T-1…T-31).

## Resumen ejecutivo
- **Fuentes:** 191 entradas de changelog nuevas (74 del 3 Dic, 117 del 4 Dic) en 49 páginas; ~85 son del modal de producto del proyecto. `HANDOVER.md` +132 líneas técnicas (3–4 Dic). `START-HERE.md` y `CLAUDE.md` sin cambios. Todas las entradas tienen su cambio en el diff; las ~380 páginas con 8–12 líneas son solo `?v=` y la etiqueta de `_runtime`.
- **Lo grande 1: el modal de producto se rehace.** Visual y prueba corren en paralelo con estados propios, y el Branding pasa a ir por posición (Method → Artwork → Visual images → Proof visuals). Hay tamaños de imagen fijos con límite de 1 MB y posiciones personalizadas con su propia tabla de precios. La validez del precio cuenta **desde el envío** (hoy cuenta desde la aprobación). Cantidad única con ventana. Stock con confirmación registrada e In stock automático por feed. Nuevo flujo de muestras y aprobación de prueba solo tras ver todos los visuales. Además, un rediseño visual completo (barra plegada, pestañas A+C, chips de estado unificados).
- **Lo grande 2: un solo onboarding y cliente bloqueado hasta terminarlo.** "Check your details" y "Accept invite" se retiran. El quick sign-up termina en Customer Onboarding (con Skip / Save and finish later solo para él). Un cliente no configurado ve la plataforma bloqueada, salvo su proyecto, el chat, el perfil y la tienda. Los onboardings de distribuidor y proveedor se rehacen con la misma shell, con modo de miembro del equipo. Nuevo rol de proveedor **Product Range**.
- **Lo grande 3: literatura comercial y "Send quote".** Grupos de páginas, grupo por defecto de la plataforma y grupo por cliente. El PDF de quote elige las páginas y se envía por email con el PDF adjunto. Nueva convención de nombres de PDF.
- **Finance:** comentarios internos y notas en facturas y POs con el panel compartido Notes / Comments / History. La fila de factura pierde el botón de tarjeta.
- **Contradicciones con el sistema real:** `users.email` es único global, y la referencia quiere un login separado por distribuidor con el mismo email (D-1). El rollup de diseño es secuencial y la prueba exige un visual. Reabrir el diseño hoy es del cliente y no pide motivo. La validez del precio se cuenta desde la aprobación. El cliente tiene una pestaña "Additional costs" que la referencia quita. El bloqueo actual solo cubre a los leads.
- **Riesgos:** grupos de literatura, confirmaciones de stock, vistas de visuales de prueba y posiciones personalizadas van en **tablas nuevas con RLS** (el estado del builder puede ir en el JSON `branding_build`, sin migración). Los `note_subject_type` nuevos (factura, PO) necesitan ampliar el enum. Los emails nuevos (Send quote, Welcome back, invitaciones al pasar a live) deben respetar `private_mode_enabled`. El In stock automático no debe disparar syncs de feed.
- **Orden recomendado:** (D-1…D-3 resueltas el 2026-12-04 con la opción recomendada) primero T-1 y T-7 (contratos del modal), T-25 (rol), T-19 / T-20 (bloqueo y onboarding único). Luego T-17 → T-16, T-11, T-12, T-13 y el resto por prioridad. T-33…T-35 siguen bloqueadas por terceros.

## Tareas abiertas

> Brechas de la validación 2026-12-05 (V-*). Decisiones del usuario: precio caducado bloquea el pedido; se restaura "Take card payment" masivo; con app contable los write-offs se gestionan fuera.

### Pendiente de la validación 2026-12-05
- [x] V-3b · Sample: "Supplier quote" solo si ya está en uso (Cost price / Free por defecto), sin panel blanco, sin "Order sample" duplicado. Stock: "N needed" por color, confirmaciones registradas, sin panel blanco.
- [x] V-6b · Visual images por posición (`p.visuals`; legacy `productVisuals` se conserva) y chip punteado "Choose colour". Verificado en el navegador (QA Branded Flow).
- [x] V-7b · Matriz y Quote del cliente limitados a la ventana (`windowBreaks`), con paradas etiquetadas en el slider.
- [x] V-8b · No aplica: el changelog posterior de la referencia quita la fila plegada y decide no hacer snapping.
- [x] V-14b · Project Status Sheet e informes Finance / Orders / Sustainability con nombre de PDF (`printAs`, `dashPdfName`). Blank Stock PO y Projects Summary no tienen pantalla equivalente en el sistema real: no aplica.
- [x] Grupo 1 (resto de la validación 2026-12-05):
  - T-2: título "Branding: Position, Method, Colours" (las variantes ya eran chips en el paso 1).
  - T-3: guías de tamaño detrás de un chip "Tips" con tooltip.
  - T-7: "N days" editable por línea (`branding_build.priceValidDays`, 1–365; DTO lo acepta).
  - T-11: insignia "In stock · live feed".
  - T-12: muestra de color en la tabla de pedidos de muestra.
  - T-17: paginación 20 (grupos) / 25 (overrides) / 18 (selector del Quote); columna "Set by" con quién y cuándo.
  - T-18: Quote y Project Sheet usan el nombre del proyecto; el adjunto de Send quote ya llevaba ddmmyy.
  - T-20: el onboarding completo de cliente no ofrece Skip.
  - T-23: el paso Team de un distribuidor sin terminar deja a la gente en espera (`POST /onboarding/team-waiting`) y se invita al pasar a live.
  - T-17 Pages: vista Pages (búsqueda, filtro por grupo, orden, rejilla de 24, selección múltiple con Add to group / Add to a new group / Delete, cajón con detalles). El editor de grupo añade páginas desde una rejilla con búsqueda de 18. El orden global desaparece: lo marca cada grupo. Como en la migración de la referencia (sales-lit v4), si aún no hay grupos, las páginas activadas pasan a un grupo "Standard pages" por defecto (se crea al abrir los grupos).
  - T-15: slider del cliente con tramos equiespaciados y pasos de 5 entre ellos (v211); Sample options con interruptores. Las tarjetas Sample/Stock y la tabla por color ya coincidían.

### Heredadas
_Ninguna. Las tareas externas (T-33…T-35) están en "Apartadas para después"._

## Apartadas para después
> Fuera de la lista principal: dependen de cuentas, permisos o credenciales externas. Retomar cuando estén disponibles.

- [ ] T-33 · Llamadas con Aircall: activar el número y probar llamadas reales (antes T-29) · Prioridad P1 · Tamaño M
  - Estado (2026-12-09): **funcionando en PRD**. Mojo Promotions conectado el 2026-12-08 (credenciales cifradas, webhook registrado, grabación confirmada, sin errores). Último evento recibido el 2026-12-09 a las 15:01 UTC. 4 salientes completadas. Config de PRD correcta: `BACKEND_PUBLIC_URL=https://api.merchsmith.com`, `FEED_CREDENTIALS_KEY` definida, `DEVELOPMENT_MODE=false`, y el webhook responde 401 sin token.
  - Hecho 2026-12-09: el cliente no encontraba cómo colgar. El SDK no tiene comando de colgar (el botón está dentro del panel de Aircall), así que, si se oculta el panel durante una llamada, ahora aparece una píldora «On a call · Show Aircall to hang up» para volver a abrirlo. Además, el panel hace scroll en pantallas bajas. Falta desplegarlo.
  - Pendiente:
    - una llamada **entrante** real después de la conexión, que aparezca en History al momento;
    - ver «Recording» en el detalle de una llamada;
    - confirmar que el admin de Aircall autorizó el dominio `merchsmith.com` (widget Everywhere);
    - registro RIS del número;
    - OAuth cuando Aircall apruebe la app.
- [ ] T-34 · Mailbox: Bcc real, Microsoft 365 y redeploy (antes T-30) · Prioridad P1 · Tamaño M
  - Estado: Gmail verificado. Microsoft 365 hecho en código (2026-12-04) sin probar. Pendiente externo:
    - permisos `Mail.Read` / `Mail.Send` y redirect `<BACKEND_PUBLIC_URL>/api/mailbox/microsoft/callback` en Entra;
    - MX de `log.merchsmith.com` → Postmark inbound;
    - External + CASA para el piloto con Mojo.
- [ ] T-35 · Integración contable bidireccional (antes T-31) · Prioridad P2 · Tamaño L
  - Estado: Xero cerrado (Demo Company UK); QuickBooks en pausa (sin app de Intuit); faltan Sage, FreeAgent, Zoho Books, KashFlow y Clear Books (credenciales del usuario).

## Decisiones pendientes
- [x] D-1 · **Resuelta 2026-12-04: opción 1 (cuenta global; solo las comprobaciones se limitan al distribuidor).** **Mismo email en varios distribuidores (T-26).** La referencia dice que cada distribuidor es su propio entorno: el mismo email puede tener un login separado en otro distribuidor, y las comprobaciones no miran fuera. En el sistema real `users.email` es `@unique` global (`schema.prisma:2608`) y una cuenta pertenece a varias organizaciones. Opciones: (1) mantener una cuenta global con membresías por distribuidor y limitar solo las *comprobaciones* al distribuidor (no revelar si el email existe fuera) [recomendada: sin migración de identidad, mismo efecto visible]; (2) usuarios por entorno (`unique(email, environment_id)`): cambio grande de auth y Supabase; (3) dejarlo como está.
- [x] D-2 · **Resuelta 2026-12-04: opción 1 (solo tu propio equipo).** **A quién se puede mencionar en comentarios de pedido (T-31).** La referencia: solo tu propio equipo (el cliente, a sus compañeros). Hoy la lista sigue la audiencia del hilo (en el hilo de cliente, el distribuidor puede mencionar al cliente; en el de proveedor, al contacto del proveedor). Opciones: (1) adoptar "solo tu equipo" [recomendada: coincide con Finance y con las notas]; (2) mantener la audiencia del hilo; (3) tu equipo + la audiencia del hilo.
- [x] D-3 · **Resuelta 2026-12-04: opción 1 (solo clientes nuevos; los existentes se marcan como configurados en la migración).** **Alcance del bloqueo de clientes (T-19).** La referencia bloquea también a los clientes de onboarding completo que no lo han terminado. Hoy hay clientes reales sin onboarding terminado (creados antes del flujo) que quedarían bloqueados. Opciones: (1) bloquear solo a clientes creados desde ahora y marcar como configurados a los existentes en la migración [recomendada]; (2) bloquear a todos los no terminados; (3) bloquear solo a los leads de quick sign-up, como hoy.

## Sin acción (solo prototipo)
- Botones "Start again" de Customer Sign Up y de los tres onboardings: la referencia dice explícitamente que no se construyan.
- Páginas "Team Member" de los tres onboardings: creadas el 3 Dic y archivadas el 4 Dic (el modo miembro va en T-21).
- Páginas de decisión: Tab Header Options (A+C, llevada a T-15), Product Modal Consistency (aprobada, T-15) y Project Statuses (registro de decisiones de T-1, T-7, T-11, T-12).
- Movimientos a "Mockups & decisions" o "Archive" (Order Payment Panel Options, Gallery Concept, Branding Builder, Supplier Connections, Footer Option A, Store Home Merchery / Mockup, Price Matrix, Design Split, Organisations Concept, Sidebar Hover Rail, Project Sheet) y páginas añadidas al índice en Archive (Previous, Rail Modal, standalone, export source, share, uploads, Canvas); Customer Finance añadida al índice.
- Pruebas revertidas el mismo día en el modal: el cristal más fuerte en el visual, la "Quote image" opcional, la prueba en 2:1 y la de 2,440 × 1,930, el snap nativo y el plegado de la fila. Solo se implementa el estado final (T-3, T-15).
- Restauración de `project-brief.css`, que se había sobrescrito por error: arreglo del prototipo.
- Distributor Settings › Company profile: nota movida y tira de logos oculta (cosmético, sin equivalente; los logos ya están en Branding).
- Arreglo de `proforma-doc.js` (`it.rows` no era lista): fallo del prototipo.
- `_runtime/files/*.js`, `?v=` y `assets/modal-review/` (capturas de auditoría, útiles como referencia de T-15).

## Completadas
- [x] V-1…V-14 · Brechas de la validación 2026-12-05
  - Hecho 2026-12-05. Decisiones: precio caducado bloquea; "Take card payment" masivo vuelve; write-offs en la app contable.
  - V-1: cesta y checkout dan 409 / problema "The approved price has expired" (`priceExpired`); barra, chip de fila ("Resubmit" / "Expired") y pill "Expired"; sin Add to basket; "Valid for N days" y el quote sheet leen el ajuste.
  - V-2: lista "Recorded confirmations" en Stock (GET confirmations). V-3: etiquetas de estado de muestra (Ordered, Being checked / With the supplier, In production, Dispatched, Review sample / Awaiting review, Approved, Rejected · feedback, Cancelled); sin "Order sample" duplicado (v212); el botón de la tarjeta dice "Order another sample".
  - V-4: "View all N proof visuals to approve (k left)" salta al siguiente sin ver. V-5: chip en espera sin borde; fila "Visual · Submit" / "Proof ✓" (V/P solo en celdas <120px).
  - V-6: pasos a todo el ancho; "unbranded" dentro del paso 2 (sin paso Other); proof visuals y Branding size (actual) dentro de cada posición con Required (fuera del Proof tab, que deja Notes/Warnings); completitud con proof visuals, tamaño y visual images.
  - V-7: "Remove window"; columnas de la tabla del cliente limitadas a la ventana; paradas del slider en extremos + tramos con etiqueta. V-8: resaltado y subrayado deslizantes en PanelTabs.
  - V-9: gate abre solo proyecto, tienda y chat (Home y settings se bloquean); textos de la referencia. V-10: final del quick sin terminar (Steps left, Back to your project / Do <step> now, sin tour); "Looks right" para todos los clientes. V-11: casilla "It's a different company, carry on" obligatoria también en Quick sign-up.
  - V-12: "Take card payment" masivo restaurado. V-13: con app contable, Receive payment rechaza write-offs (409) y oculta la opción; ya no se encolan `write_off`; SyncPanel sin cuentas de write-off.
  - V-14: albarán con empresa del cliente (solo distribuidor), statement de cliente con su empresa, Subscription / Onboarding Invoice, PO borrador sin "Draft".
  - Evidencia: backend 2977/2978 (el fallo es `calendar-calendly.spec`, intermitente: pasa solo 14/14); frontend 1251/1251; tsc limpio en los dos; sin errores de lint nuevos. Navegador (Test Distributor, QA Branded Flow 2026-10-21): chips "Visual · Submit" / "Proof · Submit" y "Resubmit"; barra "Price expired · was valid until 20/11/2026" sin Add to basket y pill Expired; Branding a todo el ancho con Required y unbranded en el paso 2; pestañas deslizantes (transición left/width). Sin probar en el navegador: vista de cliente (gate, onboarding, muestras), Finance y PDFs.
- [x] T-15 · Rediseño visual del modal de producto · Prioridad P2 · Tamaño L
  Scroll rebuilt to the handover's final state, with no snapping: the product row scrolls with the work; an IntersectionObserver folds it once it is out of view (nothing changes height, so no jumps or flicker). The old freeze/slim logic and the shrinking title are gone
  Folded title bar (.pm-mini, new ProductMiniBar): 56px thumbnail (visual on its background colour, else the product image), name, supplier (distributor only), and .pmm-seg: Design · Price · Sample · Stock in equal 96px columns, a status dot each, a sliding pill, and the status words in the tooltip. Picking an area opens it and lands its first card under the pinned title + tabs (the bar stays folded); clicking the product goes back to the top. Tabs stay pinned under the bar
  Tabs A+C (PanelTabs): tinted open tab with an underline in the accent; faint tint on the others that deepens on hover; reduced motion respected
  Carried over from T-14: the section header (read-only), the Sample/Stock/Price pills and the tabs use StatusChip (Branding 'N to add' / Complete; Visual and Proof: Approve / Reply to studio / Submit / Revise or the status); the big 'Visual approved' and 'In stock' blocks are gone (a quiet 'Reserved' / 'From the live feed' note stays); Stock bar buttons are 34px
  Verified in browser as Test Distributor (qa-combined-checkout): fold on scroll, the bar's area switch (Price → Design, landing under the tabs), Design tab chips. Customer view covered by tests only (the bar has no supplier for a customer)
  Closed 2026-12-05 (was 'Not done'): the section header is pinned with the tabs (24px paper strip below; tabs sit under it via --pm-sec-h); builder cards carry a grey header strip, 30px gaps (tabs → panel and between Branding cards); bar buttons are all 34px (Design, Price, Sample, Stock); the folded bar shows deadline chips (supplier order-by/delivery for the distributor only, customer order-by/delivery); narrower table (flag/comment 0.32fr, 0.36fr under 1101px; price 0.9fr)
  Verified in browser 2026-12-05 as Test Distributor (qa-combined-checkout, Design): header at 211px under the mini bar, tabs at 291px, chips 'Supplier order by Mon. 7th Dec' / 'Customer order by Mon. 7th Dec'. Full frontend suite 1249/1249, tsc and eslint clean
  Tests: full frontend suite 1249/1249 (ProductModal and StockBuilder expectations updated); tsc and eslint clean on the changed files
- [x] T-14 · Estados y chips unificados · Prioridad P2 · Tamaño M
  One chip component (StatusChip: green ✓ done, pink your move, white/grey ◷ waiting, red ✕ Not approved / Not in stock) used by the row's Design chips and now Price, Sample and Stock (stageChip in product-status.ts, built from the existing whose-move table). The whole stage row is the button, so clicking the chip opens that tab
  Wording in sentence case: Info needed, Not approved, Awaiting approval, Being checked (STAGE_STATE_META, Visual/Proof tabs, the decline note, the Price pill, the proof sheet)
  Home: a visual or proof with Info needed is listed as a Design task with 'Reply to studio ›' (CustomerHome + test)
  Verified in browser as Test Distributor (qa-combined-checkout): Visual ◷ Info needed, Proof Submit, Price ◷ Awaiting approval, Sample Confirm price, Stock Check stock
  Moved to T-15 (the modal redesign): the chip in the modal's section header and tabs, removing the big In stock / done blocks, and same-size bar buttons
  Tests: full frontend suite 1249/1249 (updated wording in ProductModal, PriceBuilder, VisualProofSection; new stageChip and Home tests); tsc and eslint clean
- [x] T-24 · Onboarding del proveedor: feed "Set up later", logo y términos · Prioridad P2 · Tamaño M
  Product feed step: 4th option 'Set up later' with the reference text; backend DTO accepts feed_mode 'later' (no CHECK on the column, checked in DB) and the feed step completes with it (onboarding spec 50/50). Distributors can't see the products: new products are draft and need Merchsmith approval, so nothing shows until they are set up and approved
  Company step (supplier): new 'Your logo' block under the company details (the supplier steps had no logo upload) with Crop to the logo and Remove white background, applied by editLogo before upload
  Notifications step: supplier-only group 'Product approvals and feed' (feed_error, sus_review); notifyGroupsFor(kind) + test
  Terms: the supplier terms step had no placement-fees line — nothing to remove
  Closed 2026-12-05 (was 'Not done'): the supplier's logo step adds a Full logo (portal header) with Tone Original / Mono white / Mono black, Crop and Remove white background; stored on the organisation's full_logo + full_logo_tone (no migration), which the supplier header already renders. Onboarding tests 34/34, tsc clean
  Verified in browser as Supplier Admin (Test) at /onboarding: Set up later shows the text (not saved); Your logo block with both options. tsc clean; the remaining eslint error in OnboardingFlow (react-hooks/refs, StoreAddress) was already there
- [x] T-4 · Colores de fondo de visuales y de imágenes de tabla · Prioridad P2 · Tamaño M
  Settings › Branding: new 'Visual background colour' card with 'Visual background' and 'Project table images' pickers (white default), saved as branding.visualBg / tableImgBg in environment settings (no migration). Verified in browser as Test Distributor: PATCH 200, value kept after reload, then reset
  View brief: 'Distributor only · Not shown to the customer' panel with the Visual background tile (Studio default / This project + colour); stored in project_briefs.defaults.visualBg. Verified in browser and DB (#eef1e6), then returned to Studio default. Hidden for customers; the backend keeps the stored value on a customer save and drops malformed colours (projects.service guardVisualBg + spec)
  Applied via useVisualBackgrounds(projectId): Visual tab viewer, project table thumbnail (visual → visual bg, product image → table bg), gallery card, quote cover thumbnails and product pages (stock photos keep grey + multiply)
  Fixed in passing: the workspace tab title showed the print sheet's file name (T-18); it now changes only while printing
  Closed 2026-12-05 (was 'Not moved'): the brief's 'Distributor only' panel now holds Sample, Sustainability, Split delivery and the Visual background tile; colour tiles full width; Design's 'Background colour' chip opens the brief and flashes the tile. Verified in browser as Test Distributor
  Tests: backend projects.service 39/39; frontend VisualBgPanel test + projects/settings suites 308/308; tsc and eslint clean
- [x] T-28 · Admin: asistentes de invitación de distribuidor y proveedor · Prioridad P2 · Tamaño S
  Supplier wizard steps now Organisation / Type / Contacts / Logo / Review (colours removed; brand_colours no longer sent) — verified in browser at /admin/suppliers?add=1
  Review steps of both wizards use the reference texts (owner email, others invited when live); distributor wizard adds a no-logo note
  Distributor drawer lists waiting additional users badged 'Waiting · invited when live'
  tsc + eslint clean
- [x] T-27 · Tour para distribuidores y proveedores · Prioridad P2 · Tamaño M
  - Hecho 2026-12-05.
  - Backend: paso personal opcional `tour` ("Platform tour") también para distribuidores y proveedores (`onboarding-steps.ts`; sin migración, sin CHECK).
  - Frontend `PlatformTour`: `tourSteps(kind)` con los pasos de la referencia v6:
    - distribuidor: Leads, Store, Projects, Orders, Customers and suppliers, Chat, Finance, Sustainability, Settings;
    - proveedor: Products, Orders, Chat, Calendar, Finance, Sustainability, Settings.
  - El nudge "New here? Take a 1-minute tour" sale en las portadas de cliente, distribuidor y proveedor; "Take the tour" en el menú de perfil para los tres; el final del onboarding ofrece "Show me around" también a distribuidor y proveedor.
  - Evidencia: onboarding backend 50 ✓; frontend onboarding / dashboard 57 ✓ + test de `tourSteps`. Sin verificar en el navegador: la sesión es de admin de plataforma (layout de operador, sin tour).
- [x] T-18 · Nombres de archivo de los PDF · Prioridad P2 · Tamaño M
  - Hecho 2026-12-05. Helper `docName` / `docFileName` / `docRef` / `docDay`, igual en backend (`src/common/doc-name.ts`) y frontend (`src/lib/doc-name.ts`), con la tabla de ejemplos de `doc-name.js` en tests.
  - Backend `filename` de los PDF con `<Company> <Type> <Reference> <Version>`: VAT Invoice (también el adjunto del email), Credit Note, Order Confirmation / Pro Forma, Purchase Order / PO Cancellation / borrador, Delivery Note, Statement (ddmmyy), Remittance Advice, Merchsmith Invoice / Next Payment.
  - Frontend: hook `useDocTitle` (con una excepción en `DocumentTitle` para que el layout no lo reescriba como "<Org> | <Page>") pone el `document.title` (lo que usa "Guardar como PDF") en factura, abono, documentos de pedido, PO, albarán, proof A3 (v2), Quote y Project Sheet; los botones Download PDF, Send quote y Statement usan el mismo nombre.
  - Evidencia: backend finance / orders / me / basket / common 583 ✓ (tests de nombres actualizados); frontend completo 1239 ✓. Sin verificar en el navegador: las páginas de impresión abren el diálogo de imprimir solas.
- [x] T-31 · @menciones en comentarios de pedidos · Prioridad P2 · Tamaño S
  - Hecho 2026-12-05 (D-2: solo tu propio equipo).
  - Backend `order-social.service.ts`: las menciones se validan contra el equipo de quien escribe (distribuidor → su organización; cliente / proveedor → la suya), sea cual sea el hilo. Mensaje "You can only mention people in your own team".
  - Frontend `OrderSocial`: la lista ofrece solo tu equipo (sin ti); flechas ↑/↓ para moverse, Enter / Tab para elegir, Esc para cerrar; Enter solo publica con la lista cerrada; las @menciones se resaltan en el comentario.
  - Evidencia: order-social 10 ✓ (test nuevo en el hilo de cliente); frontend completo 1157 ✓ (también se corrigió el test obsoleto de CustomerHome "With production").
- [x] T-10 · Pestaña Discounts en una sola tabla · Prioridad P2 · Tamaño S
  - Hecho 2026-12-05. `DistributorDiscountsSection`: una sola tabla Level / Discount / Applied / Change.
    - Producto y proyecto se editan en la propia tabla; el descuento de proyecto crea la regla `scope: project` para todos los productos.
    - Cliente enlaza a la ficha de la organización; categoría y sitio a `/store/settings?tab=discounts`.
    - Nota cuando el descuento del producto oculta el del proyecto, y pie con el orden de prioridad.
  - Evidencia: test nuevo de T-10 (POST `scope: project`, enlaces); PriceBuilder 63 ✓.
- [x] T-9 · Cliente: cargos adicionales dentro del Quote · Prioridad P2 · Tamaño S
  - Hecho 2026-12-05. `PriceBuilder`: el cliente ya no tiene pestaña Additional costs; dentro del Quote aparece el paso numerado "Additional costs" con cada cargo y "Additional costs total" (o "No additional costs on this line."). El distribuidor no cambia.
  - Evidencia: PriceBuilder 63 ✓ y ProductModal 20 ✓ (tests actualizados).
- [x] T-30 · Fila de factura de cliente sin botón de tarjeta · Prioridad P2 · Tamaño S
  - Hecho 2026-12-05. Solo frontend.
  - `CustomerInvoicesTab`: sin el enlace £ ni `PayByCardButton` en la fila, y sin "Take card payment" en la barra masiva.
  - Icono `ReceivePaymentIcon` (el `recv` de la referencia) en la fila, la barra y el botón del panel. Con Xero / QuickBooks conectado, el icono abre Receive payment en modo Card.
  - Evidencia: finance 46 ✓; en el navegador (Finance › Customer invoices) las filas sin pagar muestran recv ✉ ↗ ⎙, sin botón de tarjeta.
- [x] T-5 · Posición de marcaje personalizada con su tabla de precios · Prioridad P1 · Tamaño L
  - Hecho 2026-12-05.
  - Backend:
    - tabla nueva `project_line_custom_positions` (migración `20261205160000_line_custom_positions`, aplicada; RLS activada) con `price_table` en JSON: `{methods:[{key,name,colours,setup,breaks:[{min_qty,unit}]}]}`;
    - rutas CRUD `projects/:projectId/line-items/:lineItemId/custom-positions`; solo el distribuidor; la fila bloqueada devuelve 409; el cliente recibe la posición sin precios;
    - el motor de precios añade cada fila de la tabla como método sintético `custom:<id>:<key>`, así que la matriz, la combinación de posiciones, la aprobación, el carrito y el checkout la cobran sin otra rama;
    - el branding valida que un método `custom:` pertenece a esa misma línea; al borrar la posición se quita del build, y al editar se limpian los métodos que ya no existen.
  - Frontend: "+ Add custom position" abre `CustomPositionDialog` (nombre, tamaño máximo, métodos con colores, setup y tramos). Al guardar, la posición entra marcada en el build con su primer método. Hay "Edit price table" en la fila, y la X borra la posición tras confirmar.
  - Evidencia: backend price-engine y project-line-items 245 ✓ (incluye setup £20 + £1,50/u a 100 u = +£170); frontend projects 305 ✓; tsc limpio en los dos.
  - Navegador 2026-12-05, en QA Branded Flow 2026-10-21 (100 u):
    - creada la posición "QA Custom T5" (setup £20 + £1,50/u): POST 201, entra en el build con "Max 80 x 80 mm · Custom price table" y "Edit price table";
    - la venta en vivo pasa de £8,24 (aprobado) a £11,64;
    - el resumen del Price builder muestra "Embroidery";
    - borrada desde la ventana: la fila desaparece de la BD y se quita del build.
  - Arreglado durante la verificación: los métodos personalizados salían como "No method" en el Price builder y en las pestañas Visual / Proof. El hook nuevo `useLineDecorationMethods` une los métodos del producto con los de las posiciones personalizadas.
- [x] T-3 · Especificaciones de imágenes de visual y prueba · Prioridad P1 · Tamaño M
  - Hecho 2026-12-05.
  - Backend: propósito de subida `design_image` (png / jpeg / webp, ≤1 MB). El presign exige `size_bytes`; `completeUpload` comprueba el tamaño real en GCS y borra lo que supere el límite.
  - Frontend: rechazo >1 MB con toast antes de subir; medición en px con aviso si es menor que la especificación (visual 2,400 × 1,200; prueba 2,630 × 2,170); conmutador Safe area; reordenar arrastrando; miniaturas de la tabla y del quote con cover centrado y `productVisuals` en vivo; área de imagen 223 × 183 mm en `ProofSheet`.
  - Evidencia: backend file-assets 57 ✓; frontend projects 304 ✓ (incluye un test nuevo de rechazo >1 MB); tsc limpio.
  - Navegador 2026-12-05: la pestaña Visual muestra los Tips 2,400 × 1,200 y el conmutador "Show safe area".
- [x] T-2 · Branding por posición con guía de completitud · Prioridad P1 · Tamaño L
  - Hecho 2026-12-05. Solo frontend, todo en `branding_build`, sin migración.
  - Util pura `lib/branding-completeness.ts`:
    - `brandingCompleteness`: color de producto, al menos una posición marcada y, en cada posición, método y artwork; sin marca = completo;
    - `sortSizes`: orden de tallas XS → 5XL y luego números.
  - `BrandingBuildSection`:
    - paso 1 con variantes por color (varias, en orden de tallas) en `productColourVariants`; la primera del Primary es el `designVariant`;
    - paso 2 "Position, Method, Artwork" con el chip Complete / Incomplete y "Still needed", "N to add" por posición y etiquetas Required en Method y Artwork;
    - el artwork vive dentro de cada posición (desaparece el paso Artwork separado);
    - "Other" pasa a ser el paso 3;
    - marcar "unbranded" pide confirmación; las posiciones se conservan, así que al desmarcarlo vuelven.
  - `ProofSheet` (A3): "Product colours" lista todos los colores con sus variantes en orden de tallas.
  - Fila de la tabla (distribuidor): "Branding incomplete · N to add", con lo que falta en el tooltip.
  - Tests: nuevo `branding-completeness.test.ts`; BrandingBuildSection, ProductModal, proof y tabla ✓; tsc limpio.
  - Navegador 2026-12-05: el chip Incomplete con "Still needed" y "N to add" por posición en el modal, y "Branding incomplete · 1 to add" en la fila de la tabla.
- [x] T-8 · Cantidad única y ventana de cantidades · Prioridad P1 · Tamaño M
  - Hecho 2026-12-05.
  - Backend: `ProjectLineItemsService.update` mueve un `requested_qty` fuera de la ventana al límite más cercano. Sirve para la tabla, el modal y la API.
  - Frontend (`PriceBuilder.tsx`):
    - con ventana, el slider y la caja libre se limitan a ella también antes de aprobar (pasos de 5 + extremos, ya existentes);
    - `commitQty` ajusta al límite;
    - con precio aprobado y ventana, la cantidad elegida se guarda como la cantidad de la línea, así que la tabla, el rail y la cesta la siguen (el precio aprobado no bloquea la cantidad);
    - el cálculo de tramos es el mismo para cliente y distribuidor.
  - Tests: project-line-items 38 ✓ (uno nuevo: 50 → 100, 900 → 500, 250 se queda). Frontend tsc limpio, tests de precio ✓.
  - Sin verificar en el navegador (la línea de QA tiene el precio aprobado y no tiene ventana); cubierto por los tests.
- [x] T-6 · Sin marca: quitar setup y transporte al decorador · Prioridad P1 · Tamaño S
  - Hecho 2026-12-05.
  - Backend (`price-engine.service.ts`): una línea con `branding_build.unbranded` no calcula `two_supplier`, así que no hay transporte al decorador ni consultas al decorador. El setup ya era 0 en la fila sin marca de la matriz. Precio = producto + entrega; aprobación y checkout usan el mismo `totalUnitCost`.
  - Frontend: guardar el branding (unbranded, posiciones, métodos) refresca también la matriz de precio del modal (`invalidatePriceAndLineItem`); la fila de la tabla ya se refrescaba.
  - Tests: price-engine 74 ✓, incluido uno nuevo con dos proveedores: sin marca → coste 3 sin transporte y sin setup; con marca otra vez → 3,38. Frontend tsc limpio.
  - Sin probar en el navegador: no hay una línea de dos proveedores con transporte en dev.
- [x] T-32 · Mapeo de cuentas contable reagrupado (antes T-9 del check 2026-12-02) · Prioridad P1 · Tamaño M
  - Hecho 2026-12-04 (la regla central y las incidencias ya estaban del 2026-12-02/04).
  - Backend:
    - ajustes `wo_bank/short/discount/disputed/other` (cuenta por motivo de write-off, por defecto 404/480/230/480/480) y `tax_standard/zero/exempt/reverse/purchases` (tipos de Xero), más `qbo_tax_exempt/reverse` (QuickBooks, autodetectados al conectar);
    - tratamiento de VAT del cliente en `organisations.settings.vat_treatment` (zero, exempt o reverse_charge), editable vía `PUT organisations/:id` y devuelto en sus trading terms;
    - facturas y notas de crédito sin VAT usan el tipo del tratamiento;
    - write-offs aprobados (Receive payment) se sincronizan como registro nuevo `write_off` (migración del CHECK `20261205150000`):
      - en Xero, nota de crédito sin VAT a la cuenta del motivo, asignada a la factura;
      - en QuickBooks, asiento contra la cuenta Accounts Receivable del cliente, más un pago a cero que lo enlaza con la factura.
  - Frontend:
    - SyncPanel con el grupo "Write-offs (Receive payment)" (5 cuentas) y "VAT rates" (Xero) o los códigos exempt / reverse charge (QuickBooks);
    - Trading terms → "VAT treatment in your accounts" cuando VAT applicable = No.
  - Tests: accounting + finance + organisations 288 ✓ (4 nuevos de mapeo), frontend tsc limpio.
  - Navegador: el diálogo de Trading terms muestra Zero rated / Exempt / EU / reverse charge al marcar No (sin guardar).
  - **Sin probar contra Xero / QuickBooks reales** (T-35: Xero desconectado en dev, QuickBooks sin app). En la práctica, el write-off solo se sincroniza si se aprobó con el paquete conectado y con fecha posterior a `sync_from`.
- [x] T-29 · Notas y comentarios internos en facturas y POs · Prioridad P1 · Tamaño L
  - Hecho 2026-12-04.
  - Backend:
    - migración `20261205140000_finance_note_subjects` añade `customer_invoice` y `supplier_po` a `note_subject_type`;
    - `assertSubject` acepta facturas, notas de crédito, POs y ajustes del entorno, y da 403 a clientes; los proveedores ya no tienen notas;
    - etiqueta y enlace de la notificación de @mención;
    - `POST subject-notes/counts` devuelve los comentarios y notas por documento, con su texto, respetando la visibilidad;
    - `doc_id` en las filas y el detalle de Supplier invoices.
  - Frontend:
    - burbuja con contador en Customer invoices y Supplier invoices; abre el panel lateral;
    - panel compartido Notes / Comments / History "Visible to your team only — never the customer/supplier" en `CustomerInvoicePanel` y `SupplierPoPanel`, encima de la línea de tiempo del documento;
    - la búsqueda de la tabla encuentra el texto de comentarios y notas.
  - Tests: subject-notes + supplier 59 ✓, frontend finance/subject 76 ✓, tsc limpio en los dos.
  - Navegador (QA Distributor): comentario en INV-1025-F1 → burbuja "1 internal comment on INV-1025-F1"; `#q=refund` encuentra la fila. Comentario borrado.
  - Simplificado: la burbuja abre el panel lateral en lugar de un cajón aparte; History no mezcla los eventos del documento con los de notas (siguen en dos secciones).
- [x] T-26 · Organisations: "How will they join?" y comprobaciones · Prioridad P1 · Tamaño M
  - Hecho 2026-12-04. Backend: `GET organisations/customer-checks` (nombre, web, nº de empresa contra clientes del distribuidor y leads abiertos; email contra las personas del propio entorno; nunca mira otros distribuidores, D-1) y `join_mode` (quick/full desde `customer_signups`) en la lista. Frontend: Add customer → "How will they join?" Full onboarding (el asistente de siempre) o Quick sign-up (empresa, web, contacto → crea el lead y abre Leads para Share project & invite), con "Send a full onboarding invitation instead"; avisos del servidor (incluye nº de empresa y leads, "Open the lead"); el email de una persona existente bloquea el paso; etiqueta Quick sign-up / Full onboarding en la lista y la cabecera del panel. Tests: organisations backend 93 ✓ (3 nuevos), frontend organisations 32 ✓, tsc limpio. Navegador (QA Distributor): etiquetas "Full onboarding" en la lista; Quick sign-up + "Test Customer" → "This customer may already exist"; email admin@customer.com → "already belongs to Test Customer". Nada guardado.
- [x] T-23 · Onboarding del distribuidor rehecho · Prioridad P1 · Tamaño L
  - Hecho 2026-12-04. Backend: pasos del distribuidor company · plan · brand · **address** (obligatorio) · team · **email** (opcionales). `PUT onboarding/store-address` (`<sub>.merchsmith.shop` único y validado + dominio propio opcional, ambos en `distributor_domains`; el paso exige la dirección). El estado devuelve la cuota de onboarding (`onboardingFee`), la dirección de la tienda y las personas que esperan invitación. Al terminar ("go live") se invita una vez a los `additional_users` de Merchsmith con el servicio de invitaciones (rol por nombre; private mode lo respeta ese servicio) y se marca `invited_at`. Frontend: Plan muestra la cuota única; Brand check ("Check your brand" → Looks right / Change something; logo cuadrado y completo, Tone Original / Mono white / Mono black, recortar bordes y quitar fondo blanco en el navegador antes de subir PNG/JPG); paso Store address; paso Email sending domain (registros DNS); Team lista "invited when you go live · added by Merchsmith"; Finish con "What to do first" (7 enlaces). Tests: onboarding backend 50 ✓ (2 nuevos), frontend onboarding 32 ✓, tsc limpio. Navegador (QA Distributor con run de onboarding temporal): Plan con "One-off onboarding fee: £750 + £150 VAT", stepper con los pasos nuevos, Check your brand con Change something, Store address → Continue crea `test-distributor.merchsmith.shop` y pasa a Team. Datos temporales borrados. Pendiente menor: lo que se invita en el paso Team durante el setup se envía al momento (la referencia lo deja esperando hasta go live).
- [x] T-22 · Leads: Send project link, Welcome back y clientes parecidos · Prioridad P1 · Tamaño M
  - Hecho 2026-12-04. Backend: `GET/POST leads/:id/project-link` (personas del cliente que pueden entrar, active/invited, y proyectos del lead; rechaza a alguien fuera de la cuenta o un proyecto que no es del lead), plantilla nueva `welcome_back` en el catálogo (log `project_link`), sin enviar en private mode, token aleatorio guardado solo como hash SHA-256 en `lead_events.data` (sin tabla ni columna nueva; el historial del lead nunca devuelve el hash), lead → Project Created. `GET /api/welcome-back?t=` público con solo lo que muestra la página. Frontend: botón "Send project link" / "again" en leads de cliente existente con proyecto (`SendProjectLinkDialog`: persona, aviso si el contacto no está en la cuenta, proyecto, mensaje editable), "Share project & invite · quick sign-up", página `/welcome-back` (mensaje del gestor + tarjeta de proyecto, sign-in con two-step → proyecto; invitado → usar su invitación primero; inactivo → a quién pedir acceso; enlace no válido), aviso de cliente parecido en Log a lead (nombre, web, dominio del email sin correo gratuito) con "Log it against …". Tests: leads 16 ✓ (4 nuevos), email 131 ✓, tsc limpio en los dos. Navegador (QA Distributor, lead QA temporal): diálogo → Send link → toast de private mode, evento registrado, etapa proposal; `/welcome-back` con token de prueba muestra "Welcome back, Customer"; token falso → "This link isn’t valid". Lead QA borrado. Sin probar: el inicio de sesión real desde la página (falta la contraseña del usuario QA).
- [x] T-21 · Invitaciones al onboarding en modo miembro y sign-up dentro del chrome · Prioridad P1 · Tamaño M
  - Hecho 2026-12-04. Al aceptar una invitación de cliente, distribuidor o proveedor se inicia sesión con la contraseña recién creada, se pasa el two-step (`TwoStepVerify`) si el navegador no es de confianza y se entra en `/onboarding` dentro del chrome bloqueado (T-24), que ya mostraba los pasos de miembro cuando `is_org_admin` es false. Los operadores de Merchsmith y los registros pendientes de aprobación mantienen la tarjeta simple. Enlace usado o desconocido → "This invitation isn't valid" (antes un token desconocido decía "Invitation expired" porque el backend responde "Invalid or expired invitation."). Tests auth 63 ✓, tsc limpio. Navegador: token inventado → pantalla "This invitation isn't valid" con Sign in. **Sin verificar en navegador:** la aceptación completa, porque crearía una cuenta real en Identity Platform.
- [x] T-12 · Muestras: flujo nuevo, lista de pedidos y precio de muestra · Prioridad P1 · Tamaño L
  - Hecho 2026-12-04. Backend: `GET :id/samples` (pedidos de muestra desde `order_lines`: fecha, ref, con/sin marca, color, variante, cantidad, estado + `latest` ordered/dispatched/delivered), `POST :id/sample-review` (solo cliente; rechazo exige feedback → 400; guarda `branding_build.sampleReview`, registra actividad), el patch genérico ya no deja al cliente poner `notapproved`. Frontend: `SampleOrdersPanel` (lista Sample orders, chip Latest, "Awaiting review" para el distribuidor, banner con el feedback del rechazo, diálogo Review sample con feedback obligatorio); el distribuidor ve "Order another sample" tras un rechazo. Sample pricing (Cost/Quote/Free) y Sample options ya existían. Tests: backend 163 ✓, SampleBuilder 41 ✓, tsc limpio. Navegador: QA Distributor ve 2 pedidos + Latest: Ordered + Awaiting review; QA Customer (QA Full Flow) Not approved sin texto → Send deshabilitado; con texto → `notapproved` + feedback guardado + banner + toast. Datos QA restaurados.
- [x] T-1 · Diseño: visual y prueba en paralelo · Prioridad P0 · Tamaño L
  - Hecho 2026-12-04. Backend: `deriveDesignStatus` simultáneo (changes > infoneeded > awaiting > withstudio > notstarted; approved solo con las dos), `visualVersionId` opcional en la prueba, `POST design/:stage/ask-info` (distribuidor, guarda `visualAsk`/`proofAsk`), reopen de un aprobado solo del distribuidor con motivo obligatorio (nueva versión `changes` con `response_note`), rechazar una prueba emparejada reabre su visual. Frontend: chips V/P por parte en la fila (`DesignChipRow`, texto oculto bajo 200px), rollup simultáneo en `product-status.ts`, "Ask customer for info", "Reopen for changes" con motivo, cita de la pregunta del estudio, prueba sin visual. Tests: backend 154 ✓, frontend VisualProofSection + product-status 50 ✓. Navegador (QA Distributor, QA Combined Checkout): Start visual → Ask customer for info → 201, Visual "Information needed", punto rojo, chips V/P en la fila.
- [x] T-7 · Precio: validez desde el envío, Resubmit y Request changes · Prioridad P0 · Tamaño M
  - Hecho 2026-12-04. `submit()` fija `price_valid_until` = ahora + días (DTO → `branding_build.priceValidDays` → `settings.pricing.priceValidDays` del distribuidor → 30); `approve()` conserva la fecha del envío (legado sin fecha: desde ahora) y da 409 si caducó; reenvío registrado como `price.resubmitted`; `request-changes` guarda la nota en `branding_build.priceChanges`. `GET/PUT /markup-rules/settings/price-validity` + tarjeta "Price validity" en Markup & pricing. Barra: "Valid for N days from submission" → "Awaiting customer approval · valid until …", "Resubmit for approval" con aviso, "Not approved · nota". Tests: price-engine 79 ✓, PriceBuilder 62 ✓. Navegador: Submit → `price_valid_until` 2027-01-04 (envío + 30) y barra "valid until 03/01/2027".
- [x] T-25 · Rol de proveedor "Product Range" · Prioridad P0 · Tamaño M
  - Hecho 2026-12-04. Migración `20261205090000_supplier_product_range_role` (permisos de supplier.admin sin people/teams/org/users/profile; `range.manage` para admin y product_range), matriz + spec, rol en `InviteSupplierWizard`. Migración aplicada; spec de la matriz ✓.
- [x] T-19 · Bloqueo de la plataforma para clientes sin configurar · Prioridad P0 · Tamaño L
  - Hecho 2026-12-04. Tabla `customer_setup_gates` (RLS, CHECK quick|full); sin fila = configurado (D-3). `CustomerSetupGateService.assertOpen` en `BasketService.addLine` y `CheckoutService.place/placeCombined` (403 con nombre del responsable y pasos restantes); gate abierto en prospect/invite (quick) e inviteCustomer (full). `GET /customer-signups/me/setup`; frontend `SetupGate` (difuminado + tarjeta), rail con 🔒, `SetupProgressBanner`. Navegador (QA Customer con fila temporal, ya borrada): rail bloqueado, /orders difuminado, `POST /api/basket/lines` → 403 "…before you can add to the basket (5 steps left)".
- [x] T-20 · Un solo onboarding para quick sign-up y completo (retirar Check details) · Prioridad P0 · Tamaño L
  - Hecho 2026-12-04. Onboarding único: modo quick con "Skip for now" / "Save and finish later", `prefilled` + "Looks right", términos con checkbox (`/customer-signups/me/terms`), pasos de org marcan los checks del sign-up, stepper clicable con ✓/Skipped, `?step=`; `/check-details` redirige a `/onboarding?step=…`. Tests customer-signup + OnboardingUi ✓. Navegador: `/onboarding?step=billing` abre Billing & invoices con banner del gate.
- [x] T-17 · Grupos de literatura comercial · Prioridad P1 · Tamaño L
  - Hecho 2026-12-04. Migración `20261205110000_sales_literature_groups` (3 tablas con RLS, índice único de un defecto por entorno; datos: "Standard pages" por defecto con las páginas activas, aplicado: 1 entorno, 2 páginas). Servicio `resolve(env, customer)` (grupo propio → defecto → páginas activas), `quote-pages?projectId=`, CRUD de grupos, defecto, `PUT customer-groups` (solo clientes propios). UI "Groups and customers": selector del defecto, tabla paginada (24) con nº de clientes, editor con lista ordenada y selector de páginas, overrides con cambio en línea, en bloque y type-ahead. Tests backend 10 ✓, frontend 6 ✓. Navegador (QA Distributor): crear grupos, asignar Test Customer → PUT 200 y fila en overrides (datos de prueba borrados). Pendiente menor: búsqueda/multiselección/cajón de la vista Pages de la referencia.
- [x] T-16 · Send quote por email y páginas del quote · Prioridad P1 · Tamaño M
  - Hecho 2026-12-04. "Send quote" (distribuidor, menú del proyecto) y "Download quote" preguntan primero las páginas (`QuotePagesDialog`: grupo del cliente o defecto, grupos A–Z con filtro >12, sin páginas, miniaturas, "Use this group for … from now on"). Send quote imprime el quote con Chromium (`POST /documents/pdf`, la misma vía que Download PDF), abre el compositor con el PDF adjunto (`ComposeStart.files` / `html`), destinatario y texto según `GET /customer-signups/:orgId/quote-audience` (unregistered / setting_up / configured) y enlace al proyecto. `quote-pages?groupId=` (id o `none`, solo distribuidor). El envío usa el compositor existente (private mode del servicio de email). Tests backend 20 ✓, frontend compose + proyectos 40 ✓. Navegador (QA Distributor, QA Branded Flow 2026-11-10): PDF 201, audience 200, compositor con "Test Customer Quote PRJ-10221.pdf" (336 KB), Customer Admin (Test) y texto de cliente configurado; no se envió (queda un borrador de prueba).
- [x] T-13 · Aprobar prueba solo tras ver todos los visuales · Prioridad P1 · Tamaño M
  - Hecho 2026-12-04. Migración `20261205120000_design_version_views` (versión, usuario, archivo; RLS). `POST design/versions/:id/views` (idempotente, solo archivos de la versión) y `approve` de una prueba da 409 "View all N visuals before approving (viewed X of N)"; `GET versions` devuelve `views` (las del aprobador si está aprobada; una versión nueva empieza en 0). Frontend: panel de prueba con flechas, miniaturas con ✓ y "Viewed X of N"; botón y ventana de aprobar bloqueados hasta verlas todas ("You have viewed all N visuals"); tarjeta aprobada "vN · viewed N of N" (oculta en aprobaciones anteriores a T-13). Tests backend 156 ✓ (incluye 2 de 3 → 409), frontend prueba/modal 43 ✓. Navegador (QA Customer, QA XD Notebook): abrir la pestaña Proof registra la vista (fila en `design_version_views`, borrada después); corregida una carrera de upsert concurrente (500) con `createMany skipDuplicates` y sin reintentos en bucle. Pendiente menor: registrar "viewed N of N" en la hoja A3.
- [x] T-11 · Stock: marcas directas, confirmación registrada e In stock automático · Prioridad P1 · Tamaño L
  - Hecho 2026-12-04. Migración `20261205130000_project_stock_confirmations` (RLS; CHECK de outcome, método y "confirmed by" obligatorio con teléfono/email también en BD). `POST line-items/:id/stock/mark` (Mark in stock / Not in stock) y `POST/GET …/stock/confirmations` (400 "Say who confirmed it" por teléfono o email; guarda reservado hasta / vuelve en stock). Regla automática al leer la línea (`settleLiveFeed`): en notstarted/withacm sin reserva, si el stock es live (feed `supplier_api` o comprobado hace <2 h) y cubre cada color elegido con la cantidad repartida (o la variante elegida) → `instock` con `source: live_feed`; vuelve a withacm si deja de cubrirlo; nunca pisa marcas, confirmaciones ni respuestas del proveedor; solo lee datos ya sincronizados. UI Stock: botones Mark in stock / Not in stock, diálogo con pestañas Ask the supplier / Record a confirmation, insignia "In stock · live feed". Tests backend 159 ✓ (reparto por color, feed caducado, 400 sin confirmed by), frontend Stock 19 ✓. Navegador (QA Distributor, QA XD Notebook): botones visibles, teléfono sin nombre bloqueado, con nombre → 201 y la línea pasa a In stock; datos restaurados después. Corregida la invalidación (lista batch) para que el panel se refresque sin recargar.

## Descartadas
_(ninguna)_

## Historial de checks
| Fecha | Ventana | Tareas nuevas | Cerradas |
|---|---|---|---|
| 2026-09-28 → 10-05 | 09-14 → 10-01 (V1 y V2; detalle diario en git) | T-001…T-078, D-1…D-16 | T-001…T-074, T-076…T-078 |
| 2026-10-27 | 10-07 → 10-26 (diff vs `50dd17b`) | T-079…T-128, D-17…D-39 | todas salvo T-075 |
| 2026-11-18 | 10-27 → 11-18 (diff vs `eda5da9`) | T-129…T-151, D-40…D-45 | T-129…T-146, T-149…T-151 |
| 2026-11-25 | 11-18 → 11-25 (diff vs `b771eba`) | T-152…T-175, D-46…D-48 | T-152…T-175 (T-174 fusionada en T-147) |
| 2026-12-01 | 11-25 → 12-01 (diff vs `f4f0784` + export sin commit) | T-1…T-46, D-1…D-3 | T-1…T-25, T-29…T-46 y D-1…D-3 (detalle en `git show f1bd295:REFERENCE-UPDATES-TODO.md`) |
| 2026-12-02 | 12-01 → 12-02 (diff vs `f1bd295` + export sin commit; 139 entradas) | T-1…T-27 nuevas + T-28…T-31 heredadas, D-1…D-4 | D-1…D-4 y T-1…T-8, T-10…T-28 (detalle en `git show 9345a59:REFERENCE-UPDATES-TODO.md`); T-9 parcial, sigue como T-32 |
| 2026-12-04 | 12-02 → 12-04 (diff vs `9345a59` + export sin commit; 191 entradas) | T-1…T-31 nuevas + T-32…T-35 heredadas, D-1…D-3 | 0 (numeración reiniciada; T-9→T-32, T-29→T-33, T-30→T-34, T-31→T-35) |
| 2026-12-04 | decisiones | — | D-1…D-3 (opción recomendada) |
| 2026-12-04 | export nuevo vs `cd78cd9` (sin commit) | — (0 entradas de changelog nuevas; 400 archivos difieren solo en la clave del export `data-key` / `fileKey` de `_runtime`, contenido idéntico al normalizarla; ningún archivo añadido ni borrado) | — |

## Handoff para nuevas sesiones
Este archivo es la lista viva de cambios de la referencia de diseño (`Merchsmith Platform Design/`, prototipo HTML/JS) que hay que llevar al sistema real (`merchsmith-backend` NestJS + Prisma, `merchsmith-frontend` Next.js). Se regenera con `/check-updates-from-reference`; los ids se reinician en cada check.

Cómo retomar: leer el Resumen ejecutivo y las decisiones D-1…D-3 (pedir respuesta al usuario si siguen abiertas); D-1…D-3 ya resueltas; seguir por la primera tarea P0 abierta (T-1). Para cada tarea, abrir el HTML/JS de la referencia citado en "Origen" (con `/open-reference-in-browser`), las notas técnicas de `Merchsmith Platform Design/HANDOVER.md` (líneas "3 Dec" / "4 Dec") y las rutas del sistema real. En el sistema real, el modal de producto está en `merchsmith-frontend/src/app/(protected)/projects/[projectId]/components/` (ProductModal, BrandingBuildSection, VisualProofSection, PriceBuilder, SampleBuilder, StockBuilder) y el estado del builder vive en el JSON `project_line_items.branding_build`.

Reglas del proyecto:
- No añadir columnas a modelos existentes (rompen el backend en watch hasta migrar): usar tablas nuevas o claves JSON existentes. Toda tabla nueva lleva RLS en su migración. Cuidado con los CHECK constraints ocultos en valores nuevos de kind/status/type/role (los tests con mocks no los detectan).
- Migraciones: el asistente las escribe y las prueba; **el usuario las aplica** (`pnpm prisma:migrate`). Tras `prisma generate`, reiniciar el backend; nunca generar Prisma desde un worktree que comparta node_modules. `null` en una columna `Json?` guarda un JSON null: usar `Prisma.DbNull`.
- Todo email nuevo respeta `private_mode_enabled`. Los datos por distribuidor (tags, overrides, precios, proveedores propios, literatura) son privados. El cliente nunca ve nombres de proveedor ni la palabra "supplier".
- La contabilidad tiene Xero y QuickBooks: toda regla nueva cubre los dos. Los límites (tarjeta, aprobación, write-off, tamaño de subida) y los bloqueos se aplican en backend, no solo en la UI.
- Nunca lanzar syncs de feed sin acotar (5–10 productos como máximo); el In stock automático lee datos ya sincronizados. Las variables de entorno están en Doppler (`doppler run --`); no introducir credenciales.
- Los botones "Start again" de la referencia son solo del prototipo: no construirlos.
- Sin commits: el usuario hace commit con `git-branch-and-commit`.
- Al terminar una tarea: verificarla en código y en el navegador con datos acotados, moverla a Completadas con fecha y evidencia, y re-imprimir la lista de tareas abiertas.

### Prompt para ejecutar todo de forma continua
```text
Lee /Users/AndreBE99/Codes/Merchsmith/REFERENCE-UPDATES-TODO.md: el Resumen ejecutivo, las Decisiones (D-1…D-3 ya resueltas) y el Handoff. Después implementa TODAS las tareas abiertas de forma continua, en el orden de prioridad del archivo: T-1, T-7, T-25, T-19, T-20, luego T-17 → T-16 y el resto. No te detengas entre tareas ni esperes a que te diga "sigue".

Autorización expresa para esta sesión: aplica tú mismo las migraciones (`doppler run -- pnpm prisma:migrate` en merchsmith-backend), ejecuta `prisma generate` y reinicia el backend o el frontend cuando haga falta para validar. Agrupa las migraciones cuando puedas. Nunca generes Prisma desde un worktree.

Detente solo si:
(a) necesitas algo de mí: credenciales, una decisión de producto que el archivo no resuelve o acceso a un servicio externo;
(b) no puedes continuar por un bloqueo real: un error que no sabes resolver o un tercero pendiente, como en T-33, T-34 y T-35. En ese caso sáltate la tarea bloqueada, anótalo en el archivo y sigue con la siguiente; para del todo solo si ya no queda ninguna tarea posible.

Para cada tarea:
- abre la referencia citada en "Origen" (`/open-reference-in-browser`) y las líneas "3 Dec" / "4 Dec" de "Merchsmith Platform Design/HANDOVER.md";
- implementa backend y frontend;
- pasa los tests y el typecheck;
- verifica en el navegador con datos acotados;
- muévela a Completadas con fecha y evidencia.

Reglas:
- tablas nuevas con RLS, o claves JSON existentes en vez de columnas nuevas en modelos existentes;
- revisa los CHECK constraints de los valores nuevos;
- todo email nuevo respeta `private_mode_enabled`;
- el cliente nunca ve proveedores;
- Xero y QuickBooks siempre juntos;
- los límites y bloqueos se aplican en el backend;
- nunca lances syncs de feed sin acotar (5–10 productos como máximo);
- no construyas los botones "Start again";
- sin commits.

Al terminar, o al detenerte, resume qué quedó hecho, qué quedó bloqueado y por qué, y re-imprime la lista de tareas abiertas.
```
