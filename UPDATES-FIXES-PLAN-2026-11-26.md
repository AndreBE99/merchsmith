# Updates / Fixes — plan por fases (ronda 2026-11-26)
Fuente: https://docs.google.com/document/d/1tXmDBNQ7FrPk1CaQNKUldoOQMUennoC8m6-EfmfdnvY/edit (Tab 1), leído 2026-11-26.
Alcance: desde «We need to check the data being inputted at the onboarding stage…» hasta antes de «XERO Integration». · Fuera: XERO Integration y todo lo posterior (Claude Updates, To Discuss, Connect Up, Things before live, John Notes, Phase 2). Lo anterior está en `UPDATES-FIXES-PLAN.md` (ronda cerrada).
Referencia de diseño: `Merchsmith Platform Design/` (solo para los puntos del doc).
Leyenda: [ ] pendiente · [x] hecho · [~] parcial · [?] dicen que no funciona → verificar · [D] decisión del cliente
Inventario: 12 puntos (NEW 11 · DECISION 1 · OUT resto del doc). El punto 2.1 ya está en código (commit dc29d6f) → falta desplegar y verificar.

Rutas: F = merchsmith-frontend/src · B = merchsmith-backend/src. El cliente usa dev.merchsmith.com (distribuidor demo «Hundo P Merch», cliente «Oh You Pretty Things», proyecto `christmas-gifts`).

**Cómo ejecutar:** una tarea cada vez: implementar → typecheck/tests → validar en el navegador con el registro del cliente → marcar con lo verificado → siguiente. Revisar en dev.merchsmith.com tras desplegar. Si se toca UI compartida, revisar todas las implementaciones de «Dónde». Agrupar migraciones, reinicios y ajustes y preguntar una sola vez.

## Fase 0 — Decisiones y preguntas para John
- [D] 0.1 **UI de los pasos de onboarding**. Doc: «Onboarding steps UI needs a big improvement… (I will work on this in claude)». Esperamos su diseño en Claude design. No hay tarea hasta entonces; la 1.1 solo arregla los datos.
- [D] 0.2 **Términos del cliente en el onboarding**. ¿El cliente debe aceptar los términos del distribuidor? Propuesta: si el distribuidor tiene documento de términos, se muestra una casilla; si no lo tiene, el paso solo informa y deja continuar. Desbloquea la 4.1 (la parte de que se pueda continuar se hace ya).

## Fase 1 — Onboarding del distribuidor (datos)
- [ ] 1.1 **Los datos del alta no llegan a la cuenta ni a los pasos de onboarding** (NEW)
  - Doc: «I've created a new Demo Distributor called Hundo P Merch, however the logo, brand colours, address, main contact etc did not pull through… It should also pull through to the Onboarding Steps»
  - Evidencia: capturas de dev.merchsmith.com/onboarding como Harry (Hundo P Merch): «Getting started» y paso 4 de 6 «Plan & terms» (Growth, £750, 8 seats).
  - Dónde:
    - Alta: B/platform-distributor-environments/dto/invite-distributor.dto.ts y platform-distributor-environments.service.ts:441-500 (`wizardExtras`).
    - Logos: B/file-assets/file-assets.service.ts:322-329 (`storeInviteLogos`) y service :580-590.
    - Lectura: F/app/(protected)/settings/components/LogosCard.tsx:427 y BrandingTab.tsx:539 (`branding.logos.header/pdf`).
    - Pasos: F/features/onboarding/components/OnboardingFlow.tsx:412-442 (OrgDetails lee `org.billing_address`) y :477-502 (logo).
  - Causa probable (código): dirección, colores, contacto principal, teléfono y modo mono se guardan solo como JSON en `distributor_environments.settings` y `organisations.metadata`. La organización se crea sin `billing_address`, los colores no llegan al branding de la tienda, no se crea contacto, y el logo completo se guarda en una clave que Branding no lee.
  - Cambio: en la transacción del alta, rellenar `organisations.billing_address`, crear el contacto principal (onboarding_owner + teléfono) y sembrar el branding de la tienda (colores y `logos.header/pdf` con el tono mono). Además, como respaldo, que GET /onboarding use los extras de `metadata` cuando falte el campo real. Script único para reparar Hundo P Merch (escritura en BD → requiere OK).
  - Riesgos / requiere OK: reparar el registro existente en la BD compartida dev/stg/prd. Sin columnas nuevas.
  - Aceptación: un distribuidor nuevo creado desde el panel de plataforma entra y ve su logo, colores, dirección y contacto principal en Settings, y los pasos de onboarding salen rellenos con esos datos. Hundo P Merch también, tras la reparación.
  - Validación: local, crear un distribuidor de prueba con todos los campos → dev profile como su owner → /onboarding y Settings → Branding. Después Hundo P Merch en dev.merchsmith.com.
  - Respuesta para el doc: ✅ Lo que se introduce al crear el distribuidor (logo, colores, dirección, contacto principal) ya aparece en su cuenta y precargado en los pasos de onboarding. Hundo P Merch corregido.

## Fase 2 — Tienda
- [~] 2.1 **Store view oculta los paneles del distribuidor** (NEW, ya en código)
  - Doc: «When store view is on, all Dist View panels should be hidden»
  - Evidencia: barra de la tienda con el interruptor «Main View»; ficha de producto con «In your range», «Suppliers — XD Connects… Set up two suppliers» y «Notes, comments & history» visibles.
  - Dónde: F/features/store-trade/index.tsx:25-72 (`useTradeMode`), F/app/(protected)/store/products/[productId]/page.tsx:1788-1822 (ya con `!storeView`), RecommendedRangeBar :1691 (sin gate), F/features/store-range/components/RangeDialogs.tsx:886.
  - Causa probable (despliegue + código): el gate entró en dc29d6f y el cliente vio una versión anterior; falta RecommendedRangeBar.
  - Cambio: un solo flag `showDistributorPanels = isDistributorAdmin && !storeView` aplicado también a RecommendedRangeBar y a los avisos del distribuidor en el listado.
  - Aceptación: con store view activado, la ficha de producto no muestra ningún panel del distribuidor.
  - Validación: ghost Hundo P Merch → /store → producto XD Connects, alternar el interruptor; luego en dev.
  - Respuesta para el doc: ✅ Con la vista de tienda activada se ocultan todos los paneles del distribuidor.

## Fase 3 — Proyecto y Brand Assets
- [ ] 3.1 **No precargar branding genérico si el cliente no tiene assets** (NEW)
  - Doc: «it shouldn't prefill with info from Brand Assetts if the Assetts have not been uploaded… It should provide links through for the Distributor to add assets.»
  - Evidencia: tarjeta Branding con colores genéricos (Brand Periwinkle PMS 2725 C…) y «No approved colours in Brand Assets yet — these are generic suggestions».
  - Dónde: F/features/briefs/hooks/useBrandColourPalette.ts:41-47 (`DEFAULT_BRAND_PALETTE`), F/features/briefs/components/BrandDefaultsFields.tsx:1021-1070 y `LogotypeCards` :340-390 (`libraryHref` solo si `!plain`).
  - Cambio: paleta vacía si no hay colores propios; estado vacío con enlaces «Add colours in Brand Assets ›» y «Add logos ›» (también en el asistente). Se mantiene «+ Project colour».
  - Aceptación: crear proyecto para un cliente sin assets no muestra colores genéricos y ofrece enlaces que abren Brand Assets de ese cliente.
  - Validación: ghost distribuidor → Create project para un cliente sin assets; y Oh You Pretty Things (con assets) sigue mostrando los suyos.
  - Respuesta para el doc: ✅ Si el cliente aún no tiene assets, el proyecto ya no se rellena con sugerencias y muestra enlaces para añadirlos.
- [ ] 3.2 **Selector Pantone en «Add colour» + editar colores** (NEW)
  - Doc: «need the same colour picking options as elsewhere… Pantone Ref should be the primary colour… only other reference… CMYK (Hex is not required)» · «no way to edit a colour once it's been created»
  - Evidencia: diálogo Add colour en /brand-assets?cat=colours con Hex #2F5CA8, Pantone «pms 485» libre y CMYK.
  - Dónde: F/features/organisation-brand-assets/components/BrandAssetMetadataDialog.tsx:39-135, AddBrandAssetButton.tsx:62, BrandAssetDetailFields.tsx:19-21. Selector existente: F/app/(protected)/projects/[projectId]/components/ColourPickerPopover.tsx:60-130 + lib/pantone.ts.
  - Cambio: mover pantone.ts y un selector de lista a F/features/colours; en el diálogo, Pantone (buscador) define la muestra y el hex guardado (respaldo `cmykToHex`); solo CMYK como otra referencia. Modo edición con `asset?` + PATCH de metadata desde la tarjeta/detalle.
  - Riesgos: ColourPickerPopover de proyectos cambia de import; revisar que sigue igual.
  - Aceptación: añadir un color eligiendo «PMS 485 C» pinta la muestra en ese color, sin campo Hex; un color existente se puede editar.
  - Validación: ghost distribuidor → Brand Assets de Oh You Pretty Things → Colours.
  - Respuesta para el doc: ✅ Los colores se eligen de la lista Pantone (que define la muestra) con CMYK opcional, y ya se pueden editar.
- [ ] 3.3 **Reordenar assets arrastrando** (NEW)
  - Doc: «Option to re-order uploaded assets, drag and drop»
  - Evidencia: Brand Assets → Logos con 4 tarjetas.
  - Dónde: `sort_order` ya existe en `organisation_brand_assets` y se ordena por él (B/organisation-brand-assets/organisation-brand-assets.service.ts:66); falta endpoint. F BrandAssetGrid.tsx.
  - Cambio: `PATCH /organisation-brand-assets/reorder {category, ids[]}` en transacción; dnd-kit sortable por categoría con actualización optimista. Sin migración.
  - Aceptación: arrastrar un logo cambia el orden y se mantiene al recargar.
  - Respuesta para el doc: ✅ Los assets se pueden reordenar arrastrándolos.
- [ ] 3.4 **Vista previa de fuentes** (NEW)
  - Doc: «Font preview is not working here»
  - Evidencia: tarjeta «Dawning of a New Day» (ttf) con el texto de ejemplo en la fuente por defecto.
  - Dónde: F/features/organisation-brand-assets/components/BrandAssetCards.tsx:63-85 (`FontAssetCard`), BrandAssetMetadataDialog.tsx:160.
  - Causa probable (código): nunca se registra la fuente subida (`FontFace`).
  - Cambio: cargar el fichero con `new FontFace('ba-<id>', url)` y usarlo en la tarjeta y el diálogo. Comprobar CORS de la URL firmada de GCS.
  - Aceptación: la tarjeta muestra el texto con la fuente subida.
  - Respuesta para el doc: ✅ La vista previa ya usa la fuente subida.
- [ ] 3.5 **ASAP no pasa al brief del proyecto** (NEW)
  - Doc: «I chose ASAP for Delivery, however this is not showing… Project Brief»
  - Evidencia: /projects/christmas-gifts → Project defaults: fecha vacía, toggle Standard/Critical.
  - Dónde: F/app/(protected)/projects/new/page.tsx:507, :775-783 (`mode` se descarta si es asap), :1139; BrandDefaultsFields.tsx:862-903. ProductTableRow.tsx:163-251 ya soporta ASAP.
  - Cambio: guardar `mode: 'asap'` (ampliar el tipo de entrega del brief), añadir ASAP al tile (oculta la fecha) y mostrar «ASAP» en solo lectura. El brief es JSON → sin migración (confirmar).
  - Aceptación: un proyecto creado con ASAP muestra ASAP en Project defaults.
  - Validación: crear proyecto con ASAP; el existente christmas-gifts necesita poner ASAP a mano (dato).
  - Respuesta para el doc: ✅ La entrega ASAP elegida al crear el proyecto ya aparece en el brief.
- [ ] 3.6 **Orden en Project defaults** (NEW)
  - Doc: «"Branding Notes" needs moving up, "Samples set by you" needs moving down»
  - Dónde: BrandDefaultsFields.tsx (rama del brief): Sample :1118, Branding notes :1218.
  - Cambio: Branding notes justo después de Logotypes; Samples al final (tras Sustainability y Split delivery). El asistente no cambia.
  - Aceptación: en el brief el orden es … Logotypes → Branding notes → … → Samples.
  - Respuesta para el doc: ✅ Branding notes sube y Samples baja en Project defaults.

## Fase 4 — Cliente
- [ ] 4.1 **El cliente no puede terminar el onboarding (términos)** (NEW, urgente)
  - Doc: «Customers can't onboard as this warning comes up, but no terms to confirm»
  - Evidencia: Oh You Pretty Things, paso 7 de 9 «Your account terms», error «Please agree to the supplier Terms & Conditions to continue.»
  - Dónde: F/features/onboarding/components/OnboardingFlow.tsx:160 y :205/:755-775; B/onboarding/onboarding.service.ts:278-292.
  - Causa probable (código): el backend exige `acceptedTerms` en el paso `terms` para cualquier tipo de organización; el cliente usa la misma clave y no tiene casilla.
  - Cambio: aplicar la comprobación solo a proveedores. Casilla de términos del distribuidor según 0.2.
  - Aceptación: un cliente nuevo completa los 9 pasos sin error.
  - Validación: dev profile de un cliente nuevo de Hundo P Merch → /onboarding.
  - Respuesta para el doc: ✅ Corregido: los clientes ya pueden terminar el onboarding.
- [ ] 4.2 **Opciones de logo del cliente iguales a las del distribuidor** (NEW)
  - Doc: «Customer to have same logo options as distributors, ie Mono (white / Black), Crop / Zoom.»
  - Evidencia: /settings/customer?tab=logos: logo cuadrado y logo completo con tono Original / Mono white / Mono black, sin recorte.
  - Dónde: F/app/(protected)/settings/customer/page.tsx:15,27, OrganisationProfileTab.tsx:450/497; distribuidor: LogosCard.tsx (tonos :25, LogoCropDialog :166-192, :283).
  - Cambio: LogosCard genérico (value/onChange); para cliente, respaldado por los ajustes de la organización (`full_logo_file_asset_id`, `full_logo_tone`, logo cuadrado), con recorte/zoom.
  - Aceptación: el cliente puede recortar/ampliar y elegir mono blanco/negro, y se refleja en su cabecera.
  - Respuesta para el doc: ✅ Los clientes tienen ya las mismas opciones de logo (mono blanco/negro, recorte y zoom).
- [ ] 4.3 **Logos más grandes en la cabecera (todos los usuarios)** (NEW)
  - Doc: «make the logos bigger in the header across the whole platform for all user types.»
  - Dónde: F/components/layout/Header.tsx: DistributorMark ~122 (maxHeight 34), CustomerMark ~166 (30), wordmark plataforma 410 (22), logo secundario 426 (20), barra ~77.
  - Cambio: subir a ~44 / 40 / 30 / 26 con maxWidth +40px y ajustar la altura/padding de la barra. Revisar móvil.
  - Aceptación: el logo es visiblemente mayor en distribuidor, cliente, proveedor y plataforma sin romper la barra.
  - Respuesta para el doc: ✅ Logos de la cabecera más grandes en toda la plataforma.

## Orden recomendado
4.1 (bloquea a los clientes) → 1.1 → 2.1 (desplegar y verificar) → 3.5 → 3.6 → 3.1 → 3.4 → 3.2 → 3.3 → 4.3 → 4.2. Pedir juntos: OK para reparar Hundo P Merch en BD y reinicio tras cambios de backend (1.1, 3.3, 4.1).

## Fuera de alcance (para más adelante)
XERO Integration, Claude Updates, To Discuss, Connect Up, Things to sort before live, John Notes, Data Feed Issues, For Me, Phase 2. Rediseño de los pasos de onboarding (pendiente del diseño de John, 0.1).

## Estado 2026-11-26 (código hecho; typecheck, lint y tests OK; falta validar en el navegador)
- [~] 4.1 B/onboarding/onboarding.service.ts: la exigencia de términos y el perfil de proveedor del paso `terms` solo aplican a proveedores. Test nuevo en onboarding.service.spec.ts.
- [~] 1.1 Nuevo B/platform-distributor-environments/invite-seed.ts (+ spec). El alta rellena `billing_address`, `contact_*` y `billing_email` de la organización, y siembra `branding` del entorno (colourway aplicado + logos header/pdf/favicon). Script de reparación `merchsmith-backend/scripts/backfill-distributor-invite-details.ts` (dry run por defecto; solo rellena lo vacío). **Pendiente:** ejecutarlo para Hundo P Merch (necesita cloud-sql-proxy + OK).
- [~] 2.1 Sin cambios: el gate ya estaba (dc29d6f). Falta desplegar.
- [~] 3.5 ASAP se guarda como `delivery.mode = 'asap'`; el tile ofrece Standard / Critical / ASAP y muestra «As soon as possible»; las líneas muestran «ASAP» como default.
- [~] 3.6 Brief: Branding notes justo tras Logotypes; Sample al final (order CSS en el brief; el asistente no cambia).
- [~] 3.1 Sin paleta genérica; estados vacíos con «Add colours/logos in Brand Assets ›».
- [~] 3.4 F/features/organisation-brand-assets/hooks/useUploadedFontFamily.ts registra el ttf/otf/woff subido (tarjeta y panel). Riesgo: CORS del bucket GCS.
- [~] 3.2 Pantone movido a F/features/colours/pantone.ts. Diálogo: Pantone (lista con muestras, también texto libre) + CMYK, sin Hex; la muestra sale del Pantone o del CMYK. «Edit colour» / «Edit font» en el panel de detalle.
- [~] 3.3 `POST /brand-assets/reorder` (sin migración) + arrastrar en la cuadrícula (HTML5 nativo, sin dependencias). Solo activo en la lista completa «Live» sin búsqueda/filtros.
- [~] 4.3 Header.tsx: distribuidor 44px, cliente 40px, plataforma 30/26px (anchos +40px). La barra no cambia de altura.
- [~] 4.2 Mono blanco/negro ya existía para clientes; añadido «Crop / zoom» (mismo LogoCropDialog) a sus logos completo y cuadrado.

### Verificado en local (2026-11-26, admin de plataforma, Test Customer / proyecto qa-full-flow-2026-10-20, sin guardar nada)
- 3.2 «Add colour»: buscar «286» lista PMS 286 C/U con muestras; al elegir PMS 286 C la muestra sale azul; no hay campo Hex. «Edit colour» en el panel de detalle abre el color rellenado (QA Ocean Blue, PMS 2132 C, CMYK 82/47/0/34). El aviso «Not in our Pantone list» ya solo sale si no hay CMYK.
- 3.3 Las tarjetas son arrastrables (Test Customer tiene 1 logo; el cambio de orden no se probó para no tocar datos).
- 3.1/3.5/3.6 Brief: Delivery date con Standard / Critical / ASAP; Branding colours solo con el color propio del cliente; Sample al final, tras Sustainability y Split delivery.
- 4.3 Marca de plataforma 30px de alto (antes 22). Sin errores de consola.
- Sin verificar: 3.4 (no hay ninguna fuente con archivo), 4.2 y los logos de distribuidor/cliente (hace falta cambiar de perfil), 4.1 y 1.1 (hace falta un cliente/distribuidor nuevo en onboarding).
- 4.1 Verificado con el perfil QA Customer: `PUT /api/onboarding/steps/terms` sin aceptar términos → 200 (antes 400 «Please agree to the supplier Terms…»). Efecto lateral: ese paso queda marcado como hecho en el onboarding de Test Customer (17 %).
- 4.2 / logos de distribuidor y cliente en 4.3: sin verificar. Ni Test Customer ni Test Distributor tienen logos (la cabecera muestra el nombre en texto, y «Crop / zoom» solo aparece con un logo subido). Se vuelve al perfil Platform admin.
- 4.2 Verificado (QA Customer): con un logo de prueba «TEST LOGO» (PNG 640×160) aparece «Crop / zoom»; el recorte con zoom se guarda y se ve en Settings y en la cabecera.
- 4.3 Verificado: el logo del cliente en la cabecera mide 40px de alto (160×40). El del distribuidor (44px) no se probó porque Test Distributor no tiene logo.
- Dato de prueba que queda: el logo completo de Test Customer es ahora el «TEST LO» recortado (se quita con «Remove» en Settings → Platform logos del cliente). Se vuelve al perfil Platform admin.
- 1.1 Reparación aplicada a Hundo P Merch (2026-11-26, con OK): contact_name Harry Smith, contact_email/billing_email harry@hundop.co.uk, contact_phone 01532 231 234. La dirección (1 Church St, Oakham) y el branding (colourway «Hundo P Merch» + 3 logos) ya estaban guardados y no se tocaron. Al volver a ejecutar en modo prueba: «nothing to fill».
- 3.4 Verificado: al subir un .ttf (Chalkduster) a «Gill Sans Regular» de Test Customer, la tarjeta y el panel lo muestran con esa fuente; GCS la sirve sin problemas de CORS. Corregido de paso: el formato llega como «.ttf» (con punto) y el hook no lo reconocía.
- 3.3 Verificado: con 2 fuentes, arrastrar Gill Sans delante de «QA Reorder Font» → `POST /api/brand-assets/reorder` 201; el orden se mantiene tras recargar.
- 4.3 Verificado: logo de distribuidor (QA Distributor, logo de prueba «QA DIST») en la cabecera a 176×44.
- Datos de prueba que quedan: Test Customer — fuente Chalkduster adjunta a «Gill Sans Regular» y asset nuevo «QA Reorder Font»; Test Distributor — logo de cabecera de prueba en Branding.
- 1.1 Verificado de punta a punta (alta nueva «QA Invite Seed Distributor» desde Invite organisation, con dirección 12 Test Street / Leeds / West Yorkshire / LS1 1AA, owner Quinn Seedtest con teléfono, logos de prueba y primario #2ABEBC). En la BD: `billing_address` {line1, city, state, postal_code, country}, contact_name/email/phone y billing_email rellenos; `branding` del entorno con colourway «Brand colours» activo (#2ABEBC) y logos header/pdf (completo) + favicon (cuadrado). Modo privado activo → no se envió email. No se vio como el owner porque la invitación queda pendiente (activación manual).
- Dato de prueba que queda: distribuidor «QA Invite Seed Distributor» (estado pending, con su cargo de onboarding) en la BD compartida.
