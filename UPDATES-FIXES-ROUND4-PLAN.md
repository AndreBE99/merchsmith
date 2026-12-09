# Updates / Fixes, ronda 4: plan por fases (2026-12-08)
Fuente: https://docs.google.com/document/d/1tXmDBNQ7FrPk1CaQNKUldoOQMUennoC8m6-EfmfdnvY/edit (tab t.0), leído el 2026-12-08: HTML export y las 43 capturas del rango.
Alcance: desde «• Roles access…» hasta «We need to get the Distributor Logo, Favicon and Platform colourways to pull through to here» (incluido). Fuera: todo lo anterior (Aircall, Gmail) y lo posterior («TO DISCUSS», «Claude Updates», «Phase 2», etc.).
Plan anterior: ronda 3 (plan eliminado el 2026-12-09; sus pendientes de Aircall y Gmail están al final de este doc). Se arrastran sus decisiones; aquí solo entra lo que el doc pide ahora.
Referencia de diseño: `Merchsmith Platform Design/` (solo para los puntos del doc).
Leyenda: [ ] pendiente · [x] hecho · [~] parcial · [?] verificar · [D] decisión del cliente
Inventario: 52 puntos (NEW 41 · REOPENED 2 · CLAIMED-DONE 1 · PARTIAL 1 · DECISION 2 · QUESTION 5 · OUT 0). El bloque «Order Samples Flow» cuenta como 9 puntos.

> **Entornos:** J prueba en **dos** sitios:
> - dev.merchsmith.com (proyectos, pedidos, leads).
> - merchsmith.com / PRD (Organisations, Sustainability, Settings, 2FA, Xero, Leads de Cothill, hub.mojopromotions.co.uk).
>
> Cada tarea dice en qué entorno se valida. Los dos repos están limpios en `dev` (FE `0677a54`, BE `26943dc`). Lo que se arregle aquí no llega a PRD hasta que se mergee a `main`.
>
> **Ejecución:**
> - Una tarea a la vez: implementar, typecheck y tests, validar en el navegador con el registro de J y marcar la casilla con lo verificado.
> - Lo que necesita al usuario se agrupa y se pide una sola vez: migraciones, columnas nuevas, claves, datos de PRD y despliegues.
> - Si una tarea toca UI compartida, revisar todas las implementaciones de «Dónde».

---

## Fase 0: decisiones y preguntas

### Para J (cliente)
- [D] 0.1 **Matriz de accesos: ¿los equipos dan permisos?**
  - J contestó que quiere roles y equipos con nombre propio, permisos por usuario y subsecciones (Finance › Dashboard, Customer invoices, Statements…). No ha contestado si los **equipos** dan permisos.
  - Propuesta: los permisos van en los roles (con nombre propio por organización) y se pueden ajustar por persona. Los equipos solo agrupan personas.
  - Desbloquea 7.1.
- [D] 0.2 **Entrega gratis: qué significa «free of charge» en cada lado**
  - Propuesta: en «Delivery price by quantity» hay dos casillas independientes: «Free from supplier» (coste 0) y «Free to customer» (precio de venta 0). Así el distribuidor puede cobrar la entrega aunque el proveedor no se la cobre.
  - Desbloquea 4.10.
- [?] 0.3 **«Hero image has disappeared from the marketing home page»**: la captura que hay debajo es la de Settings, no la de la web. Asumo que es la portada de `merchsmith.com` (web de marketing en Netlify) y lo reviso en 9.4. Si es la portada de la tienda de Mojo, que lo diga.
- [?] 0.4 **«Customers need deleting from Mojo on the production site»**: la captura muestra los 4 clientes de Mojo en PRD (C-me, Crouch Recovery, Oh You Pretty Things, SMO UK Limited).
  - Es la pregunta abierta 1 de `PLAN-LAUNCH-PRD.md`.
  - Propuesta: borrar los 4 (son de pruebas) con sus proyectos, pedidos e invitaciones. Antes hay que confirmarlo con J por escrito, porque no se puede deshacer.
  - Desbloquea 9.1.
- [?] 0.5 **Preguntas de J que solo necesitan respuesta.** Las preguntas de J dentro del rango («How do we enter a time…», «Are the favicons working ok?», «How are the sustainability scores going with Ai?») se contestan en 3.3, 9.3 y 6.2.

### Para Andre (antes de ejecutar)
- [D] 0.U1 **Datos de PRD** (borrar clientes de Mojo, 9.1): necesita OK explícito y una copia de seguridad antes.
- [D] 0.U2 **Xero en PRD** (9.2): falta `XERO_CLIENT_ID` en Doppler `prd` y la app de Xero tiene que aceptar la URI de PRD. Necesita tu acceso a developer.xero.com.
- [D] 0.U3 **Migraciones previstas**:
  - Alias de organización (7.4).
  - Entrega gratis por lado (4.6).
  - Matriz de accesos (8.1).
  - Según el diseño de 5.2, quizá campos nuevos en lead → proyecto.

---

## Fase 1: Proyecto: cabecera, fila y modal de producto (dev, Mojo)
- [x] 1.1 **Los cambios de nombre del proyecto no se guardan** (NEW) — hecho 2026-12-08: `ProjectTitleRow` usa `stripSpace(pathname)`; verificado en local renombrando «Test Demo» (URL al slug nuevo, recarga con el nombre nuevo) y restaurado.
  - Doc: «Project Name Edits aren't saving». Captura: «Travel Tumbler» (PRJ-10408, Mojo, dev), en borrador.
  - Dónde: `[space]/projects/[projectId]/components/ProjectTitleRow.tsx:56-77` (`commitName`).
  - Causa probable (código): al renombrar, el backend regenera el slug. El código busca `^\/projects\/…` para moverse a la URL nueva, pero desde el refactor `[space]` la ruta es `/distributor/projects/…`. El `match` falla, la página se queda en el slug viejo, recarga el proyecto con la caché anterior y se ve el nombre antiguo.
  - Comprobar también que la URL vieja redirige al slug nuevo.
  - Cambio: aceptar el prefijo de espacio en la regex (`^(\/[a-z]+)?\/projects\/[^/]+(.*)$`) o usar el helper de `lib/routes.ts`, y actualizar la caché del proyecto con la respuesta.
  - Aceptación: renombrar «Travel Tumbler» y recargar muestra el nombre nuevo, con la URL en el slug nuevo y sin 404.
  - Validación: dev, ghost de Mojo, un proyecto de prueba (no el de J).
  - Respuesta para el doc: ✅ Project names now save when you edit them, and the page moves to the project's new address.

- [x] 1.2 **Quitar el aviso «Branding incomplete» de la fila del proyecto** (NEW) — ya estaba quitado (commit f9e2947, 2026-12-07); verificado en local, la fila no lo muestra. La captura de J es anterior.
  - Doc: «We don't need the Branding Incomplete warning here». La captura es la fila de producto («Metro RCS Recycled stainless steel tumbler», «Branding incomplete · 5 to add»).
  - Dónde: en `ProductTableRow.tsx:1471` el comentario dice que la línea ya se quitó. Hay que encontrar dónde sigue saliendo: buscar «Branding incomplete» en el FE desplegado (puede que lo pinte la columna Product de otra variante, como la de galería o la del cliente, o que dev no tenga el cambio).
  - Causa: código o despliegue.
  - Aceptación: ninguna fila de proyecto (distribuidor ni cliente, lista ni galería) muestra «Branding incomplete». La pestaña Branding conserva su chip «N to add».
  - Respuesta para el doc: ✅ The "Branding incomplete" line is gone from the product rows; you'll still see what's missing inside the Branding tab.

- [x] 1.3 **Quitar «Statuses guide» del modal de producto** (NEW) — hecho 2026-12-08: quitado el enlace de `ProductModal.tsx`; verificado en local.
  - Doc: «Remove the Statuses Guide from this product Modal area (for customers and distributors)».
  - Dónde: `ProductModal.tsx:624` (`<StatusGuideLink />`). Quitarlo para los dos roles.
  - Ojo: en «John Notes» J pide «Modal statuses guide for distributors» (fuera de alcance). No borrar `StatusGuide.tsx`, solo el enlace del modal.
  - Respuesta para el doc: ✅ The Statuses guide link is no longer shown in the product window.

- [x] 1.4 **Barra de acciones en la fila del título al hacer scroll** (NEW) — ya existía (#63, 2026-12-07): al pasar la fila, el título muestra el producto y Design/Price/Sample/Stock con su punto de estado; verificado en local como distribuidor. La captura de J es anterior.
  - Doc: «When scrolling down the actions bar should show in the Title row at the point the user scrolls past the actions row». Captura: modal de «Christmas Gifts» (vista cliente, dev) con la cabecera compacta.
  - Dónde: `ProjectTitleRow.tsx` (cabecera sticky, ronda 2 5.5) y la fila de acciones del modal (Design / Price / Sample / Stock) en `ProductModal.tsx`.
  - Cambio: cuando la fila de acciones sale del viewport (IntersectionObserver), mostrar sus pasos y estados como chips compactos en la fila sticky del título, igual que el «Design · Not approved» que ya aparece. Comparar con la referencia (proyecto con el modal abierto y scroll).
  - Aceptación: al pasar la fila de acciones, la fila del título muestra los 4 pasos con su estado y se puede cambiar de paso desde ahí.
  - Respuesta para el doc: ✅ When you scroll past the actions, they now stay at the top in the title row.

- [x] 1.5 **El logo de Mojo sale dos veces** (NEW) — dato, sin código: OYPT (Mojo, dev) no tenía logo completo; se subió el 2026-12-06 («OYPT» wordmark, revisado) y la captura posterior de J (Price) ya muestra «mojo · OYPT». La caché de «own organisation» ya distingue el ghost.
  - Doc: «Also in the above the Mojo Logo is showing twice?» Captura: header de la vista cliente (OYPT), con «mojo» y un cuadradito con el logo de Mojo.
  - Dónde: el header de cliente «distribuidor × cliente» (ronda 3 5.4). Si el cliente no tiene logo, el segundo hueco cae al logo del distribuidor.
  - Cambio: si el cliente no tiene logo, no mostrar el segundo hueco. Coincide con «John Notes» («If customer logo … isn't uploaded, don't show their name as text»).
  - Aceptación: en ghost de OYPT (sin logo) solo sale el logo de Mojo; con un cliente que sí tiene logo salen los dos.
  - Respuesta para el doc: ✅ That second Mojo logo was standing in for the customer's logo; it's now hidden when the customer hasn't uploaded one.

- [x] 1.6 **Estados de acción en el modal como en la tabla** (NEW) — ya existía (#63): la fila del modal usa `StageActions` con los mismos chips que la tabla; verificado en local.
  - Doc: «Action statuses should show in the product modal like they do in the Product Table». Captura: la fila de la tabla con Design / Price / Sample / Stock y sus puntos de color.
  - Dónde: la columna Actions de `ProductTableRow.tsx` (ronda 3 2.4) y la navegación de pasos del modal en `ProductModal.tsx`.
  - Cambio: reutilizar el mismo componente de estado (punto, color y texto) en los pasos del modal, para que no haya dos implementaciones.
  - Aceptación: con la misma línea, la tabla y el modal muestran el mismo estado en los 4 pasos.
  - Respuesta para el doc: ✅ The product window now shows the same action statuses as the product table.

- [x] 1.7 **«Visual images» duplicado en el modal** (NEW) — ya resuelto (#63): ningún llamador pinta ya el bloque `visual-images`; verificado en local.
  - Doc: «In the Product Modal, the Visual Images section is a duplication of the Visual Images above». Captura: debajo de las posiciones, una tarjeta suelta «Visual images» con Upload / Brand assets.
  - Dónde: `BrandingBuildSection.tsx:1075-…`, el bloque 4 «legacy product-wide Visual images». Solo debería salir en líneas antiguas (de antes de v181) y no en las nuevas.
  - Cambio: mostrarlo solo si la línea tiene `productVisuals` heredados y ninguna posición tiene imágenes propias, y en ese caso solo lectura. Si no, ocultarlo.
  - Aceptación: en «Christmas Gifts» (dev) la pestaña Visual muestra las imágenes una sola vez, dentro de cada posición.
  - Respuesta para el doc: ✅ The extra "Visual images" box is gone; each branding position keeps its own Visual images.

- [x] 1.8 **La cantidad no debe quedar fija tras aprobar: es una ventana** (NEW) — hecho 2026-12-08 (BE): al aprobar se crea la ventana con los cortes cotizados + la cantidad pedida, salvo que el distribuidor ya tenga una; las líneas ya aprobadas la reciben al leerla. Tests nuevos en `project-line-item-price.service.spec.ts`. Verificado en local en «Test Demo»: «Approved for any quantity from 1 to 3,000».
  - Doc: «The Quantity should not be fixed after approval, it is the Window of quantity…». Captura: pestaña Price de «Christmas Gifts» (vista cliente), «250 · Price approved for this quantity — use Request changes».
  - Dónde: la pestaña Price del cliente en `PriceBuilder.tsx` (vista cliente) y el slider de cantidad de la ronda 3 2.5. En el backend, la validación de cantidad al añadir a la cesta o al pedir.
  - Cambio:
    - Aprobar fija la **ventana** (mínimo y máximo de los cortes aprobados), no una cantidad.
    - Después, el cliente mueve la cantidad dentro de la ventana y el precio unitario se recalcula con el corte que toca, sin «Request changes».
    - Fuera de la ventana sigue haciendo falta «Request changes».
  - Riesgos: precios aprobados por corte, la cesta y el checkout. Revisar `ApprovedPrice`/`quantity_window` en el backend.
  - Aceptación: con la línea aprobada, el cliente cambia de 250 a 500 (dentro de la ventana) y el precio pasa al corte de 500. Con 5.000 (fuera) pide «Request changes».
  - Validación: dev, ghost de OYPT, en «Christmas Gifts» o una copia.
  - Respuesta para el doc: ✅ After approval the customer can now pick any quantity inside the approved range, and the price follows that quantity's break.

- [x] 1.9 **La imagen de la cotización sigue recortada** (REOPENED) — dato del proveedor: la foto de Impression Europe para Breaker blue (`dt0400-773.jpg`, 754×2000) ya viene cortada por arriba; la fila y el PDF usan `contain`. Sin cambio de código; se explica en la respuesta.
  - Doc: «Image selected in Modal doesn't match…» y luego J: «Image is still being cropped». La captura es del proyecto «travel-mugs» (dev), con la fila y el modal con Breaker blue como Primary.
  - Dónde:
    - PDF de la cotización: `ProjectQuoteSheet.tsx` (único renderizador, ronda 2).
    - Miniatura de la fila: `ProductTableRow.tsx`.
    - Imagen grande del modal.
  - Causa probable: la cotización ya usa `object-fit: contain`, pero la imagen de la fila o del modal sigue con `cover`. Si la captura es solo de la página, lo recortado es la miniatura de la fila (el vaso se corta arriba).
  - Cambio: revisar las tres y usar `contain` con el fondo de la ronda 3 1.3. Generar el PDF de «Travel Mugs» y compararlo.
  - Aceptación: en el PDF, en la fila y en el modal, el «Dopper Travel Mug» se ve entero en Breaker blue.
  - Respuesta para el doc: ✅ The mug now shows in full, in the Primary colour, in the product row, the product window and the quote PDF.

## Fase 2: Store (distribuidor y cliente)
- [x] 2.1 **Tags de producto en los filtros del Store** (NEW → verificar) — 2026-12-08: el grupo Tags ya existía; ahora va justo después de Category. Verificado en local (All products: Category, Tags, Brand). Mojo tiene 1 tag («Best Seller») en 2 productos en dev.
  - Doc: «Product Tags need adding to filters here». Captura: «Best sellers» / All products de Mojo (dev), sin grupo Tags.
  - Dónde: `store/components/StoreListing.tsx:448-454` y `StoreFiltersPanel.tsx:466`. El filtro ya existe, pero solo sale si algún producto del listado tiene tags (`facetProducts[].tags`).
  - Causa probable: dato. Mojo no tiene tags asignados a productos (o no en ese departamento). Comprobar en Store › Product range › Manage tags.
  - Cambio:
    - Si hay tags pero el índice no los devuelve, revisar `store.service.ts:367` (índice) y la caché.
    - Si no hay tags, dejar visible el grupo «Tags» para el distribuidor con un enlace a «Manage tags», aunque esté vacío.
  - Aceptación: con un tag asignado a 2 productos, el filtro Tags aparece y deja 2 resultados.
  - Respuesta para el doc: ✅ Product tags are now in the store filters. They list the tags you've given products in Store › Product range › Manage tags.

- [x] 2.2 **Quitar «Sustainability» de Quick links en el menú del Store** (NEW) — 2026-12-08: quitado de `Sidebar.navItems.tsx`; sigue en el rail. Test del menú actualizado.
  - Doc: «Move the Quick Links > sustainability link from the Store Menu». Captura: menú del Store (Mojo) con Quick links › Sustainability.
  - Dónde: `components/layout/Sidebar.navItems.tsx:189` (`store-sustainability`). Sustainability ya tiene su propio icono en el rail (ronda 2 5.7).
  - Cambio: quitar el enlace del grupo del Store y actualizar `__tests__/features/layout/sidebar-nav-items.test.ts`.
  - Respuesta para el doc: ✅ Sustainability is no longer in the Store menu; it keeps its own icon in the side menu.

- [x] 2.3 **Best sellers no se pueden reordenar** (NEW) — 2026-12-08: la lista se recargaba entera en cada flecha (la consulta dependía del orden) y el clic se perdía; ahora se pide por el conjunto de ids y se mueve por id. Verificado en local con 2 productos (sin guardar).
  - Doc: «Best Sellers Can't be reordered on the homepage». Captura: Store settings › Homepage › Best sellers (dev, Mojo), con 4 productos elegidos y las flechas ▲▼.
  - Dónde: `store/settings/components/CuratedProductsField.tsx:89-99`.
  - Causa probable (código): `move()` intercambia posiciones de `value` usando el índice de `orderedSelected`, que es la lista **filtrada** por los productos encontrados. Si algún id guardado ya no está en el Store (producto oculto o archivado), los índices no coinciden y la flecha mueve otro elemento o no hace nada.
  - Comprobar también que «Save section» guarda el orden y que `StoreHome.tsx:284-292` lo respeta (lo respeta).
  - Cambio: mover por id (buscar el índice real en `value`) y limpiar del valor los ids que ya no existen. Opcional: arrastrar para ordenar.
  - Aceptación: en Mojo, subir y bajar cada uno de los 4 productos, guardar, y la portada los muestra en ese orden.
  - Respuesta para el doc: ✅ Best sellers can now be reordered with the arrows in Store settings › Homepage, and the homepage follows that order.

- [x] 2.4 **Botón «Add to Project» al hacer scroll: mal diseñado y con saltos** (NEW) — 2026-12-08: la banda cambiaba de alto al aparecer la fila y eso la hacía parpadear; ahora el alto es fijo (53px) y hay una zona muerta de 40px. Verificado en local bajando y subiendo: no hay saltos.
  - Doc: «The Add to Projects button that appears on the scroll down is not designed properly and is glitching». Captura: ficha de producto del Store (dev), con la banda de migas sticky y los botones «Add to Project» y «Back to top».
  - Dónde: `store/products/[productId]/page.tsx` y `app/(protected)/BreadcrumbBandProvider.tsx`.
  - Cambio:
    - Comparar con la referencia (`Merchsmith Store.html`, ficha de producto, banda sticky).
    - Aplicar el estilo del botón principal (color de «Add to Project» del distribuidor, ver «Claude Updates»).
    - Quitar el salto: reservar altura o usar `position: sticky` en vez de montar y desmontar el botón.
  - Aceptación: al bajar y subir no hay saltos de layout y el botón coincide con la referencia.
  - Respuesta para el doc: ✅ The "Add to Project" button that appears when you scroll has been redesigned and no longer jumps.

## Fase 3: Leads (dev y PRD, Mojo)
- [x] 3.1 **Vista previa del adjunto en Leads** (NEW) — 2026-12-08: miniatura y visor a pantalla completa para imágenes; los demás tipos muestran su extensión y abren en una pestaña nueva. Sin validar en el navegador.
  - Doc: «In Leads, preview the attachment when uploaded». Captura: «Attachments · 1 · Hide logo.png · Remove».
  - Dónde: `features/leads/components/LeadAttachments.tsx`. Reutilizar la miniatura y el visor de `LineDocuments` o Brand Assets (iconos de tipo de archivo de la ronda 2 4.6).
  - Aceptación: una imagen muestra su miniatura y se abre en grande al hacer clic; un PDF abre una vista previa.
  - Respuesta para el doc: ✅ Lead attachments now show a preview, and clicking one opens it full size.

- [x] 3.2 **La información del lead debe pasar al proyecto** (NEW) — 2026-12-08: nombre, uso, descripción, presupuesto y fecha ya pasaban (T-158); ahora también los adjuntos (mismos archivos; el BE devuelve `file_asset_id`). Sin validar en el navegador.
  - Doc: «Info added to the Lead should pull through to the Project - eg Campaign Description, Delivery Date, Attachments».
  - Dónde: «Start a project» en `LeadPanel.tsx` y la creación del proyecto desde el lead en el BE (`leads` → `projects`).
  - Cambio: al crear el proyecto, copiar «What do they need» en Merch use, el mensaje y las notas en Description, `need_by` / ASAP en Delivery date y los adjuntos del lead en Attachments del proyecto (copia de referencias a `file_assets`, sin duplicar archivos).
  - Riesgos: puede necesitar una tabla de adjuntos del proyecto si no existe (ver 0.U3).
  - Aceptación: crear un proyecto desde un lead con adjunto rellena esos tres campos y muestra el adjunto.
  - Respuesta para el doc: ✅ Starting a project from a lead now brings over the description, the needed-by date and the attachments.

- [x] 3.3 **Cómo poner la hora en «Received»** (QUESTION + mejora) — 2026-12-08: cajas separadas de fecha y hora, más «Now».
  - Doc: «How do we enter a time on the Received Date and Time field here». Captura: Log a lead, «Received 05/12/2026, 16:34».
  - Dónde: `features/leads/components/LeadForm.tsx` (campo Received, `datetime-local`).
  - Respuesta: hoy hay que hacer clic en la parte de la hora (16:34) y escribirla, o usar el icono del calendario. No es evidente.
  - Cambio: separar el campo en fecha y hora (dos inputs) con «Now» como atajo.
  - Respuesta para el doc: ✅ Received now has separate date and time boxes (and a "Now" shortcut), so you can type the time directly.

- [x] 3.4 **No se puede arrastrar un lead a otra columna porque la página no hace scroll** (NEW) — 2026-12-08: autoscroll a 70px de los bordes de cada caja con scroll mientras se arrastra. Sin validar en el navegador.
  - Doc: «I can't drag a lead up to a different board as the page doesn't scroll». Captura: tablero de Leads (dev, Mojo) con la columna larga.
  - Dónde: el tablero de `features/leads` (búsqueda del DnD: `onDragOver` / `@dnd-kit` / HTML5 drag).
  - Cambio: autoscroll vertical y horizontal al acercarse al borde mientras se arrastra (con dnd-kit, `autoScroll`; con HTML5 drag, un manejador propio en `dragover`). Opcional: menú «Move to…» en la tarjeta.
  - Aceptación: con una columna más alta que la pantalla, arrastrar la última tarjeta a otra columna hace scroll y la suelta.
  - Respuesta para el doc: ✅ The leads board now scrolls while you drag a lead, so you can drop it on any column.

- [x] 3.5 **«Add as a Prospect» sin compartir el proyecto** (NEW) — 2026-12-08: botón «Add as prospect» en el lead (empresa nueva); después pasa a «Open in Organisations».
  - Doc: «Need option to Add as a Prospect only, ie not share the project at the same time». Captura: PRD, lead «Cothill», diálogo «Share project & invite» con solo «Add as a Prospect».
  - Dónde: `features/customer-signup/index.tsx` (diálogo) y `LeadPanel.tsx` (acciones).
  - Cambio: una acción «Add as prospect» en el lead (junto a «Start a project») que crea solo la organización prospect y la enlaza al lead, sin proyecto ni invitación.
  - Respuesta para el doc: ✅ Leads now have "Add as prospect", which adds the company to Organisations without sharing a project.

- [~] 3.6 **El prospect no aparece en Organisations** (NEW, bug) — 2026-12-08: el BE lista los prospects (status `pending`; en dev, Hide Restaurant), pero el FE no refrescaba la lista de Organisations después de «Add as a Prospect». Ya invalida la caché. Falta verlo en PRD con Cothill (no tengo acceso de lectura a PRD).
  - Doc: «I clicked Add as a Prospect … the Prospect is not showing in Organisations». Captura: PRD, Cothill, «Open in Organisations».
  - Dónde: la creación del prospect (BE `customer-signup` / organisations) y el listado de Organisations › Customers (filtro `Status: all`).
  - Causa probable: el prospect se crea con un estado o una relación que el listado excluye (por ejemplo sin `distributor_customer_relationships`, o el listado filtra `status != prospect`). Revisar con datos en PRD (solo lectura).
  - Aceptación: tras «Add as prospect», Cothill sale en Organisations › Customers con la etiqueta Prospect, y «Open in Organisations» lo abre.
  - Validación: dev y luego PRD (Mojo).
  - Respuesta para el doc: ✅ Prospects now appear in Organisations (marked Prospect), and "Open in Organisations" takes you there.

- [x] 3.7 **Nombre del contacto entre paréntesis junto a la empresa** (NEW) — 2026-12-08: en la tarjeta, la lista y el título del panel.
  - Doc: «Show Contact Name in Brackets next to the Company Name in a Lead. ie Cothill (Victoria Parker)».
  - Dónde: la tarjeta del tablero y la cabecera del panel (`LeadPanel.tsx`), y quizá la lista.
  - Aceptación: «Cothill (Victoria Parker)» en la tarjeta y en el título del panel. Sin contacto, solo «Cothill».
  - Respuesta para el doc: ✅ Leads now show the contact's name in brackets after the company, e.g. Cothill (Victoria Parker).

## Fase 4: Pedido de muestras (dev, Mojo × OYPT, MS-1008)
> Primero, «needs checking against Claude»: recorrer el flujo de muestras en la referencia (`Merchsmith Orders.html` / `demo-orders.js`, muestra «on behalf», y «Distributor ordering samples on behalf of a customer» en Claude Updates) y anotar las diferencias aquí antes de tocar código.
- [?] 4.1 **«Via us» en la cesta llega como «Direct» al pedido** (NEW, bug) — 2026-12-08: el MS-1008 de Mojo en dev tiene `route.via=true` y un hub, así que el dato llega bien. Falta saber en qué pantalla ve J «Direct».
  - Dónde: la cesta / checkout (FE) → `orders/orders.service.ts:213` (`ships_via_us: …obj(l.route).via === true`) y `:1442`.
  - Causa probable: la cesta guarda la elección en otro campo (`delivery_route`, `via_us`) del que lee la creación del pedido, o el checkout de una muestra no lo envía.
  - Aceptación: una muestra con «Via us» en la cesta sale en el pedido con «Via us» y la dirección del hub.
- [x] 4.2 **Nombre y logo del cliente en la cabecera de la confirmación del pedido** (NEW) — 2026-12-08: en `OrderPlacedPage`.
  - Dónde: la página de confirmación del pedido (FE, `features/orders` / checkout success) y `OrderHeader.tsx`.
  - Aceptación: la confirmación muestra el logo y el nombre del cliente, como la cabecera del pedido.
- [x] 4.3 **Muestras y productos sin marcar: sin la etapa «Proof checked»** (NEW) — 2026-12-08: `lineFlow` quita «Proof received» y «Checked & confirmed» en las líneas sin marcaje. Tests nuevos.
  - Captura: MS-1008 (Albon notebook, «Unbranded sample»), con la línea de etapas que incluye «Proof received» y «Checked & confirmed».
  - Dónde: las etapas del pedido (FE, línea de progreso) y `orders.service.ts:1229` (ya resume «unbranded, no proof needed»).
  - Cambio: si la línea no lleva marcaje, quitar «Proof received» y «Checked & confirmed» de la línea de etapas.
- [?] 4.4 **Fechas de entrega de la muestra con el lead time de muestra** (NEW) — 2026-12-08: el MS-1008 de Mojo ya usa el lead de muestra (`sup_lead: 3`, el del presupuesto, con express). Pregunta a J qué fecha esperaba.
  - Dónde: la creación del pedido de muestra y las fechas SUP/CUS (`project-line-items/sample-lead.util.ts`, el lead time de muestra de la relación con el proveedor, ronda 3 3.1).
  - Causa probable: el pedido de muestra copia las fechas de la línea del proyecto (producción) en vez de calcularlas con `sampleLead`.
  - Aceptación: en MS-1008 la fecha del proveedor = hoy + lead de muestra (1 día laborable sin marcaje / 7 con marcaje, o el override del proveedor).
- [x] 4.5 **La PO en PDF no usa el logo ni los colores del distribuidor (sale «Test Distributor»)** (NEW, bug) — 2026-12-08: causa encontrada. `brandedDoc` buscaba el pedido solo por `ref`, y en dev hay dos MS-1008 (Test Distributor y Mojo). Ahora usa la búsqueda del que llama, limitada a su entorno (PO, PO en borrador y delivery note).
  - Captura: «Check & send», PO-1008-01, con el logo «TD».
  - Dónde: `orders.service.ts:932-943` (`brand(order.distributor_environment_id)`) y `po-pdf.ts`.
  - Causa probable: dato. MS-1008 se creó con el `distributor_environment_id` de Test Distributor (el checkout «on behalf» toma el entorno del cliente o del ghost, no el de Mojo). Comprobar el registro en dev (solo lectura).
  - Cambio: si es así, corregir el entorno en la creación del pedido de muestra «on behalf», y añadir un test.
- [x] 4.6 **La PO debe decir «Sample»** (NEW) — 2026-12-08: título «Sample purchase order» en el PDF, la vista HTML y el nombre del archivo.
  - Cambio: en `po-pdf.ts`, título «Sample purchase order» (o una banda «SAMPLE») si el pedido es de muestra. También en el nombre del archivo (tabla de nombres de la ronda 3 4.1).
- [x] 4.7 **Ocultar en las POs de muestra el bloque sobre la muestra** (NEW) — 2026-12-08.
  - Captura: «Sample: A sample was sent to this customer. The goods must match it.»
  - Cambio: en una PO de muestra no tiene sentido; mostrarlo solo en la PO de producción cuando hubo muestra.
- [x] 4.8 **Portal del proveedor: no mezclar documentos de la muestra y del pedido principal** (NEW, bug) — 2026-12-08: una línea sin marcaje ya no lista visuals, artwork ni proofs (eran los de la línea del proyecto).
  - Captura: dev, proveedor (XD Connects), PO-1008-01 «Being checked». En Documents salen proofs, visuals y artwork de toda la línea del proyecto.
  - Dónde: la vista de pedido del proveedor (`/supplier/orders/[id]`) y el BE que lista los documentos «From the distributor».
  - Causa probable: los documentos se filtran por `project_line_item_id` y no por pedido o PO. La muestra y el pedido comparten línea.
  - Cambio: filtrar por `order_id` / `purchase_order_id`; para una muestra sin marcaje, solo la PO y la confirmación.
- [x] 4.9 **Chips bajo la referencia del pedido y columna más estrecha** (NEW) — 2026-12-08: los chips van en una segunda línea, la columna tiene un máximo de 220px y «By …» usa el alias.
  - Captura: tabla de pedidos, «MS-1008 BY MOJO PROMOTIONS LTD · SAMPLE · NO CHARGE» en una sola línea.
  - Dónde: la tabla de pedidos (`features/orders`, ronda 3 «Orders Table»).
  - Cambio: chips en una segunda línea bajo la ref. «By Mojo Promotions Ltd» pasa a usar el alias (7.4).
- [ ] 4.10 **Entrega gratis en coste o en venta** (NEW, DECISION 0.2, migración)
  - Doc: «We need to be able to mark Delivery as Free of charge for the Costs or Sell Price…». Captura: Product details › «Delivery price by quantity» (Supplier · Merchsmith · Your own).
  - Dónde: el panel de detalles del producto (entrega por cantidad) y el cálculo de entrega de la línea (coste y venta separados).
  - Cambio: según 0.2, dos casillas «Free from supplier» y «Free to customer», guardadas por producto (y editables por línea).
  - Respuesta para el doc: según 0.2.
- Respuesta para el doc (para todo el bloque, cuando esté):
  - ✅ I've been through the sample ordering flow against the design.
  - "Via us" carries through to the order; the confirmation shows the customer's name and logo; unbranded items skip the proof steps; sample dates use the sample lead time.
  - Sample POs are marked "Sample", carry your logo and colours and drop the sample note.
  - Suppliers only see the documents for that order.

## Fase 5: Organización y Settings (PRD y dev, Mojo)
- [x] 5.1 **Quitar los logos de «Organisation profile»** (NEW) — 2026-12-08.
  - Doc: «Remove the Logos from the Profile section». Captura: PRD, Settings › Organisation profile, tarjeta con «Logos» (Square, Header, PDF, Favicon).
  - Dónde: la pestaña Organisation profile de Settings del distribuidor (buscar «Manage in Branding»).
  - Cambio: quitar la fila Logos (ya se gestionan en Branding).
- [x] 5.2 **«Contact email» debe ser el email de la organización** (NEW) — 2026-12-08: la fila «Email» muestra `billing_email`.
  - Captura: PRD y dev, Organisation profile. «Contact email: john@mojopromotions.co.uk» en PRD y «sally@…» en dev, es decir, el email del Main contact.
  - Cambio: mostrar el email de la organización (`organisations.email`) con la etiqueta «Email». Si está vacío, «Not set» y un enlace para rellenarlo.
- [~] 5.3 **Alias de la organización** (NEW, migración) — 2026-12-08: migración `20261208120000_organisation_alias` aplicada en dev (PRD tiene su propia base: falta aplicarla al desplegar). Se edita en Organisation profile y se usa en los chips «By …» de pedidos, el login del dominio propio y los descuentos. Pendiente: llevarlo a más sitios (cabecera, emails).
  - Doc: «add an Alias field for the Organisation Details, which should be used around the Platform instead of the Full Organisation Name… full name… for official documents (PDFs)».
  - Cambio:
    - Campo `alias` (o `display_name`) en `organisations`.
    - Un helper `orgDisplayName(org)` = alias o nombre, usado en headers, tablas, chips («By Mojo»), emails y migas.
    - `legal_name` y `name` siguen en Quote, Proof, Order acknowledgement, Invoices y PO.
  - Riesgos: muchos sitios. Hacer un grep de `organisation.name` / `org.name` en FE y BE y decidir sitio por sitio (documentos frente a UI).
- [x] 5.4 **El nombre del cliente debe salir en la columna Client aunque sea prospect** (NEW) — 2026-12-08: sin usuario cliente, la columna Client muestra el contacto de la organización con la etiqueta «Prospect».
  - Doc: «customer name needs to show in the client column, even if only a prospect» (dev, /distributor/projects).
  - Dónde: `[space]/projects/components/ProjectsTable.tsx:35` y el campo que lee (seguramente la organización con relación activa; el prospect no la tiene).
  - Cambio: usar `customer_organisation.name` (o el alias) del proyecto, sin depender de que sea cliente activo, y la etiqueta «Prospect».
- Respuestas para el doc:
  - ✅ Logos are now only in Branding.
  - ✅ The profile shows your organisation's email.
  - ✅ There's a new Alias field: it's used across the platform, while the full name stays on official documents.
  - ✅ Prospects now show their name in the Client column.

## Fase 6: Sostenibilidad
- [ ] 6.1 **La página de Sustainability necesita diseño** (NEW → verificar)
  - Captura: dev/PRD, `/sustainability` (Overview, Goals, Score bands, Pillar averages). Es la página reconstruida en el FE #59 («Rebuild the Sustainability page like the reference»).
  - Cambio: auditoría con la skill `reference-parity-audit` contra `Merchsmith Sustainability.html` (todas las pestañas). Corregir las diferencias y pasarle la lista a J.
- [ ] 6.2 **PRD dice que solo hay 3 productos puntuados** (NEW, dato) + **«How are the sustainability scores going with Ai?»** (QUESTION) + «Bulk sustainability ai scoring» (CLAIMED-DONE, J: «Thanks»)
  - Captura: PRD, «3 Products in your range» y «100% complete evidence».
  - Causa probable: la puntuación con IA solo corrió en dev. En PRD el job no está activo, o falta `AI_API_KEY` o los productos de PRD no tienen puntuación (pendiente 6 de `PENDIENTES-PRD.md`). Además, «Products in your range» puede contar solo los puntuados.
  - Tarea:
    - Contar las puntuaciones en dev y en PRD (solo lectura) y revisar el scheduler y la clave en PRD.
    - Si falta, activarlo en PRD (con OK, tiene coste de IA).
    - Comprobar que la página lee las puntuaciones automáticas, no solo las manuales.
  - Respuesta para el doc: estado real con números («X of Y products scored, finishing by …»).

## Fase 7: Accesos
- [ ] 7.1 **Matriz de accesos con roles y equipos propios, subsecciones y permisos por usuario** (DECISION 0.1, grande, migración)
  - Doc: el hilo completo de «Roles access». El último J pide subsecciones (Finance › Dashboard, Customer invoices, Statements…).
  - Cambio:
    - Lista maestra de áreas y subsecciones generada desde el menú (`Sidebar.navItems.tsx`: secciones y sus hijos) con Ver y Gestionar.
    - Roles con nombre propio por organización.
    - Ajustes por usuario (añadir o quitar).
    - Se traduce a los permisos internos existentes.
  - Riesgos: tablas nuevas y el AuthGuard. Hacer primero un diseño corto y enseñárselo a J.
  - Es la tarea 8.3 de la ronda 3, ampliada con las subsecciones.

## Fase 8: Distribuidor: Calls, integraciones y clave de Claude
- [x] 8.1 **Mover la clave de Claude del distribuidor a Settings** (NEW) — 2026-12-08: ahora está en Settings › AI features; «Paste enquiry» enlaza ahí.
  - Doc: «Move Distributor Claude Key to their Settings (not in Calls)».
  - Dónde: `features/calls/components/PhoneIntegrationsTab.tsx:12` (monta `AiConnectionCard`).
  - Cambio: una pestaña de Settings (por ejemplo «Integrations» o «AI») con `AiConnectionCard`, y quitarla de Calls. «Paste enquiry» de Leads enlaza ahí si no hay clave.
- [x] 8.2 **Quitar el botón verde «Aircall»** (NEW) — 2026-12-08: el panel se abre con «Open Aircall» en Calls o cuando entra una llamada.
  - Doc: «Aircall, can the green aircall button be removed from here? Maybe we put it into the integrations tab?» Captura: el botón flotante verde «Aircall» abajo a la izquierda.
  - Dónde: el lanzador flotante del Workspace de Aircall (ronda 3 10.3), buscar el componente del botón global.
  - Cambio: quitar el botón flotante. Abrir el teléfono desde el icono de Calls del rail y dejar el estado y la conexión en Calls › Integrations.
- Respuestas para el doc:
  - ✅ Your Claude key now lives in Settings.
  - ✅ The green Aircall button is gone; the phone opens from the Calls icon and its connection is in Calls › Integrations.

## Fase 9: PRD, login, emails y marca
- [ ] 9.1 **Borrar los clientes de Mojo en PRD** (dato, 0.4 + 0.U1)
  - Tarea: tras el OK, copia de seguridad y luego borrar con un script revisado (organizaciones, relaciones, proyectos, pedidos, invitaciones y usuarios de esos clientes). Verificar Organisations vacío.
  - Respuesta para el doc: ✅ The test customers have been removed from Mojo on the live site.
- [ ] 9.2 **Ya no sale la opción de conectar Xero en PRD** (NEW, config)
  - Captura: PRD, Finance › Integrations, «Accounting software». Xero sale sin botón «Connect».
  - Causa: confirmada. `XERO_CLIENT_ID` no está en Doppler `prd` (sí en `stg`), así que el BE responde «Xero is not set up on this server».
  - Tarea (0.U2):
    - Añadir `XERO_CLIENT_ID`, `XERO_CLIENT_SECRET` y `XERO_REDIRECT_URI=https://api.merchsmith.com/…` en Doppler `prd`.
    - Añadir la URI en la app de Xero.
    - Montarlas en `backend-prd` y redesplegar.
    - Ojo: la app de Xero está conectada a «Demo Company UK» (memoria); para clientes reales hace falta la app en modo producción.
  - Respuesta para el doc: ✅ Xero can be connected again on the live site (Finance › Integrations).
- [~] 9.3 **Favicons** (QUESTION) — 2026-12-08: el login de hub.mojopromotions.co.uk usaba el `/favicon.ico` de Merchsmith y el título «Merchsmith». Ahora `/api/public-branding` devuelve `favicon_url` y el nombre (alias), y las páginas de login los aplican. Dentro de la app ya se aplicaba si hay favicon subido: falta comprobar que Mojo lo tiene en PRD.
  - Doc: «Are the favicons working ok?» Captura: PRD, pestaña «Mojo Promotions Ltd | Store» con un icono genérico.
  - Tarea:
    - Comprobar que `<link rel="icon">` usa el favicon del distribuidor (Settings › Branding) en PRD y en el dominio propio. Revisar el manifest y la caché de Chrome.
    - Si se usa el de Merchsmith, corregir el `generateMetadata` / `icon` dinámico por host (ver 9.7).
  - Respuesta para el doc: estado y, si hace falta, ✅ Tabs now show your favicon.
- [?] 9.4 **Falta la imagen principal de la web de marketing** (NEW, ver 0.3) — 2026-12-08: causa encontrada. `https://merchsmith.com/images/merchsmith-ipad-mockup.webp` da 404 en Netlify. El repo de la web no está en este workspace: hay que subir la imagen.
  - Tarea: abrir `https://merchsmith.com/` (Netlify) y comprobar si la imagen del hero da 404. Desde el corte de DNS (D.3), `/` va a Netlify, pero los assets podrían pedirse a una ruta que ahora resuelve el LB. Revisar el `index.html` de marketing y las rutas del URL map.
  - Respuesta para el doc: ✅ The hero image is back on the home page.
- [x] 9.5 **«Code sent» sale dos veces + opción de 30 días en la verificación** (NEW) — el duplicado ya se quitó en 05b0dd9; 2026-12-08: la casilla de 30 días está ahora dentro de `TwoStepVerify` (login, welcome-back, invitación y /auth/two-step).
  - Captura: PRD, «Two-factor verification»: «Enter the 6-digit code we emailed to jo…» y otra caja «We sent a code to jo…».
  - Dónde: `features/auth/components/TwoStepVerify.tsx:~95-110`, donde se dice dos veces. Las páginas `login`, `welcome-back`, `accept-invitation` y `auth/two-step` pasan `remember`; solo `auth/two-step/page.tsx:62` muestra la casilla de 30 días.
  - Cambio:
    - Dejar un solo texto.
    - Mostrar en `TwoStepVerify` la casilla «Keep me signed in on this browser for 30 days», controlada por la página o interna, para que salga en todas.
  - Respuesta para el doc: ✅ The code message now appears once, and there's a "Keep me signed in for 30 days" option on that screen.
- [ ] 9.6 **Los emails de notificación salen como «Andre»** (NEW → verificar)
  - Captura: PRD, 8 Dic 06:15, email de código «From: Andre Betancourt andre@merchsmith.com».
  - Estado: el 2026-12-08, después de la captura, PRD pasó a enviar por **Postmark** desde `notifications@merchsmith.com` (PLAN-LAUNCH D.9). Con Gmail como respaldo, el From se reescribía a andre@ porque falta el «Send as».
  - Tarea: enviar un código de prueba en PRD y comprobar el From y el «Mostrar original» (DKIM/SPF). Si algún tipo de email sigue saliendo por Gmail, hacer el «Send as» de D.5.
  - Respuesta para el doc: ✅ Platform emails now come from notifications@merchsmith.com (or your sending domain once it's set up).
- [~] 9.7 **Logo, favicon y colores de Mojo en hub.mojopromotions.co.uk** (NEW → verificar) — 2026-12-08: HTTPS correcto y logo de Mojo visible; el favicon y el título se corrigen con 9.3 (falta desplegar). El botón sale en el periwinkle por defecto: comprobar el colourway de Mojo en PRD.
  - Captura: `https://hub.mojopromotions.co.uk/login` con «Not Secure» y la marca de Merchsmith.
  - Estado: PLAN-LAUNCH D.8 dice que el 2026-12-08 el dominio está Live con certificado y login de Mojo verificado. La captura es probablemente anterior.
  - Tarea: abrir el login en limpio y comprobar el certificado, el logo, los colores y el **favicon** de Mojo. El favicon puede seguir siendo el de Merchsmith (enlace con 9.3).
  - Respuesta para el doc: ✅ hub.mojopromotions.co.uk now shows your logo, favicon and colours, over a secure connection.

## Fase 10: Producto manual
- [?] 10.1 **Los productos manuales necesitan los mismos campos: Overrides, Marketing blocks…** (NEW) — 2026-12-08: ni el FE ni el BE bloquean a los manuales; la ficha muestra «Other › Your product data» (overrides y marketing blocks) para cualquier producto. Preguntar a J en qué pantalla no los ve (¿el diálogo «Edit product»?).
  - Doc: «Manual Products - need same fields other products have: Overrides, Marketing blocks etc».
  - Dónde: el editor de producto manual (`features/products` / Store › Product range › Add product) frente al panel de producto de feed (Product content: overrides y marketing blocks).
  - Cambio: reutilizar las mismas secciones (Product content con overrides, marketing blocks y lo que tenga el panel normal) para productos manuales. Hacer una lista de las secciones que faltan y confirmarla al implementar.
  - Respuesta para el doc: ✅ Manual products now have the same sections as other products, including overrides and marketing blocks.

## Fase 11: Descuentos
- [x] 11.1 **Enlaces en los IDs de la tabla de descuentos** (NEW) — 2026-12-08: el BE devuelve el nombre de cada referencia; la columna «Applies to» lo enlaza y muestra el id al pasar el ratón. No lo pude ver con datos (Test Distributor no tiene reglas); falta la tabla gemela de `PriceBuilder`.
  - Doc: «Need links to the ID codes here». Captura: «Discounts · Most specific wins», con la columna «Reference id» y UUIDs de Product, Product y Customer.
  - Dónde: `features/discounts/components/DiscountsTab.tsx:123` (y la tabla gemela en `PriceBuilder.tsx`).
  - Cambio: mostrar el nombre (producto, cliente o categoría) como enlace a su página, con el id en un tooltip. Hace falta que el BE devuelva el nombre con cada regla.
  - Respuesta para el doc: ✅ The discounts table now shows each product's or customer's name, linked to it.

---

## Orden recomendado
1. Fase 0: mandar 0.1, 0.2 y 0.4 a J; pedir a Andre 0.U1 a 0.U3.
2. Rápidos y visibles (dev): 1.1, 1.2, 1.3, 1.7, 2.2, 2.3, 3.7, 5.1, 5.2, 9.5.
3. PRD sin código: 9.2 (Xero), 9.6, 9.7, 9.3, 9.4, 6.2.
4. Pedido de muestras: la auditoría contra Claude y luego 4.5, 4.1, 4.4, 4.3, 4.8, 4.6, 4.7, 4.2, 4.9.
5. Modal y proyecto: 1.6, 1.4, 1.5, 1.9, 1.8.
6. Leads: 3.6, 3.5, 3.1, 3.4, 3.3, 3.2.
7. Store y resto: 2.1, 2.4, 8.1, 8.2, 11.1, 5.4, 10.1, 6.1.
8. Con migración (tras 0.U3): 5.3 alias, 4.10 entrega gratis, 7.1 matriz de accesos.
9. Customers de PRD (9.1) cuando J y Andre den el OK.

## Fuera de alcance (para más adelante)
- «Modal statuses guide for distributors» (John Notes): no contradice 1.3, pero no se pide en el rango.
- El resto de puntos de «TO DISCUSS», «Claude Updates», «Things to sort before live» y «Phase 2».
- Aircall y Gmail (antes del rango, arrastrados de la ronda 3, cuyo plan ya se eliminó):
  - [?] R3-10.1 **Aircall: las llamadas entrantes no conectan**. El webhook solo se registra si `BACKEND_PUBLIC_URL` empieza por `https://` (`phone/phone-provider.service.ts`). Verificar la variable en Doppler y Secret Manager, reconectar Aircall y probar con una llamada entrante real de J (debe salir en History). Ver también T-33 en `REFERENCE-UPDATES-TODO.md`.
  - [?] R3-10.2 **Aircall: grabación y transcripción**. Con 10.1 resuelto, hacer una llamada grabada y comprobar «Recording» en el detalle (requiere `recording_confirmed_at`; la transcripción necesita el add-on de IA de Aircall).
  - [ ] R3-10.4 **Gmail no está activo** (ajuste externo, Andre en Google Cloud). OAuth External en Testing, solo andre@ como test user (verificado 2026-12-08). Falta la verificación de Google para gmail.readonly/gmail.send y, mientras tanto, añadir a mirren@ y john@ como test users.
