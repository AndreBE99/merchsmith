# Migración de repos personales → organización Merchsmith

Fecha del análisis: 2026-11-18. Nada de esto se ha ejecutado todavía.

## 1. Estado actual (verificado)

| | Backend | Frontend |
|---|---|---|
| Remote personal (`origin`) | `AndreBE99/merchsmith-backend` (privado) | `AndreBE99/merchsmith-frontend` (privado) |
| Remote org (`merchsmith`) | `Merchsmith/merchsmith-backend` (privado, no "internal") | `Merchsmith/merchsmith-frontend` (privado) |
| `dev`: org vs personal | org es ancestro directo; personal va **93 commits** por delante → fast-forward limpio | personal va **98 commits** por delante → fast-forward limpio |
| `main`: org vs personal | divergen: org tiene 21 merge commits de PRs (último 2026-08-20) que no están en personal; personal tiene 146 commits más | org 5 merge commits propios; personal 149 más |
| ¿Merge `main` org→personal? | sin conflictos y **sin cambio de contenido** (lo de org ya está en personal) | ídem |
| Rama `release` en org | 37 commits atrás de org/main (obsoleta) | 36 atrás |
| Ramas locales | 42 (8 sin upstream) | 39 (6 sin upstream) |
| Stash | — | 1 stash (`feat/price-quote-checks-and-margin-fix`) — no se pierde, es local |

Otros puntos vinculados a GitHub:

- **Repo raíz** `AndreBE99/merchsmith`: no existe equivalente en la org. `.gitmodules` ya apunta el backend a `Merchsmith/...`, pero el frontend sigue en `AndreBE99/...` (inconsistente).
- **Backend deploy**: `cloudbuild.yaml` → trigger de Cloud Build en `merchsmith-development` que despliega `backend-dev` (Cloud Run) en cada push a `main` del repo personal.
- **Frontend deploy**: Firebase App Hosting (`apphosting.yaml`), backend conectado a la rama `main` del repo personal (vía Developer Connect / GitHub App de Firebase).
- **Doppler**: el CLI está ligado a **rutas locales** (`doppler configure` por carpeta), no a GitHub; la sincronización Doppler → Secret Manager (`doppler-*`, `doppler-fe-*`) tampoco depende del repo. → **No requiere cambios**, salvo que exista alguna integración Doppler↔GitHub en el dashboard (revisar, ver §3.4).
- **No hay GitHub Actions** (`.github/` no existe) ni secrets de repo ni webhooks en los repos personales.
- **Plan de la org**: GitHub Free → no hay branch protection en repos privados (la API devuelve 403). Igual que hoy en los personales.
- **Skills** `git-ship` / `git-branch-and-commit` usan el remote `origin` y `gh -R <owner/repo>` → funcionan sin cambios si la org pasa a ser `origin`.
- **No verificado**: los triggers de GCP (gcloud pide re-login: `gcloud auth login`) ni las apps instaladas en la org (`gh` necesita scope `admin:org`).

## 2. Fase 0 — Preparación (sin efectos)

1. Congelar: no hacer merges/pushes a los repos personales durante la migración. Commitear o aparcar trabajo en curso.
2. Re-autenticar herramientas:
   - `gcloud auth login` (y si hace falta ADC con impersonación, ver memoria de ADC).
   - `gh auth refresh -h github.com -s admin:org`
3. `git fetch --all --prune` en ambos submódulos.
4. Backup de seguridad: `git bundle create ~/merchsmith-backend-$(date +%F).bundle --all` (ídem frontend). Los repos personales **no se borran**; quedan como respaldo.
5. Inventario en GCP (consola o gcloud):
   - `gcloud builds triggers list --project merchsmith-development --region us-central1` (y global)
   - `gcloud builds connections list --region us-central1`
   - `gcloud developer-connect connections list --location us-central1`
   - `firebase apphosting:backends:list --project merchsmith-development`
   - Repetir para proyectos stg/prd si existen.
   Anotar: nombre del trigger, conexión, repo y rama, service account, sustituciones.

## 3. Fase 1 — Publicar el código en la org

Por cada submódulo (backend, frontend):

1. **dev** (fast-forward, seguro):
   `git push merchsmith origin/dev:refs/heads/dev`
2. **main** (divergente, sin conflictos):
   ```
   git checkout main && git pull --ff-only origin main   # local main está atrás de origin/main
   git merge --no-ff merchsmith/main -m "Merge org main history into main"
   git diff origin/main --stat                          # debe salir vacío
   git push origin main && git push merchsmith main     # fast-forward en ambos, sin --force
   ```
   Esto conserva el historial de PRs de la org y evita force-push.
3. **Ramas de feature**: subir solo las que sigan vivas. Opción simple: `git push merchsmith 'refs/remotes/origin/feat/*:refs/heads/feat/*'` (y `fix/*`). Las 8/6 ramas locales sin upstream: decidir una a una.
4. **Rama `release`** en la org: obsoleta → borrarla o actualizarla a `main` (decisión tuya).
5. Verificar: `git rev-list --left-right --count origin/dev...merchsmith/dev` → `0 0` (ídem `main`).

## 4. Fase 2 — Cambiar los remotes locales (para que todo siga usando `origin`)

```
git remote rename origin personal
git remote rename merchsmith origin
git branch -u origin/dev dev && git branch -u origin/main main
# para cada rama de feature subida: git branch -u origin/<rama> <rama>
git remote set-head origin -a
```
Opcional, para no pushear por error al personal: `git remote set-url --push personal DISABLED`.

Repo raíz:
- Cambiar `.gitmodules` del frontend a `git@github.com:Merchsmith/merchsmith-frontend.git`, luego `git submodule sync`.
- Decidir dónde vive el repo raíz: crear `Merchsmith/merchsmith` (privado) y mover `origin`, o dejarlo personal. Actualizar `README.md` (línea del `git clone`).

## 5. Fase 3 — Re-conectar los despliegues (GCP)

Requisito previo en GitHub: un **owner de la org Merchsmith** debe instalar/aprobar en la org las GitHub Apps:
- **Google Cloud Build** (para el trigger del backend).
- **Firebase App Hosting / Developer Connect** (para el frontend).
Dar acceso a `merchsmith-backend` y `merchsmith-frontend`.

Backend (Cloud Build):
1. Crear conexión (2ª gen) con la org: `gcloud builds connections create github ...` o desde la consola → vincular `Merchsmith/merchsmith-backend`.
2. Crear un trigger nuevo idéntico al actual (push a `^main$`, `cloudbuild.yaml`, mismo service account y sustituciones) apuntando al repo de la org.
3. Lanzar una ejecución manual y comprobar que `backend-dev` despliega y responde.
4. **Desactivar** (no borrar todavía) el trigger viejo → evita dobles despliegues.
5. Actualizar el comentario de `cloudbuild.yaml` ("personal GitHub repo").

Frontend (Firebase App Hosting):
1. App Hosting no permite cambiar el repo de un backend existente en todos los casos; revisar en consola (App Hosting → Settings → Deployment). Si no se puede, crear un backend nuevo conectado a `Merchsmith/merchsmith-frontend`, rama `main`, con el mismo `apphosting.yaml`.
2. Si se crea backend nuevo: darle acceso a los secretos `doppler-fe-*` (`firebase apphosting:secrets:grantaccess`), y mover el dominio personalizado y la URL que usa el backend (`NEXT_PUBLIC_APP_URL`, CORS, Supabase redirect URLs, Stripe) si cambia.
3. Hacer un rollout y verificar la web.
4. Desconectar el backend/conexión vieja.

Repetir en stg/prd si existen triggers allí.

## 6. Fase 4 — Resto de integraciones

- **Doppler**: sin cambios en CLI. En el dashboard, revisar Integrations por si hubiera alguna con GitHub; si hay, recrearla contra la org.
- **Claude Code** (Auto-fix de PRs, revisión): instalar la Claude GitHub App en la org si se usa.
- **Otras apps/servicios** que lean GitHub (Render si sigue activo, Stripe, Supabase, Vercel, etc.): revisar y repuntar o desconectar.
- **Accesos**: añadir colaboradores/equipos en la org con los permisos adecuados.
- **Memorias/skills**: actualizar notas que mencionen el repo personal.

## 7. Fase 5 — Verificación y cierre

1. Crear una rama de prueba en la org, PR a `dev` con `git-ship`, merge, PR `dev → main`, merge → confirmar que Cloud Build y App Hosting despliegan solos.
2. Smoke test de la app desplegada (login, store, un flujo básico).
3. Tras 1–2 semanas estables: archivar los repos personales (Settings → Archive), borrar triggers/backends viejos.

## 8. Rollback

Hasta la Fase 3 paso 4 nada cambia en producción. Si algo falla al desplegar desde la org: reactivar el trigger/backend viejo y volver los remotes (`git remote rename origin merchsmith; git remote rename personal origin`).

## 9. Decisiones pendientes

1. ¿Repo raíz a la org (`Merchsmith/merchsmith`) o se queda personal?
2. ¿Qué ramas de feature se migran (todas / solo activas)?
3. ¿Qué hacer con la rama `release` de la org?
4. ¿Quién es owner de la org para aprobar las GitHub Apps de Google/Firebase?

## 10. Estado de ejecución (2026-11-18) — COMPLETADO

- Backups: `~/merchsmith-backups/*-2026-11-18.bundle`.
- `main` y `dev` idénticos en org y personal (b747fec / 7a1afbd en main). Ramas de feature: no quedaban en remotos.
- Submódulos: `origin` = org, `personal` = repo personal con push deshabilitado.
- Repo raíz: `.gitmodules` apunta a la org (commit d4ff4a5, push a `AndreBE99/merchsmith`).
- GCP `merchsmith-development`:
  - Conexión Developer Connect `apphosting-github-merchsmith` (GitHub App Firebase, instalación 183410447 en la org) con links `Merchsmith-merchsmith-backend` y `Merchsmith-merchsmith-frontend`.
  - Cloud Build: trigger nuevo `backend-dev-deploy-org` (push a `^main$`, vía Developer Connect) → build ea09e805 OK, revisión `backend-dev-00059`. Trigger viejo `backend-dev-deploy` **desactivado** (no borrado).
  - App Hosting `frontend-dev` repuntado al repo de la org (misma URL); rollout `org-migration-121115` OK.
  - IAM añadido: `cloudbuild-deployer` → `roles/developerconnect.readTokenAccessor`.
  - La conexión Cloud Build 2ª gen directa (`GitHub-Merchsmith`) no se creó: no hace falta.
- `merchsmith-production`: sin integraciones con GitHub.
- Pendiente opcional (tras 1–2 semanas estables): borrar trigger viejo, conexiones `GitHub-AndreBE99` / link `AndreBE99-merchsmith-frontend`, archivar repos personales.
