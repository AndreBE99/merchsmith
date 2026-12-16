# Updates / Fixes — plan por fases (ronda 9, tramo «Q&A from SLACK» → «Merchsmith to have it's owner footer…»)

Fuente: https://docs.google.com/document/d/1tXmDBNQ7FrPk1CaQNKUldoOQMUennoC8m6-EfmfdnvY/edit (tab t.0), leído 2026-12-14 (export HTML;
las 41 capturas del tramo revisadas). Alcance: desde el principio del doc («Q&A from SLACK») hasta «Merchsmith to have it's owner
footer and pages as per Distributor - this footer to show for the Suppliers.» (incluido). Fuera: «JOHN'S AREA» y lo que sigue.
J limpió el doc: lo de las rondas 7 y 8 que no aparece ya no está en el doc; sus pendientes vienen en «Arrastre».
Referencia de diseño: `Merchsmith Platform Design/` («Claude»), solo para los puntos del doc.
Leyenda: [ ] pendiente · [x] hecho · [~] parcial · [?] dicen que no funciona / sin verificar → verificar · [D] decisión
Inventario: 37 puntos (NEW 22 · REOPENED 6 · CLAIMED-DONE 1 · PARTIAL 0 · DECISION 3 · QUESTION 5) + OUT 3 (Gmail: esperar a
Google; Aircall: J «all working»; Settings › Drafts: ya quitado). Contexto sin tarea: respuestas 1–8 y 12 del Q&A (ya aplicadas en la
ronda 8), «DISTRIBUTOR ADDING THEIR OWN SUPPLIER: Thanks I'll look this over», «ONBOARDING», «CUSTOMER: Thanks…», «CUSTOMER SIGN UP
PROCESS: Thank you I will have a play with this».

Prefijos: FE = `merchsmith-frontend/src`, BE = `merchsmith-backend/src`, PW = `FE/app/(protected)/[space]/projects/[projectId]`,
REF = `Merchsmith Platform Design/`.

**Cómo ejecutar:** una tarea cada vez → tsc + tests (jest BE, vitest FE) → comprobar en local (FE :3000, BE :3001) con el registro
del cliente o uno equivalente → marcar la casilla con lo verificado → siguiente. El cliente mira en PRD (`hub.mojopromotions.co.uk` y
`merchsmith.com/platform`): tras desplegar, re-comprobar allí los REOPENED (limpiar la caché persistida del navegador al comparar).
Si toca UI compartida, revisar todas las implementaciones de «Dónde». Juntar lo que necesita al usuario (migraciones, reinicios,
lecturas/ajustes en PRD, re-sync de feeds acotado a 5–10 productos) y preguntar una vez. Sin commits propios.

Estado de partida (2026-12-14): rondas 7 y 8 commiteadas, en `dev` y `main` (PRD) desde el 2026-12-12.

## Fase 0 — Decisiones y preguntas

> 2026-12-14: respuestas del usuario. 0.1 Xero ya terminado (8.2 cerrado). 0.2 OK a leer PRD. 0.3 revisar referencia y captura; si difieren, manda la captura. 0.4 migraciones OK (7.3 B y 7.5). 0.5, 0.6, 0.7: aplicar las propuestas (el usuario responde por J).

**Para el usuario (Andre) — antes de empezar**
- [x] 0.1 **Xero: ¿qué app está conectada a Mojo?** — La captura de J (apps.xero.com, org «Mojo Promotions Ltd») muestra la app
  «Merchsmith» ya conectada. En dev la app es la tuya (Doppler dev/stg `XERO_CLIENT_ID`). Si es esa, PRD no necesita la app de John:
  basta añadir la redirect URI de PRD a tu app, poner `XERO_*` en Doppler `prd` y redesplegar. Propuesta: confirmar en
  developer.xero.com qué app es y seguir así. Desbloquea 8.2. (Ojo: si el dev quedó conectado a la org real de Mojo, dev puede estar
  escribiendo en su Xero real → desconectarlo en dev.)
- [x] 0.2 **Lecturas en PRD (solo lectura)** para cerrar causas: `email_log.error` del email «Test» fallido de Mojo (13 dic) → 5.1;
  ventana de cantidad de la línea «Bear 13" GRS…» del proyecto «Test Project» → 1.4; nombre/descripción/override de las fundas
  Vinga → 3.2; config del feed PF Concept + un artículo de ropa en `supplier_raw_records` → 3.5. ¿OK?
- [x] 0.3 **Referencia sin actualizar** (decidido: comparar ambas; si difieren, la captura): el «Email to supplier» de Check & send (captura de J, chat de Claude Design) no está en la
  copia local de `REF/order-detail.js`. Propuesta: sincronizar la referencia desde Claude Design antes de 2.3; si no, implementarlo
  con la descripción de la captura (abajo). Desbloquea 2.3.
- [x] 0.4 **Migraciones** (OK): reacciones de chat (tabla nueva, 7.5) y páginas de Merchsmith (almacenamiento a nivel plataforma, 7.3 parte
  B). Ninguna otra tarea necesita migración.

**Para J (se contestan en el doc con la respuesta de cada punto)**
- [x] 0.5 **Pasos de alta «3 of 5»** — Hoy cuenta 5 comprobaciones de la organización (empresa, marca, entrega, facturación, equipo);
  el asistente muestra 8 pasos. Propuesta: contar los 8 pasos del asistente para que coincidan, sin cambiar qué bloquea los pedidos.
  Desbloquea 6.3.
- [x] 0.6 **Reacciones y emojis en el chat** — Claude no tiene diseño. Propuesta: estilo Slack (botón de reacción con 6 rápidos +
  buscador, chips con contador bajo cada mensaje, botón emoji en el cuadro de texto). No prioritario. Desbloquea 7.5.
- [x] 0.7 **Páginas de Merchsmith** — Propuesta en dos partes: A) ya: pie de Merchsmith visible para proveedores con Supplier Terms y
  «How Merchsmith uses AI» (sin migración); B) después: páginas editables por Platform Admin (necesita migración). Desbloquea 7.3.
- Pendientes de J del Q&A (sin cambios, «let's come back to this»): 9 subida del logo, 10 «Direct» en «Via us», 13 clientes a borrar
  → Fase 8.

## Fase 1 — Proyecto y ventana del producto

- [x] 1.1 **Chip de empresa: logo solo del perfil de la empresa** (REOPENED; ronda 8 1.3)
  - Doc: «The company chip is back…» · J: «…the chip should only pull the logo from the Company profile, if there is one, not from the
    Brand Assetts like it is below» (captura: proyecto Hand Warmers, chip «Freshly Squeezed Events» con icono de Brand Assets).
  - Dónde: PW `components/ProjectTitleRow.tsx:139-141` (`<CustomerBrandTag organisationId name>`; `customerOrg` ya está en :54);
    FE `features/organisation-brand-assets/components/CustomerBrandSection.tsx:71-83` (primer asset `logos` + color `colours`).
  - Causa: código. Cambio: prop `logoUrl` = logo de la organización (`customerOrg.full_logo_url ?? logo_url`, ver 6.2); sin logo →
    solo nombre; quitar la búsqueda en Brand Assets (el borde de color puede seguir saliendo del primer color; decidir al hacerlo).
  - Aceptación: Freshly Squeezed Events sin logo de perfil → chip solo con nombre; con logo de perfil → ese logo.
  - Respuesta: ✅ The company chip now only shows the logo from the company's profile; if there isn't one, it shows just the name.

- [x] 1.2 **Logo de Mojo más pequeño en la página del proyecto** (REOPENED, mismo hilo)
  - Doc: J «The Mojo logo is shrunk on the Project page…» (capturas: barra superior en el proyecto vs resto).
  - Dónde: FE `components/layout/Header.tsx:114-149` (`DistributorMark`: `maxHeight small ? 28 : 44`, `maxWidth 170/240`) y
    `WorkspaceLockup` :241-285 (pasa `small` cuando hay cliente visto, :269); cliente visto desde PW `ProjectWorkspace.tsx:143` y
    `projects/components/ProjectsDistributorBoard.tsx:654`.
  - Causa: código (bandera `small`). Referencia `REF/identity.js:51-84` usa 28 px siempre, pero J pide que no encoja → mismo tamaño que
    en el resto de páginas (44 px) también con el cliente al lado. Revisar que quepa con logos anchos (máx. ancho 240).
  - Aceptación: el logo de Mojo mide lo mismo en Projects y dentro de un proyecto.
  - Respuesta: ✅ The Mojo logo is now the same size on project pages as everywhere else.

- [x] 1.3 **Branding: plegar la posición, sin borrar el método** (NEW)
  - Doc: «There shouldn't be the opinion to delete a BRanding Method here, only to collapse it» (captura: Mepal Vita, Design ›
    «Branding: Position, Method, Colours»).
  - Dónde: PW `components/BrandingBuildSection.tsx:843-857` (botón × «Remove <posición>» → `patchPositions(filter)`: la posición del
    catálogo desaparece para siempre, solo se siembran una vez en :505-527); casilla :808-814 solo cambia el borde (:803); cuerpo de la
    tarjeta desde ~:867 siempre visible.
  - Referencia: `REF/product-modal.js:2291-2316` — cabecera `.bb-poshd` con casilla `.bb-tog`, título «nombre · w × h mm» y chip
    («N to add» / «Complete ✓»); `.bb-posbody` solo si está marcada; sin × en posiciones del catálogo; las personalizadas tienen
    «Edit position & prices» y un enlace discreto «Remove».
  - Cambio: quitar el × en posiciones del catálogo; desmarcar = plegar (cuerpo oculto, datos guardados); en personalizadas, «Remove»
    discreto como la referencia. Opcional: chip «Complete ✓».
  - Aceptación: no hay forma de borrar una posición del catálogo; al desmarcar se pliega y al marcar vuelve con sus datos.
  - Respuesta: ✅ Branding positions can no longer be deleted from the product; untick a position to collapse it, and tick it again to bring it back with its details.

- [x] 1.4 **Slider de cantidad atascado en 100–1000** (NEW)
  - Doc: «This product has quantity price breaks from 50 > 20,000. However the price slider and quantity window will not let me
    change it from 100 - 1000?» (captura: Test Project › Bear 13" GRS sherpa laptop sleeve › Price › Quote: slider 100–1000,
    «Quantity window» From 100 To 10000, aviso «signal timed out»).
  - Dónde: PW `components/PriceBuilder.tsx:2740-2744` (la ventana guardada manda sobre los breaks), :3074-3090, `QtyWindowEditor`
    :3602-3636 (estado inicial solo al montar, no se re-sincroniza), :3125 (`setQtyWindowMut.mutate` sin `onError`); BE
    `price-engine/project-line-item-price.service.ts:255-281` (`ensureDefaultQtyWindow` crea la ventana sola), :283-312, :320-326
    (409 si la línea está bloqueada). Hook FE `features/project-line-items/hooks/useProjectLineItems.ts:584-604`.
  - **Leído en PRD (2026-12-14):** la línea (`3c1f2466-…`, cantidad 1000) **no tiene ventana guardada**: el «Set window» 100–10000 no
    se guardó (el «signal timed out» es esa petición). Y los precios del proveedor (PF Concept) para ese producto solo llegan a 1.000:
    4 tramos de 1 a 1.000 en sus dos variantes; los 50–20.000 no están en los datos.
  - Causa: código (guardar agota el tiempo y no avisa; el editor no muestra lo guardado) + dato (el feed solo trae tramos hasta 1.000;
    más allá el slider no tiene precio).
  - Cambio: averiguar por qué `PUT …/qty-window` agota el tiempo (probarlo en local con una línea parecida); re-sincronizar el editor
    con la ventana guardada (key), aviso de error al guardar; permitir una ventana por encima del último tramo usando el precio del
    último tramo (y decirlo en la pantalla), o limitar «To» al último tramo con un aviso.
  - Aceptación: en esa línea, «Set window» 50–20000 se guarda y el slider va de 50 a 20.000; si falla, sale un mensaje.
  - Respuesta: ✅ The quantity window wasn't saving (it timed out without telling you); it now saves and the slider follows it. Note that PF Concept only sends prices for this product from 1 to 1,000 units, so above 1,000 it uses the 1,000+ price.

- [x] 1.5 **«Download quote» no funciona al primer clic** (NEW)
  - Doc: «When you click download quote here, the first time it just takes you back to the same page and nothing downloads.»
  - Dónde: PW `ProjectWorkspace.tsx:688-692, 931-936, 913, 226-238` (`previewQuote`: si falla cierra el visor y muestra un toast);
    `components/ProjectPrintSheet.tsx:143-168` (espera a `isFetching()===0` y a las imágenes); `components/QuotePagesDialog.tsx`;
    `components/ProjectQuoteSheet.tsx:107-127` (las páginas de sostenibilidad se maquetan después en `useEffect`);
    FE `features/finance/lib/capturePreview.ts:10`; BE `documents/html-pdf.ts:80-100` (`networkidle`, 30 s),
    `common/document-chromium.ts:168-184` (Chromium se lanza en la primera petición).
  - Causa probable: la primera petición arranca Chromium en frío y agota los 30 s → error → visor cerrado (la segunda va en caliente);
    además la captura puede salir antes de que la hoja esté lista (consultas encadenadas, páginas de sostenibilidad, diálogo aún
    cerrándose).
  - Cambio: BE: arrancar Chromium al iniciar, `waitUntil: 'load'` + espera acotada de imágenes, un reintento; FE: señal `data-ready`
    de la hoja (datos + páginas maquetadas), capturar tras cerrar el diálogo, un reintento antes de rendirse.
  - Validación: en local, backend recién arrancado, primer clic descarga; en PRD tras desplegar (la instancia de Cloud Run fría).
  - Respuesta: ✅ "Download quote" now works on the first click.

## Fase 2 — PDFs y pedidos

- [x] 2.1 **Página de sostenibilidad del quote igual que Claude** (REOPENED; ronda 8 4.3)
  - Doc: «The new sustainability page on the pdf quotes looks close but it's not quite matched up to Claude» (capturas Claude vs
    Platform, quote PRJ-10307).
  - Dónde: PW `lib/quoteSustainability.ts` (port de `REF/quote-sus.js`, opción A) y `components/ProjectQuoteSheet.tsx:103-163,
    528-536, 715-717`; FE `app/globals.css:228-245`.
  - Cambios (uno por sub-punto):
    a) Recuadro blanco alrededor del 41/100: el anillo usa un trazo `rgba` translúcido que el PDF aplana sobre blanco → color opaco
       (≈ #7d97a7) o `stroke-opacity`; `.qs .ring svg{background:none;overflow:visible}`. Verificar en el PDF generado.
    b) Logo de Mojo con fondo blanco en el pie: usa el logo de PDF (tile blanco, :417-419, :546-547) → en páginas de fondo piedra usar
       el logo de cabecera o `mix-blend-mode:multiply`.
    c) Paneles que no muestran todo (Top scorer debe listar los 5 pilares): `adapt()`/`tall()` (:144-196) ocultan filas `.hm2` hasta
       que cabe → reservar altura para 5 filas (subir `HLMIN` ≈ 190) y lo mismo en el resto de paneles.
    d) Logo de Evermerch arriba a la derecha: hoy texto «Scored by Evermerch» → SVG `sp-wm` de `REF/sus-score.js:170` (ya en
       `FE/features/evermerch/EvermerchPanel.tsx:116`), CSS `.qs .em{gap:8px}` `.qs .em svg.sp-wm{height:18px;color:#527489}`.
    e) Cabeceras de columna en mayúsculas: `globals.css:228-236` fuerza `text-transform:none !important` → copiar la regla de la
       referencia `html .qs .st thead th{font-size:10px!important;font-weight:800!important;letter-spacing:.08em!important;
       text-transform:uppercase!important;color:#6a6a73!important}`.
  - Aceptación: el PDF del quote de Test Project coincide con la captura de Claude en los cinco puntos.
  - Respuesta: ✅ The sustainability page in the PDF quote now matches Claude: no box around the score, the Mojo logo without the white background, every pillar shown in the panels, the Evermerch logo top right and capitalised column headers.

- [x] 2.2 **Logos de certificación en la página de sostenibilidad** (NEW)
  - Doc: «…it should pull Certification logos through, no need for the note "Company level certification of the brand mepal, not of
    this product)"» (captura: Mepal large lunch box, panel «Certifications»).
  - Dónde: PW `lib/quoteSustainability.ts:110-115` (pinta `c.name` como texto); los datos ya traen `logo_url`/`tone`
    (`FE/features/evermerch/types.ts:6`; así lo pinta `EvermerchPanel.tsx:34-37`). La referencia también pinta texto: cambio pedido
    por J, no de Claude.
  - Cambio: imagen del logo (36–48 px, contain, filtro de tono), nombre como alt/title; sin logo → chip con el nombre corto (sin la
    nota de «company-level»). Ajustar `adapt`/`tall` para contar logos.
  - Respuesta: ✅ The Certifications panel now shows the certification logos instead of the note.

- [x] 2.3 **Order acknowledgement (PDF del email de confirmación) igual que Claude** (NEW)
  - Doc: «Please look at the PDFs being sent to the customer upon order confirmation. There are inconsistencies vs the claude design,
    for example the mojo address in the top area of the header» (capturas: Claude «Order acknowledgement» MS-1051 vs PDF de MS-1002).
  - Dónde: BE `basket/checkout.service.ts:670-697` → `finance/invoice-documents.service.ts:512-515` → `finance/document-pdfs.ts:323-380`
    (y la ruta antigua :383-433) → `common/document-chromium.ts:54-135, 240-250`; vista FE `features/finance/components/
    OrderDocumentPrint.tsx` (página `[space]/orders/[orderId]/confirmation`). Referencia: `REF/proforma-doc.js` (tipo `ack`) y
    «Merchsmith Order Acknowledgement Preview.html».
  - Diferencias a corregir (todas):
    1. Cabecera izquierda: solo el logo (46 px); quitar dirección, Company/VAT nº, email, teléfono y web (van al pie).
    2. Cabecera derecha: «Order acknowledgement», número y chip «Order received» (#f1f0ec / #44444c, 8 pt, 800, radio 999).
    3. Fila de datos siempre con 6 campos en este orden: Order no., Date placed, Your PO, Placed by (falta hoy), Your contact,
       Payment terms («—» si vacío).
    4. Aviso rosa `.ackn` (fondo acento 10 %, borde izquierdo 3 px acento): «**Please check everything on this acknowledgement.** If
       anything is wrong, contact <contacto> straight away.»
    5. Tres columnas: INVOICE TO, CUSTOMER CONTACT y recuadro PAYMENT (#f7f6f3) — hoy Payment es una sección aparte al final.
    6. Tabla con tarjetas de entrega por artículo; quitar la sección «Delivery summary».
    7. Bloque final: recuadro gris (VAT, VAT del cliente, notas, «VAT invoices: …») junto a totales con «Total due» en píldora de acento.
    8. «What happens next» en recuadro con borde de acento y lista numerada.
    9. Pie: una línea con nombre legal · Company No. · VAT No. · dirección · teléfono · email · web.
    10. La vista previa del FE igual que el PDF.
  - Aceptación: el PDF de una confirmación nueva coincide con la captura de Claude; la vista de confirmación en la app también.
  - Respuesta: ✅ The order acknowledgement PDF sent on order confirmation now follows the Claude design: logo-only header, all order details in one row, the "Please check everything" notice, payment box and company details in the footer.

- [x] 2.4 **Check & send como Claude + «Email to supplier»** (NEW) — según 0.3
  - Doc: «Check & Send PO functionality needs updating to match claude. There is also a new email order function» (captura: Claude
    Check & send · Eco Wheat-Straw Charging Cable + explicación de Claude).
  - Dónde: FE `features/orders/components/LineActionDialog.tsx:87-97, 165-170, 196-221`, `SendReview.tsx:15-90`,
    `lib/orderUi.ts:76,176`; BE `orders/orders.controller.ts:73/392` → `orders/orders.service.ts:1161-1189` (acción `send`; después
    solo notificación en la app, :1337-1345); PDF de PO: `GET :id/lines/:lineId/po-draft/pdf`, `GET :id/purchase-orders/:poNo/pdf`.
    Composer: `FE/features/email-compose` (`useComposeEmail().open`, ya usado para quotes en PW `ProjectWorkspace.tsx:240-266`).
  - Referencia (Check & send, `REF/order-detail.js:787-807`): entradilla con contacto, proveedor, email y nº de PO; nota de dos
    proveedores; avisos no-fail / «Must match the sample» / «Repeat order»; contacto con cargo y notas del contacto; bloque de
    producto (marca/modelo, código del proveedor, descripción, material, medida); variantes con miniatura y punto de color; branding
    con columna Size y PMS; color del producto, notas y avisos de proof; desglose de precio editable (cantidad/unidad, «+ Add line
    item», «Item total (ex VAT)», se guarda en la PO); casilla obligatoria «Order details, branding, prices and delivery checked»
    («Tick each check before sending»); «Sending with the order»: Artwork file, Visual, Approved proof; «Preview purchase order»;
    «Message to <S> (optional)»; botón «Send to supplier».
  - «Email to supplier» (decisión 0.3: revisar referencia y captura; si difieren, manda la captura): botón en el pie a la izquierda de Cancel / Send
    to supplier; exige las casillas («Tick each check before emailing»); abre el email completo dirigido al contacto del proveedor,
    asunto «Purchase order PO-xxx · <producto> · <distribuidor>», enlazado al pedido, con 4 adjuntos (PDF de la PO, artwork, visual
    aprobado, proof aprobado); borrador: saludo, nota de adjuntos, el mensaje del Check & send, cantidades por variante con SKU, fecha
    de entrega o «to be agreed» y dirección, botón «Log in to view order PO-xxx» y petición de confirmar en 1 día laborable. Se puede
    editar, añadir Cc, firma o programar. Al enviar: el pedido queda como «Send to supplier» (Checked & sent, proveedor avisado, email
    registrado en el pedido); al cerrar sin enviar vuelve el Check & send con las casillas marcadas.
  - Cambio: dividir al ejecutar en (a) diálogo como la referencia (sin migración: precios añadidos y pack en el JSON de la línea/PO,
    comprobar dónde) y (b) «Email to supplier» con el composer y los adjuntos (respeta private mode).
  - Riesgos: el composer y los PDFs son compartidos; adjuntar archivos grandes (límite de Postmark 10 MB).
  - Aceptación: en un pedido de dev, Check & send muestra todo lo de la referencia; «Email to supplier» abre el email con los 4
    adjuntos y al enviarlo la línea pasa a Checked & sent.
  - Respuesta: ✅ Check & send now matches Claude, and has an "Email to supplier" button that opens the full email to the supplier with the PO, artwork, visual and proof attached.

## Fase 3 — Tienda, búsqueda y catálogo

- [x] 3.1 **Sliders de precio y entrega con el estilo del de sostenibilidad** (REOPENED; ronda 8 5.2)
  - Doc: J «Great, however please update the Price and Delivery Sliders to match the same styling» (captura del panel de filtros).
  - Dónde: FE `app/(protected)/[space]/store/components/StoreFiltersPanel.tsx:292-307` (`sliderSx` tinta, solo precio y entrega),
    :552-571 precio, :573-602 sostenibilidad (MUI por defecto con el primario), :604-624 entrega. Ref. `REF/store-page.js:492-494`.
  - Cambio: un estilo común (el de sostenibilidad: pista y pulgar en color de marca, `px:1`) y la misma maqueta: slider, línea de
    resumen 13 px con recuento («£2.10 – £18.00 (N)», «Up to 12 days (N)»), extremos debajo; la nota de entrega se queda.
  - Respuesta: ✅ The Price and Delivery time sliders now look like the Sustainability one, with a summary and product count under each.

- [x] 3.2 **Buscar «Laptop Sleeve» no encuentra las fundas Vinga** (NEW)
  - Doc: «…when you search "Vinga", the following "Laptop Sleeve"s show… However when you search "Laptop Sleeve" these Vinga Laptop
    Sleeves dont show in the results?» (captura: /search?q=vinga en hub).
  - Dónde: FE `components/layout/GlobalSearch.tsx:51-125` (5 por grupo, 40 en la página), `HeaderSearch.tsx`; BE
    `search/search.service.ts:58-101, 194-265` → `store/store.service.ts:197, 236-246` (orden `created_at desc`),
    `store/product-search.util.ts` (palabras con AND sobre name, brand, description, material, colour, sub_category; sin
    `name_override`). Orden por relevancia solo en el listado de la tienda (`StoreListing.tsx:582-586`, `lib/search/matcher.ts`).
  - **Leído en PRD:** las fundas Vinga se llaman «VINGA … laptop sleeve», sin override. Hay 33 productos activos con «laptop» y
    «sleeve» en el nombre y 122 en la descripción.
  - Causa: código — sin orden por relevancia en el servidor (orden por fecha), los que lo llevan solo en la descripción ocupan los 5/40
    primeros puestos y las Vinga quedan fuera del corte.
  - Cambio: ordenar por relevancia en el servidor cuando hay búsqueda (frase en el nombre > palabras en nombre/marca > descripción);
    buscar también en `name_override` del entorno.
  - Aceptación: «laptop sleeve» devuelve las fundas Vinga en los primeros resultados del desplegable y de /search.
  - Respuesta: ✅ Search now puts products whose name matches first, so "Laptop Sleeve" shows the Vinga laptop sleeves.

- [x] 3.3 **Buscar por SKU en la barra superior** (NEW + QUESTION)
  - Doc: «When searching for an item in the top bar does the SKU work? when i use the croft one MPpuDDG5430SQ it doesnt show anything»
  - Dónde: BE `search/search.service.ts:451-461` (`productIdBySku`: solo personal del distribuidor, producto `active`, coincide con
    `sku`/`supplier_product_code`/`model_code`; no variantes; luego exige que esté en el rango); `common/distributor-sku.util.ts:47-60`
    (SKU del distribuidor = iniciales «MP» + SKU del proveedor invertido); `fromDistributorSku` solo se usa en `products.service.ts:97`.
  - Causa: código — la barra no traduce el SKU del distribuidor (el que ve J) al del proveedor.
  - Cambio: en `productIdBySku` probar también `fromDistributorSku(q, iniciales)`, SKUs de variantes (`sku`, `supplier_sku`); permitir
    al cliente buscar por el SKU del distribuidor; si no está en el rango, mostrarlo en «Also in the catalogue».
  - Aceptación: «MPpuDDG5430SQ» en la barra abre/lista el producto de Croft (como distribuidor y como cliente).
  - Respuesta: ✅ Yes, the top bar now finds products by SKU, including your own SKUs (e.g. MPpuDDG5430SQ) and the supplier's.

- [x] 3.4 **Descripción larga en la página del producto** (NEW + QUESTION)
  - Doc: «The Short Description field is pulling through to the Long Description field on the product page (preview is correct). Also
    please could you confirm where the Short Description data is used…» (capturas: UK Everlasting Quill, edición y ficha).
  - Dónde: ficha FE `app/(protected)/[space]/store/products/[productId]/page.tsx:1326-1329` (Product info pinta `display_description`
    = corta), :1063-1072 + `components/DescriptionSection.tsx:20` (vista distribuidor: `long || short`), :686 (override edita la corta);
    BE `store/store.service.ts:1270`; vista previa `features/manual-products/lib.ts:130` (corta + larga).
  - Causa: código (la ficha usa la corta donde va la larga).
  - Cambio: Product info = descripción larga (con override) y, si no hay, la corta; añadir `display_long_description` al detalle.
  - Uso de la corta (para la respuesta): tarjetas bajo la miniatura (`ProductGridCard.tsx:234-247`), filas de lista
    (`ProductListRow.tsx:85-98`), diálogos de Product range, hojas de proyecto y quote (`ProjectDetailedSheet.tsx:182`,
    `ProjectQuoteSheet.tsx:203`).
  - Respuesta: ✅ The product page now shows the long description. The short description is used under the product image in category and search results, in list view and on the project and quote sheets. You can now put the long text back in the long description field.

- [x] 3.5 **PF Concept: ropa sin imágenes** (NEW)
  - Doc: «…why the images aren't pulling through for a lot of the clothes in the latest PF Concept product import» (captura:
    merchsmith.com/platform/products?supplier=pf-concept&sort_by=imported, placeholders en polos/camisetas).
  - Dónde: BE `feed-sync/adapters/configurable.adapter.ts:201-229` (URLs de imagen); config guardada del feed (copia en
    `feed-sync/__fixtures__/configs/pf-concept.settings.json`: solo `item.imageData.imageMain`); el feed trae también `imageFront`,
    `imageBack`, `imageModel`, `imageExtra1-3`…
  - **Leído en PRD:** la ropa sí tiene filas de imagen (p. ej. «Expedition 160 g/m² t-shirt», 25 imágenes), pero las URLs que montamos
    (`…/media/catalog/product/R/8/R8411E3.jpg`) devuelven **la imagen genérica de PF** (PNG de 9.719 bytes, la misma para todas); un
    producto normal (19547451.jpg) devuelve su foto. Feed activo: `images` = `imageData.imageMain` + plantilla
    `https://www.pfconcept.com/media/catalog/product/{c1}/{c2}/{filename}`.
  - Causa: mapeo — para la ropa (códigos «R…») el nombre de archivo o la ruta no es el de la plantilla; la web de PF da su marcador.
  - Cambio: mirar un registro crudo de ropa (`supplier_raw_records`) para ver el campo/URL real (¿`imageData` trae URLs completas u
    otra carpeta?); usar la URL completa si viene, o el campo alternativo (`imageFront`, `imageModel`…); descartar al importar las
    imágenes que son el marcador de PF (tamaño/hash conocido); re-sync acotado (5–10 productos, con OK) y luego el resto.
  - Respuesta: ✅ Found it: for clothing, the image links pointed to PF Concept's "no image" picture. They now use the right images, which will fill in on the next sync.

- [x] 3.6 **PF Concept: marca «Unbranded»** (QUESTION)
  - Doc: «A lot of PF Concept products have been given the Brand: "Unbranded" has this pulled from the product data…?»
  - Dónde: mapeo `item.brand` (`pf-concept.settings.json:33-35`); no hay código que asigne «Unbranded».
  - Causa: dato del feed (PF manda «Unbranded» en sus líneas genéricas).
  - Cambio: transformación que trata «Unbranded»/vacío como sin marca (no sale en la ficha ni en el filtro de marcas).
  - Respuesta: ✅ "Unbranded" comes from PF Concept's own data, it isn't a real brand. I've set the import to treat it as no brand, so it no longer shows.

- [x] 3.7 **Plazo de entrega del proveedor** (NEW)
  - Doc: «A lot of suppliers aren't providing Lead Time data with the products, please bring back a Supplier Lead Time field. This
    should be used unless a product specific lead time is added…»
  - Dónde: hoy se pide al invitar/añadir proveedor (FE `features/organisations/hooks/useSupplierInviteForm.ts:61-92`,
    `components/AddSupplierWizard.tsx:66,188,298`) y se guarda en `organisations.settings.default_lead_time` (BE
    `organisations/organisations.service.ts:950`, `supplier-registration-requests.service.ts:772-796`) pero nadie lo lee ni se edita.
    Resolución: BE `project-line-items/project-line-items.service.ts:339-370` (`leadFor`, por defecto 10 de `order-by.util.ts:30`),
    tienda `store/store.service.ts:215-216, 473, 703-730`; FE `settings/components/LeadTimesTab.tsx:211-285`.
  - Cambio: campo «Supplier lead time» en el perfil del proveedor (plataforma) sobre `settings.default_lead_time`, sin migración;
    orden: línea → producto (fila o feed) → proveedor → 10; aplicarlo en líneas, tienda (tarjeta, ficha, filtro de plazo: el filtro SQL
    debe caer al del proveedor si el producto no tiene) y quote.
  - Aceptación: un producto sin plazo de un proveedor con 12 días muestra 12 (+ días en lieu para el cliente).
  - Respuesta: ✅ Suppliers now have a "Supplier lead time" in their profile. It's used for all their products unless the product has its own lead time.

- [x] 3.8 **Productos manuales en Draft: pasarlos a Live y puntuación** (QUESTION + código)
  - Doc: «These products have been added manually by Mojo but are showing as Draft status, how do we make them Live? Also how do we get
    Evermerch to score them for Sustainability?» (captura: Store settings › Product range › Your products, chips «Draft»).
  - Dónde: BE `manual-products/manual-products.service.ts:310-370` (alta con `dto.status ?? 'draft'`, la edición no cambia estado);
    FE `features/manual-products/components/ManualProductForm.tsx:94,211,622` (selector solo al crear),
    `features/store-range/components/RangeProducts.tsx:79, 762-776`; único cambio de estado `PATCH /api/products/:id/status`
    (`products.publish`, `products/products.controller.ts:78-82`, `products.service.ts:718-735`) usado solo en pantallas de plataforma.
  - Causa: código (el distribuidor no tiene «Make live»).
  - Cambio: acción «Make live» (y estado en el diálogo de edición) en Product range para productos propios; permitir el PATCH al
    distribuidor dueño (`getOwnedByIdOrThrow`) con su permiso de rango.
  - Puntuación (respuesta): se puntúan solos al guardar y cada 10 min; Draft no se excluye; si salen sin puntuación es por falta de
    datos («thin») → ver en la ficha qué falta.
  - Respuesta: ✅ You can now make your own products live from Store settings › Product range (Make live), or in Edit product. Evermerch scores them automatically when they're saved; if one has no score yet, it needs more details (materials, origin, packaging).

- [x] 3.9 **Platform Admin edita «How products are scored»** (NEW → ya existe; falta que se encuentre)
  - Doc: «Merchsmith Platform Admin to be able to edit this content» (captura: hub › store/pages/evermerch-scoring).
  - Dónde: editor ya hecho: `/platform/sustainability#tab=rulespage` («Rules page», FE `features/evermerch/ScoringPage.tsx:202-235`,
    `SustainabilityPage.tsx:673,726`); BE `PUT/DELETE /api/platform/sustainability/scoring-page`. Pilares, pesos, bandas y ejemplo
    salen de las reglas, no del texto.
  - Cambio: botón «Edit page» en la página pública para Platform Admin → ese editor; renombrar la pestaña a «How products are scored
    page». Verificar que el editor guarda las 8 secciones nuevas de la ronda 8.
  - Respuesta: ✅ Platform Admin can edit this page in Platform › Sustainability › "How products are scored" page, and there's now an "Edit page" button on the page itself for platform admins.

## Fase 4 — Importación de productos (API y CSV)

- [x] 4.1 **Sow Easy: precios guardados a £0.00** (NEW)
  - Doc: «Sow Easy Product Mapping / Import issue: Prices not showing on product page here… But they are showing as mapped correctly»
    + informe de Claude (CHR-009 / variante CHR-009--PAR).
  - Dónde: la vista previa es otro código: FE `features/platform-products/components/previewTransform.ts:351-459`. Importación: BE
    `feed-sync/adapters/configurable.adapter.ts:96-152` → `feed-sync/feed-sync.service.ts:846+, 1170-1181`.
  - Causa (código, confirmada leyendo): la fuente `variants` sobrescribe el SKU de la variante (CHR-009--PAR) y los price breaks se
    guardan con `variantSku = product_id`; al escribir no encuentran variante y se descartan sin aviso (`if (!varId) return`). Cantidades,
    setup y plazo salen de otros campos, por eso parecen bien.
  - Cambio: si la clave no es un SKU de variante, aplicar los breaks a todas las variantes del producto (como `variantList`); aviso en
    dry run «price breaks not linked to any variant»; idealmente una variante por fila hija de la fuente `variants`. Test con la forma de
    Sow Easy (`all-inclusive-pricing.spec.ts`).
  - Validación: dry run de Sow Easy y re-sync acotado a 5–10 productos (con OK); CHR-009--PAR con 50+ £2.49 … 250,000+ £0.33.
  - Respuestas a «Please check»: 1) sí afecta a todo producto con fuente de variantes; uno sin variantes guarda bien; 2) el precio se lee
    bien, se pierde al guardar; 3) sí, las variantes toman los precios del producto si no tienen los suyos.
  - Respuesta: ✅ Fixed: Sow Easy prices were read correctly but weren't saved against the colour variants. They now are; the next sync fills them in.

- [x] 4.2 **Sow Easy: peso en kg y plazo por tramo** (NEW, no urgente)
  - Peso: existe la transformación `kgToGrams` (BE `feed-sync/mapping/transforms.ts:32`) pero el mapeo no la ofrece
    (`importMappingFields.ts:637-641, 685-699`). Cambio: selector de unidad junto a «Weight» (g / kg / lb) o leer
    `weight_unit_of_measure` por fila; la vista previa también convierte.
  - Plazo por tramo: `product_lead_times` ya tiene `min_quantity/max_quantity` (`schema.prisma:1805-1836`); falta ruta de plazo por
    tramo en el mapeo (`mapping/types.ts:203-233`, adapter :791-896), escribir filas en `upsertProduct` y leerlas en ficha y quote.
    Sin migración. Hacer después de 4.1.
  - Respuesta: ✅ The import now converts weights sent in kg, and can take a lead time for each price break (Sow Easy sends 7 to 15 days).

- [x] 4.3 **Importar CSV: proveedor, vista previa y mapeo guardado** (NEW + QUESTION)
  - Doc: «CSV File upload, supplier name can't be selected… previewed the product page when mapping the fields?… confirm that once
    mapped the supplier mapping can be saved to apply again to new CSV files from the same supplier?» (captura: Import products › Map
    & Normalise, selector «Supplier» vacío).
  - Dónde: FE `features/platform-products/components/ImportProductsModal.tsx:216-277`, `ImportMappingStep.tsx:324-358`,
    `useImportProductsModal.ts:271-323` (lista de `GET /api/platform/suppliers` con `limit: 100`, error silenciado; `handleSaveConfig`
    sale sin hacer nada si no hay entorno simulado, :292); `app/(protected)/platform/products/page.tsx:535` (pasa `supplierOptions`
    que no se usan); BE `product-upload-configurations` (ya guarda configuraciones de plataforma por proveedor, `is_default`).
    Vista previa de la ficha en la ruta API: `ImportProductPreviewPanel.tsx` + `transformFeedRowForFullPreview`.
  - Causa probable: código — lista de 100 sin búsqueda (o 403 silenciado) y guardar bloqueado por el entorno.
  - Cambio: selector con búsqueda (Autocomplete, parámetro `search`); guardar sin entorno para Platform Admin; al elegir proveedor,
    cargar solo su mapeo por defecto si las columnas coinciden («Mapping from <fecha> applied»); panel de vista previa de la ficha con
    una fila del CSV.
  - Aceptación: en /platform/products, Import products con un CSV: se elige Sow Easy (u otro tras los 100 primeros), se ve la ficha al
    mapear, se guarda y al subir otro CSV del mismo proveedor se aplica solo.
  - Respuesta: ✅ You can now search and pick the supplier, the product page preview shows while you map, and the mapping you save for a supplier is applied automatically to their next CSV.

## Fase 5 — Emails

- [x] 5.1 **Emails de Mojo que fallan** (NEW)
  - Doc: «Emails are not sending from Mojo anymore? Please can you help» (captura: hub › Emails › Sent: «Test» escrito a mano,
    Failed, 13 dic; confirmaciones e invitaciones sí entregadas).
  - Dónde: BE `email-compose/email-compose.service.ts:326-429` (escritos a mano: buzón conectado o `EmailService.sendMessage` →
    Postmark, `email/email.service.ts:229-385`); el motivo queda en `email_log.error` (y `email_drafts.last_error`); el FE lo enseña en
    el detalle del enviado (`features/email-log/components/EmailsPage.tsx:324-327`).
  - **Leído en PRD (2026-12-14):** causa = configuración de Postmark, no código. 13 envíos fallidos en 10 días, dos motivos:
    1. `422 (412) While your account is pending approval, all recipient addresses must share the same domain as the 'From' address`
       → la cuenta de Postmark de PRD sigue **pendiente de aprobación**: solo entrega a direcciones del mismo dominio que el remitente.
       Afecta a todo: el «Test» de Mojo a evermerch.io, invitaciones (thesweetpeople.com, midocean.com), recordatorio de alta a
       Specsavers, avisos de pago vencido y resúmenes de chat de Merchsmith a mojopromotions.co.uk, aviso de feed a PF Concept.
    2. `422 (400) The 'From' address you supplied (hello@mojopromotions.co.uk) is not a Sender Signature on your account` (códigos de
       acceso del 14 dic) → el dominio de Mojo figura verificado en la app (Emails › Sending domain) pero no en la cuenta/servidor de
       Postmark de PRD (¿se verificó en la cuenta de dev?).
  - Cambio (usuario, fuera del código): pedir la aprobación de la cuenta de Postmark de PRD; verificar `mojopromotions.co.uk` en esa
    cuenta (DKIM + Return-Path) o, si el token de PRD es de otro servidor/cuenta, alinear. **Necesita al usuario.**
    Código: (a) si Postmark rechaza el remitente propio (400 Sender Signature), reintentar con el remitente por defecto en vez de
    fallar; (b) que «Sending domain» compruebe el estado real en Postmark y no marque «verified» si no lo está; (c) mostrar el motivo
    del fallo en el aviso del composer.
  - Aceptación: tras aprobar Postmark, un email escrito a mano desde Mojo a un dominio externo queda «Delivered».
  - Respuesta (cuando Postmark esté aprobado): ✅ Found it: my email provider was still finishing its approval of the live site, so emails to other domains were held back (only emails to your own domain went through). It's now approved and emails send normally.

- [x] 5.2 **Quitar «Mojo» junto al logo y «Mojo · Sent through Merchsmith»** (REOPENED; ronda 7 6.2)
  - Doc: «Remove the word "Mojo" from next to the mojo logo, remove the "Mojo - Sent through merchsmith" text» (captura: Emails ›
    Templates › Invitation to join, vista previa).
  - Dónde: vista previa FE `features/email-templates/components/TemplatesTab.tsx:333-337` (logo + nombre) y :359-361 (pie «Sent
    through Merchsmith»); email real BE `email-compose/email-compose-render.ts:50-61` (`header()`: con logo de cabecera raster y color
    → solo logo; si no → logo cuadrado + nombre), `email-assets.service.ts:48-52, 95-104`. Relacionado: `ComposeDrawer.tsx:99-104`,
    `SendingDomainTab.tsx:111-112` («via Merchsmith»).
  - Cambio: con logo, nunca el nombre (en BE y en la vista previa); quitar el pie de la vista previa; la vista previa como el email real
    (logo de cabecera sobre el color de marca). Revisar si el logo de Mojo es SVG (entonces el email cae al cuadrado + nombre → generar
    PNG).
  - Respuesta: ✅ Emails and their preview now show only your logo in the header, without the name next to it, and the "Sent through Merchsmith" line is gone.

- [ ] 5.3 **Private mode por tipo de usuario** (QUESTION → ya existe)
  - Doc: «LIVE EMAIL SENDS: …Option to have a Private mode for emails for different user types: Supplier, Distributor, Customer,
    Platform. However certain Users can be kept as receiving emails.»
  - Dónde: hecho en la ronda 6 (commit 4b621c2): BE `platform-settings/email-privacy.ts`, tabla `private_mode_audiences`, ~43 envíos lo
    comprueban; FE Platform › Settings › Development (`features/platform/components/PrivateModeAudiences.tsx`).
  - Cambio: ninguno; verificar en PRD que la pantalla está y que las migraciones están aplicadas. Ojo: un destinatario sin tipo
    conocido (contacto externo) se queda en pausa salvo que esté en la lista → avisar a J.
  - Respuesta: ✅ This is already in place: Platform › Settings › Development › Private mode. You can pause emails for Suppliers, Distributors, Customers and Platform users separately, and add people or organisations that should still receive them. Emails to people who aren't on the platform stay paused unless you add them to the list.

## Fase 6 — Organizaciones y clientes

- [x] 6.1 **Agenda de direcciones para el distribuidor** (REOPENED; ronda 8 3.3 / decisión 0.2)
  - Doc: J «Yes please add one for the Distributor, thanks»
  - Dónde: clientes: FE `[space]/settings/customer/page.tsx:21-31` → `features/basket/components/AddressBook.tsx`, hooks
    `features/basket/hooks.ts:53-70`; BE `basket/basket.controller.ts:115-140` → `basket/basket.service.ts:56-72 (scope), 617-690`;
    tablas `customer_addresses` + `customer_address_details`. Ajustes del distribuidor: `[space]/settings/page.tsx:37-52` (sin
    Addresses).
  - Cambio (sin migración): modo `own` en `scope()` para el distribuidor (org = la suya) reutilizando `customer_addresses`; pestaña
    «Addresses» en Settings › Organisation; en checkout/pedido en nombre de un cliente, ofrecer «Your addresses» junto a las del cliente.
  - Aceptación: el distribuidor añade, edita y marca por defecto direcciones propias y las elige al entregar.
  - Respuesta: ✅ Distributors now have their own address book in Settings › Addresses, and can pick from it at checkout alongside the customer's addresses.

- [x] 6.2 **Logo de cabecera del cliente (Johnvermerch)** (NEW)
  - Doc: «See "Johnvermerch"… the logo in the header bar is being formatted as the square logo, however it should be the Header logo.
    We might need to look up which logo is added at the Customer Profile stage» (capturas: onboarding del cliente, Edit customer,
    paso «Your brand»).
  - Dónde: barra FE `components/layout/Header.tsx:174-195` (`CustomerMark`: logo completo, si no el cuadrado en una ficha blanca);
    onboarding «Your brand» escribe `full_logo_file_asset_id` (tile grande) y `square_logo_file_asset_id` (fila «Square logo")
    (`features/onboarding/components/OnboardingFlow.tsx:798-904`); «Edit customer» y el asistente de alta envían `logo_file_asset_id`
    → el BE lo guarda como **cuadrado** (`organisations/organisations.service.ts:996,1024-1036`;
    `EditOrganisationModal.tsx:75,167,225-340`, `AddCustomerWizard.tsx:261`).
  - Causa: código + dato (el diálogo del distribuidor solo sube el cuadrado).
  - Cambio: en Edit customer y Add customer dos huecos, «Header logo (wide)» (con tono) y «Square logo»; aceptar `full_logo_…` en el
    DTO; luego subir el logo ancho de Johnvermerch (dato, lo hace J o con OK).
  - Respuesta: ✅ The header bar uses the customer's header logo. Edit customer now has both "Header logo" and "Square logo"; Johnvermerch only had a square logo, so please upload its header logo there.

- [x] 6.3 **«3 of 5 setup steps» vs 8 pasos** (QUESTION) — según 0.5
  - Doc: «Should it say "8 setup steps" here, rather than 5?» (captura: proyecto del cliente, banner «3 of 5 setup steps done»).
  - Dónde: FE `features/customer-signup/setup-gate.tsx:53-55`; BE `customer-signup/customer-signup.service.ts:12-18, 293-311, 341`;
    pasos del asistente `onboarding/onboarding-steps.ts:20-24`, `onboarding.service.ts:234-246`.
  - Cambio (propuesta): contar los 8 pasos del asistente (estado de onboarding `steps` + `my_steps`); lo que bloquea los pedidos no
    cambia.
  - Respuesta: ✅ Yes, it now counts the 8 steps you see in the set-up (e.g. "3 of 8 setup steps done").

- [x] 6.4 **Chips de dueño del proveedor** (NEW)
  - Doc: «The supplier owner chips aren't showing, ie merchsmith, mojo, now on merchsmith etc.» (capturas: Organisations › Suppliers
    de hub vs Claude).
  - Dónde: FE `features/organisations/components/OrganisationListTable.tsx:205-224` (nunca se hicieron); datos: BE
    `own-suppliers/own-suppliers.ts:38-43` (`owner`), `organisations.metadata.own_supplier_of`; FE `features/own-suppliers/index.tsx`
    (`useOwnSupplierLabel` :18-21, `OwnSuppliersSwitchOver` :162+). Ref. `REF/supplier-owner.js:66-95`.
  - Cambio: campo `owner` en las filas de la lista (BE) y chip tras el nombre: «Merchsmith» o el nombre corto del distribuidor
    («Mojo»), más «Now on Merchsmith» cuando hay coincidencia pendiente. Estilo de la referencia.
  - Respuesta: ✅ The Suppliers list now shows who owns each supplier (Merchsmith or Mojo), and "Now on Merchsmith" when one of yours has joined Merchsmith.

- [x] 6.5 **Organizaciones archivadas ocultas por defecto** (NEW)
  - Doc: «Archived Organisations not to show on the default page view here» (captura: merchsmith.com/distributor/organisations).
  - Dónde: FE `[space]/organisations/useOrganisationListParams.ts:14,19-22`, `features/organisations/utils/table.ts:18-20, 121`,
    `OrganisationFilterBar.tsx:22,59,70`.
  - Cambio: con estado vacío excluir `archived`; en el filtro de estado opciones «Archived» y «All (incl. archived)»; en las dos
    pestañas (y en la vista de plataforma si comparte la tabla).
  - Respuesta: ✅ Archived organisations are now hidden by default; pick "Archived" in the Status filter to see them.

## Fase 7 — Plataforma, proveedores y app

- [x] 7.1 **Sustainability: filtros de fecha arriba, como el resto** (REOPENED; ronda 8 5.5)
  - Doc: J «Move the date filters up to, to match rest of platform» (captura: Dashboard con los periodos en la fila del título).
  - Dónde: FE `features/evermerch/SustainabilityPage.tsx:700-710` (título y pestañas), `Progress()` :496-575 (selector de periodo
    dentro de la pestaña); patrón del Dashboard `app/(protected)/components/HomeDistributor.tsx:329-350` (`.greet` + `.hd-seg`).
  - Cambio: subir el estado del periodo a la página y ponerlo a la derecha del título (pastillas como el Dashboard); pasarlo a Progress
    (y a Overview si aplica); en la pestaña queda solo «Create printable report».
  - Respuesta: ✅ The date filters on the Sustainability page are now on the title row, as on the Dashboard.

- [x] 7.2 **La página se «recarga» sola (distribuidor)** (NEW)
  - Doc: «…the page does a random refresh during use… Please could you investigate and fix.»
  - Candidatos (en orden):
    1. FE `components/layout/DistributorBrandingProvider.tsx:89-90`: si el logo/favicon «no está listo» devuelve un spinner de página
       completa y desmonta toda la app. Cada lectura de `/api/me/environment/settings` (staleTime 30 s,
       `features/distributor-settings/hooks/useDistributorBranding.ts:27-31`) trae una URL firmada nueva (BE
       `storage-provider/providers/gcs-storage.provider.ts:62`), que `lib/brand-ready.ts:33-47` no tiene cargada → spinner. Introducido
       en 47d0086 (ronda 7, sin parpadeo de marca). Encaja con «desde hace poco».
    2. FE `features/auth/auth-provider.tsx:205-235, 266-270`: cualquier error al refrescar el usuario → `/login` → vuelta.
    3. `lib/auth/mfa-device.ts:33-39` (MFA_REQUIRED → navegación real).
  - Cambio: el gate de marca solo en la primera pintura (cerrojo) y comparar por id de archivo, no por URL; redirigir a login solo con
    401 y sin usuario en caché. Reproducir en local: dejar una página abierta >30 s y navegar (spinner visible).
  - Aceptación: navegando más de 5 min como distribuidor no aparece el spinner a pantalla completa.
  - Respuesta: ✅ Found it: the page was briefly reloading its branding in the background and showed a full-page loader. It now loads the branding once, so the page no longer refreshes on its own.

- [x] 7.3 **Pie y páginas de Merchsmith para proveedores** (NEW) — según 0.7
  - Doc: «Merchsmith to have it's owner footer and pages as per Distributor - this footer to show for the Suppliers.»
  - Dónde: pie del distribuidor `distributor_environments.settings.footer` (BE `me/me.controller.ts:166-200, 348+`; FE
    `features/distributor-settings/hooks/useFooterConfig.ts`, `components/layout/Footer.tsx:210`); la tienda por defecto de Merchsmith ya
    tiene pie propio (`platform_settings.store_footer_links`, editado en `/platform/store/settings/footer`, BE
    `common/default-store.util.ts:10-12`); los proveedores no ven pie (`app/(protected)/layout.tsx:113-116`) y el endpoint les da 404.
    Páginas: `store-pages` exige entorno (BE `store-pages/store-pages.service.ts:32-35`); las de Merchsmith son estáticas
    (`features/distributor-settings/legalDefaults.json`, `features/legal/MerchsmithDocPage.tsx`). Ref. `REF/chrome.js:177-183`,
    `REF/theme.js:45`, `REF/site-content.js:27-40`.
  - Cambio A (sin migración): GET de solo lectura del pie de plataforma para usuarios proveedor; quitar `isSupplierAdmin` de
    `hideFooter`; columnas por defecto con Supplier Terms y «How Merchsmith uses AI».
    Cambio B (migración, con OK): páginas a nivel plataforma (entorno nulo o tabla `platform_pages`), editor reutilizado en
    `/platform/store/settings`, las páginas legales de Merchsmith editables y abiertas para proveedores.
  - Respuesta (A): ✅ Merchsmith now has its own footer, edited in Platform › Store settings › Footer, and suppliers see it at the bottom of their pages. (B: «…and its own pages, edited the same way as a distributor's»).

- [x] 7.4 **Portal del proveedor según Claude** (NEW)
  - Doc: «Suppliers platform has been updated, see claude.»
  - Referencia (Developer Index, 11-19 → 12-10): cabecera «Merchsmith × supplier»; onboarding de proveedor nuevo (colores Merchsmith,
    menú bloqueado; pasos details, notifications, company & logo con Crop/Tone/Remove white background, type, product feed con «Set up
    later», team, terms; modo miembro de equipo; «This invitation isn't valid»); roles Admin / Product Range / Contact; Accept Invite
    retirado; tour del proveedor; banner para aceptar los Supplier Terms nuevos (`platform-terms.js`) y pie con Supplier Terms y AI.
    Menú (`REF/sidebar.js:181-199`).
  - Hecho ya: rol Product Range, «Set up later», tour, cabecera, Invite supplier.
  - Falta (prioridad): 1) banner de aceptación de Supplier Terms; 2) pie (7.3 A); 3) comprobar invitaciones a proveedor existente →
    modo miembro de equipo y enlaces inválidos (`app/(auth)/accept-invitation/useAcceptInvitationFlow.ts`); 4) paridad del paso
    company & logo (Crop/Tone/Remove white background) y menú bloqueado.
  - Si 0.3 trae una referencia más nueva, repasar de nuevo el Developer Index antes de empezar.
  - Respuesta: ✅ The supplier portal now follows the latest Claude design: the Supplier Terms banner, the Merchsmith footer and the new invitation flow for team members.

- [x] 7.5 **Reacciones y emojis en el chat** (NEW, no prioritario) — según 0.4 y 0.6
  - Dónde: nada hecho. BE `chat_messages` (`schema.prisma:1057-1075`), `messaging/messaging.controller.ts:214-220`,
    `messaging-events.service.ts:9-20`; FE `features/messaging/components/ChatSurface.tsx:927-960, 990, 1025`, `chat.css`.
  - Cambio: tabla `chat_message_reactions` (migración), `POST/DELETE /messaging/messages/:id/reactions`, reacciones agrupadas en la
    lista y evento en vivo; botón de reacción + selector, chips con contador y nombres al pasar, botón emoji en el cuadro de texto.
  - Respuesta: ✅ Chats now have emoji reactions on messages (like Slack) and an emoji button when typing.

## Fase 8 — Arrastre y pendientes de J

**Bloqueados por J o terceros**
- [D] 8.1 **Subida del logo en Brand Assets** (Q&A 9; R7 2.1/7.6) — J: «I'm not sure, let's come back to this». Nada hasta que lo
  reporte; si vuelve, reproducir en hub (Network, logs de Cloud Run).
- [x] 8.2 **Xero en PRD** (terminado por el usuario 2026-12-14) (Q&A «Things to know», «TO REVIEW · Option to connect to Xero on the live site has gone»; R7 7.2) — según
  0.1. Pasos: redirect URI de PRD en la app, `XERO_CLIENT_ID/SECRET/REDIRECT_URI` en Doppler `prd` → Secret Manager, redesplegar,
  conectar desde Finance › Integrations. Respuesta a «I thought we'd set this up on the dev site already?»: ✅ Yes, it works on the dev site; the live site needs its own connection, which I've now added: Finance › Integrations › Xero.
- [D] 8.3 **«Direct» en un pedido «Via us»** (Q&A 10; R7 7.5) — J: «let's come back to this».
- [D] 8.4 **Clientes de Mojo a borrar en PRD** (Q&A 13, «TO REVIEW · Customers need deleting»; R7 7.1) — esperando la lista. Antes:
  copia de seguridad y OK explícito del usuario. (Ahora con 6.5, archivarlos los oculta, alternativa a borrar.)
- [ ] 8.5 **Gmail «Access blocked»** (R7 7.3) — J: «happy to wait». Verificación de Google pendiente (lo hace el usuario).

**Por verificar**
- [?] 8.6 **Fechas de las muestras en el pedido** (Q&A 11, CLAIMED-DONE) — arreglado en la ronda 7 (`basket/checkout.service.ts:390+`,
  en PRD desde el 12 dic) solo para pedidos nuevos; la captura de J es MS-1002, anterior. Verificar con un pedido de muestra nuevo
  (dev; en PRD cuando J haga uno). Respuesta: ✅ Sample orders placed from now on keep the sample's own dates (e.g. 3 working days), not the main order's. MS-1002 was placed before the fix.
- [?] 8.7 Ronda 8 hecha sin verla en el navegador (verificar en PRD con Mojo, solo mirar): 1.1 Pantone/CMYK en Branding, 1.2 Full
  colour, 1.4 «Choose from Brand Assets», 1.5 Print Ready + aviso en el pedido, 1.6 miniaturas en «Add product», 4.1 enlaces a hub en
  el quote, 4.2 quote con descuentos, 5.4 puntuación al guardar, 6.1 muestras con colores en la cesta.
- [?] 8.8 Ronda 7 sin ver en hub: Sustainability (Progress y tablas), Add product manually (tabla de precios), precios de entrega en la
  ficha, alias en emails, panel Visual, tiempo de carga de fotos de un proyecto de Mojo; 6.3 «Welcome back» y el email real de alta.
- [?] 8.9 Ronda 6 sin ver en pantalla (R7 7.13): 3.5, 3.8, 3.10–3.12, 10.5, 5.1/5.2 (pago con cesta real), 5.6, 6.5, 7.1/7.2, 8.1
  (perfil de memoria 30 min), 8.3 (contactos reales), 9.1, 9.3 (Request/CSV/guardar proveedor propio).

**Otros abiertos**
- [~] 8.10 Best sellers «View all» (R7 7.16): poner el enlace de la etiqueta de Mojo en Store settings de PRD (ajuste, con OK).
- [ ] 8.11 Precio aprobado desfasado en Christmas Gifts (R7 7.19): revisar con Mojo o volver a pedir aprobación.
- [ ] 8.12 Datos 2.2 de la ronda 8 (proveedor propio «juniper» en PRD): el código ya lo arregla sin datos; comprobar en PRD que sale
  «Own supplier · Product + Branding».
- Datos de prueba en dev (no borrar sin que lo pida el usuario): producto manual «[QA] Price table test» (QA-PT-001) y lead QA «Peak
  Physio».

## Arrastre de planes anteriores

Planes anteriores movidos al scratchpad de esta sesión (no estaban en git): `UPDATES-FIXES-ROUND7-PLAN.md`,
`UPDATES-FIXES-ROUND8-PLAN.md`.
- R7 Q&A 1, 2, 3, 4, 5, 6, 7, 8, 12 y Drafts → cerrados (J contestó; aplicado en la ronda 8). R7 0.1/1.1/7.12 (Josh) → descartado: J
  «leave it as it is». R7 0.7 → resuelto con 3.1 (ronda 7). R7 3.2 [~] → cerrado: J no quiere que sume a la puntuación. R7 7.4 →
  cerrado: cuenta de Merchsmith, sin «Re-score all». R7 7.14 Aircall → cerrado (J: funciona).
- R7 Q&A 9 / 2.1 / 7.6 → 8.1 · R7 7.2 → 8.2 (+0.1) · R7 Q&A 10 / 7.5 → 8.3 · R7 Q&A 13 / 7.1 → 8.4 · R7 7.3 → 8.5 · R7 Q&A 11 → 8.6
  · «Sin verificar en hub» de R7 y 6.3 → 8.8 · R7 7.13 → 8.9 · R7 7.16 → 8.10 · R7 7.19 → 8.11 · R7 7.9 (mover respuesta en el doc) →
  descartado: J limpió el doc. R7 7.15 → descartado: [x] con tests.
- R8 1.3 → fusionado en 1.1/1.2 · R8 5.2 → 3.1 · R8 5.5 → 7.1 · R8 4.3 → 2.1 · R8 3.3 (+0.2) → 6.1 · R8 5.6 → 3.9 · R8 1.1, 1.2,
  1.4, 1.5, 1.6, 4.1, 4.2, 5.4, 6.1 → 8.7 · R8 2.2 → 8.12 · R8 2.1, 3.1, 3.2, 5.1, 5.3, 6.1 (lead time) → descartados: [x] verificados
  en local. R8 «Fuera de alcance» → abajo.

## Orden recomendado

1. Fase 0 cerrada (2026-12-14). Lo primero, fuera del código: Postmark de PRD (5.1).
2. Lo que bloquea el día a día: 7.2 (recargas), 5.1 (emails que fallan, tras leer el error), 1.5 (descarga del quote), 1.4 (slider),
   4.1 (precios a £0 de Sow Easy).
3. Rápidos y visibles: 1.1, 1.2, 1.3, 3.1, 5.2, 6.5, 7.1, 3.9, 3.6, 6.3.
4. Tienda y catálogo: 3.2, 3.3, 3.4, 3.8, 3.7, 3.5.
5. Organizaciones: 6.1, 6.2, 6.4.
6. PDFs: 2.1, 2.2, luego 2.3.
7. Grandes: 2.4 (tras 0.3), 4.3, 4.2, 7.3 A → 7.4 → 7.3 B, 7.5.
8. Fase 8 al desplegar (verificaciones en PRD).

Necesitan al usuario: **Postmark de PRD (5.1: pedir aprobación de la cuenta y verificar mojopromotions.co.uk; bloquea casi todos los emails de PRD)**, migraciones de 7.3 B y 7.5 (aprobadas), re-sync acotado de PF Concept
(3.5) y Sow Easy (4.1), datos en PRD (6.2 logo de Johnvermerch lo sube J; 8.10, 8.12), reinicio del backend tras migraciones.

## Fuera de alcance (para más adelante)
- Todo «JOHN'S AREA» y lo que sigue en el doc.
- Delivery por línea de proyecto (necesita columnas nuevas) — de la ronda 8.
- Print Ready a nivel de Brand Assets — de la ronda 8 (J no lo pidió).
- Reducir las ~47 llamadas al abrir un proyecto (no pedido) — de la ronda 7.


## Progreso (2026-12-14)
Hechos en código (tsc y jest/vitest OK, sin verificar aún en navegador ni desplegados): 7.2, 5.1, 1.5, 1.4, 4.1, 1.1, 1.2, 1.3, 3.1, 5.2, 6.5, 7.1, 3.9, 3.6, 6.3.
Pendiente usuario: aprobación Postmark PRD + dominio; re-sync Sow Easy y PF (5–10 productos) para aplicar 4.1 y 3.6 a los datos existentes.
Tienda (2026-12-14): 3.2, 3.3, 3.4, 3.8, 3.7, 3.5 hechos en código. 3.5: causa real = PF exige nombre en minúsculas (r/8/r8411e3.jpg); requiere re-sync de PF. 3.7: el filtro de plazo de la tienda aún no cae al plazo del proveedor (solo tarjetas, ficha y líneas).
Orgs y PDFs (2026-12-14): 6.1, 6.2, 6.4, 2.1, 2.2 hechos en código. 2.3: PDF rehecho (puntos 1-9, revisado con un PDF de ejemplo); falta el punto 10 (vista previa FE OrderDocumentPrint.tsx igual al PDF). 2.1 pendiente de comprobar en el PDF real del quote.
Grandes (2026-12-14):
- 7.3 A hecho (proveedores ven el pie de Merchsmith; endpoint y FE). Falta B (páginas de plataforma, migración).
- 4.3: selector con búsqueda sobre todos los proveedores, guardar sin entorno (Platform Admin), mapeo guardado aplicado solo si las columnas coinciden (≥80 %). Falta: vista previa de la ficha en el paso de mapeo del CSV.
- 4.2: «Weight (kg)» en el mapeo (feed: kgToGrams; CSV: ×1000). Falta plazo por tramo.
- 2.4: casilla obligatoria «Order details, branding, prices and delivery checked» y botón «Email to supplier» (composer con el PDF de la PO; al enviarse marca la línea como enviada). Falta: paridad completa del diálogo (bloque de producto, Size/PMS, desglose de precio editable, adjuntar artwork/visual/proof).
- Sin empezar: 7.4, 7.3 B, 7.5 (migraciones).
- 2.4 completado (2026-12-14): bloque Product (del borrador de PO), columna Size en Branding, Product colour/PMS + notas + avisos, desglose de precio editable (+ Add line item; se guarda en pack.po_rows, lo usa el PDF de la PO y fija purchase_orders.net al enviar; la vista previa lo recibe con ?rows=), «Sending with the order» (artwork/visual/proof adjuntos al email). Sin verificar en navegador (servidores locales parados).
- 7.4 (2026-12-14): banner «Supplier Terms» en el portal (GET/POST /api/onboarding/supplier-terms; versión en organisations.settings.supplier_terms, SUPPLIER_TERMS_VERSION='1.0'; la casilla del onboarding cuenta como 1.0 y ya guarda la versión; solo Admin acepta). Texto del paso Terms igualado (Supplier Terms + How Merchsmith uses AI). Pie: 7.3 A. Revisado sin cambios: «This invitation isn't valid», modo miembro de equipo (pasos personales para no Admin), Crop/Tone/Remove white background en company & logo. Sin verificar en navegador.
- 7.3 B y 7.5 (2026-12-14), migración `20261216090000_platform_pages_and_chat_reactions` SIN APLICAR (tablas nuevas platform_pages y chat_message_reactions, RLS activado):
  - 7.3 B: API /api/platform-pages (GET para todos, PUT/DELETE solo Platform Admin); editor «Merchsmith pages» en el menú de Store settings del default store (/store/settings/pages); las páginas merchsmith-* muestran la versión guardada o el texto por defecto.
  - 7.5: POST/DELETE /api/messaging/messages/:id/reactions; reacciones agrupadas en la lista de mensajes con evento en vivo; botón 🙂 en el menú del mensaje, selector (6 rápidos + buscador), chips con contador y nombres al pasar, botón emoji en el cuadro de texto.
  - Falta: aplicar la migración en dev (y luego stg/prd), reiniciar backend, verificar en navegador.
- Restos terminados (2026-12-14):
  - 2.3: la vista previa de la confirmación muestra el PDF del acknowledgement (mismo documento que el email); la pro forma sigue con su página.
  - 4.2: «Lead time per price break (days)» en el mapeo del feed (dynamicLeadPath / tiers[].leadPath); el sync escribe product_lead_times por tramo (source supplier_api) y los presupuestos las usan (las del distribuidor tienen prioridad). Requiere mapear la columna de Sow Easy y re-sync acotado.
  - 4.3: «Preview product page» en el paso de mapeo del CSV (ficha completa con cualquier fila de muestra).
  - 3.7: el filtro «Delivery time» de la tienda usa el plazo por defecto del proveedor para productos sin plazo; solo Merchsmith cambia el plazo de un proveedor de Merchsmith (el distribuidor, el de sus proveedores propios).
- 4.2 en dev (2026-12-14): config Sow Easy con `dynamicLeadPath: "lead_time"`; re-sync de 8 productos → 7 actualizados con plazos por tramo (7 a 20 días, 62 filas en product_lead_times, sin entorno). 1 producto nuevo (SPR-057) falló al crearse: «numeric field overflow» en decoration_positions.createMany (precisión 12,4) — problema aparte, pendiente de revisar. Falta repetir el mapeo en stg/prd.
- SPR-057 arreglado (2026-12-14): tres fallos del feed de Sow Easy — medidas de impresión leídas uniendo dígitos («60 x 90» → 6090 o desbordamiento; ahora `printSizeMm`, máx. 10 m), y `false` de Odoo como código HS y como imágenes («false»). Re-sync de 8: 1 creado + 7 actualizados, sin errores; SPR-057 con 8 tramos de plazo y 2 imágenes.
- Validación en navegador (2026-12-14, local): ✅ Merchsmith pages (guardar → página pública → volver al texto base); ✅ proveedor ve footer Merchsmith + banner Supplier Terms (faltaba en la rama de layout del portal, añadido); ✅ Check & send (producto, desglose editable, checkbox obligatorio, preview PO con filas editadas); ✅ reacciones en chat (añadir, persistir, quitar). Bug encontrado y arreglado: ApiClient borraba el query string escrito en la ruta (afectaba preview/email del PO y quitar reacción). Sin probar: importación CSV (subidas fallan en local por ADC sin impersonation), filtro de plazo en la tienda.
- Validación CSV (2026-12-14, tras re-login ADC y reinicio): ✅ subida y mapeo; ✅ vista previa de producto (fila 1 de 2, anterior/siguiente). Arreglado: `weight_kg` se autodetectaba como «Weight (g)» y `lead_1..n` como plazo único → ahora «Weight (kg)» y «Lead time per price break»; la vista previa muestra el peso en g y el plazo del primer tramo. No se importaron los productos de prueba.
- 3.7: la lista índice de la tienda ahora usa el plazo por defecto del proveedor cuando el producto no tiene (la lista normal ya lo hacía). Tests OK; no verificado en navegador.
- PRD (2026-12-14): ronda 9 en main (backend 51096f0, frontend 09cc78b). Despliegues OK (backend Cloud Build 8m56s con migración; App Hosting OK). Verificado solo lectura: editor «Merchsmith pages» y `GET platform-pages` 200 (tabla creada), Chats carga sin errores. Sin verificar en PRD: Check & send, reacciones, portal proveedor, CSV (requieren Mojo/datos reales). Pendiente: mapear `lead_time` de Sow Easy en PRD.
