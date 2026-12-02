# Pendientes para PRD end to end (2026-11-30)

Marca `[x]` al resolver. Orden: primero lo que necesita algo de Andre, al final lo que puede avanzar sin él.

## Necesitan algo de Andre

- [ ] **1. Fijar tu contraseña en PRD** con el email de Identity Platform y entrar en https://frontend-prd-pr6zoqioza-nw.a.run.app como Platform Admin.
- [x] **2. Claves live de Stripe** (2026-11-30: claves en Doppler prd; webhooks `merchsmith-prd-platform` + `merchsmith-prd-connect`; Connect OAuth activo con client ID live y URIs de PRD y api.merchsmith.com; backend-prd-00007, frontend-prd-00005): secret key y publishable key (Dashboard → modo live). Con ellas: Doppler prd backend/frontend, endpoint de webhook live → `backend-prd`, y nuevo `STRIPE_WEBHOOK_SECRET`.
- [ ] **3. Reconectar Stripe Connect** de Mojo y Hundo P en PRD (lo hace cada distribuidor o tú con su persona).
- [x] **4. Google Maps** (2026-11-30: key "Merchsmith address search", solo Places API, en Doppler prd y montada en backend-prd): OK para crear la API key en `merchsmith-production`, restringida a los dominios de PRD.
- [x] **5. Confirmar email** (2026-11-30: lo que está en PRD es definitivo): ¿el remitente y el refresh token de Gmail en prd son los definitivos (no copia de stg)? Si no, generar el token del buzón de PRD.
- [ ] **6. Confirmar la clave de IA**: ¿`AI_API_KEY` en prd es una clave propia de producción?
- [ ] **7. Pago real de prueba** con Stripe live (importe pequeño + reembolso) durante la QA.
- [ ] **8. Decidir la fecha de go-live** (DNS + quitar modo privado).

## Dependen de John

- [ ] **9. GitHub Team** + ejecutar `scripts/github-protect-branches.sh` (PR obligatorio a `main`, 0 aprobaciones).
- [ ] **10. Alerta de presupuesto** en la facturación de GCP.

## Puedo avanzar sin Andre

- [~] **11. Tareas programadas**: comprobar y crear en PRD los Cloud Scheduler/cron que existen en dev (sync de feeds, recordatorios, etc.).
- [x] **12. Sync de feeds acotado** (1 feed, 5–10 productos) para validar las credenciales re-cifradas.
- [~] **13. Monitorización**: uptime checks y alertas de 5xx / latencia en Cloud Run y CPU/disco/conexiones en Cloud SQL.
- [ ] **14. Login de usuarios migrados**: verificar que John y un usuario de Mojo pueden autenticarse (sin tocar sus cuentas).
- [ ] **15. QA end to end en PRD** con personas QA temporales (proyecto → presupuesto → cesta → checkout → distribuidor → proveedor → entrega), borrándolas al terminar.
- [ ] **16. Preparar el go-live**: checklist DNS (`merchsmith.com`, `api.merchsmith.com` → 136.68.210.52), dominios autorizados en Identity Platform, `FRONTEND_APP_URL`, URLs de Stripe.
- [x] **17. Corregir en dev** (2026-12-01) la decoración del A5 Mole Notebook (Mojo) que sigue en el entorno de Test Distributor.
- [x] **18. `supplier_category_mappings` a nivel plataforma** (2026-12-01: migración aplicada en dev; código sin commitear) (código + migración).
- [x] **19. Frontend de marcas** (2026-12-01: acciones solo para admins de plataforma; sin commitear): ocultar crear/editar/borrar marcas a distribuidores (hoy reciben 403).
- [x] **20. Atributos custom perdidos** (2026-12-01: 13 restaurados como definiciones de plataforma en PRD y movidos en dev): revisar si alguna de las 16 definiciones de Test Distributor debería ser built-in.
- [ ] **21. Tras el go-live**: reducir stg/dev al mínimo y limpiar la base temporal `merchsmith_staging_copy` y la base `postgres` de PRD.
- [ ] **22. Commitear la documentación** del repo raíz (`PLAN-PRODUCCION.md`, `FASE5-…`, `CATALOGO-…`, este archivo) cuando tú lo hagas.

## Validación de PRD (2026-11-30)

**OK**
- Login admin, dashboard (2 distribuidores, 5 clientes, 20 proveedores, 9 234 productos), distribuidores, proveedores, usuarios, base de productos, curated range, store layout, suscripciones, equipo, chats, calendario, emails, sostenibilidad, ajustes, pedidos y tienda: sin respuestas 4xx/5xx del backend.
- Imágenes servidas desde `merchsmith-production-assets`.
- Credenciales de feed re-cifradas: "Check feed" (sin escritura) OK en Just Pads (62 productos, 0,7 s) y PF Concept (7,3 s).
- Monitorización creada: uptime checks `backend-prd-api` y `frontend-prd`; alertas de uptime, 5xx Cloud Run, CPU y disco de Cloud SQL. **Sin canal de notificación** todavía.
- Identity Platform: añadido `frontend-prd-pr6zoqioza-nw.a.run.app` a dominios autorizados.

**Cambios propuestos**
- [ ] **A. `min-instances=1` en `backend-prd`** (las tareas programadas van dentro del proceso con `@nestjs/schedule`; con escala a cero no corren las de las 3:00/9:00 ni el sync de las 2:00). Coste aprox. de 1 instancia 2 vCPU/4 GiB siempre encendida. Dev tiene el mismo problema.
- [ ] **B. Crons sin bloqueo** (`feed-sync`, `onboarding-reminders`, `announcement-bars`, `email-compose`): con varias instancias se ejecutarían duplicados. Revisar o limitar `max-instances` mientras tanto.
- [ ] **C. Canal de alertas**: decidir a qué email/Slack llegan las alertas (Andre).
- [ ] **D. Certificado del balanceador en PROVISIONING**: falta el CNAME `_acme-challenge.merchsmith.com` → `ccbd468c-1720-4764-a1a3-0d7febeda74e.12.authorize.certificatemanager.goog.` en GoDaddy. Se puede añadir ya sin afectar a la web actual (merchsmith.com apunta hoy a Netlify, 75.2.60.5).
- [ ] **E. Feed "QA Test Supplier"** (proveedor XD Connects, 1 491 productos): nombre de prueba; revisar si es el feed real o borrarlo.
- [ ] **F. Impression Europe** tiene sync automático diario a las 2:00 en PRD (único feed programado). Confirmar que se quiere.
- [ ] **G. Portada de `/store`**: el bloque hero sale gris sin imagen; comparar con dev.
- [ ] **H. Desplegar** el cambio de reset de contraseña sin modo privado (backend, sin commitear).
