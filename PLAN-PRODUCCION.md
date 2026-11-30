# Merchsmith — Plan de implementación del entorno de PRODUCCIÓN

Fecha: 2026-11-28 · Estado: **borrador para revisión** (nada ejecutado todavía).

Decisiones ya tomadas (2026-11-28):

| # | Tema | Decisión |
|---|---|---|
| A | Proyecto GCP | `merchsmith-production` (hoy vacío). `merchsmith-development` queda para dev/staging. |
| B | Dominios | App en `merchsmith.com` (`www` redirige a la raíz); API en `api.merchsmith.com`. Antes del corte se valida en un subdominio temporal. |
| C | Datos iniciales | **Copia limpia de dev**: export de dev, limpieza de QA/test, import en PRD. |
| D | Pagos | **Stripe live desde el día 1** (tarjeta + BACS + Connect). |
| E | Ramas | `main` → PRD (`merchsmith.com`). `dev` → staging (`dev.merchsmith.com`). |
| F | Región | **Todo PRD en `europe-west2` (Londres)**. Como App Hosting no existe en Londres, el **frontend de PRD va en Cloud Run** (ver §2.1). |
| G | Sistema viejo | No se migra nada antiguo (Netlify, Supabase, Render, Vercel, AWS). Netlify solo se reemplaza en el DNS. |
| H | Datos | Solo **datos maestros**; sin histórico transaccional (ver Fase 5). |
| I | GitHub | Pasar la org a **GitHub Team** y proteger `main`, sin aprobaciones obligatorias, para seguir trabajando igual (Fase 1.11). |

---

## 1. Estado actual verificado (2026-11-28)

### 1.1 Lo que hay

| Pieza | Estado real | Fuente |
|---|---|---|
| DNS `merchsmith.com` | GoDaddy (`ns49/ns50.domaincontrol.com`) | `dig NS` |
| `merchsmith.com` | A `75.2.60.5` → **Netlify** (sitio anterior, activo) | `dig` + headers `server: Netlify` |
| `www.merchsmith.com` | CNAME `merchsmith.netlify.app` | `dig` |
| `dev.merchsmith.com` | A `35.219.200.13` → App Hosting `frontend-dev` (proyecto 260504493010) | headers `cache-tag` |
| Correo | Google Workspace (MX `aspmx.l.google.com`); SPF `include:_spf.google.com include:_spf.squarespace.com ~all`; DMARC `p=none` | `dig MX/TXT` |
| `api.*` / `app.*` | No existen | `dig` |
| Backend dev | Cloud Run `backend-dev` (us-central1, `merchsmith-development`), imagen por `cloudbuild.yaml`, trigger `backend-dev-deploy-org` disparado por GitHub Actions `deploy-dev.yml` **en push a `main`** | repo |
| Frontend dev | App Hosting `frontend-dev`, conectado a `Merchsmith/merchsmith-frontend` rama **`main`** | `apphosting.yaml`, memoria |
| BD | Una sola instancia `merchsmith-dev-pg` para todo | Doppler |
| GitHub | Org `Merchsmith`, plan Free (sin branch protection ni required reviewers en repos privados). El repo frontend tiene GitHub Environments `Preview`/`Production` (restos de Vercel). | `gh api` |

### 1.2 Doppler `prd`: hoy **no sirve** para producción

Comparación `stg` vs `prd` (solo nombres de variables, ningún valor impreso):

- **Backend `prd`** (27 vars) es básicamente una copia de dev:
  - `CLOUD_SQL_CONNECTION_NAME` = `merchsmith-development:us-central1:merchsmith-dev-pg` (**la BD de dev**).
  - `GCP_PROJECT_ID=merchsmith-development`, `GCS_BUCKET=merchsmith-development-assets`.
  - `DEVELOPMENT_MODE=true`, `NODE_ENV=development`, `ENABLE_DEV_AUTH_TOKEN_ENDPOINT` igual a stg.
  - `STRIPE_SECRET_KEY` = `sk_test_…` (idéntica a stg). `FRONTEND_APP_URL=http://localhost:3000`.
  - 17 variables con valor **idéntico** a stg (AI, Gmail OAuth, Xero, Firebase key, etc.).
  - Le faltan: `BACKEND_PUBLIC_URL`, `FRONTEND_URL` (CORS), `FEED_CREDENTIALS_KEY`, `CALENDAR_TOKEN_KEY`, `GOOGLE_CALENDAR_*`, `GOOGLE_MAPS_API_KEY`, `STRIPE_BACS_ENABLED`, `STRIPE_CONNECT_CLIENT_ID`.
- **Frontend `prd`** (4 vars): solo `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_test_`). Faltan las 6 restantes.

→ El config `prd` se reconstruye desde cero (Fase 3), sin heredar nada de stg salvo lo que se decida a propósito.

### 1.3 Inventario GCP verificado con gcloud (2026-11-28)

**`merchsmith-production`** (número 458970528066, bajo la organización 921495480675):

| Aspecto | Estado |
|---|---|
| Billing | Activo (`01B81C-202B2A-1B327E`, el mismo billing account que dev, supongo; confirmar) |
| IAM | `john@merchsmith.com` **owner**; `andre@` **editor + projectIamAdmin**. Suficiente para crearlo casi todo; las org policies y la GitHub App necesitan a John (u otro admin de la org). |
| APIs activas | Solo las de por defecto (BigQuery, logging, monitoring, storage, datastore/firestore, firebaserules). **Desactivadas**: run, sqladmin, secretmanager, cloudbuild, artifactregistry, iamcredentials, identitytoolkit, firebaseapphosting, compute… |
| Recursos | **Ninguno**: sin Cloud Run, Cloud SQL, buckets, secretos, service accounts propias, pools WIF ni base de datos de Firestore |
| Firebase | El proyecto **no** está añadido a Firebase todavía (hay que hacer `firebase projects:addfirebase`) |
| Org policies efectivas | `iam.allowedPolicyMemberDomains` = solo el dominio de Workspace (bloquea `allUsers`); `iam.automaticIamGrantsForDefaultServiceAccounts` aplicada (las SA por defecto nacen sin rol Editor, así que hay que dar los permisos explícitamente); `storage.uniformBucketLevelAccess` aplicada; regiones sin restricción; Cloud Run ingress sin restricción |

→ PRD es un proyecto limpio: se construye desde cero y no hay nada heredado que limpiar.

**Plantilla de dev (`merchsmith-development`)**, para replicar y mejorar:

| Recurso | Dev hoy | PRD |
|---|---|---|
| Cloud SQL `merchsmith-dev-pg` | **POSTGRES_17**, Enterprise, `db-g1-small` (máx. ~50 conexiones), ZONAL, 10 GB, IP pública sin redes autorizadas, **backups DESACTIVADOS** (PITR tampoco) | POSTGRES_17, ver §2.2 |
| Cloud Run `backend-dev` | 1 vCPU / 4 GiB, min 1 / max 4, sin CPU throttling, startup CPU boost, timeout 300 s, ingress `all`, SA `backend-service@`, **31 secretos** montados + `REDEPLOY` | Igual, con 2 vCPU y SA propia |
| Triggers | `backend-dev-deploy-org` (activo, se dispara a mano o vía Actions con `--branch`); `backend-dev-deploy` desactivado | `backend-prd-deploy` |
| WIF `github/merchsmith-backend` | `assertion.ref=='refs/heads/main'` | En dev cambia a `refs/heads/dev` (Fase 1) |

> ⚠️ **Urgente, independiente de PRD**: la BD de dev/staging no tiene backups. Hoy cualquier error (migración, `DELETE` mal hecho) es irrecuperable, y además es la fuente de la copia de la Fase 5. Activar ya los backups automáticos y el PITR en `merchsmith-dev-pg` (≈US$1–3/mes con 10 GB):
> ```bash
> gcloud sql instances patch merchsmith-dev-pg --project merchsmith-development --backup-start-time=03:00 --enable-point-in-time-recovery --retained-backups-count=7
> ```

Firebase (verificado tras el reauth): App Hosting `frontend-dev` en `us-central1`, runtime nodejs22, repo `Merchsmith-merchsmith-frontend`. Identity Platform en dev: email/contraseña activo, MFA de Identity Platform desactivada (la app usa su propio TOTP), hash SCRYPT (necesario para el import de la Fase 5.6).

---

## 2. Arquitectura objetivo

```
                                   GoDaddy DNS
          merchsmith.com · www.merchsmith.com · api.merchsmith.com  ──▶  1 IP global
                                         │
                     Global external Application LB  (cert gestionado para los 3 hosts,
                     Cloud Armor opcional, Cloud CDN opcional para /_next/static)
                     ├── host merchsmith.com      ──▶ serverless NEG ─▶ Cloud Run frontend-prd (Next.js)  europe-west2
                     ├── host www.merchsmith.com  ──▶ redirect 301 a https://merchsmith.com
                     └── host api.merchsmith.com  ──▶ serverless NEG ─▶ Cloud Run backend-prd (NestJS)   europe-west2
                                                                              │ Cloud SQL connector
                         ┌───────────────────────┬────────────────────────────┼──────────────────────┐
                         ▼                       ▼                            ▼                      ▼
                 Cloud SQL merchsmith-prd-pg  GCS merchsmith-          Identity Platform        Secret Manager
                 europe-west2 (HA, PITR)      production-assets        (servicio global)        réplica europe-west2
                                              europe-west2                                      ◀── Doppler prd (WIF)
        Artifact Registry europe-west2 · Cloud Build (pool regional europe-west2) · bucket de logs europe-west2
```

Mismo stack que dev, todo duplicado dentro de `merchsmith-production`. Ningún recurso de PRD vive en `merchsmith-development` ni comparte credenciales con él.

### 2.1 Región: todo en `europe-west2` (decidido)

Todo lo regional de PRD se crea en **`europe-west2` (Londres)**: Cloud Run (frontend y backend), Cloud SQL, GCS, Artifact Registry, Cloud Build (builds regionales), la replicación de Secret Manager (user-managed, `europe-west2`) y el bucket de logs. Solo hay tres piezas que no son regionales: el **LB** (global anycast, entra por el PoP de Google más cercano al usuario, así que ayuda a la latencia), **Identity Platform** (servicio global de Google) y el DNS.

**Frontend: Cloud Run en vez de App Hosting.** Firebase App Hosting solo ofrece en Europa `europe-west4` (Países Bajos); no hay Londres (doc oficial, revisado 2026-11-28). Para cumplir "todo en la misma región", el frontend de PRD se despliega como contenedor en Cloud Run `europe-west2`:
- Dockerfile de Next.js con `output: 'standalone'` (compatible con App Hosting, que ya genera standalone internamente; staging no se ve afectado).
- Build en Cloud Build: las `NEXT_PUBLIC_*` se inyectan en el build desde Secret Manager (`availableSecrets` → `--build-arg`), igual que hace App Hosting hoy.
- Ventajas: un solo LB y un solo certificado para la app y la API, misma forma de desplegar, rollback y observar que el backend, y Cloud Armor/CDN delante de todo.
- Coste: staging (App Hosting) y PRD (Cloud Run) despliegan el frontend de forma distinta. Para paridad total se puede mover también staging a Cloud Run más adelante (opcional, no bloquea).

Medición rápida tras el despliegue: latencia API (`curl -w %{time_total}`) desde UK, objetivo p50 < 150 ms en endpoints simples.

### 2.2 Dimensionamiento inicial (ajustable)

| Recurso | Configuración PRD | Motivo |
|---|---|---|
| Cloud SQL | PostgreSQL **17** (igual que `merchsmith-dev-pg`), edición Enterprise, `db-custom-2-8192`, **HA regional**, SSD 50 GB con auto-crecimiento, backups diarios (30 retenidos), **PITR 7 días**, deletion protection, ventana de mantenimiento domingo 02:00 UK, `max_connections` ≥ 100, flags `log_min_duration_statement=1000` | Datos reales; restauración probada (P0 de GO-LIVE) |
| Cloud Run `backend-prd` | 4 GiB / 2 vCPU, `--no-cpu-throttling`, `min-instances=1`, `max-instances=6`, `PRISMA_CONNECTION_LIMIT=5` (6×5 = 30 conexiones), timeout 300 s, SA dedicada | Mismos motivos que dev (feeds grandes, Chromium para PDFs, crons in-process con advisory locks) |
| Cloud Run `frontend-prd` | 1 GiB / 1 vCPU, `min-instances=1`, `max-instances=10`, concurrency 80, ingress `internal-and-cloud-load-balancing` | Evita cold starts; solo accesible vía LB |
| GCS | `merchsmith-production-assets` (`europe-west2`), uniform access, soft delete 7 días, versionado, CORS solo a `https://merchsmith.com` | Activos de clientes |
| LB | Un Global external Application LB, URL map por host (app / www→redirect / api), 2 serverless NEG `europe-west2`, certificado gestionado con 3 SAN | La domain mapping de Cloud Run no existe en `europe-west2`; el LB además habilita Cloud Armor y CDN |

Coste aproximado (orden de magnitud, a validar en la calculadora; Londres es ~10–15 % más caro que us-central1): Cloud SQL HA ~US$280/mes (sin HA ~US$140), Cloud Run backend con 1 instancia siempre activa ~US$120–170, Cloud Run frontend ~US$30–50, LB ~US$20, GCS + logging + Artifact Registry ~US$20–40, GitHub Team US$4/usuario. **Total ≈ US$480–580/mes.**

---

## 3. Fases

Orden: **0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 (ensayo) → 8 (validación) → 9 (corte DNS) → 10 (post)**.
Hasta la Fase 9 **nada** cambia para `merchsmith.com` (Netlify sigue sirviendo).

### Fase 0 — Preparación e inventario (sin efectos)

1. Re-autenticar: `gcloud auth login --update-adc`, `firebase login --reauth`.
2. Inventario de `merchsmith-production`:
   ```bash
   gcloud projects describe merchsmith-production
   gcloud billing projects describe merchsmith-production
   gcloud services list --enabled --project merchsmith-production
   gcloud projects get-iam-policy merchsmith-production --format=json
   gcloud resource-manager org-policies list --project merchsmith-production
   gcloud sql instances list --project merchsmith-production
   gcloud run services list --project merchsmith-production
   gcloud storage buckets list --project merchsmith-production
   gcloud secrets list --project merchsmith-production
   gcloud iam workload-identity-pools list --location global --project merchsmith-production
   firebase projects:list   # ¿merchsmith-production ya es proyecto Firebase?
   ```
3. Anotar la versión de PostgreSQL, los flags y el tamaño de `merchsmith-dev-pg`, y la configuración actual de `backend-dev` (`gcloud run services describe backend-dev --region us-central1 --format=export`), que sirve de plantilla.
4. Presupuesto: crear un **budget alert** en el billing account (50/90/100 %) antes de crear recursos.
5. Bajar el **TTL** de `@`, `www` y `api` en GoDaddy a 300 s **48 h antes** de la Fase 9.

### Fase 1 — Separar ramas: `dev` → staging, `main` → PRD

Hoy dev despliega desde `main`. Esto se cambia **primero**, porque en cuanto exista PRD, un merge a `main` desplegará a producción.

**Backend (`merchsmith-backend`)**
1. `cloudbuild.yaml`: parametrizar con sustituciones (`_SERVICE`, `_REGION`, `_AR_REPO`, `_MAX_INSTANCES`, `_MIN_INSTANCES`, `_SERVICE_ACCOUNT`) en vez de `backend-dev` y `us-central1` fijos. Un mismo archivo para los dos entornos.
2. Añadir un paso de **migraciones** antes del `gcloud run deploy`: `prisma migrate deploy` con el Cloud SQL Auth Proxy dentro de Cloud Build, o mejor un **Cloud Run Job** `migrate` con la misma imagen y los mismos secretos, ejecutado y esperado (`gcloud run jobs execute migrate --wait`). Si falla la migración, no se despliega. Hoy las migraciones son manuales y había una sola BD; con dos BD el olvido sale caro.
3. `deploy-dev.yml` → renombrar a `deploy-staging.yml`, `on.push.branches: [dev]`, `--branch dev`.
4. WIF en `merchsmith-development`: cambiar el `attribute-condition` del provider `github/merchsmith-backend` de `refs/heads/main` a `refs/heads/dev`.
5. Trigger `backend-dev-deploy-org`: rama `^dev$`.
6. Nuevo `deploy-production.yml`: `on.push.branches: [main]` + `workflow_dispatch`, autenticado contra un pool WIF **del proyecto de producción** (Fase 2.6), que ejecuta el trigger `backend-prd-deploy`.

**Frontend (`merchsmith-frontend`)**
7. App Hosting `frontend-dev` (staging, `us-central1`, sin cambios de hosting): cambiar la rama viva a `dev` (Console → App Hosting → frontend-dev → Settings → Deployment).
8. PRD no usa App Hosting: añadir `Dockerfile` + `cloudbuild.yaml` al frontend, `output: 'standalone'` en `next.config.ts`, y `.github/workflows/deploy-production.yml` (push a `main`) que lanza el trigger `frontend-prd-deploy` vía WIF (provider `merchsmith-frontend`, solo `refs/heads/main`). Antes de usarlo en PRD, comprobar que un rollout de staging con `standalone` sigue bien.
9. Quitar los GitHub Environments `Preview`/`Production` heredados de Vercel (o dejarlos si no molestan).

**Proceso de git**
10. Flujo: `feature/*` → PR a `dev` (staging) → validación en `dev.merchsmith.com` → PR `dev → main` (release) → producción. La skill `git-ship` ya sigue este flujo.
11. **GitHub Team** (decidido). Lo hace un owner de la org (Settings → Billing → Upgrade; US$4/usuario/mes). Configuración pensada para **no cambiar la forma de trabajar** (feature → PR a `dev` → PR `dev → main`, como hace `git-ship`):
    - Ruleset en `main` de ambos repos: **exigir PR** (sin push directo), **0 aprobaciones obligatorias** (puedes mergear tus propios PRs como hoy), bloquear force-push y borrado de la rama.
    - Opcional: exigir que pase un check (tests/lint) antes de mergear a `main`. Si hoy no hay CI de tests, se añade después; no bloquea.
    - Ruleset más suave en `dev`: bloquear force-push y borrado; push directo permitido.
    - Bypass para admins de la org solo para emergencias.
    - Riesgos: casi ninguno. Lo único que cambia es que un `git push origin main` directo será rechazado (hoy ya se trabaja por PR). Comprobar después que `git-ship` mergea `dev → main` sin errores.
12. Verificar: un push a `dev` despliega staging; un push a `main` **todavía no** despliega nada (PRD aún no existe).

#### Estado de ejecución de la Fase 1 (2026-11-28): completa salvo GitHub Team

Hecho (código sin commitear; GCP aplicado):
- Backend: `cloudbuild.yaml` parametrizado (valores por defecto = staging, idénticos a hoy: `backend-dev`, us-central1, 1 vCPU, 4 GiB, min 1 / max 4) + paso `migrate` (Cloud Run Job `prisma migrate deploy`, solo con `_RUN_MIGRATIONS=true`, es decir, solo PRD). `Dockerfile` copia `prisma/` a la imagen para ese job.
- Backend: `deploy-dev.yml` → `deploy-staging.yml` (push a `dev`, `--branch dev`).
- Frontend: `output: 'standalone'` + `Dockerfile` + `.dockerignore` + `cloudbuild.yaml` (PRD, europe-west2). Build local OK y `server.js` probado (`/login` 200, CSS y `public/` 200). La imagen Docker se prueba en Cloud Build en la Fase 2 (no hay Docker en local).
- Frontend: comentario de `apphosting.yaml` (App Hosting = solo staging).
- GCP dev, **transitorio**: el provider WIF `github/merchsmith-backend` acepta `refs/heads/main` **y** `refs/heads/dev`; el filtro del trigger `backend-dev-deploy-org` pasa a `^(main|dev)$`.
- App Hosting `frontend-dev`: rama viva `main` → **`dev`** (aplicado; `dev.merchsmith.com` responde 200).
- `scripts/github-protect-branches.sh` (rulesets, probado en `--dry-run`). La org está en plan **Free** con 3 miembros, y la API de rulesets responde 403 hasta el upgrade.

Pendiente, en este orden:
1. ✅ (2026-11-28) PRs [backend#63](https://github.com/Merchsmith/merchsmith-backend/pull/63) y [frontend#29](https://github.com/Merchsmith/merchsmith-frontend/pull/29) mergeados en `dev`. Workflow **Deploy backend (staging)** en `dev` OK (WIF aceptó `refs/heads/dev`) → build `e36fb246`: build/push/migrate (`Migrations skipped`)/deploy SUCCESS → revisión `backend-dev-00077-8bq` (imagen `0786373`, 1 vCPU, min 1 / max 4, igual que antes), `/api/docs` 200. App Hosting `rollout-2026-11-28-001` desde `dev` `d6b05be` (ya con `standalone`) SUCCEEDED, `dev.merchsmith.com/login` 200.
2. ✅ (2026-11-28) Releases [backend#64](https://github.com/Merchsmith/merchsmith-backend/pull/64) (`main`=`218e57b`) y [frontend#30](https://github.com/Merchsmith/merchsmith-frontend/pull/30) (`main`=`ff7c76c`) mergeados. Verificado: el merge a `main` no lanzó ningún workflow ni rollout. `main` ya no despliega nada.
3. ✅ (2026-11-28) Transición cerrada: provider WIF `github/merchsmith-backend` = solo `refs/heads/dev`; trigger `backend-dev-deploy-org` con filtro `^dev$`.
4. ⏳ **John** (owner de la org): upgrade a GitHub Team (~US$4 × 3 miembros) → `scripts/github-protect-branches.sh`.
5. Opcional: borrar los GitHub Environments `Preview`/`Production` del frontend (restos de Vercel).

Ventana de desfase conocida: hasta que se mergee el paso 1, el frontend de staging ya despliega desde `dev` pero el backend de staging aún lo hace desde `main`. Como `dev` y `main` tienen hoy el mismo contenido, no pasa nada mientras no se mergee nada nuevo a `dev` antes del paso 1.

### Fase 2 — Infraestructura base en `merchsmith-production`

Todo por script versionado (`merchsmith-backend/infra/prd/*.sh`), basado en `gcp-foundations-setup.sh`, `gcs-bucket-setup.sh` y `pubsub-setup.sh`, para que sea repetible.

1. **APIs**: run, sqladmin, cloudbuild, artifactregistry, secretmanager, iamcredentials, sts, storage, identitytoolkit, firebase, certificatemanager, compute (LB), monitoring, logging, cloudscheduler (si hiciera falta), pubsub (solo si se activa `FEED_SYNC_USE_QUEUE`).
2. **Acceso público sin tocar la org policy**: `iam.allowedPolicyMemberDomains` está aplicada en PRD y bloquea `allUsers`. En vez de pedir una excepción como en dev (`org-policy-exception.yaml`), desplegar Cloud Run con `--no-invoker-iam-check` (desactiva la comprobación IAM del invoker sin conceder nada a `allUsers`) **y** `--ingress internal-and-cloud-load-balancing`, de modo que solo el LB llega al servicio. Si la opción no encajara, pedir a John (admin de la org) la excepción solo para este proyecto. Comprobar también en la Fase 2.7 que la policy no rechaza los principals WIF de Doppler (`principal://…`); si los rechaza, hace falta la misma excepción.
   - `iam.automaticIamGrantsForDefaultServiceAccounts` está aplicada: la SA por defecto de Cloud Build/Compute no tiene permisos, así que todo se ejecuta con las SA dedicadas del punto 3.
   - Añadir el proyecto a Firebase: `firebase projects:addfirebase merchsmith-production` (requisito para Identity Platform y las Firebase web API keys).
3. **Service accounts** (mínimo privilegio):
   - `backend-prd@` → `cloudsql.client`, `secretmanager.secretAccessor`, `storage.objectAdmin` **solo** en el bucket de PRD, `iam.serviceAccountTokenCreator` sobre sí misma (URLs firmadas de GCS), `firebaseauth.admin` (Identity Platform).
   - `cloudbuild-deployer-prd@` → `run.admin`, `artifactregistry.writer`, `iam.serviceAccountUser` sobre `backend-prd@`, `logging.logWriter`.
   - `github-deploy-trigger-prd@` → solo `cloudbuild.builds.editor` + actAs `cloudbuild-deployer-prd@`.
4. **Artifact Registry**: repo `backend` (docker) en la región elegida.
5. **Cloud SQL** `merchsmith-prd-pg` (especificación en §2.2). Usuario de aplicación propio con contraseña generada (en Doppler `prd`). Sin redes autorizadas: acceso solo por connector o proxy con IAM.
6. **WIF GitHub**: pool `github`, provider `merchsmith-backend` con `attribute-condition` `assertion.repository=='Merchsmith/merchsmith-backend' && assertion.ref=='refs/heads/main'`.
7. **WIF Doppler**: pool `doppler`, issuer **`https://api.doppler.com`** (no `oidc.doppler.com`; ese error ya nos pasó en dev). Dos principals (backend y frontend) con `secretmanager.admin`.
8. **GCS** `merchsmith-production-assets` + CORS + soft delete.
9. **Identity Platform**: habilitar en el proyecto, proveedor Email/Password, MFA TOTP si se usa, **dominios autorizados**: `merchsmith.com`, `www.merchsmith.com`, y el dominio temporal de validación. Plantillas de email (reset, verificación) con remitente y URL de acción de producción.
10. **Cloud Run `backend-prd`** (`europe-west2`; primer deploy con una imagen construida de `main`), con los secretos montados (`--update-secrets` con **toda** la lista de `doppler-*`).
11. **Cloud Run `frontend-prd`** (`europe-west2`), imagen del Dockerfile del frontend; SA `frontend-prd@` (solo `secretAccessor` sobre `doppler-fe-*` para el build).
12. **LB + certificado** gestionado para `merchsmith.com`, `www.merchsmith.com` y `api.merchsmith.com`, más el dominio temporal de validación. El certificado de cada host se emite cuando su DNS apunta al LB, así que `api` y el temporal se pueden apuntar ya y la raíz/`www` en el corte. Para evitar la espera en el corte, usar **Certificate Manager con autorización DNS** (CNAME `_acme-challenge`): el certificado de la raíz se emite **antes** de mover el registro A.
13. **Sin triggers** (cambio respecto al borrador): GitHub Actions `deploy-production.yml` (en cada repo, push a `main`) hace `gcloud builds submit` en `europe-west2` como `cloudbuild-deployer-prd`, con `SHORT_SHA` y las sustituciones de PRD. Así no hace falta ninguna GitHub App ni Developer Connect en el proyecto de producción. Seguro: los workflows no hacen nada hasta que la variable del repo `PRD_DEPLOY_ENABLED` valga `true`.

#### Estado de ejecución de la Fase 2 (2026-11-28)

Hecho (scripts en `merchsmith-backend/infra/prd/`, idempotentes):
- **IAM de Andre** en `merchsmith-production` (aprobado): + `roles/iam.serviceAccountAdmin` + `roles/iam.workloadIdentityPoolAdmin` (Editor no cubre permisos sobre SA ni WIF).
- `01-foundations.sh`: APIs; SAs `backend-prd`, `frontend-prd`, `cloudbuild-deployer-prd`, `github-deploy-prd` con mínimo privilegio; Artifact Registry `backend` y `frontend` (europe-west2, limpieza: conserva 20, borra >30 días); bucket `merchsmith-production-assets` (europe-west2, uniforme, sin acceso público, versionado, soft delete 7 d, CORS a merchsmith.com/www); bucket `merchsmith-production-build-source` (borra a los 14 d); WIF `github` (providers `merchsmith-backend` y `merchsmith-frontend`, solo `refs/heads/main`) y WIF `doppler` (provider, issuer `https://api.doppler.com`). La org policy de dominio **no** bloqueó los principals WIF.
- `02-cloudsql.sh`: **`merchsmith-prd-pg`** PostgreSQL 17 Enterprise, `db-custom-2-8192`, **HA** (zonas b/c), SSD 50 GB auto, backups 02:00 UTC ×30, PITR 7 d, mantenimiento domingo 03:00 UTC (canal production), Query Insights, `log_min_duration_statement=1000`, **solo conexiones con certificado** (connector/Auth Proxy), deletion protection. Conexión: `merchsmith-production:europe-west2:merchsmith-prd-pg`. Contraseña de `postgres` generada y guardada en Doppler `merchsmith-backend/prd` → `POSTGRES_PASSWORD` (nunca impresa).
- `03-identity.sh`: Firebase añadido al proyecto; Identity Platform con email+contraseña, MFA de IdP desactivada (la app usa su TOTP), dominios autorizados `merchsmith.com`, `www`, `app.merchsmith.com` (temporal) y los de Firebase; web app "Merchsmith PRD"; config guardada en Doppler prd (`NEXT_PUBLIC_FIREBASE_*` en el frontend, `FIREBASE_WEB_API_KEY` en el backend).
- Prueba: `gcloud builds submit` en PRD respeta `SHORT_SHA` pasado por sustitución.
- Prueba: la imagen del frontend (Dockerfile standalone) se compila en Cloud Build de PRD (294 MB) y el contenedor responde `/login` 200. Nota: el build **exige** `NEXT_PUBLIC_FIREBASE_API_KEY` y `_AUTH_DOMAIN` (validación de env en el prerender).
- Workflows `deploy-production.yml` en backend y frontend (sin commitear).

- **Doppler → Secret Manager** (2026-11-28): backend `prd` con sync de Doppler (conexión `gcp-merchsmith-production-backend`, prefijo `doppler-`, réplica europe-west2, Multi-Secret). El **frontend no tiene sync**: el workplace de Doppler (plan Developer) llegó al límite de 5 syncs. En su lugar, `merchsmith-frontend/scripts/sync-prd-public-env.sh` copia los 7 `NEXT_PUBLIC_*` de `prd` a `doppler-fe-*` y se ejecuta en **cada push a `main`** (job `sync-public-env` de `deploy-production.yml`, antes del build). Token: service token de Doppler de solo lectura `github-actions-prd` → secreto de repo `DOPPLER_TOKEN_PRD`. `github-deploy-prd` tiene `secretmanager.viewer` + `secretAccessor` + `secretVersionAdder` solo sobre `doppler-fe-*` (condición IAM). Verificado en `main` (2026-11-28): job `sync-public-env` OK, `0 of 7 changed`; deploy saltado por el seguro. Releases [backend#66](https://github.com/Merchsmith/merchsmith-backend/pull/66) (`main`=`5251793`) y [frontend#32](https://github.com/Merchsmith/merchsmith-frontend/pull/32) (`main`=`1a7ddea`). Si algún día se pasa Doppler a Team, sustituir por una sync normal y borrar el script/job. Conexión `gcp-merchsmith-production-frontend` (0 syncs) sin uso: se puede borrar.
- Valores frontend `prd` puestos: `NEXT_PUBLIC_APP_URL=https://app.merchsmith.com` (temporal hasta el corte), `NEXT_PUBLIC_BACKEND_API_URL=https://api.merchsmith.com`, `NEXT_PUBLIC_DEVELOPMENT_MODE=false`. Falta `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` live (hoy `pk_test_`).

- ⚠️ **Incidente staging (2026-11-28 22:23 UTC)**: la conexión de Doppler de staging (`merchsmith-backend`, `f44f4b00…`) escribió los valores de **backend `prd`** en el Secret Manager de **dev** y 18 s después **borró 27 secretos `doppler-*`** (probablemente se creó y eliminó una sync de `prd` sobre esa conexión, con "borrar secretos"). El deploy de staging falló (`secret … was not found`); la revisión anterior siguió sirviendo. Recuperado: 26 secretos recreados desde Doppler `stg` (sin imprimir valores) → build `55068e69` → `backend-dev-00079-vfl`, `/api/docs` 200. Lección: **en Doppler nunca crear syncs de `prd` sobre las conexiones de staging** (`merchsmith-backend` / `merchsmith-frontend` apuntan al proyecto de dev). Durante ~18 s los valores de `prd` (incl. `POSTGRES_PASSWORD`) estuvieron en el proyecto de dev; riesgo bajo, pero conviene rotar `POSTGRES_PASSWORD` de PRD antes de cargar datos (Fase 5).

Pendiente de la Fase 2 (va después de la Fase 3, porque los servicios necesitan los secretos):
- `04-cloudrun.sh`: crear `backend-prd` y `frontend-prd` con SA, secretos, Cloud SQL, ingress `internal-and-cloud-load-balancing` y `--no-invoker-iam-check`.
- ✅ (2026-11-28) `05-loadbalancer.sh`: IP global **136.68.210.52** (`merchsmith-prd-ip`); NEGs serverless + backend services (`merchsmith-prd-{backend,frontend}-bs`, logging 100 %); URL map `merchsmith-prd-https` (api → backend; raíz y app → frontend; www → 301 a la raíz); `merchsmith-prd-http-redirect` (80 → 301 https); Certificate Manager: certificado gestionado `merchsmith.com` + `*.merchsmith.com` con autorización DNS, cert map `merchsmith-prd-certmap`; SSL policy MODERN TLS ≥1.2; reglas 80/443. Cloud Armor y CDN: no activados (opcionales).
  - **DNS en GoDaddy (añadir ya):** `CNAME _acme-challenge` → `ccbd468c-1720-4764-a1a3-0d7febeda74e.12.authorize.certificatemanager.goog.`; `A api` → 136.68.210.52; `A app` → 136.68.210.52. **Solo en el corte (Fase 9):** `A @` → 136.68.210.52 y `www` → A 136.68.210.52 (hoy CNAME a Netlify).
- Restringir la API key web de Firebase (referrers de merchsmith.com + solo las APIs de Identity Toolkit/Secure Token).
- Budget alert en el billing account (requiere rol de billing: **John**).
- Monitoring/uptime y alertas (se pueden preparar con los servicios creados).

### Fase 3 — Secretos: reconstruir Doppler `prd`

Reglas: **ningún valor copiado de stg salvo los marcados**. Generar claves nuevas con `openssl rand -base64 32`. Sincronizar Doppler → Secret Manager de `merchsmith-production` (prefijos `doppler-` / `doppler-fe-`).

**Backend `prd`**

| Variable | Valor PRD |
|---|---|
| `NODE_ENV` | `production` |
| `DEVELOPMENT_MODE` | `false` |
| `ENABLE_DEV_PERSONA` | sin definir / `false` |
| `ENABLE_DEV_AUTH_TOKEN_ENDPOINT` | `false` |
| `MFA_DISABLED` | sin definir |
| `LOG_LEVEL` | `info` (o `log`) |
| `GCP_PROJECT_ID` | `merchsmith-production` |
| `CLOUD_SQL_CONNECTION_NAME` | `merchsmith-production:<región>:merchsmith-prd-pg` |
| `DATABASE_URL` / `DIRECT_URL` | socket `/cloudsql/…` de PRD, usuario de aplicación |
| `PRISMA_CONNECTION_LIMIT` / `PRISMA_POOL_TIMEOUT` | `5` / `20` |
| `GCS_BUCKET` / `GCS_LOCATION` | `merchsmith-production-assets` / región |
| `FIREBASE_WEB_API_KEY` | key web del proyecto Firebase **de producción** |
| `FRONTEND_APP_URL` | `https://merchsmith.com` |
| `FRONTEND_URL` (CORS, lista) | `https://merchsmith.com,https://www.merchsmith.com,<dominio temporal>` (quitar el temporal tras el corte) |
| `BACKEND_PUBLIC_URL` / `BACKEND_URL` | `https://api.merchsmith.com` |
| `STRIPE_SECRET_KEY` | `sk_live_…` (o mejor una **restricted key** `rk_live_`) |
| `STRIPE_WEBHOOK_SECRET` | del endpoint live nuevo |
| `STRIPE_CONNECT_CLIENT_ID` | `ca_…` live |
| `STRIPE_BACS_ENABLED` | `true` (Bacs Direct Debit activado en la cuenta live) |
| `FEED_CREDENTIALS_KEY` / `CALENDAR_TOKEN_KEY` | ver Fase 5.4 (re-cifrado) |
| `AI_PROVIDER` / `AI_API_KEY` / `AI_MODEL` | key de Anthropic **propia de PRD** (otro workspace o key, para separar costes y límites) |
| `GMAIL_OAUTH_*` | buzón remitente de producción (p. ej. `notifications@merchsmith.com`); refresh token nuevo |
| `POSTMARK_*`, `REPLY_DOMAIN`, `MAILBOX_LOG_DOMAIN` | si se usa Postmark en PRD: server/stream de producción, webhook user/password nuevos |
| `GOOGLE_CALENDAR_*`, `MICROSOFT_CALENDAR_*`, `CALENDLY_*` | clientes OAuth con redirect URIs de `api.merchsmith.com` (o diferir si no son go-live) |
| `GOOGLE_MAPS_API_KEY` | key nueva restringida por referrer/API |
| `XERO_CLIENT_ID/SECRET/REDIRECT_URI`, `XERO_WEBHOOK_KEY` | app Xero de producción (diferido según GO-LIVE §5) |
| `QBO_*` | diferido |
| `STORE_PLATFORM_DOMAIN`, `STORE_DOMAIN_CNAME_TARGET` | diferido (login con marca) |
| `FEED_SYNC_USE_QUEUE` | `false` (como dev) |
| `ACCOUNTING_SYNC_DISABLED`, `EVERMERCH_AI_DISABLED` | `true` mientras esas funciones estén fuera del go-live |

**Frontend `prd`**

| Variable | Valor PRD |
|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://merchsmith.com` |
| `NEXT_PUBLIC_BACKEND_API_URL` | `https://api.merchsmith.com` (con el mismo sufijo de ruta que use stg) |
| `NEXT_PUBLIC_DEVELOPMENT_MODE` | `false` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` / `_AUTH_DOMAIN` / `_PROJECT_ID` | del Firebase de `merchsmith-production` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_live_…` |
| `NEXT_PUBLIC_MOCK_AUTH` | sin definir |

Además:
- Restringir quién ve/edita `prd` en Doppler (roles por entorno).
- En stg dejar `private_mode_enabled` encendido (lo controla la BD, ver Fase 5).
- Las variables `NEXT_PUBLIC_*` se fijan en el build: cualquier cambio exige un rollout nuevo. En Cloud Run, esperar a que Doppler sincronice la versión nueva **antes** de crear la revisión.

#### Estado de ejecución de la Fase 3 (2026-11-28)

- `POSTGRES_PASSWORD` de PRD **rotada** (Doppler + Cloud SQL) tras el incidente de staging.
- Doppler backend `prd` rellenado: `NODE_ENV=production`, `DEVELOPMENT_MODE=false`, `ENABLE_DEV_AUTH_TOKEN_ENDPOINT=false`, `LOG_LEVEL=info`, proyecto/bucket/región de PRD, `CLOUD_SQL_CONNECTION_NAME` de PRD, `DATABASE_URL`/`DIRECT_URL` por socket `/cloudsql/…` con `${POSTGRES_PASSWORD}` (referencia), `PRISMA_CONNECTION_LIMIT=5`, `PRISMA_POOL_TIMEOUT=20`, `FRONTEND_APP_URL=https://app.merchsmith.com`, `FRONTEND_URL` (app + raíz + www), `BACKEND_PUBLIC_URL=https://api.merchsmith.com`, `FEED_CREDENTIALS_KEY` y `CALENDAR_TOKEN_KEY` **nuevas** (32 B), `FEED_SYNC_USE_QUEUE=false`, `ACCOUNTING_SYNC_DISABLED=true`, `EVERMERCH_AI_DISABLED=true`, `STRIPE_BACS_ENABLED=false` (hasta live). Eliminados de `prd`: `PORT`, `XERO_*`.
- **Pendiente de valores externos** (siguen heredados de stg o faltan): `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET`/`STRIPE_CONNECT_CLIENT_ID` + `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` live; `GMAIL_OAUTH_*` del remitente de PRD; `AI_API_KEY` propia de PRD; `GOOGLE_MAPS_API_KEY`.
- `04-cloudrun.sh`: `backend-prd` (2 vCPU, 4 GiB, sin throttling, gen2, 30 secretos, Cloud SQL) y `frontend-prd` (1 vCPU, 1 GiB), ambos con ingress `internal-and-cloud-load-balancing` + `--no-invoker-iam-check`; acceso directo a `run.app` → 404 (verificado). Andre + `roles/run.admin` (aprobado).
- `github-deploy-prd` + `storage.legacyBucketReader` en el bucket de builds (`builds submit` lo exige).
- **Frontend en PRD desplegado**: `frontend-prd-00002-2h4`, imagen `1a7ddea`. `PRD_DEPLOY_ENABLED=true` en el frontend.
- ⚠️ **Backend: las migraciones no crean el esquema desde cero.** La primera (`20240604000000_add_system_admin_permission`) supone las tablas base del esquema Supabase "Phase A" (p. ej. `permissions`), que nunca se crearon por migración. `prisma migrate deploy` sobre la BD vacía falló (P3018) → `backend-prd` sigue con la imagen de relleno y `PRD_DEPLOY_ENABLED=false` en el backend hasta la Fase 5. **Cambio en la Fase 5**: restaurar el **dump completo** de dev (esquema + `_prisma_migrations` + datos limpios), no `--data-only`; antes, recrear la base `postgres` de PRD (hoy solo tiene `_prisma_migrations` con el intento fallido). Después, reactivar `PRD_DEPLOY_ENABLED` en el backend: los deploys solo aplicarán migraciones nuevas.

#### Cambio de enfoque (2026-11-28): URLs por defecto de Cloud Run hasta el final

Decisión: el DNS de `merchsmith.com` (incluidos `api`, `app` y la validación del certificado) se deja **para el final**. Mientras tanto se usan las URLs de Cloud Run:
- Frontend: `https://frontend-prd-458970528066.europe-west2.run.app`
- Backend: `https://backend-prd-458970528066.europe-west2.run.app`

Aplicado: ingress `all` en ambos servicios (siguen sin `allUsers`, con `--no-invoker-iam-check`); Doppler `prd` → `NEXT_PUBLIC_APP_URL`/`NEXT_PUBLIC_BACKEND_API_URL` (frontend) y `FRONTEND_APP_URL`/`BACKEND_PUBLIC_URL` (backend) a esas URLs, `FRONTEND_URL` incluye la del frontend; Identity Platform y CORS del bucket autorizan el host `frontend-prd-…run.app`. El balanceador queda creado y sin uso (≈US$20/mes) para el corte.

**En el corte (Fase 9), además de lo ya listado:** añadir los registros DNS (incl. `_acme-challenge`, `api`), esperar el certificado `ACTIVE`, volver las URLs de Doppler a `https://merchsmith.com` / `https://api.merchsmith.com`, ingress `internal-and-cloud-load-balancing` en ambos servicios, y quitar el host `run.app` de Identity Platform, CORS y `FRONTEND_URL`.

### Fase 4 — Stripe live

1. Activar la cuenta live (datos de empresa, banco de liquidación, verificación). Confirmar con el equipo: ¿la cuenta live es la misma `acct_1DyR8v…`?
2. Activar **Bacs Direct Debit** en live (requiere aprobación de Stripe; puede tardar días: **pedirlo ya**).
3. Webhook live → `https://api.merchsmith.com/api/webhooks/stripe` con los mismos 4 eventos que el endpoint de test (`we_1UgFD0…`) → `STRIPE_WEBHOOK_SECRET`.
4. **Connect live**: configurar la plataforma, redirect `https://api.merchsmith.com/api/stripe/connect/callback`, branding → `STRIPE_CONNECT_CLIENT_ID`.
5. Productos/precios de suscripción de plataforma (si `platform-billing` los usa): recrearlos en live y actualizar los IDs guardados en BD (ver Fase 5).
6. Tarjeta: decidir el IVA de la comisión (D-27) antes del día 1.
7. Prueba real de pequeño importe (£1) con tarjeta propia + reembolso, y un mandato BACS de prueba.

### Fase 5 — Datos: copia limpia de dev → PRD

La copia trae referencias que **no valen en PRD**. Proceso en una BD intermedia, nunca limpiando sobre dev:

0. Requisito: backups y PITR activados en `merchsmith-dev-pg` (ver §1.3) y un backup on-demand justo antes del export (`gcloud sql backups create --instance merchsmith-dev-pg`).
1. **Congelar** escrituras relevantes en dev durante el export (aviso al equipo).
2. `pg_dump -Fc` de `merchsmith-dev-pg` → restaurar en una base **scratch** (`merchsmith_prd_staging` en la instancia de PRD o en local) con `_prisma_migrations` incluido, para que PRD quede con el mismo historial de migraciones.
3. **Script de limpieza versionado** (`scripts/prd/clean-dev-copy.sql` + `.ts`), revisado línea a línea. Como mínimo:
   - Usuarios y organizaciones de QA: `qa.*` (personas del profile switcher), `abetancourt.dev+test-*@gmail.com`, `admin@platform.com` si es de prueba, datos de `seed-test-*` (basket, orders, team, supplier relationship).
   - `users.metadata` → borrar la persona de desarrollo y los flags de dev.
   - **Solo datos maestros (decidido).** Se conservan: plataforma (`platform_settings`, planes), distribuidor(es) reales con entornos, equipo, branding y brand assets; clientes reales con sus usuarios y direcciones; proveedores y relaciones; catálogo (productos, categorías, overrides, decoraciones, layout de tienda, asignaciones); reglas de precio y descuento, términos y plantillas. Se **vacían** todas las tablas transaccionales: proyectos, line items, quotes/aprobaciones, proofs, cestas, pedidos, pedidos a proveedor, envíos, facturas, pagos, créditos/ledger, notificaciones, mensajes/chats/comentarios, emails y su log, calendario, auditoría, runs de feed-sync y raw records (se regeneran en el primer sync). Lista exacta de tablas a validar contra `schema.prisma` en el script.
   - **Stripe**: anular IDs de modo test (`stripe_customer_id`, `stripe_payments`, suscripciones de plataforma, cuentas Connect `acct_…` de test, payment methods).
   - **Tokens OAuth** (Google/Outlook/Calendly/mailbox/Xero/QBO): borrar las conexiones; los usuarios las reconectan en PRD.
   - **TOTP**: resetear la MFA de los usuarios conservados (el secreto va cifrado con una clave de dev).
   - `platform_settings.private_mode_enabled` → **`false`** solo en el momento del go-live (Fase 9); hasta entonces `true`, para no enviar emails reales durante la validación.
   - `distributor_product_overrides` y otras tablas con triggers/CHECK ocultos: ojo con los escritos directos (ver memoria de guardas de BD).
   - Colas y jobs a medias (feed-sync runs, email-compose programados).
4. **Activos GCS**: `gcloud storage cp -r gs://merchsmith-development-assets/... gs://merchsmith-production-assets/...` **solo** de los `file_assets` que sobreviven a la limpieza, y luego `UPDATE file_assets SET bucket='merchsmith-production-assets' WHERE storage_provider='gcs'` (y en la tabla de feeds almacenados con columna `bucket`). Verificar con `scripts/verify-file-assets-gcs-checksums.ts` apuntado a PRD. Revisar si quedan activos `s3` (AWS): copiarlos a GCS con `migrate-file-assets-s3-to-gcs.ts` para no depender de AWS en PRD.
5. **Credenciales cifradas de feeds de proveedores** (`FEED_CREDENTIALS_KEY`): script de re-cifrado (descifrar con la clave de dev, cifrar con la clave nueva de PRD), basado en `encrypt-feed-credentials.ts`. Alternativa: volver a introducir las credenciales de cada proveedor en PRD.
6. **Usuarios de Identity Platform**: `auth_user_id` es el `uid` de Identity Platform de **dev**. Exportar solo los usuarios que sobreviven (`firebase auth:export --project merchsmith-development`) e importarlos en PRD (`firebase auth:import --project merchsmith-production` con los parámetros de hash SCRYPT del proyecto dev, verificados: `algorithm`, `signerKey`, `saltSeparator`, `rounds`, `memoryCost`) **conservando el uid**. Así las contraseñas siguen valiendo y `users.auth_user_id` no cambia. Alternativa: crear los usuarios con el mismo uid y forzar el reset de contraseña (patrón de `migrate-users-supabase-to-identity-platform.mjs`).
7. Restaurar la base limpia en `merchsmith-prd-pg` → `prisma migrate status` (sin pendientes) → `validate-user-memberships.sql` → conteos por tabla antes/después en un informe.
8. **Seed mínimo de PRD**: admin de plataforma real (`assign-system-admin.sql`), `seed-department-keyword-rules.mjs` si no viene en la copia.
9. Hacer el ensayo completo de esta fase **dos veces** (Fase 7) y cronometrarlo.

### Fase 6 — Email, DNS y dominios (preparación sin corte)

1. **Remitente transaccional**: Gmail OAuth desde Workspace (como hoy) o Postmark. Para volumen y entregabilidad, **recomendado Postmark** con dominio verificado:
   - DKIM (TXT `…._domainkey`) y Return-Path (CNAME `pm-bounces`) en GoDaddy.
   - SPF: añadir el include del proveedor elegido; revisar si `_spf.squarespace.com` sigue haciendo falta (¿Squarespace todavía envía?).
   - DKIM de Google Workspace activado (Admin → Gmail → Authenticate email).
   - DMARC: `p=none` → `p=quarantine` cuando los informes salgan limpios (2–4 semanas).
   - **No tocar los MX.**
2. Inbound (`REPLY_DOMAIN`, respuestas por email a comentarios): subdominio dedicado (p. ej. `reply.merchsmith.com` MX → Postmark) para no interferir con Workspace.
3. `api.merchsmith.com` → IP del LB (A). Se puede crear antes del corte, porque el nombre está libre.
4. **Dominio temporal de validación** para el frontend: `app.merchsmith.com` (o `prd.merchsmith.com`) → A a la IP del LB, regla de host → `frontend-prd`. Se valida todo ahí con `NEXT_PUBLIC_APP_URL` apuntando a él. En la Fase 9 se cambia a `merchsmith.com` y se reconstruye el frontend.
5. Certificate Manager: crear las autorizaciones DNS (CNAME `_acme-challenge.merchsmith.com`, `…www`) **antes** del corte, para que el certificado de la raíz ya esté `ACTIVE` cuando se mueva el A.
6. CAA: hoy no hay registros; si se añaden, permitir `pki.goog` y `letsencrypt.org`.

### Fase 7 — Ensayo general (dry run)

1. Desplegar `main` a PRD de punta a punta: backend (migración + deploy) y frontend.
2. Ejecutar la Fase 5 completa sobre PRD. Cronometrar.
3. Smoke test técnico: `/api/docs` y health, login, subida de archivos (URL firmada GCS), generación de PDF (Chromium), envío de email con private mode **activado** (debe bloquearse), webhook Stripe live (evento de prueba desde el dashboard), un cron (BACS deadline) en logs.
4. **Restauración de backup probada**: clonar `merchsmith-prd-pg` a un punto en el tiempo (`gcloud sql instances clone --point-in-time`) y verificar los datos. Documentar el RTO/RPO medido. (P0 de GO-LIVE.)
5. Rollback ensayado: desplegar la revisión anterior de backend y frontend (`gcloud run services update-traffic --to-revisions`).
6. Borrar la BD de PRD y repetir la Fase 5 limpia (el ensayo no deja basura).

### Fase 8 — Validación funcional en PRD (dominio temporal)

Checklist de GO-LIVE-MINIMO §2 y §3 sobre PRD, con datos reales y private mode activado salvo para direcciones internas:
- Aislamiento entre distribuidores con dos cuentas.
- Flujo completo: distribuidor → cliente → tienda → proyecto → 5 aprobaciones → proof → checkout (BACS y crédito, y **tarjeta live** con importe pequeño) → pedido a proveedor → portal del proveedor → entrega → factura con IVA → PDF.
- Notificaciones por email (a buzones internos).
- Sync de feed acotado (PF Concept, 5–10 productos; no lanzar un sync completo para verificar).
- Herramientas de dev apagadas: no aparece el profile switcher, `/dev-auth-token` responde 404, no hay banner de modo desarrollo.
- Seguridad: cabeceras (HSTS, CSP si aplica), CORS solo para los orígenes de PRD, Cloud Run no accesible salvo por el LB, buckets no públicos.
- Rendimiento: carga del catálogo completo (`/platform/products`), sin OOM.

Criterio de salida: todo en verde y un pedido real completo sin tocar la BD a mano.

### Fase 9 — Corte (go-live)

Ventana recomendada: día laborable a primera hora (UK), con el equipo disponible.

1. T-48 h: TTL a 300 s (si no se hizo en la Fase 0). Aviso a usuarios.
2. T-0:
   1. Congelar `main` (no merges).
   2. Si entraron datos nuevos en dev que deban pasar, ejecutar la Fase 5 **final** (si PRD ya tiene datos reales de la validación, **no** se vuelve a copiar; PRD ya es la fuente de verdad).
   3. Doppler `prd`: `NEXT_PUBLIC_APP_URL=https://merchsmith.com`, `FRONTEND_APP_URL` y `FRONTEND_URL` actualizados → esperar la sincronización → build + deploy del frontend + revisión nueva del backend.
   4. GoDaddy: `@` A `75.2.60.5` (Netlify) → IP del LB; `www` CNAME `merchsmith.netlify.app` → A a la IP del LB (el LB redirige a la raíz). **No tocar MX, SPF ni DMARC.**
   5. El certificado ya está activo (autorización DNS, Fase 6.5); comprobar `https://merchsmith.com` y `https://www.merchsmith.com` (301 → raíz).
   6. `platform_settings.private_mode_enabled = false` en PRD.
   7. Identity Platform: confirmar `merchsmith.com` en dominios autorizados; enviar un reset de contraseña de prueba.
   8. Smoke test de la Fase 7.3 sobre el dominio real.
3. **Rollback** (si algo crítico falla en las primeras horas): devolver `@` a `75.2.60.5` y `www` a `merchsmith.netlify.app` (TTL 300 s → vuelve en ~5 min); private mode a `true`. El sitio viejo sigue vivo en Netlify hasta la Fase 10.

### Fase 10 — Post go-live

1. **Monitoreo y alertas** (P0; preparar en la Fase 2, comprobar aquí):
   - Uptime checks: `https://merchsmith.com` y `https://api.merchsmith.com/api/health` (o `/api/docs`) cada 1 min desde 3 regiones → alerta por email/Slack.
   - Alertas: tasa de 5xx en el LB > 1 %, reinicios/OOM de Cloud Run, CPU y conexiones de Cloud SQL > 80 %, almacenamiento > 80 %, fallos de Cloud Build en PRD, errores del webhook de Stripe (dashboard de Stripe).
   - Error Reporting activado; política de retención de logs; sink de logs a BigQuery (opcional).
2. Netlify: no se migra nada de ahí. Se deja el sitio intacto (sin DNS) 2–4 semanas solo como rollback y luego se da de baja; preguntar a John qué es, por si alguien lo usa. La infraestructura antigua (Supabase, Render, Vercel, AWS) se ignora para PRD; apagarla es una tarea aparte.
3. Staging (`dev.merchsmith.com`): ahora sale de la rama `dev`; mantener private mode activo y llaves de test. Valorar **apagar los crons de feed-sync en staging** para no duplicar llamadas a los APIs de proveedores.
4. DMARC `p=quarantine` tras 2–4 semanas de informes limpios.
5. Rotar las claves heredadas que se copiaron a cualquier sitio durante el proceso.
6. Revisión de costes a los 30 días; ajustar el tier de SQL y `min-instances`.
8. **Bajar staging/dev al mínimo funcional** (decidido): Cloud Run `backend-dev` con `min-instances=0` (o 1 solo si los crons lo exigen), `max-instances=2`; Cloud SQL `merchsmith-dev-pg` mantener `db-g1-small` sin HA, con backups; App Hosting `frontend-dev` `minInstances: 0`; apagar los crons de feed-sync en staging.
7. Actualizar la documentación: `CLAUDE.md` de backend y frontend, memorias (`single-cloud-sql-instance`, `doppler-gcp-sync`, `github-org-repos`), y `GO-LIVE-MINIMO.md` §1 marcada.

---

## 4. Riesgos clave

| Riesgo | Mitigación |
|---|---|
| Un merge a `main` despliega a PRD sin pasar por staging | Fase 1 primero; GitHub Team + protección de `main`; o deploy PRD manual |
| Migración destructiva rompe PRD | Migración como paso previo bloqueante; patrón expand/contract; PITR; ensayo en staging primero |
| Copia de dev arrastra IDs de test o tokens, o envía emails a QA | Script de limpieza revisado + private mode activo hasta el corte |
| Usuarios no pueden entrar (uid distinto en Identity Platform) | Import conservando el uid (Fase 5.6), probado en el ensayo |
| Activos rotos (bucket de dev) | Copia selectiva + `UPDATE bucket` + verificación de checksums |
| Bacs Direct Debit live no aprobado a tiempo | Pedirlo ya; plan B: transferencia BACS manual (proforma) |
| Conexiones agotadas en Cloud SQL | `max_instances × PRISMA_CONNECTION_LIMIT` < `max_connections` con margen; alertas |
| Certificado tarda en emitirse en el corte | Validar antes en el dominio temporal; TTL bajo; ventana con margen |
| Next.js `standalone` en Cloud Run se comporta distinto que en App Hosting (imágenes, caché, middleware) | Probarlo primero en staging y en el ensayo (Fase 7); misma versión de Node (22) |

## 5. Preguntas

**Resueltas (2026-11-28):** región Londres para todo (F); nada del sistema viejo (G); solo datos maestros (H); GitHub Team con `main` protegida sin aprobaciones (I); backups + PITR de `merchsmith-dev-pg` **activados** (7 backups diarios a las 03:00 UTC, 7 días de logs).

**Resueltas (2026-11-28, segunda ronda):**
1. Emails: **Gmail OAuth (Workspace)** por ahora. En PRD: buzón remitente propio (p. ej. `notifications@merchsmith.com`), refresh token nuevo, DKIM de Workspace activado. Postmark queda para más adelante.
2. **John** es owner de la org de GitHub y de GCP: hace el upgrade a Team, el script de rulesets (o da acceso) y cualquier paso de org policy.
3. Stripe live = **la misma cuenta** que test (`acct_1DyR8v…`): activar live en esa cuenta; las claves y el webhook live son distintos de los de test.
4. Cloud SQL PRD con **alta disponibilidad (HA)** desde el día 1. Cuando PRD esté estable, bajar staging/dev al mínimo funcional (ver Fase 10).
5. Sitio de Netlify: desconocido. Se deja intacto sin DNS 2–4 semanas como rollback y luego se da de baja.

**Abiertas:** ninguna por ahora.

**Observación (dev):** los dominios autorizados de Identity Platform en dev no incluyen `dev.merchsmith.com` ni `*.hosted.app` (solo `localhost`, `firebaseapp.com`, `web.app` y una URL `run.app` vieja). El login con email/contraseña funciona igual, pero los enlaces de acción (reset o verificación por email) o un futuro login OAuth fallarían. Añadirlo en dev; en PRD va incluido en la Fase 2.9.

## 6. Resumen de cambios en código

| Repo | Cambio |
|---|---|
| backend | `cloudbuild.yaml` parametrizado + paso de migración / Cloud Run Job `migrate` |
| backend | `.github/workflows/deploy-staging.yml` (rama `dev`) y `deploy-production.yml` (rama `main`) |
| backend | `infra/prd/*.sh` (APIs, SA, SQL, bucket, WIF, LB, Run, alertas) |
| backend | `scripts/prd/clean-dev-copy.sql/.ts`, re-cifrado de credenciales, export/import de usuarios |
| frontend | `Dockerfile` (Next standalone) + `cloudbuild.yaml` + `output: 'standalone'` en `next.config.ts` |
| frontend | `.github/workflows/deploy-production.yml` (rama `main` → trigger `frontend-prd-deploy`) |
| frontend | Comentario de `apphosting.yaml` (App Hosting = solo staging, rama `dev`) |
