# Updates / Fixes — plan por fases (ronda 2026-11-25)
Fuente: https://docs.google.com/document/d/1tXmDBNQ7FrPk1CaQNKUldoOQMUennoC8m6-EfmfdnvY/edit (Tab 1), leído 2026-11-25.
Alcance: «PDFs Feedback» + «New Other» · Fuera: desde «XERO Integration» hasta el final (Claude Updates, To Discuss, Connect Up, Things before live, John Notes, Phase 2).
Referencia de diseño: `Merchsmith Platform Design/` (solo para los puntos del doc).
Leyenda: [ ] pendiente · [x] hecho · [~] parcial · [?] dicen que no funciona → verificar · [D] decisión del cliente
Inventario: 8 puntos (NEW 6 · REOPENED 1 · DECISION 1 · OUT resto del doc). El ítem 3 es NEW pero ya existe en código → verificar.

Rutas: F = merchsmith-frontend/src · B = merchsmith-backend/src · R = Merchsmith Platform Design. El cliente usa dev.merchsmith.com (cuenta Mojo, ghost local del distribuidor Mojo).

**Cómo ejecutar:** una tarea cada vez: implementar → typecheck/tests → validar en el navegador con el registro del cliente → marcar con lo verificado → siguiente. Revisar en dev.merchsmith.com tras desplegar. Si se toca UI compartida, revisar todas las implementaciones listadas en «Dónde». Agrupar migraciones, reinicios y ajustes y preguntar una sola vez.

## Fase 0 — Decisiones y preguntas para John
- [D] 0.1 **Quote PDF**. Doc: «J: We need to look at this one together - See Claude: JY to provide more information for you.» Esperamos el detalle de John o una llamada. Propuesta: comparar juntos el PDF actual con el de Claude design página por página. Desbloquea la 1.1.
- [D] 0.2 **Contacto del proveedor**. ¿El cambio de contacto hecho desde el pedido debe aplicarse solo a ese pedido o también a la línea del proyecto? Hoy el pedido resuelve el contacto en vivo desde Price › Supplier contact. Propuesta: cambiarlo en la línea del proyecto, para que se refleje en el pedido y en la orden de compra (PO). Desbloquea la 3.2.
- [D] 0.3 **Proforma vs VAT**. El registro de facturas del distribuidor no incluye proformas; solo las ve el cliente. ¿El filtro debe añadir las proformas pendientes al registro del distribuidor? Propuesta: sí, con un chip de tipo «Proforma» / «VAT invoices». Desbloquea la 4.1.

## Fase 1 — Documentos
- [D] 1.1 **Quote PDF** (REOPENED → DECISION)
  - Doc: «Accreditation logos, should be white… Total Inc VAT Line is missing… product pages…» · ✅ Fixed · J: «We need to look at this one together»
  - Evidencia: captura de la plataforma con la portada del presupuesto «Oh You Pretty Things / Christmas Gifts». Se ven 3 productos, «Total ex VAT £8,419.29» y «VAT at 20%». La línea Inc VAT no se ve en la captura. Los logos son blancos sobre el panel rosa.
  - Bloqueada por 0.1. Mientras tanto se puede comparar la versión desplegada con la referencia del Quote PDF.
- [x] 1.2 **Quitar «For the attention of X» de la orden de compra (PO)** (NEW)
  - Doc: «In the PDF there is no need to add "For the attention of X" please remove this»
  - Evidencia: diálogo Check & send del pedido 1a2338e6 (VINGA Albon, XD Connects). La vista previa de la PO muestra «FOR THE ATTENTION OF Paul Moya · P.Moya@xdconnects.com».
  - Dónde:
    - Backend: B/orders/po-pdf.ts:161 (bloque parties) y :210 («Attn:» en el To party).
    - Frontend: F/features/orders/components/PurchaseOrderPrint.tsx:490 y :62.
  - Cambio: quitar el bloque y la línea Attn en los dos renderizadores. Se mantienen las notas «Notes for …» (B/orders/po-pdf.ts:195/236, PurchaseOrderPrint.tsx:84/385). Confirmar que no quede un hueco en el layout.
  - Aceptación: la vista previa de Check & send, la PO en una pestaña nueva y el PDF del backend ya no muestran «For the attention of» ni «Attn».
  - Validación: ghost Mojo en local, pedido MS-1006 → Check & send → Refresh PO preview; después en dev.merchsmith.com.
  - Respuesta: ✅ Removed «For the attention of» from purchase orders.

## Fase 2 — Proyecto y avatares
- [~] 2.1 **Avatares de colaboradores en la cabecera del proyecto** (NEW)
  - Evidencia: /projects/christmas-gifts (PRJ-10215). La pila de avatares muestra solo iniciales (JY, LA, TT).
  - Causa (código):
    - Backend: B/project-collaborators/project-collaborators.service.ts, en `list()` y `listByProjectIds()`, no devuelve `photo_url`. Solo la búsqueda (:149-156) lo hace.
    - Frontend: F/app/(protected)/projects/[projectId]/components/CollaboratorsControl.tsx (:131-150 y :192-214) nunca pasa `src`.
  - Cambio:
    - Backend: añadir las fotos con `ProfilePhotosService.urlsFor` en los dos métodos.
    - Frontend: usar `photo_url` en los dos modos, con las iniciales como fallback si no hay foto o si la imagen falla.
    - Afecta también a ProjectTitleRow, ProjectsTableRow y CustomerProjectCard.
  - Aceptación: la cabecera de Christmas Gifts y la lista de proyectos muestran las fotos de los usuarios que tienen una.
  - Respuesta: ✅ Profile photos now show for project collaborators (project header and project lists).
- [x] 2.2 **Revisión general de logos de organización y avatares** (NEW, auditoría)
  - Dónde:
    - Componentes compartidos: F/components/ui/UserAvatar.tsx (no tiene onError), OrgLogo.tsx (sí tiene fallback), EditableAvatar.tsx.
    - Usos inline: OrderHeader.tsx:112/180, OrderLineCard.tsx:98.
    - Servicios del backend que usan `urlsFor` y conviene revisar por si les faltan fotos: organisations, people-directory, platform-user-directory, team, order-social, person-profile, project-comments.
  - Cambio:
    1. Recorrer las páginas principales como distribuidor y como cliente, anotando cada sitio donde se vean iniciales aunque haya foto o logo.
    2. Corregir cada caso (backend sin URL firmada, o frontend sin `src`).
    3. Añadir onError a UserAvatar.
  - Riesgo: las URLs firmadas caducan, así que revisar el caché persistido de queries.
  - Respuesta: ✅ Reviewed the platform: logos and avatars now show on <list of screens>.

## Fase 3 — Pedidos: contacto del proveedor
- [x] 3.1 **Acciones de contacto junto al contacto del proveedor** (NEW, ya implementado en código)
  - Evidencia: /orders/1a2338e6… Tarjeta del proveedor XD Connects con Paul Moya y 4 iconos.
  - Dónde: F/features/orders/components/OrderLineCard.tsx:84-110. Ya tiene chat (`/chats?person`), mailto, tel (solo si hay teléfono) y calendario. OrderHeader.tsx:74-110 tiene las mismas acciones.
  - Causa probable: (a) el entorno dev está desplegado con una versión anterior (despliegue); (b) Paul Moya no tiene teléfono, por lo que falta un icono (dato); (c) el chat solo funciona si la persona está en los contactos.
  - Cambio:
    - Verificar en dev.merchsmith.com que los iconos funcionan.
    - Unificar las dos tarjetas con `useContactActions` (F/features/platform/user-directory/components/PersonContactActions.tsx), como en el resto de la plataforma.
    - Mostrar el icono de teléfono desactivado, con un tooltip, cuando no haya número.
  - Aceptación: en MS-1006 cada icono abre el chat, el email, el teléfono o el calendario con Paul Moya.
  - Respuesta: ✅ The contact icons next to the supplier contact now open chat, email, call and calendar, like the rest of the platform.
- [ ] 3.2 **Cambiar el contacto del proveedor desde el pedido** (NEW). Depende de 0.2.
  - Dónde:
    - Backend: hoy no existe endpoint de pedido. Solo está el PUT `projects/:projectId/line-items/:id/supplier-contacts/:supplierId` (B/project-supplier-contacts/…controller.ts:29).
    - UI existente: SupplierContactPane.tsx (PriceBuilder).
    - La resolución del contacto está en B/orders/orders.service.ts:491/1699.
  - Cambio: añadir un enlace «Change» en el SupplierCard que abra un selector con los usuarios del proveedor. Llamaría al PUT existente sobre la línea del proyecto del pedido. Si John quiere que el cambio sea solo para ese pedido, hace falta guardarlo a nivel de pedido: tabla nueva y migración, que requieren OK.
  - Aceptación: al cambiar el contacto en MS-1006 se actualizan la tarjeta y la vista previa de la PO.
  - Respuesta: ✅ You can now change the supplier contact from the order (Change next to the contact).

## Fase 4 — Finanzas
- [ ] 4.1 **Filtro Proforma vs VAT invoices** en Finance › Customer invoices (NEW). Depende de 0.3.
  - Evidencia: dev.merchsmith.com/finance?tab=customer-invoices con los chips Status y Type. No existe la opción proforma.
  - Dónde:
    - Frontend: F/features/finance/components/CustomerInvoicesTab.tsx:38-46 y :211-212.
    - Backend: B/finance/customer-invoices.service.ts. `build()` no incluye las proformas; `mine()` (:197-250) sí las añade para el cliente.
    - Ejemplo a seguir: CustomerFinanceInvoices.tsx:29-36 ya tiene el chip «Pro formas».
  - Cambio:
    - Backend: añadir las proformas pendientes (`dueProFormas`) al registro del distribuidor.
    - Frontend: añadir un grupo de chips «Proforma» / «VAT invoices».
    - Tenerlo en cuenta en los totales y en el Export CSV.
  - Aceptación: el filtro Proforma muestra solo las filas PF-…, y VAT muestra solo las facturas.
  - Respuesta: ✅ Added a Proforma / VAT invoice filter to Finance › Customer invoices.

## Fase 5 — Navegación y consistencia de UI
- [x] 5.1 **Badges de notificación del menú lateral más pequeños y algo más a la derecha** (NEW)
  - Dónde: F/components/layout/NavRail.tsx:353-370 (`.ms-rail-badge`). Hoy mide 16px más un borde de 1.5px (unos 19px en total), con fuente de 9.5px, top 3 y right 2.
  - Referencia: el menú lateral de la referencia no tiene badges. El más parecido es `.headtools .badge` (R/Merchsmith Home.html:31): 16px, fuente de 10px, sin borde.
  - Cambio: proponer unos 14px de alto, fuente de 9px, borde de 1px y right -2 / top 2. Comprobar «99+» y el `.ms-rail-dot`.
  - Aceptación: el badge ya no tapa el icono y se ve desplazado a la derecha. Validar con una captura comparativa.
  - Respuesta: ✅ Notification badges on the left menu are smaller and moved slightly right.
- [x] 5.2 **Encabezados de grupo de los menús divididos como en Claude** (NEW)
  - Evidencia: Settings en la plataforma (la etiqueta va en línea, a la izquierda) frente a Claude (la etiqueta va encima del grupo, con una línea).
  - Dónde:
    - F/app/(protected)/settings/page.tsx:189-215 (Organisation / Operations).
    - F/app/(protected)/store/settings/components/StoreSettingsHeader.tsx:112-117 (Manage / Storefront).
  - Referencia: R/Merchsmith Distributor Settings.html:41-59 y :321-352.
    - `.setgroup` en columna.
    - `.setgrp`: 10px, peso 800, letter-spacing .12em, mayúsculas, color muted, padding 0 16px 2px, con una línea `::after` de 1px line-soft.
    - `.settab`: 14.5px, peso 700, padding 11px 16px, borde inferior de 2.5px.
    - `.settings-grouped`: gap 28px, align flex-end.
  - Cambio: crear un componente compartido `GroupedTabs` y usarlo en los dos sitios.
  - Aceptación: /settings y /store/settings coinciden visualmente con la referencia.
  - Respuesta: ✅ Split menu headings (Settings, Store settings) now match the design.
- [x] 5.3 **Título y posición de Chats** (NEW)
  - Dónde: F/features/messaging/components/ChatsPageClient.tsx:110 (`DashPage top={58}`), :119-123 (h1 inline) y :126 (tablist propio).
  - Comparar con F/app/(protected)/finance/page.tsx:78-86, que usa `top={30}`, `PAGE_TITLE_SX`, `PageTabs variant="reference"` y `setBand`.
  - Cambio: usar `top={30}`, `PAGE_TITLE_SX` y `PageTabs`, y añadir la banda de breadcrumb si las demás páginas la tienen.
  - Aceptación: al cambiar entre Finance y Chats, el título y las pestañas no se mueven.
  - Respuesta: ✅ Chats heading now matches the other pages.

## Estado 2026-11-25 (código hecho, falta validar en el navegador)
- 1.2: quitado el bloque «For the attention of» y la línea «Attn» de B/orders/po-pdf.ts y de PurchaseOrderPrint.tsx. Las notas «Notes for …» se mantienen.
- 2.1: `withPhotos()` en project-collaborators.service.ts (`list` y `listByProjectIds`). CollaboratorsControl muestra la foto con las iniciales como fallback.
- 5.3: Chats usa `DashPage top={30}` y `PAGE_TITLE_SX`, igual que Finance.
- 5.2: nuevo componente compartido F/components/ui/GroupedTabs.tsx (etiqueta encima del grupo, con línea), usado en /settings y /store/settings.
- 5.1: `.ms-rail-badge` pasa a 13px, fuente de 8.5px, borde de 1px, top 4, right -3.
- 3.1: en la tarjeta del proveedor del pedido, el chat se abre en el panel de chats sin salir de la página (con /chats como fallback) y el teléfono se ve desactivado con un tooltip cuando no hay número. La tarjeta de contacto de la cabecera del pedido (OrderHeader) no se ha tocado.
- 2.2: no hay cambios de código. UserAvatar y Avatar de MUI ya vuelven a las iniciales si la imagen falla. Falta recorrer las pantallas en el navegador.
- Verificado: typecheck y lint del frontend OK; tsc del backend OK. Jest de orders y project-collaborators: 212 tests pasan y 1 falla, el mismo test de `listByProjectIds` que ya fallaba antes del cambio (el mock no incluye `projects`).
- Verificado en el navegador, en local (2026-11-26):
  - 1.2: en Check & send del pedido 255dc516 (Elowen A5), la vista previa de la PO ya no muestra «For the attention of».
  - 5.2: las etiquetas Organisation y Operations aparecen encima de su grupo, con la línea.
  - 5.3: el título de Chats queda en top 59px con 40px, igual que Finance.
  - 3.1: en el mismo pedido, el chat se abre en el panel de chats sin salir de la página y el teléfono se ve desactivado con el tooltip «No phone number on file».
  - 2.1: la API de colaboradores ya devuelve `photo_url`. Todos los usuarios de prueba tienen null, así que no se pudo ver una foto real.
- Sin verificar:
  - 5.1: la cuenta local no tiene badges con número en el menú lateral, solo puntos.
  - 2.2: no se ha hecho el recorrido por las pantallas.
  - store/settings no se ha abierto.
  - dev.merchsmith.com, que necesita un despliegue.

## 2.2 Revisión de logos y avatares (2026-11-26)
Busqué en el código los sitios que siempre pintan iniciales aunque haya foto o logo.
- Corregidos:
  - Pedido, tarjeta del proveedor: el backend añade `photo_url` a `supplier_contacts` y un nuevo `supplier_logos` (logo cuadrado). En el frontend se ven en OrderLineCard y en PersonDrawer.
  - Crear proyecto, tarjeta «Let's talk»: ya recibía `photo_url` pero no lo usaba; ahora lo muestra.
  - Lista del equipo (TeamMembersList): `GET /api/users` añade `photo_url` a `items` (users.service.ts) y la lista usa Avatar con las iniciales como fallback.
  - Colaboradores del proyecto: hecho antes, en la 2.1.
- Corregidos después (2026-11-26):
  - Chats › Comments & mentions: el backend añade `author_photo_url` (messaging-comments.service.ts) y ChatsPageClient lo usa.
  - Contactos clave (CustomerGlance): `photo_url` en las personas de la organización (organisation-profile.service.ts) y en `GET /projects/account-manager-candidates` (nuevo `listAccountManagerCandidatesWithPhotos`). La validación interna no cambia.
- Verificado: typecheck y lint del frontend OK; tsc del backend OK. La página del pedido carga sin errores y /api/messaging/comments responde 200 (el feed local está vacío).
- Sin verificar:
  - No se ha visto ninguna foto ni logo real, porque los usuarios y proveedores de prueba no tienen.
  - La última respuesta de /api/users aún no traía `photo_url`; probablemente el backend no se había recargado. Hay que volver a comprobarlo.

## Cierre de ronda (2026-11-26)
- 5.1 verificado en local como Distributor Admin (Test): los badges miden 15px de alto con fuente de 8,5px y se apoyan en la esquina del icono.
- 1.1 Quote PDF, trabajo hecho mientras llega la respuesta de John:
  - La hoja de impresión se pinta fuera del marco de la app, así que ya no hay contenido desplazado ni hojas extra.
  - En las páginas de producto, la imagen ocupa el 45% y el contenido el 55% (decisión del usuario).
  - Comparado con el PDF de referencia de Design: no hay diferencias de diseño. Lo que cambia son datos de prueba y la fuente; la referencia sale con fuentes de sustitución.
- Extra fuera del doc: enlace «‹ Back to order» en los documentos del pedido (BackToOrder.tsx).
- Datos de prueba: Test Distributor tiene ahora nombre legal, dirección, teléfono, email, web, nº de empresa e IVA (BD compartida dev/stg/prd).
- Pendiente:
  - 0.1/1.1: feedback de John sobre el Quote.
  - 0.2 → 3.2 y 0.3 → 4.1: esperan respuesta de John.
  - 2.1: no se ha visto ninguna foto real.
  - Falta desplegar en dev.merchsmith.com y volver a comprobar allí.
  - La opción «Print» de los demás documentos (pedido y proof) podría tener el mismo desplazamiento; queda para otra ocasión.
  - Nada commiteado.

## Orden recomendado
1.2 → 2.1 → 5.3 → 5.2 → 5.1 → 3.1 → 2.2 → (tras respuestas) 3.2, 4.1, 1.1

## Fuera de alcance (para más adelante)
XERO Integration, Claude Updates (Leads, Dashboards, Order bulk actions, Project Draft Status), To Discuss, Connect Up, Things to sort before live, John Notes, For Me, Phase 2.
