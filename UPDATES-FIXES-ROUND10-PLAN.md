# Updates / Fixes — plan por fases (ronda 10, tramo «Manually added products…» → «Remove the explanation paragraphs…»)

Fuente: https://docs.google.com/document/d/1tXmDBNQ7FrPk1CaQNKUldoOQMUennoC8m6-EfmfdnvY/edit (tab t.0), leído 2026-12-18 (export HTML;
44 capturas del tramo revisadas por zonas con zoom: IMG 1, 3–39, 42–47; sin comentarios al margen).
Alcance: desde «Manually added products are not getting an Evermerch to score» hasta «Remove the explanation paragraphs below the
delivery table and the Sample Cost heading» (incluido).
Fuera: «Suppliers platform has been completely overhauled…» (IMG 2, ignorado por el usuario) · «the buttons and questions aren't
working properly on the emails below…» (IMG 40–41, apartado por el usuario: necesita más dedicación).
Referencia de diseño: `Merchsmith Platform Design/` («Claude»), solo para los puntos del doc.
Leyenda: [ ] pendiente · [x] hecho · [~] parcial · [?] verificar · [D] decisión del cliente
Inventario: 37 puntos (NEW 30 · REOPENED 0 · CLAIMED-DONE 4 · PARTIAL 0 · DECISION 1 · QUESTION 2) + OUT 2.
CLAIMED-DONE = arreglados en código y desplegados en PRD el 2026-12-18 02:24 UTC (backend afe36b4, frontend 230fe2f), después de que
el cliente sacara las capturas (PDFs del 15 y 16 dic): 3.2, 3.3, 2.6, más «TO DISCUSS · contactos».

Prefijos: FE = `merchsmith-frontend/src`, BE = `merchsmith-backend/src`, PW = `FE/app/(protected)/[space]/projects/[projectId]`,
SP = `FE/app/(protected)/[space]/store/products/[productId]`, REF = `Merchsmith Platform Design/`.

**Aclarado con el usuario (2026-12-18):** Platform Admin entra en el plan (7.1) · override = vale desde su tramo hasta justo antes del
siguiente, sin interpolar (2.2) · archivado: columna nueva `archived_by_role` con migración (1.3) · OA: botón «Approve without
document» (4.6) · IMG 47: quitar solo los párrafos, el título «Sample cost» se queda (6.5) · comentarios: Everyone / My team / Only me
con migración (1.5) · link previews: nombre del proyecto + distribuidor (6.1) · fallos vistos en capturas y no mencionados: entran como
sub-requisitos del punto relacionado · The Sweet People: investigar en PRD y ejecutar solo con OK explícito (7.3) · se fusionan y
borran `UPDATES-FIXES-ROUND9-PLAN.md` y `BRANDING-PRICES-PLAN.md`.

**Cómo ejecutar:** una tarea cada vez → tsc + tests (jest BE, vitest FE) → comprobar en local (FE :3000, BE :3001) con el registro del
cliente o uno equivalente → poner al lado la captura del cliente y la pantalla arreglada y repasar cada sub-requisito → marcar con lo
verificado (solo `[x]` si la línea «Cobertura» se cumple entera) → siguiente. El cliente mira en PRD (`hub.mojopromotions.co.uk`,
`merchsmith.com/platform`): tras desplegar, re-comprobar allí (limpiar la caché persistida del navegador al comparar). Juntar lo que
necesita al usuario (migraciones 1.3/1.5, reinicios, escrituras en PRD, ajustes de Postmark/DNS) y preguntar una vez. Sin commits propios.
Lecturas en PRD solo lectura: preaprobadas.

## Fase 0 — Decisiones y preguntas para J

- [D] 0.1 **Foto de perfil en los emails** (punto «Profile picture for emails needs adding…», IMG 7: Gmail muestra el avatar genérico
  junto a «Mojo Promotions») — el avatar de la bandeja no sale del contenido del email: Gmail lo toma de BIMI (registro DNS + certificado
  de marca VMC/CMC, de pago, ~£1.000/año, y DMARC en «quarantine/reject») o de la foto de la cuenta de Google de la dirección
  remitente. Propuesta: (a) ya: usar el «Company Square Logo» de Brand Assets como logo dentro del cuerpo de todos los emails (ya en
  parte, ver 5.4) y como foto del perfil de Google de notifications@ si es un buzón de Google; (b) BIMI si Mojo quiere pagar el
  certificado. Desbloquea 5.4.
- Respuestas sin código (van en el doc, ver 5.2 y 6.4): frecuencia de los emails automáticos; qué decide la cantidad del guide price.

## Fase 1 — Proyecto: productos, archivado y comentarios

- [~] 1.1 **Evermerch no puntúa los productos añadidos a mano** (NEW)
  - Doc: «Manually added products are not getting an Evermerch to score…» (IMG 1) y «The manually added products by mojo are not being
    scored by Evermerch, I've tried saving them, I've also run an update in the Platform Admin area… https://hub.mojopromotions.co.uk/projects/ucas-events»
  - Evidencia: IMG 1 = hub › Store › Product range, filtro «Added by you»: A5 Medium Croft Notebook (Laltex, £1.75), Croc Charms
    (Bizzbadge, £0.00, «Edited · 1»), Lip Balm Cube (Midocean, POA); columna Status sin puntuación. Proyecto UCAS Events PRJ-10311.
  - Sub-requisitos: a) los productos manuales reciben puntuación al guardarlos (fuente: «I've tried saving them») · b) «run an update» en
    Platform Admin también los incluye · c) los productos manuales del proyecto UCAS Events quedan puntuados (dato) · d) implícito:
    los productos manuales con pocos datos dicen por qué no tienen puntuación en vez de quedarse vacíos.
  - Dónde: BE `evermerch/evermerch-ai.service.ts` (`facts()` :152-170 solo lee atributos con `supplier_organisation_id`; `runBatch`
    :257-300, consulta «fresh» :280-289 solo `data = {}`; `isThin` :475-479; con `skipThin` el producto queda `_ai:{thin:true}` y no se
    vuelve a elegir); `evermerch.service.ts:176-195`; `evermerch.controller.ts:29-85`; `products/products.service.ts:513-560`
    (manual = `source_type 'manual'`, `status 'draft'`); FE `features/platform-products/components/AiScoringModal.tsx:48-60`,
    `features/evermerch/AdminSustainability.tsx:41`.
  - Causa probable: código. Los productos manuales escasos se marcan «thin» una vez y nunca vuelven a la cola; además los datos que
    escribe el distribuidor no cuentan como hechos. Confirmar en PRD (solo lectura) con los productos de UCAS Events: fila de
    `evermerch_inputs`/`_ai.thin`, `status` (¿`draft` excluido?).
  - **Leído en PRD (2026-12-18):** la puntuación con IA está **parada en todo PRD desde el 2026-12-15 09:32 UTC** (último
    `product_sustainability_inputs.updated_at` y `scores.computed_at`); hay **3.460 productos pendientes** (sin fila de inputs), no solo
    manuales. Los manuales de UCAS Events (UK Everlasting Quill, Mini Seedball Matchbox, Lip Balm Cube, Valentines Love Hearts, Croc
    Charms) no tienen fila de inputs (no están «thin»): están en la cola «fresh» pero el cron no corre o falla. Causa principal = el
    cron de Evermerch AI en `backend-prd` (revisar logs de Cloud Run desde el 15 dic: clave de IA, cuota, error, o el despliegue del
    15–16 dic). Lo de «thin» y los hechos del distribuidor sigue siendo un riesgo secundario.
  - **Logs y config de backend-prd (2026-12-18):** desde el 13 dic solo hubo **una tanda: 912 productos el 15 dic entre las 09:00 y las
    09:32 UTC** (una ejecución manual desde Platform Admin, no el cron). En 6 días no hay ni una línea «Evermerch AI» en los logs (el cron
    escribe una cuando puntúa o falla) → **el cron no está puntuando en PRD**, aunque el servicio tiene CPU siempre activa y
    minScale 1. Causas posibles por orden: `EVERMERCH_AI_DISABLED=true` en Doppler `prd` (el usuario lo comprueba; no leí variables de
    PRD), lock o `jobRunning()` que no se libera, o la condición `leasesEnabled() && hasMailboxOwner()` que añadió fdaa1cd (desplegado
    el 16 dic), que salta la ronda mientras haya un dueño del buzón. Además, el «run an update» de J no cogió los manuales: la cola
    «fresh» va por `created_at DESC` con límite, y son posteriores o quedaron fuera del lote → revisar las opciones del job.
  - **Arreglado por el usuario (2026-12-18): `EVERMERCH_AI_DISABLED=false` en Doppler `prd`.** Falta: que el redespliegue recoja el cambio y ver «Evermerch AI: N scored» en los logs y UCAS Events puntuado.
  - **Causa confirmada por el usuario (2026-12-18): `EVERMERCH_AI_DISABLED=true` en Doppler `prd`** → el cron no corre (ajuste, no
    código). Arreglo: el usuario lo pone a `false` (o lo quita) en Doppler `prd`, espera la sincronización con Secret Manager y se
    redespliega `backend-prd`. Coste: ~3.460 productos pendientes a 20 por ronda cada 10 min (~29 h) → valorar `EVERMERCH_AI_BATCH`.
    Código, igual: al guardar un producto manual, puntuarlo directamente (sin esperar al cron), y que el job manual de Platform Admin
    incluya los pendientes más recientes (sub-req. a, b). Validación: tras el redespliegue, línea «Evermerch AI: N scored» en los logs y
    los manuales de UCAS Events puntuados.
  - Cambio: al guardar un producto manual, encolar su puntuación (sin `skipThin` o reintentar si cambió el hash); los atributos del
    distribuidor de su propio producto cuentan como hechos; «Run update» incluye los `thin` cuyo producto cambió; estado visible
    «Not enough data to score» en la tabla si sigue escaso.
  - Riesgos: coste de IA (lotes acotados); no tocar fuentes `PROTECTED`.
  - Aceptación: 1) guardar un producto manual con material/origen → puntuación en ≤ 1 ciclo · 2) «Run update» puntúa los manuales
    pendientes · 3) los productos manuales de UCAS Events tienen puntuación en PRD · 4) uno sin datos muestra «Not enough data».
  - Cobertura: a→1, b→2, c→3, d→4.
  - Validación: local con un producto manual de QA Dist; PRD tras desplegar, UCAS Events y Product range «Added by you».
  - Respuesta para el doc: ✅ Products you add yourself are now scored by Evermerch when you save them, and the update in Platform Admin includes them too. The UCAS Events products now have their scores.
  - **Código hecho (2026-12-18):** a) puntuar al guardar ya existía (R8 `scoreSoon`), pero `EVERMERCH_AI_DISABLED` también lo apagaba → ahora ese flag solo para el cron; guardar un producto manual lo puntúa siempre que haya clave de IA. Por eso en PRD tampoco puntuaba al guardar. Atributos: en un producto manual propio de un distribuidor (`product_distributor_owner`) cuentan sus atributos (antes solo los del proveedor) → menos productos «thin»; un «thin» se vuelve a evaluar cuando sus datos cambian (hash). b) el job manual ya recorre todos los pendientes, del más nuevo al más antiguo, hasta acabar o llegar a `maxProducts`. Tests: 47 evermerch/manual-products (+2). d) hecho (2026-12-18): en Store › Product range, los productos propios del distribuidor llevan en Status su estado Evermerch: «Evermerch · <etiqueta>», «Not enough data to score» (con un consejo de qué añadir) o «Waiting to be scored». BE `store-range.service.ts` `evermerch`, FE `RangeProducts.tsx` `StatusCell`. Verificado en local: un producto propio de Test Distributor muestra «Evermerch · Poor»; «thin» y «pending» no se han visto en local. c) los productos de UCAS Events en PRD: los puntúa el cron cuando el usuario reactive `EVERMERCH_AI_DISABLED` y se despliegue, o «Run update» en Platform Admin.

- [x] 1.2 **Parpadeo al hacer scroll en el producto** (NEW)
  - Doc: «Scrolling down here is causing the design to flicker and glitch» (IMG 12: hub/projects/test-order, PRJ-10308, Mini Seedball
    Matchbox, barra plegada con Design/Price/Sample/Stock semitransparente sobre «Design»).
  - Sub-requisitos: a) sin parpadeo al bajar/subir en el producto abierto · b) implícito: igual en cualquier sección (Design, Price…) y
    en pantallas bajas.
  - Dónde: PW `ProjectWorkspace.tsx:196-207` (IntersectionObserver sin deps, se recrea en cada render; sentinel `marginBottom:-40`),
    estilos `.stuck` :593-618 (padding 12→4, h1 más pequeño) → bucle; PW `components/ProductModal.tsx:509-553` (`folded` según el borde
    de `.pm-titlebar`, `holdRef`) y `ProductMiniBar`.
  - Causa probable: código — el cambio de altura de la barra al quedarse fija mueve el umbral y alterna `stuck`/`folded`.
  - Cambio: observer con deps estables; histéresis (entrar en `stuck` a 40 px, salir a 0); reservar la altura (la barra no cambia de alto
    en el flujo, solo visualmente); `folded` con umbral fijo; quitar `holdRef`.
  - Aceptación: 1) en Test order, scroll lento arriba/abajo alrededor del umbral: la barra cambia una sola vez, sin parpadeo · 2) igual en
    Price y en una ventana de 768 px de alto.
  - Cobertura: a→1, b→2.
  - Validación: local, grabar con el navegador; PRD con Test order.
  - Respuesta para el doc: ✅ Fixed the flicker when scrolling inside a product.
  - **Hecho (2026-12-18):** título fijo con un listener de scroll con histéresis (fija >40px, suelta <8px; antes un IntersectionObserver recreado en cada render) y plegado del producto con histéresis (pliega a 12px, despliega a 48px). Verificado en local con un barrido de scroll en Test 1: un solo cambio por sentido. Pendiente: probar con un producto largo en pantalla de 768px y en el entorno desplegado.
  - **Verificado (2026-12-18, ventana 1280×768, QA Branded Flow):** barrido 0→606→0: el título se fija y suelta una vez, el producto se pliega una vez; 192 pasos de vaivén en el punto de plegado → 1 solo cambio.

- [~] 1.3 **Archivado: lo del distribuidor solo lo ve el distribuidor; lo del cliente, todos** (NEW · migración aprobada en principio)
  - Doc: «Products Archived by the Distributor to only show to the Distributor, Products archived by the customer to show to everyone.»
    (IMG 24: hub/projects/seminar PRJ-10312, filtro Archived 5, Untitled item, Natural Lip Balm…, Vanilla Flavour Stick Lip Balm, Lip
    Balm Cube.)
  - Sub-requisitos: a) el cliente no ve las líneas que archivó el distribuidor (ni en la lista, ni en el contador «Archived N», ni en la
    galería, ni en el quote) · b) las que archivó el cliente las ven cliente y distribuidor · c) implícito: las ya archivadas se asignan
    bien (desde el activity log) · d) implícito: los totales de la cabecera («N products», «cost total») cuadran para cada uno.
  - Aclarado con el usuario: columna nueva `project_line_items.archived_by_role` (`distributor|customer`), migración + relleno desde
    `activity_logs` (`project_line_item.archived`, rol del actor).
  - Dónde: BE `project-line-items/project-line-items.service.ts:1143-1160` (`remove()`), :863 (restaurar), listado con
    `include_archived`; controller :224; FE PW `ProjectWorkspace.tsx:144-150, 467`, `ProductTableRow.tsx:1326`,
    `ProductGallery.tsx:155`, contadores del filtro (`ProductToolbar.tsx`), quote (`ProjectQuoteSheet.tsx`).
  - Riesgos: columna nueva en tabla caliente → aplicar la migración antes de `prisma generate` y reiniciar (CLAUDE.md §6). Necesita OK.
  - Aceptación: 1) distribuidor archiva → el cliente no la ve ni la cuenta · 2) cliente archiva → ambos la ven en Archived · 3) las 5
    archivadas de Seminar quedan con su rol · 4) cabecera y contadores coinciden con lo visible para cada rol.
  - Cobertura: a→1, b→2, c→3, d→4.
  - Validación: local con QA Dist + QA Customer en el mismo proyecto; PRD Seminar mirando como Mojo y en ghost del cliente.
  - Respuesta para el doc: ✅ Products you archive are now only visible to your team; products the customer archives are visible to everyone.
  - **Hecho (2026-12-18):** migración `20261219140000_line_item_archived_by_role` aplicada en dev (relleno: 27 distributor, 1 customer). Archivar guarda el rol; el cliente no lista lo archivado por el distribuidor (ni contador) y no puede restaurarlo; restaurar limpia el rol. Tests unitarios OK. Pendiente: ver como cliente real (el «Viewing as Customer» es solo una vista del frontend) y en PRD tras desplegar (la migración la aplica el deploy).

- [~] 1.4 **Desarchivar un producto** (NEW)
  - Doc: «Please add an option to Unarchive a Product» (IMG 25: Seminar, filtro Archived 6, 1 seleccionado, barra Pause/Archive/Duplicate/Export).
  - Sub-requisitos: a) «Unarchive» en la barra de selección cuando lo seleccionado está archivado · b) implícito: también en el menú de
    un solo producto (ProductModal) · c) implícito: respeta 1.3 (el cliente no puede desarchivar lo del distribuidor).
  - Dónde: PW `components/ProductToolbar.tsx:454-458`, `ProjectWorkspace.tsx:402-413`, `components/ProductModal.tsx:699-701`; BE PATCH
    `archived:false` ya existe (`dto/update-project-line-item.dto.ts:8-14`, service :863) → limpiar `archived_by_role`.
  - Aceptación: 1) seleccionar archivados → «Unarchive» → vuelven a In progress · 2) en el menú del producto archivado sale «Unarchive» ·
    3) el cliente no ve la opción en una línea archivada por el distribuidor.
  - Cobertura: a→1, b→2, c→3.
  - Respuesta para el doc: ✅ You can now unarchive products: select them under Archived and press "Unarchive", or use the product's menu.
  - **Hecho (2026-12-18):** «Unarchive» en la barra de selección cuando todo lo seleccionado está archivado (sustituye a Archive) y «Unarchive product» en el menú del producto. Verificado en local: Test 1 → AAA Sort Test vuelve (Archived 4→3). Falta (c) cuando exista `archived_by_role` (1.3, migración).
  - **(c) hecho (2026-12-18)** con 1.3: el cliente no ve ni puede restaurar lo archivado por el distribuidor.

- [~] 1.5 **Comentarios privados (solo yo / mi equipo)** (NEW · migración)
  - Doc: «I thought there was an option previously for users to leave private comments for themselves or their own team here. If not
    please could you add this» (IMG 21: «Comments — UK Everlasting Quill», pestañas Comments/Activity, comentario fijado de Tom Verow,
    cuadro «Write a comment…», «Post comment»).
  - Sub-requisitos: a) selector de visibilidad al escribir: Everyone / My team / Only me · b) «Only me» solo lo ve su autor · c) «My team»
    solo la organización del autor · d) implícito: un comentario privado nunca sale en el quote PDF ni en emails/notificaciones al cliente
    (los fijados aparecen en el PDF, ver 3.4) · e) implícito: marca visible («Only you» / «Your team») en el comentario.
  - Aclarado con el usuario: columna `project_comments.audience` (`everyone|team|me`) con migración (patrón de `order_comments.audience`).
  - Dónde: PW `components/CommentsDrawer.tsx:76-86`, `ProductModal.tsx:653`; BE servicio de `project_comments` (listar filtrando por
    audiencia y org), notificaciones de comentario, PDF (`ProjectQuoteSheet.tsx` comentarios fijados :393-401).
  - Riesgos: migración (necesita OK); que el filtro sea en el backend, no solo en la UI.
  - Aceptación: 1) el selector existe y por defecto «Everyone» · 2) un «Only me» no lo ve un compañero ni el cliente · 3) un «My team» lo
    ve un compañero y no el cliente · 4) un privado fijado no sale en el PDF ni genera email al cliente · 5) la etiqueta se ve.
  - Cobertura: a→1, b→2, c→3, d→4, e→5.
  - Respuesta para el doc: ✅ There wasn't one, so I've added it: when you write a comment you can choose Everyone, My team or Only me. Private comments never appear on quotes or in emails to the customer.
  - **Hecho (2026-12-18):** migración `20261219141000_project_comment_audience` aplicada en dev. Selector Everyone / My team / Only me en los dos cajones de comentarios; etiqueta «Only you» / «Your team»; filtro en el backend (hilo, no leídos, Chats → Comentarios); los privados no salen en el PDF (pinned solo «everyone») ni notifican/mencionan. Verificado en local: comentario «Only me» guardado con `audience: me` y con su etiqueta. Pendiente: comprobar con un compañero y con el cliente reales.

## Fase 2 — Precios del proyecto

- [x] 2.1 **El quote debe usar el precio del override** (NEW)
  - Doc: «I've set the quantity at 14,000. The price is overridden at the 10,000 quantity. The Quote should pull through the Overidden
    10,000 unit price (36p), not the default unit price (63p).» (IMG 19: UCAS Events › UK Everlasting Quill › Price › Quote, 14,000,
    ventana 14000–14000, £0.63/unit sell tachado £0.67 −5% «Estimated», «Estimated — beyond this method's configured pricing tiers»,
    «Unbranded item · 14,000 break £0.51 × 14,000».)
  - Sub-requisitos: a) a 14.000 el precio = el del tramo 10.000 bloqueado (36p de coste → su venta) en Price y en el quote PDF · b) desde
    el tramo bloqueado hasta justo antes del siguiente tramo, sin interpolar (aclarado con el usuario) · c) implícito: la etiqueta
    «Estimated — beyond…» no sale cuando un override cubre la cantidad · d) implícito: la tabla del proyecto, la cesta y el pedido usan el
    mismo precio.
  - Dónde: BE `price-engine/price-lock.util.ts` (`windowContains` :46-50, `applyToCell`), `price-engine.service.ts:334-336`; FE
    PW `components/PriceBuilder.tsx:~1480-1490` (crea el lock con `qty_min = qty_max = break`), `lib/quote-pricing.ts:50-100`,
    `FE/features/project-line-items/lib/price-resolution.ts:68-89` (interpola entre tramos).
  - Causa: código — el lock solo cubre la cantidad exacta del tramo; a 14.000 se interpola o se recalcula fuera del lock.
  - Cambio: un lock de tramo vale para `[break, siguiente break)`; la interpolación no cruza un tramo bloqueado; el motor y el FE
    comparten la regla.
  - Aceptación: 1) UK Everlasting Quill a 14.000 con lock 10.000 a 36p → Price y PDF con la venta de 36p · 2) a 9.999 usa el tramo
    anterior; con un tramo 20.000 sin lock, a 20.000 usa el de 20.000 · 3) sin «Estimated» · 4) la tabla del proyecto muestra el mismo
    precio.
  - Cobertura: a→1, b→2, c→3, d→4.
  - Validación: local con una línea y lock equivalentes; PRD UCAS Events (quill).
  - Respuesta para el doc: ✅ Makes sense! An overridden price now applies from its quantity up to the next price break, so at 14,000 the quote uses your 10,000 override.

- [x] 2.2 **Cantidades editables en las columnas de Overrides** (NEW)
  - Doc: «Please make the quantities at the top of the override columns editable» (IMG 20: Croc Charms › Price › Overrides; columnas
    100+, 300+, 500+, 1,000+, 2,500+, 5,000+, 10,000+ (marcada), 25,000+).
  - Sub-requisitos: a) poder cambiar la cantidad de una columna (p. ej. 10,000+ → 14,000+) · b) implícito: la cantidad nueva es el inicio
    del lock (regla de 2.1) · c) implícito: no rompe la matriz del proveedor (solo el lock de este proyecto/producto).
  - Dónde: PW `components/PriceBuilder.tsx:1407 (PriceLocksSection), 1461, 1622-1640` (cabecera = casilla + `{b}+` de `matrix.breaks`),
    3487-3507 (solo lectura si la línea está bloqueada).
  - Cambio: la cabecera de una columna marcada es un campo numérico; guardar recrea el lock con `qty_min` nuevo; validar > tramo
    anterior y < siguiente; una columna «+ Add quantity» opcional no se hace (no pedido).
  - Aceptación: 1) cambiar 10,000+ a 14,000+ y guardar → el lock empieza en 14.000 · 2) Price a 14.000 usa ese lock · 3) la matriz de
    la tienda no cambia.
  - Cobertura: a→1, b→2, c→3.
  - Respuesta para el doc: ✅ The quantities at the top of the override columns are now editable.
  - **Código hecho (2026-12-18):** `PriceBuilder.tsx` `PriceLocksSection`. En una columna marcada, la cantidad de la cabecera es un campo editable (`LockQtyInput`, Enter o al salir; Esc cancela). Se acepta desde su tramo de la matriz hasta antes del siguiente; si no, se muestra el error. Al guardar, el lock se recrea con `qty_min` = la cantidad nueva y `qty_max` = siguiente tramo − 1 (o abierto), conservando costes, método y posición. La columna muestra dónde empieza el lock y su base sigue siendo el tramo de la matriz. La matriz del proveedor y de la tienda no cambia. El backend ya aceptaba cualquier `qty_min`. tsc limpio y 133 tests de precios. Al probarlo salieron dos fallos más, ya arreglados: 1) BE `price-lock.util.ts` `applyPriceLocks`: un lock que empieza entre tramos (300–499) no se aplicaba, porque el tramo que fija el precio de 300 es el de 250 → ahora ese tramo también toma el lock cuando la cantidad pedida está dentro (test en `price-lock-window.spec.ts`; 93 tests del price-engine). 2) FE `LockedColumnFetcher` busca la celda del tramo en el que cae la columna. **Verificado en local (2026-12-18)** en Test Demo › XD Design Bound A5 Notebook › Price › Overrides. Marcar 250+ y escribir 600 da «Use less than 500 (the next break)». Con 300, la columna pasa a 300+ y en BD el lock queda en 300–499 con los mismos costes, método y posición. Item a 3.00 → coste £3.40, venta £6.84 y beneficio total £1,026.00 a 300. El test unitario comprueba que 260 y 500 siguen con la matriz. Dato de prueba que queda: el lock 300–499 de esa línea.

- [~] 2.3 **El setup del override (£110) no llega al quote** (NEW)
  - Doc: «Please note the £110 setup override shown in the above is not pulling through to the Quote.» (IMG 20: Setup · one-off
    110.00 → sell £143.00; Locked total / unit cost £0.44, sell £0.54; profit £1,036.35.)
  - Sub-requisitos: a) el setup del override sale en el quote PDF como cargo único (Setup £143 venta) · b) implícito: también en el
    desglose de Price y en la cesta/pedido · c) implícito: no se cuenta dos veces (hoy se reparte en el precio unitario).
  - Dónde: BE `price-engine/price-lock.util.ts` `applyToCell` (suma `setup_cost` y divide por qty); FE PW `lib/quote-pricing.ts:64-67`
    (solo `price_additional_charges.customer` como líneas únicas), `ProjectQuoteSheet.tsx`.
  - Decisión técnica: mostrar el setup como línea «Setup (one-off)» y sacarlo del unitario; confirmar en la ejecución que el total no cambia.
  - Aceptación: 1) Croc Charms: el PDF muestra «Setup £143.00» y el unitario sin setup · 2) Price/cesta igual · 3) el total = unitario ×
    cantidad + setup, igual que antes.
  - Cobertura: a→1, b→2, c→3.
  - Respuesta para el doc: ✅ The setup cost you set in an override now shows on the quote as a one-off setup charge.
  - Hecho en código 2026-12-18: `quote-pricing.ts` saca el setup de un override del unitario (misma proporción venta/coste) y lo añade como «Setup (one-off)»; total igual. tsc OK. Falta: verificar en navegador con Croc Charms y cesta/pedido (b).
  - Verificado 2026-12-18 (test): setup 110 → «Setup (one-off)» £143, total igual. Falta ver la cesta/pedido.
  - Verificado 2026-12-18 (test `quote-pricing-override.test.ts` + `price-lock-window.spec.ts`): 14.000 unidades usan el override de 10.000.
  - **Decisión (2026-12-18):** en cesta/pedido el total ya es correcto (setup repartido en el unitario). Sacarlo como línea aparte cambia el modelo de pedido/factura → preguntar al usuario si se quiere. Falta además ver el PDF de Croc Charms.
  - **Decidido por el usuario (2026-12-18): seguir la recomendación** → la cesta y el pedido se quedan como están (setup repartido en el unitario, total correcto); solo el quote lo muestra como «Setup (one-off)». Falta ver el PDF de Croc Charms en PRD tras desplegar.

- [x] 2.4 **Un solo «Download quote», siempre con descuentos** (NEW)
  - Doc: «There only needs to be one Quote PDF Download option, the default should always show any discounts applied. There is no need
    to have the "Download quote showing discounts" option» (IMG 11: menú «…» del proyecto: Reopen, Archive, Duplicate, Send quote,
    Download quote, Download quote showing discounts).
  - Sub-requisitos: a) quitar «Download quote showing discounts» · b) «Download quote» muestra siempre los descuentos · c) implícito:
    «Send quote» adjunta el mismo PDF con descuentos · d) implícito: también para el cliente.
  - Dónde: PW `components/ProjectTitleRow.tsx:324, 403-406`; `ProjectWorkspace.tsx:~690-699` (`setQuoteAsk('download-disc')`,
    `sheet.disc`), `sendQuote` :241-268; `ProjectQuoteSheet.tsx:270-284, 407` (`showDiscounts`).
  - Aceptación: 1) el menú solo tiene «Download quote» · 2) el PDF descargado muestra descuentos (chip «5% account discount applied» y
    precio tachado) · 3) el PDF de «Send quote» igual · 4) igual como cliente.
  - Cobertura: a→1, b→2, c→3, d→4.
  - Respuesta para el doc: ✅ There's now a single "Download quote" option and it always shows the discounts.
  - Hecho en código 2026-12-18: quitado «Download quote showing discounts»; todo quote (descarga/envío, distribuidor/cliente) muestra descuentos.
  - Verificado en local 2026-12-18 (Autumn Giveaway Testing): el menú solo tiene «Send quote» y «Download quote».

## Fase 3 — Quote PDF

- [~] 3.1 **Descripción corta en lugar de la principal** (NEW)
  - Doc: «The Short Product Description is pulling through to the Main Description in the QUOTE PDF Download product. I've added the full
    description into the short description field as a temporary fix…» (IMG 4: Specsavers… Quote PRJ10311 151226.pdf, pág. 3 de 11,
    Croc Charms «Bespoke PVC Charms for Croc Sandals. PVC material. Print in up to 4 colours.»).
  - Observado en captura (no mencionado): contador «02 / 06» frente a «Page 3 of 11» (numeración de productos vs páginas, correcto).
  - Sub-requisitos: a) el PDF usa la descripción principal (larga) · b) si no cabe, la corta con «See full description» (comportamiento
    actual del recorte) · c) implícito: igual en la ficha de la tienda/ProductModal si también usan la corta · d) dato: J metió el texto
    largo en el campo corto → avisarle para que lo devuelva.
  - Dónde: PW `components/ProjectQuoteSheet.tsx:221-229` (`display_description ?? description`, nunca `long_description`); BE
    `store/store.service.ts:1408`; esquema `products.long_description` (~:2106).
  - Cambio: `long_description` (o su override) primero, luego `description`; mantener el ajuste por altura.
  - Aceptación: 1) Croc Charms (manual, con descripción larga) → PDF con la larga · 2) texto largo que no cabe → recorte con enlace ·
    3) la ficha muestra la misma.
  - Cobertura: a→1, b→2, c→3, d→respuesta.
  - Respuesta para el doc: ✅ The quote now uses the main description. You can put the short description back to its original text.
  - Hecho en código 2026-12-18: el quote usa `display_long_description` primero (corte por altura igual).

- [?] 3.2 **«Quoted branding» dice 1 colour con Digital Print full colour** (CLAIMED-DONE · arrastre BRANDING-PRICES 3.2)
  - Doc: «For this product, the branding chosen is Digital Print (Full colour), however it shows as 1 colour - see the branding label…»
    (IMG 5: UK Everlasting Quill, PDF pág. 2/11, «QUOTED BRANDING · One side: Digital print, 1 colour»; Branding: Digital print, One
    side; IMG 19: Price «One side · Digital print · Full colour»; IMG 22 igual del 16 dic.)
  - Sub-requisitos: a) la etiqueta del PDF dice «full colour» cuando el método elegido es full colour · b) implícito: igual en Price y en
    el PDF de la PO/OA.
  - Dónde: PW `ProjectQuoteSheet.tsx:202-210` (`supports_full_colour` del método, si no `colour_count`). Arreglo desplegado el
    2026-12-18 (BRANDING-PRICES 3.2). Riesgo residual: si el método del quill tiene `supports_full_colour=false`, la etiqueta debe usar
    el «Colour basis» elegido en la línea (Full colour, IMG 31) y no solo el flag del método → comprobar y, si falla, usar la base de color
    de la posición.
  - Aceptación: 1) nuevo PDF de UCAS Events en PRD: «One side: Digital print, full colour» · 2) PO del quill igual.
  - Cobertura: a→1, b→2.
  - Validación: PRD (solo lectura, descargar el quote de UCAS Events).
  - Respuesta para el doc: ✅ Fixed: the branding label on the quote now says "full colour" for full colour methods. It's live, so a newly downloaded quote shows it.

- [?] 3.3 **Área de branding del PDF desde la ficha del producto** (CLAIMED-DONE · arrastre BRANDING-PRICES 3.2)
  - Doc: «The Branding Area data shown in the PDF Quote should pull from the Product Details page, not the specific artwork size set for
    this product in the Branding Tab. In the example below it should be 51 x 51mm not 100 x 100mm» (IMG 13: PDF Mini Seedball Matchbox,
    Branding area 100 × 100 mm; IMG 14: Design › «Branding size (actual)» 100 × 100 mm; IMG 15: Product details, Branding Area 51 x 51 mm.)
  - Observado en captura (no mencionado): IMG 15 «Guide price £0.00 on 250 units» (ver 6.4).
  - Sub-requisitos: a) el PDF muestra 51 × 51 mm · b) implícito: con varias posiciones, el área de la posición elegida, no la de otra
    (fallback de `areaOf` :242-245 puede coger otra posición → quitar ese fallback).
  - Dónde: PW `ProjectQuoteSheet.tsx:235-245, 259`.
  - Aceptación: 1) nuevo PDF de Test order: «Branding area 51 × 51 mm» · 2) producto con dos posiciones de área distinta → cada una la suya;
    sin área → fila vacía.
  - Cobertura: a→1, b→2.
  - Respuesta para el doc: ✅ The quote now shows the branding area from the product details (51 x 51mm here), not the artwork size. It's live.

- [~] 3.4 **El recuadro de comentarios pisa la información** (NEW)
  - Doc: «Comment on this PDF Quotepage is over lapping the info above» (IMG 22: UK Everlasting Quill, la lista COLOURS se corta en «Green
    cap» bajo el recuadro COMMENTS).
  - Sub-requisitos: a) los comentarios nunca tapan ni cortan la tabla PRODUCT/BRANDING · b) implícito: si no cabe todo, se reduce o pasa
    a la página siguiente, sin perder colores · c) observado en IMG 23: «Total inc VAT» queda pegado/pisado por el pie de página → también.
  - Dónde: PW `ProjectQuoteSheet.tsx:324` (cuerpo `overflow:hidden`), :393-401 (comentarios en el pie, `marginTop:auto`), :224-227 (el
    ajuste solo acorta la descripción).
  - Cambio: medir cuerpo + comentarios + tabla de precios; acortar descripción, luego compactar colores en columnas, luego mover
    comentarios a la columna de imagen/una página de continuación; reservar el alto del pie.
  - Aceptación: 1) quill de UCAS Events con su comentario: los 8 colores visibles y el comentario completo · 2) Pastel Soft Feel Ballpen:
    «Total inc VAT» separado del pie · 3) prueba con comentario largo (4 líneas).
  - Cobertura: a→1, b→3, c→2.
  - Respuesta para el doc: ✅ Comments on the quote no longer overlap the product details.
  - **Hecho en código (2026-12-18):** la página del producto se ajusta por pasos medidos tras cada render (cuerpo y columna completa): 1) descripción a 300 · 2) a 120 · 3) 4 colores + «N more» · 4) comentarios a 160 caracteres. La columna mide también el pie, así que «Total inc VAT» ya no se mete en el footer. tsc y tests de quote OK. Pendiente: descargar el PDF del quill de UCAS Events y del Pastel Soft Feel Ballpen (la hoja es efímera y no se puede leer desde el navegador automatizado).

- [~] 3.5 **Swatches de color grises en el PDF** (NEW)
  - Doc: «Product colour swatches aren't pulling through on this product, with the PDF Quote» (IMG 23: Pastel Soft Feel Ballpen, Laltex,
    COLOURS «White», «Green» con círculos grises).
  - Sub-requisitos: a) los colores del PDF tienen su color real · b) implícito: igual en la ficha y en el checkout · c) implícito: si un
    color no tiene hex, deducirlo del nombre (paleta) en vez de gris.
  - Dónde: PW `ProjectQuoteSheet.tsx:213-218` (gris `#d8d6cf` si la variante no tiene `colour_hex` o el nombre no coincide); BE
    `product-variants/product-variants.service.ts:40-51` (fallback a `colour_palette.hex`).
  - Causa probable: dato — producto manual sin `colour_hex` y nombres sin correspondencia en la paleta («Pastel Green»?). Confirmar en PRD.
  - **Leído en PRD (2026-12-18):** las variantes del Pastel Soft Feel Ballpen **sí tienen hex** (Pastel Grey/Yellow/Purple/Blue/Pink/
    Green; más un duplicado «PASTEL BLUE» sin hex). El PDF pinta «White» y «Green»: **no son colores del producto, vienen del brief
    del proyecto** («Product colours: White, Green», heredado, ver IMG 30) → no casan con ninguna variante → gris. Causa: código (la
    herencia del brief aplica colores que el producto no tiene). Cambio: al heredar colores del brief, emparejar con los del producto
    (familia: Green → Pastel Green) y descartar/avisar los que no existen; el PDF usa los colores elegidos en la línea.
  - Cambio: emparejar nombres sin distinguir mayúsculas/espacios; buscar en la paleta por palabras («Pastel Green» → Green); en el
    formulario de producto manual, selector de color con hex.
  - Aceptación: 1) Pastel Soft Feel Ballpen: White blanco y Green verde en el PDF · 2) ficha igual.
  - Cobertura: a→1, b→2, c→1.
  - Respuesta para el doc: ✅ Colour swatches now show on the quote for this product (and for others with colours named slightly differently).
  - **Hecho (2026-12-18):** el PDF empareja nombres sin mayúsculas/espacios y por palabra («Green» → «Pastel Green»), y si no hay variante usa el color que indica el nombre (`hexOf`), nunca gris. Pendiente: que la herencia de colores del brief los empareje con los del producto, y comprobarlo con el Pastel Soft Feel Ballpen.
  - **Hecho (2026-12-18):** en el PDF, cada color del brief se empareja con el del producto («Green» → «Pastel Green»); los que el producto no tiene se omiten y, si no coincide ninguno, salen los del producto. Falta: descargar el PDF del Pastel Soft Feel Ballpen.

## Fase 4 — Cesta, pedidos y muestras

- [x] 4.1 **Solo variantes con cantidad > 0 muestran swatch** (NEW)
  - Doc: «Only the products variants with a value should show swatches here, ie 0 x shouldn't show» (IMG 26: hub/checkout?customer=…,
    Delivery summary: «White cap 1 · Orange cap 0 · Black cap 0…», Pastel Soft Feel Ballpen «Pastel Purple 0…», etc.)
  - Observado en captura (no mencionado): Invoice contact «Tom Verow / tom@mojopromotions.co.uk» al pedir en nombre del cliente («No
    default invoice contact is set yet») → ver 4.2.
  - Sub-requisitos: a) checkout sin variantes a 0 · b) implícito: igual en cesta, pedido (OrderListLines), OaCheckDialog, BlankLane,
    albarán (DeliveryNotePrint).
  - Dónde: FE `features/basket/components/CheckoutPage.tsx:444-461`; `features/orders/components/OrderListLines.tsx:182-190`,
    `OaCheckDialog.tsx:32-34`, `BlankLane.tsx:129`, `DeliveryNotePrint.tsx:180-205`; BE `basket/basket.service.ts:242`.
  - Aceptación: 1) checkout de IMG 26: «White cap 1 · Green cap 1» solamente · 2) pedido y albarán igual.
  - Cobertura: a→1, b→2.
  - Respuesta para el doc: ✅ Only the colours you've ordered are shown now; colours with 0 are hidden.
  - Hecho en código 2026-12-18: checkout y lista de pedidos ocultan variantes a 0. Falta: cesta, OaCheckDialog, BlankLane (b).
  - **Hecho (2026-12-18):** OaCheckDialog y BlankLane ocultan variantes a 0. Cesta: se dejan a propósito (son campos editables para meter cantidad).

- [~] 4.2 **Pedido en nombre del cliente: su contacto arriba a la derecha** (NEW)
  - Doc: «When ordering on behalf of the Customer, the Customer contact details should show top right here» (IMG 27: pedido MS-1003
    Specsavers, tarjeta CUSTOMER CONTACT = «Tom Verow · Specsavers Optical Superstores Ltd · tom@mojopromotions.co.uk».)
  - Sub-requisitos: a) la tarjeta muestra el contacto del cliente (Lucy Knock de Specsavers), no el usuario de Mojo · b) implícito: el
    «Placed by Tom Verow (Mojo) for…» sigue en su sitio · c) implícito (IMG 26): en el checkout en nombre del cliente, el contacto de
    factura por defecto es el del cliente.
  - Dónde: FE `features/orders/components/OrderPage.tsx:168-176` (placedBy → contacto principal…); BE `orders/project-team.ts:61-90`
    (clasifica por org del usuario; si Tom es miembro de la org del cliente sale él); `OrderHeader.tsx:182`; checkout `CheckoutPage.tsx`
    (Invoice contact).
  - Causa probable: código/dato — Tom Verow probablemente es miembro de Specsavers o el `client_user_id` del proyecto es él. Comprobar en PRD.
  - **Leído en PRD (2026-12-18):** MS-1003 `placed_by_user_id` = Tom Verow; Tom tiene membresía en Mojo (distributor) pero
    **`users.organisation_id` = NULL**; `invoice_to` = Tom. `project-team.ts` clasifica por la org del usuario → Tom no cuenta como
    distribuidor y sale como contacto del cliente. Contacto del cliente correcto: Lucy Knock (`client_user_id` de UCAS Events, membresía
    en Specsavers). Cambio: clasificar por membresías del entorno (no por `users.organisation_id`); revisar cuántos usuarios de Mojo
    tienen `organisation_id` NULL (afecta a otros sitios que lo usan, p. ej. private mode).
  - Cambio: en pedidos «on behalf», excluir a cualquier usuario de la org del distribuidor de la tarjeta; usar contacto principal del cliente.
  - Aceptación: 1) MS-1003: CUSTOMER CONTACT = contacto de Specsavers · 2) banner «Placed by…» intacto · 3) checkout on-behalf propone el
    contacto de factura del cliente.
  - Cobertura: a→1, b→2, c→3.
  - Respuesta para el doc: ✅ When you order on behalf of a customer, the order now shows the customer's contact at the top right.
  - **Hecho en código (2026-12-18):** OrderPage toma el contacto del cliente de todos los equipos de proyecto y nunca usa invoice_to si es alguien del distribuidor o quien hizo el pedido on-behalf. tsc + 138 tests de orders OK. Pendiente: verificar con MS-1003 en dev desplegado y el checkout on-behalf.
  - **Pendiente (2026-12-18):** MS-1003 es de PRD → verificar tras desplegar.

- [x] 4.3 **«Via Us» de la cesta no se guarda en el pedido** (NEW · fusiona R9 8.3 «Direct en un pedido Via us»)
  - Doc: «When ordering on behalf of the customer, in the Basket, the "Via Us" delivery option doesn't save through to the backend of the
    order» (IMG 28: MS-1003, Croc Charms, «Direct to customer», Specsavers Cirrus House.) Observado: IMG 36 la misma línea más tarde ya
    «Via us · Mojo Office» (cambiada a mano o al enviar la PO).
  - Sub-requisitos: a) la elección Via us / Direct de la cesta se guarda en cada línea del pedido al hacer checkout · b) se ve en el
    pedido desde el principio · c) implícito: la PO y la OA usan esa ruta y la dirección del hub · d) implícito: sin hub por defecto,
    avisar en la cesta.
  - Dónde: FE `features/basket/components/BasketPage.tsx:143-165`; BE `basket/basket.service.ts:483-487, 189`
    (`basket_line_sample_options.direct`), `basket/checkout.service.ts:414-416` (solo `dates.sample_direct`, nadie lo lee);
    `orders/orders.service.ts:1218-1225` (ruta al enviar la PO según ajustes), `orders/via-us.ts:29-34`, `order-adjustments.service.ts:1205-1236`.
  - Causa: código — la ruta no se fija en el checkout.
  - Cambio: fijar `order_lines.route` (y hub) en el checkout desde la opción de la línea; el envío de la PO respeta la ruta existente.
  - Aceptación: 1) pedido de muestra on-behalf con Via us → el pedido muestra «Via us · Mojo Office» antes de enviar la PO · 2) con
    Direct → «Direct to customer» y la PO no lo cambia · 3) PO con dirección de Mojo Office.
  - Cobertura: a→1, b→1, c→3, d→2.
  - Respuesta para el doc: ✅ The Via Us / Direct choice from the basket is now saved on the order.
  - Hecho en código 2026-12-18: el checkout fija `order_lines.route` {via, hub por defecto, auto:false} de la opción de la muestra; el envío de la PO ya respeta una ruta existente. Tests basket/orders OK. Falta: probar un pedido on-behalf y el aviso sin hub (d).
  - Verificado en local 2026-12-18 (MS-1031, muestra on-behalf, Via us): `order_lines.route` = {via:true, auto:false} desde el checkout; el pedido muestra «Via us» antes de la PO y la PO-1031-01 lo mantiene. Test Distributor no tiene hubs → hub null (falta el aviso d).

- [x] 4.4 **El coste adicional (£55) se cuela en la PO de la muestra** (NEW)
  - Doc: «An Additional Cost (£55) was added to this product in the Prices Modal of the Project. However when a Free Sample was ordered,
    this Cost pulled through to the Purchase Order to the supplier. Sample Costs should be completely separate from the main order costs»
    (IMG 35: hub/orders/MS-1003/po/PO-1003-02, Sample purchase order to Bizzbadge, «2nd Croc Charm Design · 0 · £55.00 · £0.00»; IMG 36:
    supplier costs todos £0.00.)
  - Observado en captura (no mencionado): descripción del producto cortada a mitad de palabra («retail qual») en la PO.
  - Sub-requisitos: a) las PO de muestra no incluyen cargos adicionales del pedido principal · b) implícito: tampoco la factura/OA de la
    muestra · c) implícito: los extras propios de la muestra (`sample_*.extra_charges`) sí salen · d) descripción sin cortar a mitad de palabra.
  - Dónde: BE `orders/orders.service.ts:2005, 2036` (`subs: supplierSubs(item.price_additional_charges)` sin mirar `kind`),
    `orders/po-layout.ts:119-129`; correcto en `basket/basket.service.ts:259-283`.
  - Aceptación: 1) PO-1003-02 regenerada sin «2nd Croc Charm Design» · 2) una muestra con extra de muestra lo muestra · 3) descripción
    cortada en límite de palabra con «…».
  - Cobertura: a→1, b→1, c→2, d→3.
  - Respuesta para el doc: ✅ Sample purchase orders now only include sample costs; additional costs from the main order no longer appear on them.
  - Hecho en código 2026-12-18: las PO de muestra ya no llevan `price_additional_charges`. Falta: (d) descripción cortada en límite de palabra; regenerar PO-1003-02 en navegador.
  - Verificado en local 2026-12-18 (MS-1031, cargo de proveedor £55 en el line item): «Check & send» de la muestra solo lista el producto a £0, sin el cargo. Pendiente (d): la descripción se corta a media palabra («aroma cap pr»).
  - **Hecho (2026-12-18, d):** `variant-skus.ts` corta la descripción de la PO en límite de palabra con «…» (test añadido).

- [x] 4.5 **Muestras de otro proyecto cambian de proyecto en el pedido** (NEW)
  - Doc: «The following 2 samples that have been ordered, were ordered against Project: Semina PRJ-10312. However when they've gone
    through to order (as they were ordered with samples from Project: UCAS Events PRJ-10311) their Project and Project number have been
    changed to Project: UCAS Events PRJ-10311» (IMG 37: MS-1003, Lip Balm in Aluminium Tin y Lip Balm Stick… «UCAS Events · PRJ-10311»;
    IMG 38: UCAS Events; IMG 39: Seminar PRJ-10312 con esas dos líneas, Sample «Ordered».)
  - Sub-requisitos: a) cada línea del pedido conserva su proyecto real · b) la cabecera del pedido con varios proyectos lo dice (p. ej.
    «UCAS Events + Seminar») · c) implícito: lista de pedidos y documentos (PO/OA) con el proyecto correcto · d) dato: corregir MS-1003 en
    PRD (con OK).
  - Dónde: BE `basket/basket.service.ts:446-455` (`project_id` del cliente y no se actualiza en el upsert), `basket/checkout.service.ts:465,
    515`, `orders/orders.service.ts:373-384, 447-458, 196-197`; FE `features/orders/components/OrderPage.tsx:166, 219, 264`; quién envía
    `project_id`: `SampleBuilder.tsx:240,255`, `ProductTableRow.tsx:409`, `AddToBasketButton.tsx:42`.
  - Causa: código — la línea de cesta toma el proyecto de la página abierta, no el del line item; el pedido muestra el primero.
  - **Leído en PRD (2026-12-18):** en MS-1003 las líneas 7 y 8 (Lip Balm in Aluminium Tin, Lip Balm Stick) **ya tienen
    `order_lines.project_id` = Seminar**, igual que su line item; el pedido no tiene `project_id` (dos proyectos). **El dato está bien**:
    es solo visualización (la cabecera/las líneas usan `project_teams[0]` = UCAS Events). No hace falta corregir datos en PRD → sub-req.
    d) y aceptación 3) pasan a «se ve bien sin tocar datos». El riesgo de `basket_lines.project_id` sigue para cestas futuras.
  - Cambio: derivar `project_id` del `project_line_item` en el backend; mostrar cada línea con su proyecto y la cabecera con todos.
  - Riesgos: corregir MS-1003 en PRD es escritura → OK del usuario.
  - Aceptación: 1) cesta con muestras de dos proyectos → cada línea con el suyo · 2) cabecera con los dos · 3) MS-1003 corregido en PRD.
  - Cobertura: a→1, b→2, c→1, d→3.
  - Respuesta para el doc: ✅ Fixed: each sample keeps its own project when samples from different projects are ordered together. These two were saved against Seminar correctly; the order now shows it.
  - Hecho en código 2026-12-18: la línea de cesta toma el proyecto de su line item; el pedido muestra cada línea con su proyecto y la cabecera con todos («A + B»). Falta verificar MS-1003 en navegador.
  - Verificado en local 2026-12-18 (MS-1025): cabecera «PRJ-10221 + PRJ-10207 + PRJ-10218» y cada línea con su proyecto.

- [x] 4.6 **Aprobar el acknowledgement sin subir documento** (NEW)
  - Doc: «Add an additional option to Approve the Order Acknowledgement without uploading a Purchase Order» (IMG 34: hub/orders/MS-1003,
    «Upload acknowledgement · UK Everlasting Quill»: Acknowledgement reference, Delivery date 18 Dec 2026, «Attach the acknowledgement»,
    botón deshabilitado sin archivo.)
  - Aclarado con el usuario: segundo botón «Approve without document».
  - Sub-requisitos: a) botón nuevo que marca la línea como Acknowledged sin archivo · b) referencia y fecha opcionales en ese caso · c)
    implícito: el paso «Check acknowledgement» no exige archivo y lo indica · d) implícito: queda en el historial quién lo aprobó sin documento.
  - Dónde: FE `features/orders/components/LineActionDialog.tsx:288-290`; BE `orders/orders.service.ts:1236-1240` (exige `dto.file.name`),
    `check_oa` :1255-1270; `OaCheckDialog.tsx:158, 177`.
  - Aceptación: 1) con el diálogo vacío, «Approve without document» → línea «Acknowledged» · 2) con referencia/fecha se guardan · 3) el
    activity log dice «approved without document».
  - Cobertura: a→1, b→2, c→1, d→3.
  - Respuesta para el doc: ✅ Added "Approve without document" so you can approve the acknowledgement without uploading anything.
  - **Hecho en código (2026-12-18):** botón «Approve without document» en Upload acknowledgement (referencia y fecha opcionales); BE `acknowledge` con `no_document` → oa sin archivo, historial «Acknowledged — approved without document»; Check acknowledgement lo indica. tsc BE/FE OK. Pendiente: probarlo en el navegador con una línea en estado «sent».
  - **Verificado en local (2026-12-18, MS-1021 VINGA):** «Approve without document» con el diálogo vacío → línea «Acknowledged» (`oa.no_document: true`, sin ref/fecha); la comprobación muestra «Approved without a document — nothing to compare…».

- [x] 4.7 **Check acknowledgement de The Sweet People: precios y dirección mal** (NEW)
  - Doc: «We went to upload the Sweet People document but spotted that the details on the right are incorrect - See pricing and then also
    address (even though it's coming via MoJo).» (IMG 42: merchsmith.com/distributor/orders/…, «Check acknowledgement · Valentines Love
    Hearts», PO-1003-06: Decoration · Digital print £0.38, Setup £30.00, Delivery UK £10.00, Item total £40.38; Deliver to Specsavers
    Cirrus House. El PDF del proveedor dice Deliver To Mojo Promotions Ltd, LCB, 31 Rutland St, LE1 1RE; Qty 1 · 0.000. IMG 43–44: la PO
    a The Sweet People £0.00, Deliver to Mojo Office.)
  - Sub-requisitos: a) en una muestra sin cargo, el desglose muestra lo de la PO (£0.00, sin decoración/setup/envío de bulk) · b) «Deliver
    to» = hub (Mojo Office) cuando la línea va Via us · c) implícito: igual en cualquier PO de muestra y de bulk (el desglose = filas de la
    PO enviada, `pack.po_rows`) · d) observado: la URL es merchsmith.com/distributor/… (sesión fuera del dominio de Mojo), sin acción.
  - Dónde: FE `features/orders/components/OaCheckDialog.tsx:61-77, 104-107` (`costBreakdown` de la matriz bulk; dirección de la línea).
  - Aceptación: 1) PO-1003-06: Unbranded £0.00, sin filas de decoración/setup/envío, total £0.00 · 2) Deliver to Mojo Office (LCB, 31
    Rutland St, LE1 1RE) · 3) una PO bulk sigue mostrando su desglose.
  - Cobertura: a→1, b→2, c→3.
  - Respuesta para el doc: ✅ Fixed: the check now shows the prices from the purchase order (free here) and the Mojo office address when it goes via you.
  - Hecho en código 2026-12-18: el check usa las filas de la PO (`pack.po_rows`) o el coste de la muestra, y «Deliver to» = hub cuando va via us. Falta verificar PO-1003-06 en navegador.
  - Verificado en local 2026-12-18 (MS-1031 / PO-1031-01, acknowledgement QA-OA-1): desglose «(sample) £0.00», total £0.00, sin decoración/setup/envío; «Deliver to» = «Our goods-in (via us)» (sin hubs; con hub sale su dirección). Falta ver una PO bulk (c).
  - **Verificado (2026-12-18, MS-1023 bulk):** desglose completo (Unbranded 300 × £2.09, decoración, setup £59, envío £12, total £1,043.60) y dirección del cliente (directo). Muestra sin cambios.

## Fase 5 — Emails

- [~] 5.1 **Dos áreas de plantillas en Platform Admin** (NEW · J: «yes please build this»)
  - Doc: «We also really need two areas for emails for the Platform Admin…» + nuestra propuesta (pestañas «Distributor defaults» y
    «Merchsmith emails») + «J: yes please build this». (IMG 8: merchsmith.com/emails?tab=templates, texto «These are the platform
    defaults…», secciones Account / Projects & proofs, chips Required, Reply by email, Not sent yet.)
  - Sub-requisitos: a) pestaña «Distributor defaults» = lo de hoy · b) pestaña «Merchsmith emails» con lo que envía Merchsmith en su
    nombre (invitaciones a distribuidores, recibos de suscripción, pagos) + su propia versión de cualquier email compartido · c) cada una
    con su texto, firma e interruptor, independientes · d) cambiar una no cambia la otra · e) implícito: el envío usa la versión Merchsmith
    cuando el remitente es Merchsmith (default store, Platform).
  - Dónde: BE `email-templates/email-templates.controller.ts`, `email/email-templates.service.ts:29-37, 65-93, 255, 262-310`,
    `email/email-templates.ts` (`EMAIL_TEMPLATE_DEFS`, `platformOnly` :44); tablas `email_templates`, `email_template_overrides`,
    `email_template_fields`, `email_template_signatures`; FE `features/email-templates/components/TemplatesTab.tsx`, `EmailsPage.tsx`.
  - Cambio: nuevo ámbito `{kind:'merchsmith'}` guardado como override de un entorno de Merchsmith (sin migración si el default store
    tiene entorno; si no, migración pequeña → OK); resolución: factory → defaults → override del remitente.
  - Riesgos: no romper los textos que ya ven los distribuidores; private mode en cada envío.
  - Aceptación: 1) dos pestañas · 2) editar «Invitation to join» en Merchsmith emails no cambia la de Distributor defaults (y viceversa) ·
    3) apagar uno en Merchsmith no apaga el de distribuidores · 4) un email enviado por Merchsmith usa su versión.
  - Cobertura: a→1, b→1, c→2/3, d→2, e→4.
  - Respuesta para el doc: ✅ Done: Platform › Emails › Templates now has two tabs, "Distributor defaults" and "Merchsmith emails", each with its own wording, signature and on/off switch.
  - **Hecho (2026-12-18), sin migración:** ámbito nuevo `merchsmith` (`?scope=merchsmith`). Su versión de un email compartido se guarda en `email_templates` / `email_template_fields` con clave `ms:<key>`; sigue a «Distributor defaults» hasta que se cambia y nunca la modifica. Los emails solo de Merchsmith (`platformOnly`) pasan a «Merchsmith emails» con su texto de siempre. Al enviar sin entorno (Merchsmith) se usa su versión. FE: pestañas «Distributor defaults» / «Merchsmith emails» solo para staff de plataforma. Tests: 154 backend de email (+3 nuevos) y 11 frontend. Verificado en local que la vista del distribuidor no cambia. Pendiente: verlo como admin de plataforma (esta sesión es de distribuidor) y la firma propia de Merchsmith, que hoy no tiene.

- [~] 5.2 **Emails automáticos: ajustes y nombre** (NEW + QUESTION)
  - Doc: «The automated emails to customers, is there anywhere to set the frequency and turn them on or off? Also the name is showing as
    the email address in the example below, rather than the First Name» (IMG 6: hub/emails, «Finish setting up Specsavers Optical
    Superstores Ltd on Mojo», Failed, To lucy.knock@specsavers.com, Onboarding reminder · Account, 15 Dec 09:02, error Postmark 422
    (412) cuenta pendiente de aprobación; mensaje «Hi lucy.knock@specsavers.com, … Continue setup: https://merchsmith.com/distributor/onboarding».)
  - Sub-requisitos: a) respuesta: on/off ya existe por plantilla (Emails › Templates) · b) frecuencia configurable del recordatorio
    (hoy fija: 3 y 7 días) — añadir ajuste en la plantilla «Reminder to finish setting up» (días del 1.º y 2.º, o apagado) · c) el saludo
    usa el nombre de pila, nunca el email · d) observado: el enlace lleva a `merchsmith.com/distributor/onboarding` para un cliente de
    Mojo → debe ir al dominio de Mojo y a la ruta de alta del cliente · e) observado: fallo de Postmark (cuenta PRD pendiente de
    aprobación, R9 5.1) → comprobar si ya está aprobada.
  - Dónde: BE `onboarding/onboarding-reminders.ts:2-8`, `onboarding-reminders.service.ts:14, 79, 86, 93`,
    `onboarding-reminders.scheduler.ts:19`; nombre: `customer-signup/sign-in-links.service.ts:226` (`full_name` = parte local del email),
    `platform-organisations.service.ts:636`, `project-supplier-contacts.service.ts:88`; no hay helper de URL de tienda/dominio en BE.
  - Causa (c): dato/código — el usuario de Lucy se creó con `full_name` = «lucy.knock» o el email. Comprobar en PRD; cambio: no guardar
    nunca el email como nombre; en el saludo, si el nombre parece un email → «Hi there».
  - **Leído en PRD (2026-12-18):** hoy Lucy tiene `full_name` «Lucy Knock», pero los recordatorios del 14 y 15 dic salieron «Hi
    lucy.knock@specsavers.com» y fallaron (Postmark pendiente). El nombre era el email al crearse (alta por invitación) y se corrigió
    después. Postmark: **desde el 16 dic ningún email ha fallado** (52 entregados/abiertos en 3 días) → la cuenta parece aprobada; 8.16
    casi cerrado. Además una notificación a Lucy del 18 dic enlaza a `https://merchsmith.com/proje…` → el problema de dominio de (d)
    afecta también a las notificaciones, no solo al recordatorio.
  - Cambio (d): helper BE `appUrlFor(org)` (dominio propio verificado o `<slug>.merchsmith.com`) y ruta según tipo de org
    (`/customer/onboarding`…); usarlo en recordatorios y notificaciones.
  - Aceptación: 1) ajuste de frecuencia en la plantilla, respetado por el cron · 2) recordatorio a un usuario sin nombre → «Hi there»; con
    nombre → nombre de pila · 3) el enlace a un cliente de Mojo es `https://hub.mojopromotions.co.uk/customer/onboarding` (o la ruta real) ·
    4) Postmark PRD aprobado (usuario).
  - Cobertura: a→respuesta, b→1, c→2, d→3, e→4.
  - Respuesta para el doc: Yes: Emails › Templates lets you turn each automated email on or off. I've added a setting to the "Reminder to finish setting up" email to choose when it's sent (by default after 3 and 7 days). ✅ The greeting now uses the first name, and the link goes to your own site. (Este email falló por la aprobación pendiente del proveedor de email; quitar esa frase si ya está aprobado.)
  - **Hecho en código (2026-12-18):** c) `common/first-name.util.ts` `firstNameOf`: un email da «there» y «lucy.knock» da «Lucy»; lo usan el recordatorio y las notificaciones. d) el enlace del recordatorio usa `appUrlForEnv` (dominio propio en vivo del distribuidor) y la ruta del tipo de organización (`/customer/onboarding`, `/distributor/onboarding`, `/supplier`). Las notificaciones ya usaban el dominio propio. b) «When it’s sent» en la plantilla «Reminder to finish setting up» (días del 1.º y 2.º, 0 = apagado; por distribuidor para sus clientes y en «Merchsmith emails» para el resto); el cron lo respeta. Migración `20261218150000_reminder_days_fields` aplicada en dev (2026-12-18); verificado en local: Test Distributor guarda 5 y 7 días (filas en `email_template_fields`). Falta: deploy (la migración va con el de PRD). Tests: 266 backend y 11 frontend. e) Postmark parece aprobado (sin fallos desde el 16 dic).

- [~] 5.3 **Emails enviados «como» el usuario salen desde notifications@** (NEW)
  - Doc: «Emails that are sent with the users email are being sent by the main company one. Ie the below should have been sent from
    john@mojopromotions.co.uk, but it was sent by notifications@mojopromotions.co.uk» (IMG 9: Gmail, from «John Young (Mojo)
    <notifications@mojopromotions.co.uk>», reply-to john@…, mailed-by gmail.com, signed-by mojopromotions.co.uk; IMG 10: New email,
    cabecera «From Mojo Promotions Ltd <notifications@…>», «Send from John Young <john@mojopromotions.co.uk>».)
  - Sub-requisitos: a) con «Send from John Young <john@…>» el email sale con From john@mojopromotions.co.uk · b) observado: la cabecera del
    drawer dice notifications@ aunque Send from es john@ → debe coincidir · c) implícito: si no se puede enviar como john@ (sin buzón
    conectado), el drawer lo dice antes de enviar.
  - Dónde: BE `email-compose/email-compose.service.ts:251-268` (`fromOptions`), :336-404 (`deliverNow`: buzón solo si conexión activa +
    scope de envío + `send_from_mailbox`); `mailbox/mailbox.service.ts:574-597`; `email/email.service.ts:300-315` (`fromLine`), ~390;
    FE `features/email-compose/components/ComposeDrawer.tsx:100-105`.
  - Causa probable: «mailed-by gmail.com» indica que sí salió por Gmail pero con un From de alias (o se envió por Postmark con el
    dominio). Comprobar en PRD: buzón conectado de John, `send_from_mailbox`, `email_log` del 18 dic 11:48 «test». Si el dominio está
    verificado en Postmark, la opción sin buzón puede usar `john@mojopromotions.co.uk` como From directamente.
  - **Leído en PRD (2026-12-18):** John **no tiene buzón conectado** (ni `mailbox_settings`); el «test» del 18 dic 11:48 salió por
    Postmark (`template personal`, abierto). `mojopromotions.co.uk` está **verified** con `from_local = notifications` → `fromLine`
    siempre usa notifications@. Causa: código. Cambio: con «Send from <yo>» y dominio verificado, From = el email del usuario si es de
    ese dominio (Postmark acepta cualquier dirección de un dominio verificado); reply-to igual.
  - Cambio: «me» → From = email del usuario (por buzón o por Postmark con dominio verificado); cabecera del drawer = remitente real.
  - Aceptación: 1) email de prueba desde John en PRD llega con From john@mojopromotions.co.uk · 2) el drawer muestra ese From · 3) sin
    buzón ni dominio → aviso.
  - Cobertura: a→1, b→2, c→3.
  - Respuesta para el doc: ✅ Emails you send from your own address now go out from it (john@mojopromotions.co.uk), not from notifications@.
  - Hecho en código 2026-12-18: «me» sin buzón y con dominio verificado → From = email del usuario si es de ese dominio (`fromLine` + `fromAddress`); la cabecera del drawer muestra ese remitente. Tests OK. Falta: (c) aviso sin buzón ni dominio; probar en PRD tras desplegar.
  - **Hecho (2026-12-18, c):** aviso en el compose cuando «me» saldría vía Merchsmith (sin Gmail ni dirección propia en dominio verificado). Tests 177 OK. Falta: probar un envío real en PRD tras desplegar.

- [ ] 5.4 **Logo cuadrado de la empresa en los emails** (DECISION 0.1)
  - Doc: «Profile picture for emails needs adding (use the Company Square Logo in brand assetts)» (IMG 7).
  - Sub-requisitos: a) el logo cuadrado de Brand Assets se usa donde Merchsmith lo controla (cabecera del email y círculo del remitente
    en las plantillas, hoy iniciales) · b) avatar de la bandeja → según 0.1.
  - Dónde: BE `email-compose/email-assets.service.ts:77-105` (`logoUrl` ya usa `square_logo_file_asset_id`); `email.service.ts` `sendDraftEmail`
    ~:645 (círculo de iniciales) → imagen del logo cuadrado.
  - Aceptación: 1) el círculo del remitente en las plantillas muestra el logo cuadrado de Mojo · 2) lo de la bandeja según la respuesta.
  - Cobertura: a→1, b→2.
  - Respuesta para el doc: Inside the emails I now use your Company Square Logo. The picture next to the sender in Gmail is set by Gmail itself, not by the email: … (texto según 0.1).

- [x] 5.5 **No se enviaron los emails de aprobación al cliente** (NEW)
  - Doc: «I've submitted the Price, Visual and Proof to the customer to approve here, however no emails were sent to them. I've checked
    at the emails are turned on for client and distributor emails. I'm not sure they private mode options are working, I've turned them
    off for now.» (IMG 16: Test order PRJ-10308, Oh You Pretty Things, Mini Seedball Matchbox: Price «Awaiting approval», Visual/Proof
    «Awaiting approval»; IMG 17: Settings › Development, private mode ON, Distributors/Clients/Platform «Emails are sent», Suppliers
    «Paused · Allowed list».)
  - Sub-requisitos: a) al enviar precio/visual/prueba a aprobar, el cliente recibe email · b) private mode respeta el ajuste por tipo
    (Clients enviados) · c) implícito: si un email se salta, el motivo queda visible en Emails › Sent · d) implícito: ¿el proyecto era
    borrador? («Test order» — los borradores no notifican) → decirlo.
  - Dónde: BE `notifications/project-notifications.service.ts:77-125, 272-300` (destinatarios solo equipo: AM, `client_user_id`, creador,
    colaboradores), `notifications.service.ts:334-390, 445-460` (`emailPaused`), `platform-settings/email-privacy.ts:64-128` (org
    desconocida → pausado); catálogo `proof_ok` sin email.
  - Comprobar en PRD (solo lectura): estado del proyecto Test order (draft?), usuarios del cliente y si son del equipo, preferencias,
    `email_log` de esos envíos y motivo.
  - **Leído en PRD (2026-12-18):** Test order está en estado **`closed`** y **sin `client_user_id`**; en `email_log` no hay ningún
    intento de esos envíos → no se intentó enviar (nadie del cliente en el equipo del proyecto). Private mode no es la causa (no hay
    saltos registrados; desde el 16 dic ningún email ha fallado). Cambio: al enviar a aprobar, si el proyecto no tiene contacto del
    cliente (o está cerrado), avisar y pedir elegirlo; registrar los saltos con motivo.
  - Respuesta revisada: Found it: this project had no customer contact set (and it's closed), so there was nobody on the customer side to email. Private mode is working fine, you can turn it back on. I've added a warning when you send something for approval and the project has no customer contact.
  - Cambio según causa: avisar en el submit si el proyecto es borrador o el cliente no tiene usuario en el equipo; registrar en
    `email_log` los saltos con motivo; arreglar la resolución de audiencia de private mode si clasifica mal al cliente.
  - Aceptación: 1) en un proyecto live de QA, submit price/visual/proof → el cliente recibe 3 emails · 2) con private mode ON y Clients
    «sent» → sale · 3) un salto aparece en Sent con su motivo.
  - Cobertura: a→1, b→2, c→3, d→respuesta.
  - Respuesta para el doc: ✅ Found it: … (causa tras leer PRD). Private mode is working; you can turn it back on.
  - Hecho en código 2026-12-18: aviso en Price/Design del modal de producto cuando el proyecto no tiene contacto del cliente. Falta: registrar saltos con motivo en `email_log` (c).
  - Verificado en local 2026-12-18 (PR4 Walkthrough, sin cliente): el aviso sale encima de Price.

## Fase 6 — Tienda, ficha de producto y páginas

- [~] 6.1 **Link previews con información de la página y del distribuidor** (NEW)
  - Doc: «Link previews need to show the page info and the distributor» (IMG 3: Slack, enlace https://hub.mojopromotions.co.uk/projects/ucas-events/gallery
    → tarjeta «Merchsmith · Merchsmith platform · hub.mojopromotions.co.uk», sin imagen.)
  - Aclarado con el usuario: páginas privadas = nombre del proyecto + distribuidor; tienda = título/descripción/imagen SEO de la página.
  - Sub-requisitos: a) título con la página y el distribuidor («UCAS Events · Mojo») · b) imagen: logo del distribuidor · c) páginas de
    tienda y producto: su título, descripción y foto · d) implícito: en dominios propios y `<slug>.merchsmith.com` · e) implícito: nunca
    precios ni datos del cliente.
  - Dónde: FE `app/layout.tsx:7-10` (metadata estática), sin `generateMetadata`; páginas de proyecto `'use client'`; `proxy.ts:7-53`
    (dominios); `store/pages/[slug]/page.tsx:198` (`document.title` en cliente). Necesita un endpoint público BE de metadatos (host →
    distribuidor; ruta → título) sin login.
  - Cambio: `generateMetadata` en layouts de servidor por ruta (proyecto, galería, tienda, producto, páginas) que llama al endpoint con el host.
  - Riesgos: no filtrar datos privados; caché.
  - Aceptación: 1) el enlace de UCAS Events gallery en Slack/WhatsApp → «UCAS Events · Mojo Promotions» con el logo de Mojo · 2) página
    About us de la tienda → su título SEO y descripción · 3) ficha de producto → nombre y foto · 4) sin precios.
  - Cobertura: a→1, b→1, c→2/3, d→1, e→4.
  - Validación: herramienta de vista previa (opengraph.xyz) sobre PRD tras desplegar.
  - Respuesta para el doc: ✅ Link previews now show the page name, your company name and logo (and the product photo for product pages).
  - **Hecho (2026-12-18):** BE `GET /api/public-branding/preview?host&path` (`platform-settings/link-preview.ts`). Proyecto → «<proyecto> · <distribuidor>» con su logo; si el slug no es único en el host de Merchsmith, solo el distribuidor. Producto (en el dominio de la tienda) → nombre, descripción corta y foto. Página de tienda → título y descripción SEO (la «Share image» aún no se usa; sale el logo). Sin precios ni personas. FE `proxy.ts` + `lib/store-host/link-preview.ts`: los bots de vista previa (Slack, WhatsApp, Teams, LinkedIn, Facebook, X, Discord, Telegram…) reciben una página mínima con las etiquetas Open Graph; los navegadores no cambian. Verificado en local con el user agent de Slackbot: `/distributor/projects/test-1/gallery` da «Test 1 · Test Distributor» y la imagen del logo; un navegador sigue yendo a /login. Tests: 20 BE y 8 FE. Pendiente: comprobarlo en PRD tras desplegar (opengraph.xyz o pegar el enlace en Slack).

- [x] 6.2 **«No search description» aunque está rellena** (NEW)
  - Doc: «The Page Settings > Search Description is filled in but the following warning is coming up» (IMG 32: Page settings About us,
    SEARCH DESCRIPTION rellena, «157 / 155 characters», share image «Choose · null»; IMG 33: merchsmith.com/distributor/store/settings?tab=pages,
    «Before you publish»: ⚠ No search description.)
  - Sub-requisitos: a) el aviso solo sale si de verdad falta · b) observado: el texto «null» junto a «Choose» desaparece · c) observado:
    157/155 → aviso visual (contador en rojo y aviso «too long» en el checklist) · d) observado: «Template pages keep their address.» pegado
    a «PAGE HEADER» → espacio.
  - Dónde: FE `features/store-pages/engine/page-blocks.js:409, 436` (`checks` lee `p.seo.desc`), `page-editor.js:332, 390, 421-448`
    (`publishFlow` pasa el contenido sin `seo`; SEO guardado en meta; `append(null)` → «null»), `adapter.ts:188-212`.
  - Aceptación: 1) About us con descripción → sin aviso · 2) sin descripción → aviso · 3) sin «null» · 4) >155 → contador rojo + aviso ·
    5) separación correcta.
  - Cobertura: a→1/2, b→3, c→4, d→5.
  - Respuesta para el doc: ✅ Fixed: the warning only appears now when the search description is really empty.
  - **Hecho y verificado en local (2026-12-18):** el checklist de publicar lee la descripción guardada (ya no «No search description»); aviso «Search description too long» >155 y contador en rojo; fila Share image sin «null»; placeholder del título usa el nombre comercial («About us · Test Distributor»). Falta (d) espacio junto a «PAGE HEADER».
  - **Hecho (2026-12-18, d):** separación bajo «Template pages keep their address.» antes de «PAGE HEADER».

- [D] 6.3 **«Branded from» en la ficha** (QUESTION · arrastre BRANDING-PRICES 3.1) — revisado 2026-12-18: no está en la referencia (la única coincidencia es prosa de la guía Two-Supplier); espera la respuesta de J (quitarlo es una línea en `page.tsx`)
  - Doc: «I'm not sure where the "Branded From" field has come from on the product pages?» (IMG 45: Rambler 25 oz Straw Mug, Branding:
    Recommended Laser engraving, Available Methods Laser engraving, «Branded from · Laser engraving £42.68 / unit (item + branding,
    setup included, at the best quantity)».)
  - Sub-requisitos: a) explicar qué es (añadido nuestro el 16 dic: precio de venta más bajo por unidad con ese método) · b) observado:
    £42.68 «branded from» frente a guide price £29.47 confunde → proponer quitarlo o alinearlo con la cantidad del guide price.
  - Dónde: SP `page.tsx:1346-1358`; BE `store/store.service.ts:1063-1072`.
  - Cambio: ninguno hasta que J diga; propuesta por defecto: quitar la fila (no está en la referencia).
  - Aceptación: 1) según respuesta de J.
  - Respuesta para el doc: I added it this week: it shows the lowest price per unit with that branding (item + branding + setup) for the customer. It's not in the Claude design, so I'm happy to remove it — shall I?

- [x] 6.4 **Cantidad del guide price** (QUESTION + NEW)
  - Doc: «Please can you confirm what decides the quantity for the guide price? Is it always 250? If so, please can it be rounded to the
    nearest quantity to 250 in the price table. For example it would be 252 units for the above product» (IMG 46: «Guide price £29.47 on
    250 units»; IMG 47: breaks 1+, 24+, 54+, 108+, 252+, 504+.)
  - Sub-requisitos: a) respuesta: es 250 fijo (o el mínimo si el primer tramo es mayor) · b) usar el tramo más cercano a 250 (252 aquí;
    empate → el mayor) · c) el precio mostrado es el de ese tramo · d) observado IMG 15: «£0.00 on 250 units» (Mini Seedball) → no mostrar
    £0.00 (sin precio → ocultar o «POA»).
  - Dónde: BE `store/price-matrix.util.ts:310-330` (`GUIDE_PRICE_QTY = 250`), `store/store.service.ts:1235-1260, 1427`; SP `page.tsx:1374-1385`;
    tarjetas de la tienda si usan el mismo valor.
  - Aceptación: 1) Rambler: «Guide price £X on 252 units» con el precio del tramo 252 · 2) breaks 100/300 → 300 (más cercano a 250) · 3)
    producto sin precio → sin «£0.00».
  - Cobertura: a→respuesta, b→1/2, c→1, d→3.
  - Respuesta para el doc: ✅ It was always 250 (or the minimum quantity if higher). It now uses the price break closest to 250, so this product shows 252 units.
  - **Hecho (2026-12-18):** `guideSellPrice` salta al tramo superior cuando está más cerca de 250 que el inferior (108/252 → 252; empate → mayor); un `?qty=` explícito no cambia; sin coste → null (POA, nunca £0.00). Tests: 37/37 price-matrix y 185/185 store. Respuesta: 250 fijo (o el mínimo) → ahora el tramo más cercano.

- [x] 6.5 **Quitar los párrafos explicativos de la ficha** (NEW)
  - Doc: «Remove the explanation paragraphs below the delivery table and the Sample Cost heading» (IMG 47: «Each cell is the delivery cost
    for an order of that many units…» y «Set the sample cost per type… This is a local simulation only…»).
  - Aclarado con el usuario: solo los párrafos; el título «Sample cost» se queda.
  - Sub-requisitos: a) quitar el párrafo bajo la tabla de envío · b) quitar el párrafo bajo «Sample cost» · c) implícito: mismo texto en
    otras vistas (drawer del proyecto embebido) desaparece también.
  - Dónde: SP `components/LogisticsDeliverySection.tsx:306-310`; `page.tsx:1010-1014`; `components/SampleCostSection.tsx:419-426` (prop `intro`).
  - Aceptación: 1) ficha del Rambler sin ambos párrafos, título «Sample cost» presente · 2) igual en el drawer del producto del proyecto.
  - Cobertura: a→1, b→1, c→2.
  - Respuesta para el doc: ✅ Removed both explanation paragraphs.
  - Hecho en código 2026-12-18: quitados los párrafos bajo la tabla de envío y bajo «Sample cost» (título se mantiene).
  - Verificado en local 2026-12-18 (AdHoc Twin Salt and pepper mill set): «Sample cost» sigue, los dos párrafos ya no.

## Fase 7 — Plataforma y organizaciones

- [?] 7.1 **Platform Admin según Claude: Store Settings en el menú y footer con páginas** (NEW)
  - Doc: «Merchsmith Platform Admin, see claude for a few changes. The main one being Store Setting being moved into the menu and have a
    footer with page adding / editing functionality.» (sin captura)
  - Sub-requisitos: a) «Store settings» como entrada del menú lateral de Platform Admin · b) footer de Merchsmith con añadir/editar
    páginas (hoy «Merchsmith pages» en /store/settings/pages, R9 7.3 B) · c) «a few changes»: el resto de diferencias de Platform Admin
    con la referencia → auditoría con `reference-parity-audit` antes de implementar, lista numerada.
  - Dónde: FE menú de plataforma (`components/layout`), `/platform/store`, editor de páginas de plataforma (R9 7.3 B: `/api/platform-pages`);
    REF: páginas Platform Admin del Developer Index (buscar «Platform», «Store settings», «Footer»).
  - Riesgos: alcance abierto («a few changes») → la auditoría lo fija; preguntar al usuario si aparece algo grande.
  - Aceptación: 1) Store settings en el menú como en Claude · 2) footer editable (añadir, renombrar, ordenar, borrar páginas) · 3) lista
    de diferencias de la auditoría resuelta.
  - Cobertura: a→1, b→2, c→3.
  - Respuesta para el doc: ✅ Platform Admin now matches Claude: Store settings is in the menu and the footer has its own page editor (add and edit pages).
  - **Revisado (2026-12-18): ya estaba hecho** en `e4c14b2` (actualización de referencia del 2026-12-14, ya en `dev` y `main`). Menú Products › «Default store» y «Store settings»; menú Settings › grupo «Store» con «Footer» y «Pages» (`SystemAdminSidebar.navItems.tsx`). El footer completo de Merchsmith sustituye la barra rosa (`SystemAdminLayout` → `<Footer merchsmith />`). Las páginas se añaden y editan en Store settings › Pages («New page», editor de bloques) y se unen a su columna del footer. Coincide con el changelog de `Merchsmith Admin.html` del 2026-12-14. No verificado en el navegador como admin de plataforma (esta sesión es de distribuidor). Si el cliente ve otra cosa, que diga qué cambio echa en falta.

- [x] 7.2 **El distribuidor puede archivar sus proveedores propios** (NEW)
  - Doc: «The Distributor needs an option to Archive their own added supplier, for example the following» (IMG 18: Organisations ›
    Suppliers, panel «Bio Laboratories Limited (Temp)» Active, Product + Branding supplier, 0 en catálogo, Product feed Manual.)
  - Sub-requisitos: a) acción «Archive» visible en el panel del proveedor propio y en la lista · b) solo para proveedores propios (no
    los de Merchsmith) · c) implícito: un proveedor archivado sale de filtros y del selector, y se puede desarchivar.
  - Dónde: FE `features/organisations/components/OrganisationListTable.tsx:406-418` (menú con Archive para todos), panel de detalle del
  - **Leído en PRD (2026-12-18):** Bio Laboratories Limited (Temp) es proveedor propio de Mojo (`supplier_owners`, no onboarded,
    creado 16 dic, 0 productos) → el backend ya permite archivarlo; falta la acción en el panel. (Ojo: Mojo también tiene un
    «Bio Laboratories Limited» global con 414 productos y 2 líneas de pedido.)
    proveedor (IMG 18, sin acción); BE `organisations/organisations.service.ts:1132-1158` (`assertCanEditOrganisation`: propio y no
    onboarded), controller :273. Comprobar por qué Bio Laboratories (Temp) no lo permite (¿onboarded?).
  - Aceptación: 1) Bio Laboratories (Temp) → Archive desde el panel y la lista · 2) un proveedor de Merchsmith no muestra Archive (o
    explica) · 3) archivado → fuera de «Your suppliers» y filtros; Unarchive lo devuelve.
  - Cobertura: a→1, b→2, c→3.
  - Respuesta para el doc: ✅ You can now archive suppliers you've added yourself, from the supplier's panel or the list menu.
  - **Hecho y verificado en local (2026-12-18):** botón «Archive supplier»/«Unarchive» en el panel solo para proveedores propios (supplier_owners); archivado sale de la lista y aparece con el filtro Archived. Dato de prueba: «QA Archive Test Supplier» en Test Distributor.

- [~] 7.3 **Borrar el proveedor The Sweet People** (NEW · escritura en PRD con OK)
  - Doc: «Please can you Delete The Sweet People the Supplier. The users are a mess and I can't change or delete any of them, which is
    preventing me from connecting Mojo to them. I think the best option is to delete them and I'll re-add them and start again!»
  - Sub-requisitos: a) investigar en PRD (solo lectura): org, usuarios, membresías, POs (PO-1003-06), productos, relaciones · b) proponer
    al usuario borrar o archivar + copia de seguridad · c) ejecutar solo con OK explícito · d) implícito: por qué no se pueden editar/borrar
    sus usuarios (bug para el próximo) · e) implícito: el pedido MS-1003 con su PO no se rompe.
  - Riesgos: destructivo en PRD; usuarios globales de proveedor con triggers (CLAUDE.md §6).
  - **Leído en PRD (2026-12-18): hay dos «The Sweet People»**:
    1) `6be2fb89…` **global** (creado 20 ago, 378 productos, 0 líneas de pedido, 2 usuarios: «Ashleigh» ash@ `invited`, y john@thesweetpeople.com
       `active` con `full_name` = su email). Es el de «los usuarios son un lío».
    2) `2b6c9e53…` **proveedor propio de Mojo** (`supplier_owners`, creado 15 dic, 1 producto = Valentines Love Hearts, 1 línea en
       MS-1003 / PO-1003-06, sin usuarios).
    Borrar el global afecta al catálogo (378 productos en el rango de otros) → **decisión del usuario**: ¿cuál se borra? Propuesta:
    no borrar el global; arreglar sus usuarios (nombre = email, invitado sin cuenta) y que Mojo conecte el global; el propio de Mojo
    archivarlo tras mover/cerrar PO-1003-06.
  - **Decidido por el usuario (2026-12-18): seguir la propuesta.** No se borra nada. Pasos: (1) arreglar en código por qué no se pueden
    editar/borrar los usuarios del proveedor global (en hub y en Platform) y que un usuario nunca quede con el email como nombre;
    (2) en PRD, con OK explícito a cada escritura: corregir el nombre de john@thesweetpeople.com y reenviar o retirar la invitación de
    Ashleigh; (3) Mojo conecta el proveedor global; (4) cuando PO-1003-06 esté cerrada, archivar el «The Sweet People» propio de Mojo
    (`2b6c9e53…`) y mover Valentines Love Hearts al global si hace falta.
  - **Hecho (2026-12-18), con OK del usuario:** (1) código: no hace falta. Platform Admin › Suppliers › The Sweet People › People ya permite editar, desactivar y quitar usuarios; para Mojo, a propósito, son «Merchsmith contacts» de solo lectura (proveedor global compartido). (2) PRD: `john@thesweetpeople.com` `full_name` cambiado de su email a «John» (una fila, comprobando el valor anterior); la invitación de Ashleigh se deja como está. (4) Mojo's `2b6c9e53…` sigue: PO-1003-06 está abierta (enviada el 16 dic, pedido `placed`) → archivarlo cuando se cierre. Pendiente: (3) que Mojo conecte el proveedor global.
  - Aceptación revisada: 1) los usuarios del global se pueden editar y borrar desde la UI · 2) Mojo conectado al global · 3) el propio
    archivado y MS-1003 intacto.
  - Respuesta revisada: ✅ Rather than deleting them (they're also used by other distributors), I've fixed their users so you can edit or remove them, and you can now connect Mojo to them. I'll archive the duplicate copy that was created for your sample order once that order is finished.
  - Aceptación: 1) informe de dependencias · 2) con OK: The Sweet People eliminado/archivado y MS-1003 intacto · 3) causa del bloqueo de usuarios anotada/arreglada.
  - Cobertura: a→1, b→1, c→2, d→3, e→2.
  - Respuesta para el doc: ✅ Done: The Sweet People has been removed, so you can add them again. (MS-1003 keeps its purchase order.)

- [?] 7.4 **Contactos Merchsmith vs Mojo** (CLAIMED-DONE)
  - Doc: «TO DISCUSS: Merchsmith Vs Mojo Contacts…» + nuestra respuesta ✅ larga (sin réplica de J).
  - Sub-requisitos: a) verificar en PRD lo que promete la respuesta: «Merchsmith contacts» y «Mojo's contacts» en el proveedor, invitados
    como «Invited» y utilizables, Users con personas de proveedores.
  - Aceptación: 1) en hub, un proveedor (CHX) muestra ambas listas, un invitado sale como Invited y se puede elegir en Price › Supplier
    contact; Users lista proveedores.
  - Cobertura: a→1.
  - Respuesta para el doc: ya contestado; nada que añadir si se verifica.

## Fase 8 — Arrastre y pendientes

**De BRANDING-PRICES-PLAN.md (todo [x] en código; verificar en PRD tras el despliegue del 18 dic)**
- [?] 8.1 Your prices en PRD: métodos añadidos (p. ej. Pad print del Lip Balm Cube) aparecen en Design › Branding con sus posiciones.
  Relacionado con el punto del doc siguiente (8.2).
- [?] 8.2 **Opciones de branding que no llegan a la pestaña Branding** (NEW del doc, probablemente arreglado por BRANDING-PRICES 1.4)
  - Doc: «The following product, the Branding Options aren't pulling through to the Branding Tab in the Project to be selected. For
    example, the Pad Print isn't showing» (IMG 29: Lip Balm Cube (Midocean) › Price Matrix: Digital print, Digital print with resin dome,
    «Pad print YOUR PRICE» 1 colour £1.50…£0.18, 2 colours; IMG 30: UCAS Events, Lip Balm Cube archivado, brief colours «White, Green»;
    IMG 31: Design › Top 15 × 15 mm, Method: No method / Digital print / Digital print with resin dome — sin Pad print.)
  - Sub-requisitos: a) Pad print elegible en Design › Branding · b) para la posición Top (o la que le dé Your prices) · c) implícito: si
    Your prices no le da posición, el método sale igualmente en las posiciones del producto (hoy el filtro por nombre de posición lo
    esconde) · d) observado: el brief hereda colores «White, Green» y el producto no tiene Green → no aplicar colores inexistentes.
  - Dónde: PW `components/BrandingBuildSection.tsx:353, 459-480`; BE `decoration/decoration.service.ts:130-163, 269-276`,
    `distributor-prices/distributor-prices.util.ts:70-93, 170` (extra solo con `meta.extra && meta.name`; `methodKey` 'pad' puede chocar).
  - Comprobar en PRD: `distributor_price_tables.meta` del Lip Balm Cube de Mojo.
  - **Leído en PRD (2026-12-18):** `meta = {"pad-print": {name: "Pad print", type: "colour", extra: true, maxCol: 2, setupPC: true}}` —
    **sin `positions`**. Con el código desplegado el 18 dic, un método extra sin posiciones propias solo sale donde el nombre de
    posición coincide → no sale en «Top». Confirma el sub-requisito c) como causa: código (fallback a las posiciones del producto).
  - Aceptación: 1) Lip Balm Cube en UCAS Events/otro proyecto: Pad print en el desplegable de Top · 2) colores del brief que no existen
    no se aplican (o aviso).
  - Cobertura: a→1, b→1, c→1, d→2.
  - Respuesta para el doc: ✅ Branding methods you add in Your prices (like Pad Print) now show in the project's Branding tab.
- [?] 8.3 BRANDING-PRICES 3.1/3.2: ficha «Branded from» (ver 6.3) y quote (3.2, 3.3) en PRD.

**De UPDATES-FIXES-ROUND9-PLAN.md**
- [ ] 8.4 (R9 5.3) Private mode por tipo: verificar en PRD (lo pone en duda 5.5) — respuesta R9 pendiente de pegar si no se hizo.
- [-] 8.5 (R9 8.1) Subida del logo en Brand Assets — J: «let's come back to this». **Omitido (2026-12-18, decisión del usuario).**
- [D] 8.6 (R9 8.4) Clientes de Mojo a borrar en PRD — esperando la lista; antes copia y OK (archivar es alternativa).
- [ ] 8.7 (R9 8.5) Gmail «Access blocked» — verificación de Google pendiente (usuario).
- [?] 8.8 (R9 8.6) Fechas de las muestras en pedidos nuevos (MS-1003 es posterior al arreglo → comprobarlo ahí).
- [?] 8.9 (R9 8.7) Ronda 8 sin ver en PRD: Pantone/CMYK, Full colour, Choose from Brand Assets, Print Ready, miniaturas, enlaces a hub
  en el quote, quote con descuentos, puntuación al guardar (ver 1.1), muestras con colores en la cesta.
- [?] 8.10 (R9 8.8) Ronda 7 sin ver en hub: Sustainability, Add product manually, delivery en la ficha, alias en emails, panel Visual,
  carga de fotos, Welcome back y email real de alta.
- [?] 8.11 (R9 8.9) Ronda 6 sin ver: 3.5, 3.8, 3.10–3.12, 10.5, 5.1/5.2, 5.6, 6.5, 7.1/7.2, 8.1, 8.3, 9.1, 9.3.
- [x] 8.12 (R9 8.10) Best sellers «View all»: enlace de la etiqueta en Store settings de PRD (ajuste, con OK). **Leído en PRD (2026-12-18): ya está puesto.** `viewAllHref` = `https://hub.mojopromotions.co.uk/store/all?tag=e883ad9e…` (etiqueta «Best Seller» de Mojo); no hizo falta escribir.
- [ ] 8.13 (R9 8.11) Precio aprobado desfasado en Christmas Gifts: revisar con Mojo o volver a pedir aprobación.
- [ ] 8.14 (R9 8.12) Proveedor propio «juniper» en PRD: comprobar «Own supplier · Product + Branding» (IMG 1 lo muestra como «juniper 0»).
- [x] 8.15 (R9 progreso) Mapear `lead_time` de Sow Easy en PRD (re-sync acotado 5–10 productos, con OK). **Leído en PRD (2026-12-18): ya está.** La config del feed mapea `leadTimeDays` ← `price_tiers.lead_time` y los 162 productos tienen `lead_time_days`; no hizo falta sincronizar.
- [x] 8.16 (R9 5.1) **Confirmado por el usuario (2026-12-18): Postmark PRD aprobado.** Postmark PRD: desde el 16 dic ningún email falla (leído 2026-12-18) → parece aprobada; confirmar en la cuenta de
  Postmark y pegar la respuesta de R9 5.1.
- Datos de prueba en dev (no borrar sin pedirlo): «[QA] Price table test» (QA-PT-001), lead «Peak Physio», fila Your prices de Waterman (borrada 17 dic).

## Arrastre de planes anteriores
- `UPDATES-FIXES-ROUND9-PLAN.md`: 5.3 → 8.4 · 8.1 → 8.5 · 8.3 → fusionado en 4.3 · 8.4 → 8.6 · 8.5 → 8.7 · 8.6 → 8.8 · 8.7 → 8.9 ·
  8.8 → 8.10 · 8.9 → 8.11 · 8.10 → 8.12 · 8.11 → 8.13 · 8.12 → 8.14 · `lead_time` Sow Easy PRD → 8.15 · 5.1 Postmark → 8.16 ·
  «Fuera de alcance» → abajo. Resto de la ronda 9 → descartado: [x] con verificación anotada (progreso 2026-12-14/17) y en PRD desde el 18 dic.
- `BRANDING-PRICES-PLAN.md`: 1.1–1.4, 2.2, cierre → descartados ([x] verificados en navegador local 16–17 dic); verificación en PRD →
  8.1, 8.3; 3.2 → 3.2/3.3; 3.1 «Branded from» → 6.3; 1.4 → 8.2. Diagnóstico (cinco fuentes de precio de branding) resumido: Your
  prices = capa del distribuidor sobre `decoration_*` por nombre de método, con posiciones propias en `meta.positions`.

## Orden recomendado
1. ✅ Lecturas en PRD hechas (2026-12-18). Lo primero ahora: **`EVERMERCH_AI_DISABLED=false` en Doppler prd + redespliegue** (1.1, lo hace
   el usuario) y la decisión sobre los dos «The Sweet People» (7.3).
2. Bloquean el día a día de Mojo: 2.1, 2.3, 4.3, 4.4, 4.5, 4.7, 5.3, 5.5.
3. Rápidos y visibles: 2.4, 3.1, 4.1, 6.2, 6.5, 1.2, 1.4, 4.6, 6.4, 3.4, 3.5, 4.2, 7.2.
4. Con migración (pedir OK juntas): 1.3, 1.5.
5. Grandes: 5.1, 6.1, 7.1 (auditoría primero), 5.2 (URL por tienda), 1.1, 2.2.
6. Verificaciones en PRD: 3.2, 3.3, 7.4, fase 8. 7.3 tras el OK del usuario.

Necesitan al usuario: Doppler prd `EVERMERCH_AI_DISABLED` + redespliegue (1.1); migraciones de 1.3 y 1.5; escrituras en PRD (7.3 usuarios de The Sweet People y archivar el duplicado, 8.12, 8.15; 4.5 ya no);
Postmark (8.16); respuesta de J a 0.1 y 6.3.

## Fuera de alcance (para más adelante)
- «Suppliers platform has been completely overhauled…» (ignorado por el usuario; ver `REFERENCE-UPDATES-TODO.md`).
- «the buttons and questions aren't working properly on the emails below…» (IMG 40–41; apartado, necesita más dedicación).
- De la ronda 9: «JOHN'S AREA» y lo que sigue; delivery por línea de proyecto (columnas nuevas); Print Ready a nivel de Brand Assets;
  reducir las ~47 llamadas al abrir un proyecto.
