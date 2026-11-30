# Fase 5 — Propuesta de limpieza de la copia de dev para PRD

Fecha: 2026-11-28 · Estado: **decisiones tomadas (2026-11-28)** (no se ha borrado nada; dev no se toca nunca).

Fuente: `merchsmith-dev-pg` (PostgreSQL 17, 640 MB, 263 tablas, 6 extensiones estándar, solo rol `postgres`, 30 políticas RLS con rol `public`). Backup on-demand de dev lanzado antes de empezar.

## Decisiones (2026-11-28)

- Entornos: **Mojo Promotions Ltd y Hundo P Merch** se conservan; Test Distributor, test y QA Invite Seed se eliminan.
- Admin de plataforma: **`andre@merchsmith.com` nuevo** (se invita en PRD); `abetancourt.dev@gmail.com` y `andrebetan220@gmail.com` se eliminan.
- Dudosos (sin preferencia → se aplica la propuesta): `johnfayoung@gmail.com` **se conserva**; leads (5) **se eliminan**; usuarios `@test.com` de proveedores **se eliminan**.

## Cómo se hace

1. `pg_dump` completo de dev (esquema + `_prisma_migrations` + datos) → restaurar en una base **temporal** `merchsmith_staging_copy` en la instancia de PRD.
2. Ejecutar el script de limpieza (este documento convertido en SQL, en una transacción) **sobre la base temporal**.
3. Verificar conteos y referencias → `pg_dump` de la base limpia → restaurar en la base definitiva **`merchsmith`** de PRD (el backend pasa a usar `/merchsmith`; la base `postgres` con el intento fallido de migración se ignora o se limpia).
4. Activos de GCS, usuarios de Identity Platform y re-cifrado de credenciales (pasos aparte, abajo).

## 1. Entornos de distribuidor

| Entorno | Estado | Propuesta |
|---|---|---|
| **Mojo Promotions Ltd** | active | **Conservar** |
| **Hundo P Merch** | active | **Conservar** (¿cliente real? confirmar) |
| Test Distributor | active | **Eliminar** (con su cliente "Test Customer" y usuarios `*.test`) |
| test | pending | **Eliminar** |
| QA Invite Seed Distributor | pending | **Eliminar** |

Clientes que se conservan: Mojo → C-me (pending), Crouch Recovery (pending), Oh You Pretty Things, SMO UK Limited (pending); Hundo P Merch → Oh You Pretty Things.

## 2. Proveedores (plataforma)

Conservar las 20 organisaciones proveedoras con su configuración de feed, relaciones y catálogo. Dudosos (usuario con email de prueba): **Neutral** (`neutral@test.com`, desactivado), **The Sweet People** (`thesweetpeople@test.com`), **The Umbrella Company** (`umbrellaco@test.com`) → propuesta: conservar la organización y el catálogo, **eliminar esos usuarios de prueba**.

## 3. Usuarios

**Conservar** (reales):
- Plataforma: `john@merchsmith.com`.
- Mojo: `john@mojopromotions.co.uk`, `josh@mojopromotions.co.uk`, `tom@mojopromotions.co.uk`, `johnfayoung@gmail.com` (¿personal de John? confirmar).
- Hundo P: `becky@hundop.co.uk`, `harry@hundop.co.uk`, `tom@hundop.co.uk`, `lindsey@ohyouprettythings.uk`.
- Proveedores: `alan@xoopar.fr`, `andy.knight@chxproducts.co.uk`, `cathy@justpads.co.uk`, `chris.nelson@laltex.com`, `cooper@rjpint.com`, `c.payne@pfconcept.com`, `gareth@exceptio.co.uk`, `hello@soweasy.com`, `ian.w@bio-labs.co.uk`, `michelle.wynne@bicworld.com` (invited), `mzurek@castelli.co.uk`, `paulms@theoutdoorscompany.co.uk`, `reece@impressioneurope.co.uk`, `sales@justprintit.co.uk`, `sales@promotrade.co`, `sandyoliveira@aodaci.com`.

**Eliminar** (prueba/QA): `admin@platform.com`, `admin@customer.com`, `admin@distributor.com`, `admin@supplier.com`, todos los `*@testcustomer.test` / `*@testdistributor.test` / `qa.*`, `qa.supplier@xdconnects.test`, `neutral@test.com`, `thesweetpeople@test.com`, `umbrellaco@test.com`.

**Decidir**: `abetancourt.dev@gmail.com` y `andrebetan220@gmail.com` (cuentas de Andre; ¿admin de plataforma en PRD con una de ellas o con `andre@merchsmith.com`?).

A todos los usuarios conservados: borrar la persona de desarrollo de `users.metadata`, resetear MFA (`user_mfa`, `mfa_*`) — el secreto TOTP está cifrado con la clave de dev — y migrarlos a Identity Platform de PRD conservando el `uid`.

## 4. Tablas que se CONSERVAN (datos maestros)

- **Plataforma y permisos**: `_prisma_migrations`, `permissions`, `roles`, `role_permissions`, `plans`, `platform_settings` (con `private_mode_enabled = true` hasta el corte), `platform_billing_settings`, `platform_supplier_specialisms`, `colour_palette`, `colour_palette_pms`, `colour_keyword_rules`, `subcategory_keyword_rules`, `sustainability_*` (certificaciones, reglas, ajustes de visualización, historial), `product_field_definitions`.
- **Organizaciones y personas** (solo las que se conservan): `organisations`, `organisation_addresses`, `organisation_billing_prefs`, `organisation_brand_assets` (+ `_files`, `_tags`), `organisation_brand_tags`, `organisation_teams`, `organisation_team_members`, `organisation_notes`, `organisation_flags`, `customer_addresses`, `users`, `user_roles`, `user_environment_memberships` (+ `_roles`), `user_profile_photos`, `user_flags`, `notification_preferences`, `chat_user_settings`, `ai_preferences`.
- **Distribuidor**: `distributor_environments`, `distributor_domains`, `distributor_store_domains`, `distributor_delivery_countries`, `distributor_goods_in_hubs`, `distributor_bank_details`, `distributor_vat_settings`, `distributor_terms_versions`, `distributor_agreement_acceptances`, `distributor_onboarding_fees`, `distributor_sales_literature`, `distributor_sample_policies`, `distributor_stock_marks`, `distributor_supplier_relationships`, `distributor_supplier_specialisms`, `distributor_product_overrides`, `markup_rules`, `discount_rules`, `discount_codes`, `sales_targets` (+ `_members`), `lead_settings`, `email_signatures`, `email_saved_replies`, `email_sending_domains` (revisar), `mailbox_settings`, `calendar_availability`, `calendar_booking_links`.
- **Proveedores y catálogo**: `supplier_feed_configs`, `supplier_feed_credentials` (re-cifradas), `supplier_onboarding_profiles`, `supplier_registration_requests`, `supplier_payment_mandates` (revisar), `brands`, `products`, `product_variants`, `product_variant_price_breaks`, `product_images`, `product_attributes`, `product_attribute_definitions`, `product_categories`, `product_category_assignments`, `product_subcategory_assignments`, `product_stock_levels`, `product_delivery_breaks`, `product_lead_times`, `product_marketing_blocks`, `product_distributor_owners`, `product_tags`, `product_tag_assignments`, `product_upload_configurations`, `product_proof_warnings`, `proof_warning_drafts`, `product_sustainability_*`, `decoration_methods`, `decoration_positions`, `decoration_price_breaks`, `curated_range_items`, `curated_range_placements`, `curated_range_rates`, `merch_store_items`, `store_settings`, `store_departments`, `store_sections`, `store_subcategories`.
- **Archivos**: `file_assets` solo los referenciados por filas conservadas (hoy 448 847 filas / 229 MB, mayoría imágenes de producto cacheadas).

## 5. Tablas que se VACÍAN (transaccional, sesiones, tokens, logs)

- **Proyectos**: `projects`, `project_*` (briefs, line items, drafts, comentarios, colaboradores, entregas, muestras, stock checks, referencias…), `proof_warning_drafts` ligados a proyectos.
- **Pedidos y finanzas**: `orders`, `order_*` (lines, designs, drops, events, documents, comments, flags, balance entries), `order_number_sequences` (numeración desde cero), `purchase_orders`, `supplier_adjustments`, `customer_invoices`, `credit_notes`, `credit_note_fee_refunds`, `customer_payments`, `customer_payment_allocations`, `customer_pay_links`, `pro_forma_numbers`, `card_business_declarations`, `basket_line_drops`.
- **Stripe (modo test)**: `stripe_payments`, `stripe_payment_events`, `stripe_customers`, `stripe_connections`, `distributor_stripe_subscriptions`, `distributor_seat_snapshots`.
- **Comunicación**: `notifications`, `chat_conversations`, `chat_messages`, `chat_participants`, `calls`, `call_provider_refs`, `email_drafts`, `email_log`, `logged_emails`, `email_asset_tokens`, `mailbox_email_opens`, `subject_notes`, `project_comment_*`.
- **Integraciones con tokens** (se reconectan en PRD): `accounting_connections`, `accounting_sync_records`, `calendar_google_connections`, `calendar_google_channels`, `calendar_events`, `calendar_reminders_sent`, `mailbox_connections`, `phone_provider_connections`, `phone_provider_user_links`.
- **Seguridad y sesiones**: `mfa_email_codes`, `mfa_sessions`, `mfa_trusted_devices`, `user_mfa`, `invitations`, `support_access_requests`, `customer_signups`.
- **Logs y estado regenerable**: `activity_logs` (17 346), `curated_range_events` (7 530), `store_search_events`, `supplier_product_imports`, `supplier_product_import_rows`, `supplier_product_import_errors`, `supplier_raw_records`, `supplier_feed_snapshots` (se regeneran con el primer sync acotado), `onboarding_runs`, `onboarding_steps`.
- **CRM de prueba**: `leads`, `lead_events` (5 leads; confirmar si alguno es real).
- **Reseñas de prueba**: `product_reviews` (3).

Las 76 tablas vacías en dev quedan vacías.

## 6. Pasos fuera de la BD

- **GCS**: copiar a `merchsmith-production-assets` solo los objetos de los `file_assets` conservados y hacer `UPDATE file_assets SET bucket = 'merchsmith-production-assets'`. Verificar con `scripts/verify-file-assets-gcs-checksums.ts`. Si queda algún activo `s3`, migrarlo a GCS.
- **Identity Platform**: exportar de dev solo los usuarios conservados e importarlos en PRD con el mismo `uid` y los parámetros de hash SCRYPT de dev (las contraseñas siguen valiendo).
- **Credenciales cifradas**: `supplier_feed_credentials` (y cualquier `*_enc` conservado) se re-cifran de la clave de dev (`FEED_CREDENTIALS_KEY` stg) a la de PRD.
- **Platform settings**: `private_mode_enabled = true` hasta el go-live.

## Ejecución (2026-11-29)

- Volcado de dev tras la migración del catálogo de plataforma → base temporal `merchsmith_staging_copy` → limpieza (`clean-0-manual-owner`, `clean-1-transactional`, `clean-2-entities`, en una transacción) → restaurado en **`merchsmith`** de PRD.
- Resultado: 2 entornos (Mojo, Hundo P), 25 usuarios, 9 234 productos, 15 718 métodos de decoración; migraciones hasta `20261128120000_catalogue_platform_level`.
- Hallazgo: el producto manual de Mojo "A5 Mole Notebook" tenía su decoración en el entorno de Test Distributor (resto del canónico). En la copia se reasignó al entorno del dueño. **En dev sigue igual** (pendiente corregir allí).
- Doppler prd `DATABASE_URL`/`DIRECT_URL` → base `merchsmith`.
- `file_assets` no se ha podado: copiar a GCS solo los referenciados en el paso de activos.
- Pendiente: GCS, Identity Platform, re-cifrado de `supplier_feed_credentials`, admin `andre@merchsmith.com`, reactivar `PRD_DEPLOY_ENABLED` del backend.
- **2026-11-29 (cont.)**: GCS — 155 842 objetos referenciados (75 GB) copiados con Storage Transfer (`transferJobs/fase5-assets`) y sus `file_assets` apuntan a `merchsmith-production-assets`; 293 005 filas sin referencia siguen apuntando al bucket de dev (caché de syncs, candidatas a borrar). Identity Platform: 24 usuarios importados con su UID y hash SCRYPT (michelle.wynne, invitada, no tiene cuenta). `supplier_feed_credentials`: 16 re-cifradas (clave stg → prd). Backend PRD reactivado (`PRD_DEPLOY_ENABLED=true`), revisión `backend-prd-00002`, `/api/docs` 200.
- Pendiente: alta de `andre@merchsmith.com` como admin; podar `file_assets` sin referencia; corregir en dev la decoración del A5 Mole Notebook.
