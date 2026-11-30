# Catálogo vs. entorno canónico — análisis (2026-11-28)

Estado: **implementado en código (sin commitear), probado en la copia temporal de PRD; pendiente aplicar la migración en dev y desplegar.** Disparado por la Fase 5: borrar el entorno de prueba "Test Distributor" en la copia para PRD arrastraba en cascada todo el catálogo de decoraciones, categorías y atributos.

## Modelo esperado (Andre)

El **catálogo** es de la plataforma y de los proveedores: productos, variantes, precios, decoraciones, categorías, atributos, imágenes, stock y plazos. A los distribuidores solo se les **da acceso**. Lo que **es del distribuidor** es su capa comercial: proyectos, pedidos, cestas, márgenes, descuentos, su tienda, overrides, tags y contenido propio.

## Lo que hay hoy

- **Productos, variantes, tramos de precio, imágenes y stock** ya cumplen el modelo: pertenecen al proveedor (`products.supplier_organisation_id`) y no llevan entorno.
- **El "entorno canónico"** (`platform_settings.canonical_distributor_environment_id`; por defecto, el entorno más antiguo) se creó en `20260721000000_add_canonical_environment_setting` **solo** para el layout de tienda y la lista maestra de curated range. Después se reutilizó como "dueño" del catálogo de feeds:
  - `feed-sync.service.ts:499` y `:2142` → `envId = config.distributor_environment_id ?? canonical`.
  - Los lectores combinan `own + canonical`: `decoration.service.ts:25-31` y `project-line-item-branding.service.ts:41-46, 194`.
- **Riesgo actual (también en dev):** todas esas FK son `onDelete: Cascade`. Borrar el entorno canónico (`platform-distributor-environments.service.ts:1007`) elimina las decoraciones, categorías, atributos, plazos y perfiles de sostenibilidad de **toda** la plataforma. En dev, ese entorno es "Test Distributor".
- **El patrón "plataforma = NULL" ya existe**: `supplier_feed_configs` (19 NULL), `product_upload_configurations` (35 NULL), `product_attribute_definitions` (5 NULL "built-in", con índices parciales `WHERE env IS NULL`), roles de sistema, y `product_categories` (los lectores ya hacen `own OR null`).

## Reparto real en dev

| Tabla | Canónico | Mojo | Hundo | NULL | Clase |
|---|---:|---:|---:|---:|---|
| decoration_methods | 15 718 | 0 | 0 | 0 | **A — catálogo** |
| decoration_positions | 19 595 | 0 | 0 | 0 | **A** |
| decoration_price_breaks | 385 807 | 0 | 0 | 0 | **A** |
| product_categories | 1 955 | 0 | 0 | 0 | **A** (columna ya nullable; lectores `own OR null`) |
| product_category_assignments | 100 | 0 | 0 | 0 | **A** |
| product_attributes | 4 083 | 0 | 0 | 0 | **A** |
| product_lead_times | 1 | 0 | 0 | 0 | **A** |
| product_sustainability_profiles | 1 | 0 | 0 | 0 | **A** |
| product_attribute_definitions | 16 | 0 | 0 | 5 | NULL = built-in; env = custom del distribuidor (ambos por diseño) |
| supplier_product_imports / rows / errors, supplier_raw_records | 181 / 1 324 / 9 107 / 1 324 | 0 | 0 | 0 | C — traza de sync (feeds) o import manual (por entorno) |
| file_assets | 371 081 | 76 | 39 | 77 649 | Mixta: imágenes de catálogo (A) + archivos de clientes/finanzas (B) |
| brands | 2 | 0 | 0 | 0 | El código las trata por distribuidor (editor por entorno); decidir |
| product_tags / assignments, product_marketing_blocks, product_proof_warnings | pocos | sí | — | — | **B — del distribuidor** (se quedan con entorno) |
| product_delivery_breaks | 10 | 19 | 0 | 1 | Ya tiene `source`: supplier/merchsmith = plataforma, distributor = propio |

El resto de filas que hay en el canónico (pedidos, proyectos, facturas, márgenes, descuentos, tienda, etc.) son **pruebas hechas dentro de Test Distributor**, no catálogo.

## Propuesta: catálogo = `distributor_environment_id NULL` (sin entorno canónico para el catálogo)

Cambio de código y esquema, en su propio PR, probado en staging **antes** de copiar datos a PRD:

1. **Migración**
   - Hacer el `distributor_environment_id` **nullable** en las tablas A: `decoration_methods`, `decoration_positions`, `decoration_price_breaks`, `product_category_assignments`, `product_attributes`, `product_lead_times`, `product_sustainability_profiles`. `product_categories` ya es nullable.
   - Cambiar la FK a `SET NULL`, para que borrar un entorno no borre catálogo nunca más.
   - **Backfill:** `SET distributor_environment_id = NULL WHERE env = canonical` en esas tablas, excepto las filas de productos manuales de un distribuidor (`product_distributor_owners`).
   - Imports de feeds y `file_assets` de catálogo → NULL. Los de distribuidor se quedan.
2. **Sync de feeds** (`feed-sync.service.ts`, `category-resolution.service.ts`, `product-imports.service.ts`): escribir el catálogo con NULL. El canónico solo se usa, si acaso, para el audit trail.
3. **Lectores:** cambiar `own + canonical` por `own OR NULL`, en `decoration.service.ts` y `project-line-item-branding.service.ts`, y revisar los lookups por entorno exacto en atributos, plazos, sostenibilidad y asignaciones de categoría.
4. **Editores** (admin de plataforma o proveedor): escribir NULL en las tablas A, salvo en productos manuales de un distribuidor. Hoy usan `user.selectedDistributorEnvironmentId!`, que para un usuario proveedor es vacío.
5. **No se toca:** tags, assignments de tags, marketing blocks y proof warnings del distribuidor; `file_assets` de clientes y finanzas; delivery breaks con `source=distributor`; definiciones custom de atributos.
6. **Decidir:** marcas (¿maestro de plataforma o por distribuidor?). Si son maestro, el `UNIQUE(env, name)` pasa a un índice parcial `WHERE env IS NULL`.
7. **Riesgos:** colisión de claves al mover las 16 `product_attribute_definitions` a NULL (dedupe previo); lookups por entorno exacto escondidos en update/delete; los tests unitarios mockean Prisma y no detectan CHECKs ni triggers ocultos. Tamaño estimado: unas 15 piezas de servicio y 1–2 migraciones.

Con esto, la Fase 5 se simplifica: el catálogo queda en NULL y "Test Distributor" pasa a ser **un distribuidor de prueba más**, que se borra sin arrastrar nada.

## Nota

El agente de código afirma que el sync escribe `product_delivery_breaks` de proveedor con NULL, pero en dev hay 10 filas en el canónico. Probablemente vienen de ediciones manuales con `source=merchsmith`; se verificará en la implementación.

## Implementación (2026-11-28)

Decisión de Andre: implementar el refactor; **las marcas son de plataforma**.

- **Migración** `prisma/migrations/20261128120000_catalogue_platform_level`:
  1. `distributor_environment_id` nullable y FK `ON DELETE SET NULL` en 14 tablas (decoración ×4, atributos, asignaciones de categoría, plazos, sostenibilidad, categorías, marcas, imports ×3, raw records).
  2. Triggers ocultos reescritos para aceptar NULL: `validate_decoration_position_environment`, `validate_decoration_price_environment`, `validate_import_row_environment`, `validate_product_attribute_environment` y `validate_product_category_assignment_environment`. El chequeo de relación aprobada solo aplica a filas de distribuidor; los productos manuales también valen.
  3. Índices únicos de `decoration_methods` y `brands` como índice de expresión `COALESCE(env, 0…)`: el NULL del entorno cuenta como un valor y las demás columnas conservan su semántica (1 303 grupos de métodos dependen de ello).
  4. Backfill: canónico → NULL (excepto productos manuales de un distribuidor); marcas → NULL, con fusión por nombre.
- **Código** (helper `src/common/catalogue-scope.util.ts`):
  - Escrituras con `catalogueEnvFor(product)`: NULL, o el entorno del distribuidor dueño de un producto manual.
  - Lecturas con `catalogueReadScope(user)`: plataforma + lo propio.
  - Ediciones validadas por propiedad del producto (`assertOwnsProduct`), no por entorno exacto.
  - Servicios cambiados: decoration, product-attributes, product-lead-times, product-sustainability-profiles, product-category-assignments (además, `update` y `delete` ahora exigen propiedad), brands (solo admin de plataforma crea, renombra o elimina), project-line-item-branding, feed-sync (`envId = config.env ?? null`; imágenes bajo `catalogue/`), product-imports CSV (filas de catálogo NULL; el registro del import sigue siendo del contexto; el listado incluye los imports de plataforma para admins), manual-products (producto manual de distribuidor con su entorno), category-resolution, colour-resolution.
  - Corregido de paso: `colour-resolution` y `resolveDefinition` convertían un entorno `undefined` en "sin filtro" (overrides o definiciones de cualquier distribuidor).
- **Pruebas**:
  - `tsc` limpio; jest completo **277 suites / 2 822 tests OK** (spec de marcas actualizado y spec nuevo del helper).
  - Migración aplicada a la copia temporal de PRD (34 s): catálogo en NULL, triggers aceptan NULL y siguen rechazando mezclas.
  - Simulacro de borrado de Test Distributor: el catálogo queda intacto.
- **Pendiente / notas**:
  - Aplicar la migración en `merchsmith-dev-pg`. Es compartida con el desarrollo local; hasta aplicarla, el código nuevo fallaría al escribir NULL.
  - `supplier_category_mappings` sigue por entorno: los feeds de plataforma no usan overrides (tabla vacía hoy). TODO: pasarla a plataforma.
  - Al borrar Test Distributor se van sus 16 `product_attribute_definitions` custom; las 5 built-in (NULL) quedan. Revisar si alguna de esas 16 debería ser built-in.
  - El frontend de marcas para distribuidores recibirá 403 al crear, editar o borrar (ahora solo admin de plataforma).
