# Merchsmith

Repo raíz (monorepo "sombrilla") que agrupa el backend y el frontend de Merchsmith como git submodules
(`Merchsmith/merchsmith-backend` y `Merchsmith/merchsmith-frontend` en la org de GitHub desde 2026-11-18).

## Dónde trabajar

| Objetivo | Carpeta y ramas | Documento |
|---|---|---|
| Rendimiento y estabilidad | `Merchsmith-rendimiento` · `codex/rendimiento-estabilidad` en los tres repositorios | [Plan activo y continuación](PLAN-RENDIMIENTO-PRD.md) |
| Producto y feedback | `Merchsmith` · raíz en `main`, aplicaciones en `dev` | [Ronda 11](../Merchsmith/UPDATES-FIXES-ROUND11-PLAN.md) · [Referencia](../Merchsmith/REFERENCE-UPDATES-TODO.md) |
| Lanzamiento | `Merchsmith` | [Plan de lanzamiento](../Merchsmith/PLAN-LAUNCH-PRD.md) |

Las carpetas son worktrees hermanos. Los enlaces entre carpetas funcionan con esta disposición local. Cada raíz registra versiones de backend y frontend. Comprueba las tres ramas antes de editar. Mantén el seguimiento en el documento activo de cada tema. Las rondas antiguas en otras ramas son históricas.

Consulta [CLAUDE.md](CLAUDE.md) para las reglas de trabajo y `Merchsmith Platform Design/` para la referencia visual.

## Qué hace el producto

Merchsmith es una plataforma B2B de merchandising promocional que conecta **distribuidores**, sus **proveedores** (suppliers) y las **marcas** para las que producen. En términos de dominio:

- **Catálogo y sincronización de feeds**: cada distribuidor consume catálogos de producto de varios proveedores (Mid-Ocean, PF Concept, XD Connects/Xindao, Neutral, entre otros) a través de adaptadores de feed que normalizan precios, variantes, colores, stock e imágenes en un catálogo único por distribuidor.
- **Catálogo global y curado**: sobre ese catálogo, cada distribuidor aplica reglas de markup, descuentos (por producto, proyecto, cliente, categoría o a nivel de toda la tienda), y decide qué queda visible en su store.
- **Store**: una tienda de cara al cliente final donde se navega el catálogo curado, se ven precios con la matriz de cantidades/precio y se configuran opciones de decoración/branding por producto (posiciones de impresión, métodos, price breaks).
- **Proyectos**: el flujo de trabajo colaborativo alrededor de un pedido de merchandising — brief, selección de producto, diseño/precio/muestra/stock, aprobación — que conecta al distribuidor con su cliente final.
- **Pedidos y finanzas**: cesta, checkout (tarjeta con Stripe Connect en la cuenta del distribuidor, Bacs, cuenta), pedidos, POs a proveedores, pruebas, albaranes, facturas, abonos, extractos, enlaces de pago y sincronización contable (Xero; QuickBooks pendiente).
- **Portal de proveedor**: pedidos/POs, consultas (stock, entrega, cotización), cotizaciones de precio y muestra, entregas, productos y feed, finanzas.
- **Comunicación**: chats, email (Postmark) con buzón y plantillas, notificaciones, calendario (Google/Microsoft/Calendly, reservas públicas), llamadas (Aircall).
- **Administración de la plataforma**: organizaciones (distribuidor/proveedor/cliente), usuarios, roles y permisos, invitaciones, planes y suscripciones (Stripe), onboarding, 2FA, acceso de soporte/ghost, dominios propios de tienda y configuración a nivel plataforma.

El backend (`merchsmith-backend`, NestJS + Prisma sobre Cloud SQL (PostgreSQL)) expone la API REST que consume el frontend (`merchsmith-frontend`, Next.js + React). Ambos son proyectos independientes que **solo se comunican por HTTP** — no comparten código ni se importan entre sí.

## Por qué submodules y no un monorepo fusionado

Backend y frontend ya eran dos repos de GitHub independientes, con su propio historial, ramas y pipelines, antes de armar este repo raíz. Fusionarlos en un solo árbol de git habría significado perder ese historial o reescribirlo. Como además **no comparten imports ni código** — solo hablan por API REST — no hay ninguna ventaja real en un monorepo fusionado (no hay refactors atómicos cross-paquete que un monorepo facilitaría). Git submodules deja que cada paquete siga siendo un repo normal, con su propio remoto y su propio ciclo de vida, y el repo raíz simplemente fija qué commit de cada uno compone el estado "actual" del producto.

La contrapartida de los submodules es que cada uno tiene también su **propio grafo de conocimiento de graphify** (`graphify-out/graph.json` dentro de cada paquete) en vez de uno solo combinado — construirlos por separado es más barato (menos costo de clustering/HTML por corrida) sin perder nada real, justamente porque no hay grafo de imports compartido entre ambos. El repo raíz mantiene además un grafo fusionado (`graphify-out/graph.json` en la raíz, generado con `graphify merge-graphs`) para preguntas que cruzan ambos paquetes.

## Grafo de conocimiento (graphify) — actualización manual

Desde el 2026-10-13 los hooks de graphify (`post-commit`, `post-merge`, `post-checkout`) están **desactivados**
(renombrados a `*.disabled` en `.git/hooks` de cada paquete): generaban diffs enormes y conflictos en los PR. Nada
reconstruye ni comitea el grafo automáticamente. Para actualizarlo a mano:

```bash
cd merchsmith-backend && graphify update . && cd ..
cd merchsmith-frontend && graphify update . && cd ..
graphify merge-graphs merchsmith-backend/graphify-out/graph.json merchsmith-frontend/graphify-out/graph.json --out graphify-out/graph.json
```

y comitear esos archivos. Para reactivar un hook: `mv .git/hooks/<nombre>.disabled .git/hooks/<nombre>`.

## Entornos

| | Local | Staging | Producción |
|---|---|---|---|
| Rama | cualquiera | `dev` | `main` |
| GCP | — | `merchsmith-development` (us-central1) | `merchsmith-production` (europe-west2) |
| Backend | `:3001` | Cloud Run `backend-dev` (GitHub Action `deploy-staging.yml`) | Cloud Run `backend-prd` (`deploy-production.yml`, aplica migraciones) |
| Frontend | `:3000` | App Hosting `frontend-dev` (dev.merchsmith.com) | Cloud Run `frontend-prd` tras el LB (`merchsmith.com`, `api.merchsmith.com`) |
| BD | `merchsmith-dev-pg` | `merchsmith-dev-pg` | `merchsmith-prd-pg` |
| Secretos | Doppler `dev` | Doppler `stg` → Secret Manager | Doppler `prd` → Secret Manager |

En PRD, `/` es la web de marketing (Netlify detrás del balanceador) y la app vive en rutas por espacio:
`/platform`, `/distributor`, `/customer`, `/supplier`. El plan y estado de producción está en `PLAN-LAUNCH-PRD.md`.

## Manos a la obra

### Prerequisitos
- Node.js + pnpm (ambos paquetes lo usan como package manager).
- Acceso SSH configurado a GitHub (los submodules usan URLs `git@github.com:...`).
- Python 3 + [`graphifyy`](https://pypi.org/project/graphifyy/) si vas a reconstruir grafos manualmente (`uv tool install graphifyy`).

### Clonar

```bash
git clone --recurse-submodules git@github.com:AndreBE99/merchsmith.git
```

Si ya clonaste sin `--recurse-submodules`:

```bash
git submodule update --init --recursive
```

### Levantar cada paquete

**Backend** (`merchsmith-backend/`):

```bash
cd merchsmith-backend
pnpm install
doppler setup           # una vez: proyecto merchsmith-backend, config dev (las variables viven en Doppler)
pnpm prisma:generate
pnpm start:dev          # http://localhost:3001, Swagger en /api/docs (arranca con `doppler run --`)
pnpm prisma:migrate     # migraciones pendientes (también con Doppler; `prisma` a secas ya no ve variables)
```

**Frontend** (`merchsmith-frontend/`):

```bash
cd merchsmith-frontend
pnpm install
doppler setup           # una vez: proyecto merchsmith-frontend, config dev
pnpm dev                # http://localhost:3000 (arranca con `doppler run --`)
```

El frontend llama a `GET /api/me` contra el backend apenas hay login, así que conviene tener el backend corriendo primero.

## Día a día

- Cada paquete se trabaja como un repo normal: `git checkout -b feat/algo` (o `fix/algo`, la convención ya en uso), commits, PR contra `dev`, merge.
- `dev` despliega staging automáticamente; mergear `dev` → `main` despliega producción.
- Cuando querés que la raíz apunte al último commit de un paquete (por ejemplo, después de mergear una feature a `dev`), actualizá el submodule desde la raíz:

  ```bash
  cd merchsmith-backend && git pull origin dev && cd ..
  git add merchsmith-backend
  git commit -m "chore: bump merchsmith-backend"
  git push
  ```

- El grafo de graphify no se actualiza solo (ver arriba).

## Cosas importantes

- **Secretos**: viven en Doppler (proyectos `merchsmith-backend` y `merchsmith-frontend`, config `dev`); ya no hay `.env` locales. Una variable nueva se añade a Doppler y a su `.env.example` (solo nombres). Nunca se versionan `.env` / `.env.local`. Cada paquete documenta sus variables en su propio `CLAUDE.md`/`README.md`. Los entornos desplegados leen Doppler `stg`/`prd` sincronizado a Secret Manager (redesplegar tras cambiar un valor). Ningún secreto del backend (Stripe, Postmark, `FEED_CREDENTIALS_KEY`, claves de IA…) debe llegar al frontend.
- **Convención de ramas**: `dev` es la rama de integración y staging en ambos paquetes; `main` es producción. Las ramas de trabajo usan prefijo `feat/` o `fix/` seguido de una descripción corta (ej. `feat/store-filters`, `fix/feed-sync-dedupe-and-single-sync-lock`).
- **Versionado**: no hay versionado semántico formal entre paquetes; el "estado oficial" del producto es simplemente el par de commits (backend, frontend) que la raíz tiene fijados como submodules en un momento dado.
- **graphify-out/**: cada paquete y la raíz versionan `graph.json` (y en los paquetes también `GRAPH_REPORT.md`, `manifest.json`, `.graphify_labels.json` + `.sig`) pero **no** archivos locales a la máquina (`.graphify_python`, `.graphify_root`, `cache/`, `cost.json`, backups diarios) ni `graph.html` (se regenera desde `graph.json` con `graphify export html`).
