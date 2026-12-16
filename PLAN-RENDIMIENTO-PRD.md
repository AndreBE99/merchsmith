# Merchsmith · Plan de rendimiento, estabilidad y escalabilidad

**15 de diciembre de 2026 · Ejecución progresiva · Producción en europe-west2**

El primer objetivo es que los usuarios puedan iniciar sesión, navegar, preparar cotizaciones y guardar proyectos durante una importación, incluso si el proceso que la ejecuta termina abruptamente. El segundo es que el catálogo se actualice sin omisiones, duplicados ni interferencia entre distribuidores.

**Decisión recomendada.** Contener por proveedor, medir la espera de conexiones y aislar las importaciones en ese orden. Mantener un repositorio backend, una imagen versionada y una base PostgreSQL. Separar procesos, permisos y límites de recursos. Reservar la ampliación de Cloud SQL, Redis o réplicas para cuellos de botella medidos.

Este archivo es un plan de trabajo. Las casillas abiertas indican tareas pendientes. Las cifras objetivo, los tamaños y los plazos son propuestas para validar. Ningún cambio de producción queda ejecutado por crear este plan.

## Estado general

**15 de diciembre de 2026 · Sesión 9.** Ninguna fase cerrada. A, B, C, E y G en progreso. Anuncios, BACS, recordatorios y recuperación administrativa liberan la conexión antes de los envíos en local. La recuperación de reservas y avisos con origen verificable está implementada tras banderas apagadas. Priorizar conciliación, permisos de servicio y pruebas de fallos antes de activar. El lanzamiento y las rondas de producto tienen seguimiento independiente. Los estados de esta sección prevalecen sobre las casillas de alcance originales.

### Seguimiento de tareas

Leyenda: [ ] pendiente · [~] en progreso · [x] validada en su alcance · [!] bloqueada · [>] implementada pendiente de validación o despliegue · [-] sustituida con justificación.

- [~] A1. Referencia Cloud Run verificada en lectura. No hay revisiones nuevas en la ventana investigada. El listado de Pub/Sub devolvió cero suscripciones y no se identificó Job de feeds en europe-west2. Faltan valor efectivo del pool, modo de cola efectivo e historial de importaciones.
- [!] A2–A3. Antes de pausar, confirmar feed, última ejecución, frescura aceptable y autorización explícita. Comparar después dos ciclos activos.
- [~] A4 y A6. Pool y seis cron instrumentados. Faltan trazas HTTP, fases del feed, otros cron y captura en entorno remoto. A5 pendiente.
- [>] B1–B3 parciales. En local hay telemetría, timeout de adquisición, recuperación de pg y cierre. Faltan presupuestos por rol, respuesta controlada, conciliación y staging.
- [x] B4 parcial. Espera circular reproducida localmente con cuatro tareas vacías y con dos tareas con trabajo. Regresión cubierta con seis tareas vacías. Corrección de BACS y anuncios verificada con dos clientes y dos entornos sintéticos. Falta repetir con configuración efectiva y el resto de tareas activas.
- [>] B5 parcial. Avisos y evento BACS atómicos, entrega posterior al commit, anuncios por páginas de 50 usuarios. Falta staging. Revertir conjuntamente servicios de avisos, anuncios y BACS y sus schedulers. Conservar la tabla adicional si llegó a desplegarse.
- [~] B5–B6. Digest separado por persona, aún retiene la conexión durante un envío en modo compatible. Recuperación administrativa separada por solicitud en local. Contabilidad y buzón aún retienen conexiones si la bandera está apagada. Recordatorios con bloqueo transaccional por grupo en local. Snapshots y recálculo Evermerch usan locks de transacción en local. B7 pendiente.
- [>] B5. Reservas de Mailbox y contabilidad validadas en PostgreSQL aislado con dos controladores y proveedores simulados. SYNC_ROUND_LEASES apagada por defecto.
- [>] B5/C2. Cuarta migración probada exclusivamente en PostgreSQL aislado. SYNC_SAFE_RECOVERY y NOTIFICATION_PENDING_RECOVERY apagadas. Probados 52 pendientes y RLS con lector local. Faltan permisos del servicio real, fallos con proveedor y métricas representativas del coste por destinatario.
- [>] B5. Recuperación administrativa por solicitud. Probar reenvío y auditoría en caso de caída tras confirmar. Drenar revisiones antiguas antes de confiar en escrituras condicionales de objeciones y cancelaciones.
- [!] P0 RLS. Comprobación parcial de staging. En producción falta acceso de lectura al conector. Antes de promover, confirmar qué rol ejecutará migraciones frente al rol del servicio, y ensayar permisos efectivos en local.
- [>] C2. Menos operaciones por aviso verificadas en local con ambos controladores. Falta medir con índices y distribución representativos.
- [>] B5/C2. Recordatorios por grupo y gestores BACS por lote probados en local. Falta validar con distribución representativa y medir consultas simultáneas de descubrimiento por instancia.
- [>] B5. Platform Plans y Evermerch sin locks de sesión en local. Falta medir bajo carga representativa, validar compatibilidad durante drenaje de revisiones y recuperación ante terminación abrupta.
- [>] C2. BACS un recorrido inicial y páginas revalidadas. Validado con 500 y 20.000 pedidos históricos más 210 pendientes. Falta perfil de volumen y distribución de eventos reales.
- [!] P1. Mailbox y Evermerch AI comparten 72_410_934. Pueden saltarse rondas entre sí. Decidir si se permite simultaneidad y estimar costo. Una clave nueva sin transición podría duplicar ejecuciones entre revisiones.
- [>] C2 parcial para correo. Migración de avisos probada en base local aislada, bandera desactivada por defecto. No autoriza migrar fuera de la base local aislada ni habilitarlo en servicios remotos.
- [>] B5/C2 chat. Intentos de chat probados con 20261219100000 solo en PostgreSQL local aislado. CHAT_DIGEST_OUTBOX sigue apagada por defecto.
- [ ] C y D para feeds. Consumidor todavía inicia trabajo en memoria. Falta entrega duradera, snapshot saneado, perfil y conciliación.
- [>] E2 parcial. Proxy y CORS con deduplicación local y recuperación. Falta validar dominios en staging.
- [ ] E1, resto de E2, E3 y F. El proveedor de sesión aún consulta permisos por separado. Falta medir navegación y consultas antes de cambiar cachés.
- [~] G6 parcial en local. Pendientes matriz completa, alertas, carga objetivo, presupuesto, ventana y ensayo de reversión.

### Estado por entorno

| Entorno | Evidencia |
|---|---|
| Local | Backend dev 068bc15, frontend dev 2a65dc6. Ambos limpios al iniciar la segunda sesión, con los cambios anteriores incorporados. Sesiones 2–9 con implementación solo en backend local. Las cuatro migraciones se probaron exclusivamente en esquemas efímeros con datos sintéticos. Durante la sesión 9 aparecieron cambios ajenos en ProjectWorkspace.tsx, ProjectPrintSheet.tsx y ProjectQuoteSheet.tsx. Se conservaron sin editar. Plan nuevo en raíz main, sin seguimiento git. |
| Desarrollo | Sin cambios remotos. La base de desarrollo se comparte con staging, evitar pruebas de fallos ahí. |
| Staging | Sesión 7, RLS de notifications verificada con credenciales stg. Tablas nuevas ausentes. Lectura de backend-dev-00118-kmz al 100 %, imagen 068bc15, con la primera sesión incluida. 9 eventos cron_end completados de 15:07 a 15:11 UTC. Sin CLOUD_SQL_CONNECTION_NAME en la revisión, usa motor nativo. No valida el pool de pg ni los cambios de las sesiones 2 a 9. Frontend no verificado. |
| Producción | Revisión de API reconfirmada en sesión 7. RLS de producción sin verificar por 403 del conector. API con CLOUD_SQL_CONNECTION_NAME y PRISMA_POOL_TIMEOUT declarados, sin leer secretos. No se observó FEED_SYNC_PUBSUB_TOPIC entre las variables de la revisión. Consulta de metadatos únicamente. europe-west2, 100 % por servicio, concurrencia 80. Backend backend-prd-00046-kht, 2 CPU/4 GiB, 1–6, CPU sin throttling, coincide con sustituciones del workflow sobre cloudbuild. Frontend frontend-prd-00039-ffk, 1 CPU/1 GiB, 1–10. |

Revisiones creadas el 14/12 a las 20:47 y 20:46 UTC respectivamente, anteriores al incidente. Etiquetas resueltas en git y digest observado:

- API 51096f00e7f3c0af474d78c5ec6046bf6af5c2ab · sha256:390d17fc940a38bc63e93afb72412da6d25e4a6910181bfdb14fa6f1d2adfbd4
- Web 09cc78b34aa346ecf2d9f98728ae4dedc99f7df4 · sha256:26ea42f52ab3a0787b41495a3664d424be1b68307242ff25911783af78cebe64

### Continuación para la siguiente sesión

1. Desde merchsmith-backend revisar src/prisma/{database-pool,locked-cron,cron-concurrency.spec}.ts y src/messaging/messaging-events.service.ts. Para repetir, iniciar PostgreSQL 16 desechable sin TCP en socket privado /tmp/merch-pg.XXXXXXXX (sufijo alfanumérico), puerto 55469, usuario y base postgres. Ejecutar MERCH_TEST_PG_SOCKET=/tmp/merch-pg.XXXXXXXX pnpm exec jest --runInBand src/prisma/ --verbose con la ruta real. Sin esa variable se omiten las pruebas PostgreSQL. No apuntar a una base compartida.
2. B5/C2 P0. Revisar src/prisma/cron-pending.spec.ts, src/notifications/notification-delivery.ts, src/messaging/{digest-attempt,messaging-digest.scheduler}.ts y las cuatro migraciones del 19/12. Las migraciones de avisos, chat, reservas y recuperación tienen autorización únicamente en PostgreSQL local aislado. Revisar intentos sin evidencia y compatibilidad entre revisiones antes de promover. El pipeline de producción aplica todos los archivos pendientes aunque las banderas estén desactivadas. No promover estas migraciones sin aprobación.
3. B5 P0 independiente. En src/notifications/notifications.service.ts revisar sendCurrent y recoverPending. Ya se probaron dos lotes de 25 y uno de 2 con fallo persistente. Revisar ahora el acceso RLS con atributos y grants equivalentes al servicio. Verificar en lectura el propietario y BYPASSRLS antes de proponer políticas. En sesión 7 se redujeron las operaciones de pedidos y anuncios. Sesión 8 cubre 20.000 pedidos pagados y gestores. Sesión 9 cubre 20 lotes seguidos con dos proporciones de impagos. Falta probar varios eventos por pedido, especialmente con distribuciones reales, antes de decidir sobre índices. Revisar src/orders/bacs-{deadline.service,recipients}.ts y src/notifications/delivery-scope.ts. Mantener pruebas de paridad con kindsOf y orgAdminIds si cambia el catálogo. Los pendientes históricos carecen de origen. Conservarlos para revisión manual. Para chat, definir procedimiento para intentos sin evidencia, revalidar membresías durante rondas largas y medir presión por destinatario. Revisar src/prisma/sync-round.ts, mailbox y accounting. Probar fallos a mitad de buzón, pagos con respuesta incierta, solapamiento manual/cron y parada forzada. Para reservas vencidas sin prueba de preflight, comprobar que el propietario terminó y contrastar los efectos con el proveedor antes de acordar una liberación condicionada por propietario. Nunca liberar por antigüedad. Validar invitaciones reales en modo privado y reenvío manual tras caída. No soltar locks sin exclusión equivalente.
4. B5. En src/platform-plans/platform-plans.service.ts y src/evermerch/evermerch.service.ts revisar la escritura en lote y el reloj de cada cálculo. Medir concurrencia con cambios de reglas, IA y edición manual en un catálogo extenso. Probar reinicio entre páginas. Al desplegar en el futuro, drenar las revisiones con locks de sesión. Verificar que no queden propietarios anteriores en pg_locks. No terminar sesiones sin autorización.
5. A1/A6/B7. Confirmar límite efectivo por configuración saneada y max_connections con DBA. Presupuestar por revisión hasta 6 × (límite + 1 LISTEN) más otros procesos. Obtener aprobación de despliegue a staging y entorno aislado antes de pruebas con fallos. Medir dos ciclos, arranque frío, errores, cola, RSS y retraso del event loop. No inferir OOM de señal 9. Para A2 confirmar última importación, ventana y aprobación de pausa por proveedor.
6. E2. Verificar dominio actual, anterior, suspendido y reasignado con dos organizaciones y cambios de rol. Revisar src/me/store-host.ts y frontend src/proxy.ts. La resolución actual no comprueba en todas las ramas el estado del entorno. Acordar política de suspensión y caducidad antes de modificar acceso. Seguir con E1 sin reutilizar permisos entre contextos.

### Historial de sesiones

**2026-12-15 · Sesión 1.** Recuperación de contexto y A1. PrismaPg 5.22 usa directamente el Pool entregado por PrismaService. La ruta sin Connector usa el motor nativo. MessagingEventsService mantiene otro Client para LISTEN con reconexión propia. Sin manejador de error en el Pool inicial. Anuncios, BACS y recuperación coinciden cada 10 minutos y digest cada 15. Los cuatro toman locks transaccionales y vuelven al cliente global incluso para saber si hay trabajo. Es una hipótesis reproducible, pendiente de atribución en PRD.

**Bloque B1–B3.** src/prisma/{database-pool.ts, database-pool.spec.ts, prisma.service.ts} y main.ts. Métricas por proceso cada 5 s, percentiles de las primeras 10 000 adquisiciones exitosas por intervalo, fallos y retiros separados (incluyen cierres normales). No promediar percentiles. Timeout de pg para cola y conexión nueva, PRISMA_POOL_TIMEOUT en segundos positivos o 2 s por defecto, sin cambiar el motor nativo. Probar arranque frío del Connector antes de promover. Cierre por hooks Nest. Sin reintento de escrituras. Jest 4/4 con PostgreSQL 16.16 aislado por socket y PrismaPg, incluida caída inactiva, consulta activa y cola con dos conexiones. tsc sin errores. Falta probar Cloud SQL, reintentos de lectura, límites SQL y respuesta HTTP. Revertir juntos pool, integración y hooks, sin cambios de esquema.

**Bloque B4–B5.** En src/{announcement-bars,orders/bacs-deadline,admin-recovery,messaging} se reutiliza tx para buscar candidatos. Se conservan claves, horarios y escrituras existentes. En src/prisma/cron-concurrency.spec.ts se usan los cuatro schedulers con PostgreSQL real y SELECT vacíos en sustitución de consultas de dominio, más un SELECT que representa la sesión. Antes, 3/3 tamaños de pool (2, 3, 4) superaron el límite de Jest de 5 s con errores de adquisición. Después, 44/44 pruebas del grupo correctas. No extrapolar al tráfico real. P0 pendiente para rondas con candidatos: notificaciones, invitaciones, preferencias y correo aún pueden retener la transacción y volver al pool. Diseñar reclamación duradera antes de separar efectos, sin perder deduplicación. Reversión independiente de los cambios en schedulers y servicios.

**Bloque A6/B5.** src/prisma/locked-cron.ts unifica la toma del mismo bloqueo transaccional y registra inicio, tiempo hasta entrar a la transacción (incluye BEGIN), duración y resultado tras commit. Se amplió la prueba a seis tareas añadiendo accounting (cada minuto, límite 5 min) y mailbox (cada 5 min, límite 4 min). Las cuatro originales con pool 2/3/4 tardaron 26/28/25 ms en una repetición. Los seis cron conservan sus horarios y límites. Quedan fuera otras tareas y las rondas con efectos externos. En messaging/messaging-events.service.ts se unificaron los reintentos por error, end y rechazo de LISTEN. Se cancela el temporizador al apagar y se cierra el cliente tardío. Revertir el listener de forma independiente.

**Bloque E2.** Backend src/me/store-cors.ts y frontend src/lib/store-host/redirect.ts, con sus specs. Una ráfaga de 10 comparte una consulta por origen o una petición por backend y host en cada proceso. Se mantienen las reglas de origen y el TTL de 60 s para respuestas válidas, con hasta 1024 entradas por caché. Un fallo de resolución deniega CORS y permite volver a consultar. El proxy aborta fetch a los 2 s y permanece en el host si falla. El timeout del proxy no cancela SQL en servidor. Sin cambios de permisos ni preflight. Reversión por separado en cada servicio. Validar en navegador antes de promover.

**Validación de cierre.** PostgreSQL 16.16 local desechable, pg 8.23 y PrismaPg 5.22. Seis cron sin candidatos y una lectura, tres repeticiones por tamaño de pool (ms de Jest): 2 conexiones 30/37/34, 3 conexiones 26/25/26, 4 conexiones 25/25/24. Sin espera pendiente al finalizar. No son percentiles de adquisición ni latencia de API. Backend pnpm exec jest --runInBand 3147/3147 antes del ajuste final de LISTEN. Después 37/37 en messaging y prisma, incluidas dos pruebas nuevas del listener, y dos repeticiones de prisma 10/10 cada una. tsc --noEmit correcto. Build completo en copia aislada y nest build repetido tras el listener. Sin script lint backend. Frontend pnpm exec vitest run store-host proxy 10/10, ESLint en ambos archivos, pnpm typecheck y pnpm build en copia aislada con configuración sintética correctos. Sin suite completa frontend ni recorridos de navegador. Sin sincronizaciones, migraciones remotas, pruebas de carga ni despliegues. No se ha validado la mejora en entornos compartidos. No cerrar fases.

**2026-12-15 · Sesión 2 · B4.** PostgreSQL 16.16 en socket desechable. src/prisma/cron-pending.spec.ts incorpora tablas sintéticas aisladas, dos entornos con clientes y distribuidores, dos pedidos vencidos, un anuncio y lectura simultánea. PrismaPg y consultas reales, entrega simulada. Con dos conexiones y espera máxima de 500 ms, BACS y anuncios fallaron ambos a 532 ms y también falló la lectura. Se ajustó la sesión SQL de prueba a UTC porque PrismaPg 5.22 rechazó timestamps locales con sufijo -06. P1 comprobar zona efectiva antes de promover. La reproducción inicial no requirió el esquema nuevo.

**Sesión 2 · B5, primer corte.** src/notifications/notifications.service.ts comparte filtros y escritura con la ruta habitual. stage usa solo tx y propaga errores, deliver publica y consulta modo privado tras commit. orders/bacs-deadline procesa hasta 200 por ronda en lotes de 10 con NOT EXISTS antes del límite para evitar que 200 cobros anteriores oculten pendientes. El evento y los avisos se confirman juntos. Se valida al responsable contra la membresía activa del distribuidor. announcement-bars protege guardados y cron con la misma clave y vuelve a comprobar versión y vigencia. Límite transaccional de prueba 10 s en vez de 120 s. Primera ejecución local con trabajo pendiente correcta en 81 ms de Jest (incluye preparación), sin bloqueo propio al enviar. 7/7 pruebas de BACS y concurrencia, incluidos rollback forzado, correo demorado, repetición, 201 pagos previos, cancelación y responsable de otro entorno. Limitación: aún no hay garantía de entrega externa al caer entre commit y envío.

**Sesión 2 · C2 parcial.** Autorizado preparar únicamente archivos locales, sin aplicar migración. prisma/schema.prisma y prisma/migrations/20261219090000_notification_email_deliveries/migration.sql proponen tabla aditiva con RLS, sin backfill, un registro por aviso de campana, sin copiar contenido ni destinatario. Solo anuncios y BACS usan esta ruta con NOTIFICATION_EMAIL_OUTBOX=true, apagada por defecto. src/notifications/notification-delivery.ts reclama pending de forma atómica con UUID de intento antes del proveedor. src/email/email.service.ts reutiliza ese UUID para email_log y metadatos Postmark. accepted significa aceptación del proveedor, no recepción. skipped corresponde a exclusiones. Ante timeout o caída se conserva uncertain o sending. NotificationsScheduler revisa hasta 50 intentos de más de cinco minutos con SKIP LOCKED, usando coincidencia exacta en email_log o email_delivery_events. Un rebote acredita aceptación, nunca justifica repetir. Los pendientes sin intento generan advertencia, requieren revalidar acceso y vigencia antes de reanudarlos. No hay reenvío automático. Se probaron claims simulados y proveedores simulados. SQL pendiente de ensayo autorizado. La bandera no impide que el workflow de producción aplique archivos de prisma/migrations en una futura publicación. Separar esta migración de cualquier promoción hasta recibir autorización y validar. No activar en ningún entorno antes de migrar y validar. Para revertir desactivar la bandera, esperar envíos en vuelo y conservar registros para conciliación. El flujo normal sigue funcionando sin la tabla.

**Sesión 2 · Verificación adicional.** Los cron ahora separan duración de escritura (bacs_deadline_batch, announcement_scan para el descubrimiento) y de ronda completa. Lectura GCP confirmó diferencias de conexión entre staging y producción. Se ejecutó cron-pending.spec.ts tanto con Prisma nativo como con PrismaPg, cada uno con 2 conexiones por instancia. 12/12 casos correctos. La ronda simultánea duró 73 ms con adaptador y 55 ms con motor nativo en una ejecución de Jest con fixtures. Se recorrieron 12 pedidos y 52 destinatarios activos en varias páginas, 76 avisos, sin incluir al suspendido. Prueba con dos instancias, correo demorado y reejecución, más pérdida de respuesta del proveedor. La lectura concurrente es SELECT 1, no el recorrido de login. No inferir capacidad productiva.

**Sesión 2 · Medición y límites.** Con el mismo escenario de PrismaPg y dos conexiones, las tres últimas rondas de anuncio tardaron 21/20/18 ms y las rondas BACS 23/24/23 ms (logs de ronda completa, entrega simulada). Antes ambas agotaron la espera y fallaron a 532 ms. El tiempo del test incluye preparación, no usarlo como latencia de ronda. Los eventos de cada envío se simularon. No se ejecutó carga de producción. Sigue pendiente validar la latencia de la API autenticada, precios y costos, la migración sobre datos aislados y el cierre abrupto del proceso. Se mantienen las garantías previas de mejor esfuerzo para SSE. Un fallo SQL persistente en un lote puede impedir que la siguiente ronda avance más allá de ese lote. Evaluar aislamiento de errores por elemento antes de escalar.

**Sesión 2 · Cierre local.** pnpm exec jest --runInBand con MERCH_TEST_PG_SOCKET activo, 323 suites y 3170 pruebas correctas. pnpm exec prisma validate y pnpm build en copia aislada, más Nest build, tsc --noEmit y 170 pruebas de las áreas afectadas con cliente regenerado correctos. git diff --check limpio. Sin script de lint backend. El frontend quedó intacto. No se aplicó la migración en ningún entorno. Las pruebas de entrega duradera simulan las operaciones de la nueva tabla, Postmark y Gmail. Las de concurrencia usan PostgreSQL real desechable sobre tablas sintéticas del esquema anterior. Sin cambios remotos, despliegues ni acciones git de escritura.

**2026-12-15 · Sesión 3 · C2.** Backend dev 068bc15 con cambios anteriores preservados, frontend dev 2a65dc6 limpio. Se aplicó exclusivamente 20261219090000 sobre esquemas sintéticos de PostgreSQL 16.16 sin TCP. src/prisma/cron-pending.spec.ts prueba ambos controladores, dos consumidores, recuperación explícita de pendiente, intento interrumpido, confirmación tardía por log y webhook, ausencia de backfill, RLS habilitada y cascada. 16/16 correctas. Proveedores simulados. No se autorizó aplicar la migración de chat ni operar bases compartidas.

**Sesión 3 · B5 chat.** src/messaging/messaging-digest.scheduler.ts separa el escaneo (15 s) de los destinatarios. El directorio de contactos y la política de correo se consultan fuera de la transacción. Se vuelve a comprobar cursor, actividad, preferencia, estado y dirección antes de enviar. Prisma nativo y adaptador, dos rondas competidoras y repetición con cuatro personas, cuatro correos simulados únicos. En modo compatible se conserva la política anterior ante fallos y el bloqueo cubre un solo envío, todavía con límite de 600 s. En modo CHAT_DIGEST_OUTBOX=true se confirma una reserva por usuario antes de contactar al proveedor, sin conexión retenida durante el envío. El cursor avanza únicamente con aceptación o evidencia exacta de log o webhook. src/messaging/digest-attempt.ts, email/email.service.ts y prisma/migrations/20261219100000_chat_digest_attempts/migration.sql preparados. Esa segunda migración no se ejecutó, la ruta nueva solo tiene pruebas simuladas. Una reserva sin evidencia bloquea nuevos resúmenes de esa persona, incluso tras caída antes de contactar al proveedor. No mezclar versiones con y sin reservas activas. Reversión de chat antes de activar mediante restauración del scheduler anterior. Tras activar, pausar rondas y conciliar intentos antes de volver al modo compatible para evitar duplicados.

**Sesión 3 · Cierre local.** 323 suites, 3181/3181 pruebas de backend con MERCH_TEST_PG_SOCKET. Incluye 20 casos en cron-pending.spec.ts con ambas rutas de conexión, rollback real de entrega y campana, suspensión entre commit y envío de correo y concurrencia de chat compatible. Prisma validate, build y tsc sin errores en copia aislada. git diff --check limpio. Sin lint configurado en backend. Se retiró el PostgreSQL temporal. No hubo despliegues ni cambios en desarrollo, staging o producción. Sin pruebas de proveedor real ni carga remota.

**2026-12-15 · Sesión 4 · Chat.** Backend dev 068bc15 con trabajo anterior conservado y frontend dev 2a65dc6 limpio. Se ejecutó 20261219100000 en esquemas sintéticos sobre PostgreSQL 16.16 local sin TCP. Con PrismaPg y Prisma nativo pasaron 24/24 casos de cron-pending.spec.ts. Dos reservas simultáneas dan un propietario, una interrupción simulada deja el cursor intacto, una confirmación tardía concurrente lo mueve una vez. Dos rondas con cuatro usuarios enviaron cuatro resúmenes simulados en cada modo. Sin proveedores reales. Se autorizó también preparar y probar en local aislado una tercera migración de reservas para Mailbox y contabilidad, apagada por defecto.

**Sesión 4 · B5, Mailbox y contabilidad.** Migración 20261219110000_sync_round_leases y modelo aditivo con RLS. En src/prisma/sync-round.ts la ruta SYNC_ROUND_LEASES=true utiliza una transacción de hasta 5 s para adquirir la reserva con la clave advisory existente. Tras commit el trabajo usa el cliente normal. Una fila por tarea, ventana calculada en PostgreSQL de 5 min para Mailbox y 1 min para contabilidad, propietario UUID, latido 15 s, vencimiento 90 s. Solo el propietario vigente puede renovar y cerrar. Se comprueba propiedad antes de buzones, entornos, registros contables y lecturas de pagos. accounting-sync.service.ts proyecta solo entorno y ajustes al enumerar conexiones. evermerch-ai.scheduler.ts respeta la reserva de Mailbox para mantener exclusión. No se incrementó paralelismo por organización. El modo anterior continúa por defecto.

**Operación y límites.** La expiración genera sync_reconciliation_required y bloquea la tarea completa. No se roba una reserva ni se libera a ciegas. Confirmar terminación del proceso anterior, revisar cursor de buzón, identificadores e historial del proveedor, conciliar resultados inciertos y solo con aprobación retirar la propiedad exacta. Una llamada en curso no se cancela al expirar. El control de ronda no sustituye la idempotencia por registro ni cambia los reintentos internos. No mezclar procesos con la bandera activa e inactiva. Para activar o revertir detener nuevas rondas en todas las revisiones, drenar y conciliar reservas, cambiar el modo de forma coordinada y conservar la tabla. No habilitar con despliegue gradual sin aislar previamente los cron. Las migraciones pendientes pueden ser aplicadas automáticamente por el pipeline de producción, separarlas de cualquier promoción sin autorización.

**Validación de reservas.** src/prisma/cron-pending.spec.ts aplica el archivo SQL en esquemas aleatorios tras verificar socket Unix y esquema. Con ambos drivers, pool 2, dos instancias, servicios reales hasta sync de buzón y pullIfDue simulados, dos lecturas concurrentes completadas sin locks advisory durante la espera externa. Se rechazaron propietario vencido y cierre tardío tras sustitución. src/prisma/sync-round.spec.ts prueba latido, pérdida de propiedad y compatibilidad sin bandera con reloj simulado. Bloque dirigido 31/31. No se contactó a proveedores ni se realizaron pagos.

**Sesión 4 · Cierre.** Suite completa 3189/3189 en 323 suites antes de agregar los tres casos de latido y compatibilidad, luego 31/31 dirigidas incluyéndolos. Prisma validate, build y tsc --noEmit en copia aislada y git diff --check correctos. Backend sin script lint. Se retiró el PostgreSQL desechable. Sin modificaciones de frontend, producción, desarrollo o staging. Las modalidades nuevas siguen desactivadas por defecto. Sin pruebas de carga ni validación de costos.

**2026-12-15 · Sesión 5.** B5. En src/admin-recovery y src/invitations/invitations.service.ts se sustituyó la transacción de cinco minutos por lectura y escrituras individuales de hasta diez segundos con la misma clave. Estado condicionado, cambios de roles, bajas e inserción de invitación atómicos. Después del commit se ejecutan el correo y los avisos. La invitación persiste si cae el proceso, revisar y reenviar manualmente desde Invitaciones. La auditoría posterior también puede interrumpirse. En cron-pending.spec.ts se verificaron rollback, dos ejecutores, commit y disponibilidad del lock durante entrega simulada con ambos controladores. 86 pruebas focalizadas pasaron. Revertir servicio, scheduler e invitaciones juntos.

B5. Cuarta migración aditiva 20261219120000_safe_recovery y prisma/schema.prisma, solo PostgreSQL aislado. SYNC_SAFE_RECOVERY requiere SYNC_ROUND_LEASES. En src/prisma/sync-round.ts el primer check consume preflight_owner antes de cualquier efecto. Solo se sustituye un propietario vencido que aún conserva su propia prueba. 35 pruebas de reservas y cron pasaron con ambos motores, incluida pausa, propietario antiguo, toma de control y timeout tras el primer efecto. Mantener la comprobación antes de toda escritura o llamada externa. Desactivar recuperación para volver a cuarentena, conservar columnas y drenar antes de cambiar de modo.

C2. En src/notifications, src/orders/bacs-{deadline.service,recipients}.ts y src/announcement-bars se guarda el origen de los nuevos envíos con NOTIFICATION_EMAIL_OUTBOX y NOTIFICATION_PENDING_RECOVERY. Ambas apagadas por defecto. Se revalida el origen también en el envío inicial. El conciliador rota hasta 25 pendientes por instancia cada cinco minutos con SKIP LOCKED y conserva el reclamo atómico antes de contactar al proveedor. No repite campanas ni eventos. Sin origen o con intento incierto, solo conciliación. 114 pruebas focalizadas pasaron antes de ampliar la cobertura de preferencias y rotación. Desactivar NOTIFICATION_PENDING_RECOVERY para detener la recuperación y conservar los registros.

**Sesión 5 · Cierre local.** 324 suites, 3206/3206 pruebas en 40,109 s con PostgreSQL 16.16 por socket local, datos sintéticos, PrismaPg y motor nativo. Incluye promoción limitada al cliente y entorno, conflicto de cancelación, invitación diferida con modo privado, pago posterior, cambio de rol, versión de anuncio, preferencias, reasignación del cliente y concurrencia. En la prueba con seis pendientes válidos se enviaron seis correos simulados una sola vez. Al cambiar versión, registrar un pago y revocar roles se envió uno y se omitieron cinco. Prisma validate, pnpm build, tsc --noEmit y git diff --check correctos. Backend sin script de lint. Se retiró la base temporal y la copia de compilación. Sin cambios en frontend, desarrollo, staging ni producción. Sin proveedores reales, carga remota ni medición de latencia de usuarios. Las pruebas demuestran liberación del bloqueo durante el envío, no cuantifican mejora en PRD. Faltan aprobación y entorno aislado antes de promover migraciones. No se hicieron commits ni despliegues.

**2026-12-15 · Sesión 6.** C2. Backend dev 068bc15 con cambios preservados y frontend dev 2a65dc6 limpio. En src/prisma/cron-pending.spec.ts dos instancias rotaron 52 avisos de anuncio con un fallo persistente de validación. 49 envíos en los primeros dos lotes y 2 en el siguiente. El fallido siguió pendiente sin intento tras un segundo fallo. Referencia local con correo simulado en PostgreSQL 16.16 aislado, 51 lecturas independientes de preferencias y 71 ms con PrismaPg, 41 ms con motor nativo. Una ejecución por ruta, sin valor de capacidad productiva.

En src/notifications/notifications.service.ts se incorporó grid mediante LEFT JOIN por la clave única user_id. Sin caché entre destinatarios. La misma prueba pasó con cero consultas independientes de preferencias, 63 ms con PrismaPg y 38 ms con motor nativo. La reducción de consultas es verificable, la variación temporal exige más muestras. Reversión local restaurando la consulta findUnique y su prueba de conteo, sin cambiar tablas ni banderas.

RLS en cron-pending.spec.ts. Los dos controladores vieron una fila por tabla como propietario. Con SET LOCAL ROLE pg_read_all_data se mantuvo la lectura de cuatro usuarios sintéticos y quedaron ocultas las filas de notification_email_deliveries, sync_round_leases y chat_digest_attempts. Un rol de servicio sin políticas, propiedad ni BYPASSRLS podría omitir trabajo o fallar al escribir. P0 antes de promover. Sin cambios de permisos ni migraciones adicionales.

**Sesión 6 · Cierre local.** 324 suites, 3210/3210 pruebas en 47,296 s. Segunda medición de la versión optimizada en suite completa, 62 y 54 ms respectivamente, sin garantía de mejora temporal. Prisma validate, build, tsc --noEmit y git diff --check correctos. Sin script de lint. PostgreSQL temporal y copia de compilación retirados. Desarrollo, staging y producción sin cambios, sin validación del rol real ni carga remota. Sin commits ni despliegues.

**2026-12-15 · Sesión 7.** RLS P0. Con el conector de Cloud SQL y la configuración stg de Doppler se consultaron únicamente catálogos en transacción READ ONLY, verificada en servidor. Rol sin superusuario ni BYPASSRLS, con CREATEDB, CREATEROLE y CREATE en public. En notifications y _prisma_migrations tiene derechos de propietario y SELECT, INSERT y UPDATE. Ambas tienen RLS sin FORCE ni políticas. No existen en public las tres tablas nuevas. No se verificó equivalencia con los secretos efectivos de la revisión ni con el futuro propietario de las migraciones. No extrapolar los permisos. Con prd el conector devolvió 403 cloudsql.instances.get antes de abrir PostgreSQL. Para repetir se necesitan cloudsql.instances.get y cloudsql.instances.connect en la identidad ADC local o un informe equivalente del DBA. No ampliar permisos del rol SQL como atajo. Sin cambios remotos.

C2. En src/notifications/notifications.service.ts la revalidación de envíos con origen incorpora usuario activo, prioridad del rol de plataforma, tipo de membresía y comprobación de administrador por destinatario y entorno. Se mantiene el resolver compartido para gestores configurados y la lectura final de usuario activo y correo antes del proveedor. Sin caché de permisos. En src/prisma/cron-pending.spec.ts, middleware Prisma midió 259→208 operaciones para 52 avisos con un fallo, 40→26 para seis avisos mixtos y 31→21 tras revocaciones con ambos controladores. Son llamadas al cliente, no sentencias SQL ni capacidad de producción. Cronómetro del primer escenario, 63→43 ms PrismaPg y 35→26 ms nativo, una muestra sintética. Para revertir restaurar solo la revalidación de sendCurrent de sesión 6 y ajustar los presupuestos de pruebas. Sin cambios de esquema.

**Sesión 7 · Cierre local.** Cloud Run confirmó backend-dev-00118-kmz y backend-prd-00046-kht al 100 %, referencias de DATABASE_URL y DIRECT_URL a Doppler vía Secret Manager, sin comparar valores. Pruebas adicionales de rol de plataforma, cambio de gestor local y gestor de otro entorno. 324 suites, 3212/3212 pruebas en 59,914 s. Segunda muestra para 52 avisos, 53 ms PrismaPg y 37 ms nativo. Prisma validate, build, tsc --noEmit y git diff --check correctos. Sin script de lint. Retirados PostgreSQL temporal y copia de compilación. Sin cambios de permisos, infraestructura, frontend ni datos remotos, sin carga remota, commits ni despliegues. Banderas desactivadas por defecto.

**2026-12-15 · Sesión 8.** C2. Backend dev 068bc15 con cambios previos, frontend dev 2a65dc6 limpio. src/notifications/delivery-scope.ts extrae la consulta de sendCurrent para ejecutar exactamente el mismo SQL en src/prisma/cron-pending.spec.ts. PostgreSQL 16.16 aislado, 20.000 entregas históricas con usuarios, organizaciones, membresías, pedidos y eventos sintéticos e índices relevantes. EXPLAIN ANALYZE BUFFERS de una entrega de gestor antes del cambio dio 42 bloques compartidos en caché, 0,223 y 0,240 ms respectivamente con fixtures de PrismaPg y nativo. Planes obtenidos con pg y parámetros del SQL de Prisma. 21 operaciones del cliente por cuatro avisos BACS, dos con gestor.

B5. En notifications.scheduler.ts y notifications.service.ts los cuatro recordatorios diarios pasan de un lock de sesión adquirido y liberado desde el pool a una transacción por grupo. Lock compartido para compatibilidad con la revisión antigua, exclusivo por hash de grupo para deduplicar, espera máxima del lock de grupo 2 s y transacción 10 s. El envío ocurre tras commit. 57 pruebas focalizadas correctas, incluidos dos ejecutores, bloqueo anterior, liberación antes del envío, rollback y reintento. Cada instancia puede repetir el descubrimiento. Medir esa carga. Si hay caída tras commit, la campana persiste y el correo de recordatorio sigue sin recuperación automática. Drenar revisiones anteriores antes de evaluar locks huérfanos. Revertir scheduler y servicio juntos. P1 adicional, revisar el mismo patrón de sesión en platform-plans.scheduler.ts y evermerch.service.ts. No retirar la exclusión de snapshots sin proteger las escrituras frente a cálculos desactualizados.

C2. Se comparte managerJoins entre src/orders/bacs-recipients.ts, bacs-deadline.service.ts y delivery-scope.ts. Resolver tras LIMIT en el lote inicial y volver a comprobar en la entrega con origen. La consulta exige usuario y membresía activos, organización distribuidora y entorno del pedido. Para formatos de gestor no canónicos se conserva el resolver anterior. El primer intento bajó las operaciones de 21 a 17 pero elevó los bloques de 42 a 52. Se evitó comprobar administradores cuando hay gestor válido, volviendo a 42. En la suite con 20.000 pedidos pagados y 12 pendientes, recuperación de cuatro avisos en 17 operaciones y consulta individual de 0,323/0,280 ms. Lote inicial de 10 en 12,789/13,010 ms, 758 bloques en caché. Dos escaneos secuenciales y unión hash antes de ordenar y limitar, luego búsquedas por índice. No extrapolar tiempos de la máquina local. El recorrido antes de LIMIT se repite por lote y merece medición con varias distribuciones antes de recomendar una migración. Revertir conjuntamente las consultas de lote y entrega, el helper y sus pruebas al estado de sesión 7. Sin migración nueva.

**Sesión 8 · Cierre local.** La primera ejecución completa falló en tres casos de cron-concurrency.spec.ts. El doble aceptaba únicamente plantillas y no Prisma.Sql. Se corrigió sin reducir las seis lecturas exigidas con pools 2, 3 y 4. Repetición completa, 324 suites y 3220/3220 pruebas en 82,264 s. Segundo EXPLAIN, 8,552/8,190 ms por lote y 0,402/0,175 ms por gestor, mismos bloques y operaciones. Prisma validate, build, tsc --noEmit y git diff --check correctos. Sin script de lint. PostgreSQL efímero y copia de compilación retirados. Desarrollo, staging y producción sin cambios. Sin carga remota, cambios de rama, commits o despliegues. Sigue pendiente el permiso de lectura de Cloud SQL registrado en sesión 7.

**2026-12-15 · Sesión 9.** B5/C2. Backend dev 068bc15 con cambios anteriores conservados, frontend dev 2a65dc6 limpio al iniciar. En src/orders/bacs-deadline.service.ts y src/prisma/cron-pending.spec.ts se comparó la selección de hasta 200 candidatos con revalidación por ID en grupos de 10. Primer prototipo, 63 pruebas correctas. Con 20.000 pagos históricos la selección tocó 577 bloques en caché y una página 44–45. Con 500, 19 y 20. Para evitar una consulta adicional en rondas cortas se integró la primera página y la lista de IDs restantes en una sola sentencia. Cada lote comprueba de nuevo pagos, cancelaciones, avisos anteriores y destinatarios. Una página invalidada entera no impide procesar las siguientes. Los pedidos nuevos tras la selección esperan a la siguiente ronda. Revertir el servicio y sus pruebas conjuntamente, sin cambios de esquema.

B5. La primera página BACS integrada registró 21/20 bloques para primera/siguiente página con 500 pagos y 579/44–45 con 20.000 pagos más 210 vencidos. Pruebas con ambos motores, límite 200 y página invalidada por pagos. Platform Plans en src/platform-plans/platform-plans.{service,scheduler}.ts ahora comparte la clave 72410916 entre cron y lecturas que escriben históricos. Cálculo previo sin logotipos, configuración ni roles de presentación para el cron. Escritura mensual por conjunto y limpieza de archivados en una transacción de hasta diez segundos. El inicio del cálculo determina recorded_at y se preserva la fila más reciente. Validar sincronización de relojes y carga real. 84 pruebas focalizadas correctas tras corregir una referencia de tipos de la prueba de planes. Incluye contención, cálculo atrasado y archivado. Revertir scheduler, servicio y pruebas juntos.

B5. En src/evermerch/evermerch.service.ts, bloqueo transaccional 72410933 por página de 200 productos, espera de bloqueo máxima 5 s y transacción 15 s. Las entradas se bloquean en orden de ID, reglas releídas por página. Una sentencia actualiza puntuaciones y perfiles sin variantes solo cuando se acepta la versión. Guardados manuales y de IA comparten la escritura atómica. Un reloj de PostgreSQL al empezar y la versión de reglas permiten omitir entradas ya recalculadas por otra ronda durante el mismo intervalo. Dos ejecutores procesaron 201 productos en total, con edición entre páginas, exclusión de variantes, protección de una versión superior y reversión al fallar el perfil en pruebas separadas. Tras un fallo se puede repetir el recálculo. La tarea iniciada desde saveRules aún vive en memoria, sin reanudación duradera. Revertir servicio y pruebas juntos y drenar antes de alternar versiones. Sin cambios de esquema.

C2. EXPLAIN ANALYZE BUFFERS con consultas anterior y actual en cada una de 20 páginas, agregando el evento de aviso entre páginas. En el ensayo focalizado con 210 vencidos adicionales y 20.000 pagos históricos, 11.577 accesos a bloques compartidos en caché antes y 1.430–1.434 después, aproximadamente 88 % menos. Con 500 pagos, 425 frente a 426. Son accesos acumulados del selector con caché caliente, no bloques distintos, I/O físico ni tiempo de respuesta de usuarios. Sin justificación para añadir índices solo por este ensayo.

**Sesión 9 · Validación.** Prisma validate, build y tsc --noEmit correctos en copia aislada. Primera suite completa en paralelo con compilación, 3231/3232 correctas. El pool local agotó 500 ms al conectar antes de crear el esquema del caso de 20.000 pedidos en motor nativo. Ese caso había pasado en la ejecución focalizada. Repetir en serie sin aumentar el límite. No atribuir el fallo a la consulta, que no alcanzó a ejecutarse.

**Sesión 9 · Cierre local.** En serie, con el mismo timeout de conexión, pasaron las 324 suites y 3232/3232 pruebas en 92,055 s. PostgreSQL 16.16, 11.577→1.434 accesos en PrismaPg y 11.577→1.430 en motor nativo, 425→426 con 500 históricos. git diff --check limpio. Sin script de lint en backend. Retirados el clúster efímero y la copia de compilación. Sin cambios en desarrollo, staging ni producción, sin carga remota, migraciones nuevas, despliegues, commits ni cambios de rama. Sigue pendiente RLS de producción. Próxima prioridad local, recuperación ante terminación entre lotes y cruce con cambios de reglas y sincronización de proveedores. Medir la duración real de bloqueo antes de ajustar límites.

## 1. Evidencia y preguntas pendientes

Muestra del 15 de diciembre, aproximadamente 07:11–08:11 de Ciudad de México (13:11–14:11 UTC), y revisión adicional de 24 horas. Guardar los filtros y volver a medir antes de intervenir. Las muestras corresponden a registros de servidor, no a sesiones únicas.

| Observación | Qué permite concluir | Verificación pendiente |
|---|---|---|
| 9,844 solicitudes. De 3,518 GET de API sin streaming, 123 superaron 20 s y terminaron en 200 (3.5 %) | El código HTTP oculta esperas que exceden el límite habitual del cliente | Correlacionar cancelaciones, reintentos y lo que vio el navegador |
| 22 respuestas 503 del backend, incluidas 18 OPTIONS, y 13 respuestas 504 del frontend alrededor de 60 s | También fallan solicitudes previas de CORS y navegaciones de tienda | Segmentar por origen, ruta, instancia y revisión |
| A las 07:30 y 08:00 hubo demoras de hasta 126 s. En 24 h se registraron 89 errores de transacción a los minutos 02 y 32 | Las tareas de anuncios y vencimientos alcanzan sus 120 s. Son errores individuales, no 89 incidentes distintos | Ver si esperan conexión, bloqueo SQL, servicio externo o ejecución de Node |
| De 89 instancias distintas que iniciaron Midocean en 24 h, 88 terminaron con señal 9 entre 27 y 93 s más tarde, mediana 53 s | Asociación fuerte por instancia. El registro de 2,765 productos indica normalización, no importación completa | Medir memoria máxima, heap, buffers, CPU, GC y causa de salida. Señal 9 por sí sola no confirma falta de memoria |
| A las 07:22 hubo una salida 1 por error de conexión PostgreSQL sin manejar en BoundPool | Existe otro modo de caída independiente | Localizar el pool exacto y reproducir pérdida de una conexión inactiva |
| GET /api/me y /api/me/permissions alcanzaron 75.85 y 75.65 s. El panel puede iniciar otras diez consultas | La sesión puede bloquear toda la interfaz | La prueba autenticada de /admin sí terminó. Falta atribuir el incidente individual a una traza |
| 1,109 GET de /api/messaging/summary, 31.5 % de los GET sin streaming | Es una fuente importante de volumen, no necesariamente de tiempo SQL | Separar eventos reales, remontajes, reconexiones, pestañas e invalidaciones |

La API observada en backend-prd-00046-kht tenía 2 vCPU, 4 GiB, concurrencia 80, mínimo 1 y máximo 6. Cloud SQL tenía 2 vCPU y 8 GB. Los máximos de las medias muestreadas de CPU fueron 18.5 % en API y 15.9 % en SQL. Las medias pueden ocultar picos cortos. El límite real del pool está configurado por secreto. Confirmarlo sin volcar secretos. Los valores por defecto de cloudbuild.yaml incluyen desarrollo.

**Dos líneas de diagnóstico independientes.** A las 08:00 las transacciones ya estaban bloqueadas antes de que Midocean iniciara a las 08:02. Pausar el feed permite aislar un factor. No basta para dar por resueltas las esperas periódicas.

## 2. Secuencia de entrega

| Entrega | Responsable propuesto | Depende de | Esfuerzo orientativo en días-persona | Condición para avanzar |
|---|---|---|---:|---|
| A. Contención y medición | Operaciones + backend | Acceso a métricas y aprobación del cambio concreto | 1–2 | Línea base guardada y Midocean aislado o vigilado |
| B. Conexiones y tareas periódicas | Backend + DBA | A, entorno de prueba | 3–6 | Pérdida de conexión y coincidencia de tareas reproducidas y corregidas |
| C. Ejecución duradera y despliegue independiente | Backend + infraestructura | A, presupuesto de conexiones de B | 5–9 | Una sola ejecución efectiva por trabajo y recuperación tras caída |
| D. Importación incremental | Integraciones + QA | C para integración, puede perfilarse desde A | 4–8 | Catálogo conciliado y consumo acotado |
| E. Navegación, sesión y consultas | Frontend + backend | A | 4–7 | Carga parcial, permisos correctos y menos tráfico por sesión |
| F. Archivos, consultas y caché | Frontend + datos | Perfiles de E | 3–6 | Beneficio medido, sin fugas entre organizaciones |
| G. Carga, despliegue y operación | QA + operaciones | Pruebas por entrega desde A | 3–5 | Comparativa antes/después y reversión ensayada |

Estimación inicial de 23–43 días-persona de ingeniería y QA para el núcleo. Excluye tiempos de observación, aprobaciones y migración de todas las integraciones secundarias. Reestimar al reproducir las dos fallas. Trabajar B y E en paralelo. No demorar una corrección comprobada hasta completar la arquitectura.

## 3. A · Contención y diagnóstico inmediato

- [~] **A1. Congelar la referencia.** Registrar SHA, digest, revisión, tráfico, región, límites, instancias mínimas, política de CPU, valor efectivo del pool, horarios, configuración de colas y últimas importaciones exitosas. Comparar los workflows de producción con el servicio efectivo. Verificar si hubo despliegues durante la ventana.
- [ ] **A2. Proteger el catálogo.** Identificar Midocean Main Feed por proveedor, entorno e ID. Registrar horario, próxima ejecución, último éxito, stock y precios vigentes. Con autorización, cambiar únicamente su programación a manual mediante el control soportado. Confirmar que no altera la visibilidad de productos, no limpia datos ni previene otros proveedores. Si hay ejecución activa, revisar su estado y evitar iniciar otra. No liberar bloqueos a ciegas.
- [ ] **A3. Medir el efecto.** Observar al menos dos ciclos de 30 minutos con usuarios activos y comparar con una hora de tráfico similar. Contar reinicios, 503, 504, latencias de sesión y feed, errores de transacción y antigüedad del catálogo. Verificar que otras sincronizaciones continúan. Si el catálogo supera la frescura acordada, avisar a operaciones y evaluar una importación aislada y acotada.
- [~] **A4. Crear trazas mínimas.** Propagar identificador de petición entre navegador, proxy, API y SQL. Añadir revisión, instancia, ruta normalizada, tipo de operación, duración, tiempo en cola, espera de pool, número de consultas, tiempo externo y tamaño de respuesta. Para trabajos, añadir run_id, lote, intento y fase. Excluir tokens, cookies, cuerpos, URLs firmadas y parámetros personales. Usar identificadores de organización seudonimizados en registros restringidos, nunca como etiquetas masivas.
- [ ] **A5. Separar las métricas.** Dividir HTML/RSC, estáticos, OPTIONS, API interactiva, streaming, descargas e importaciones. Medir primer evento y reconexión de streams en lugar de tratar su duración de cinco minutos como latencia. Comparar solicitudes por minuto, tasas y percentiles con tamaño de muestra.
- [~] **A6. Capturar un ciclo.** Desde cinco minutos antes hasta cinco después de :00 y :30, registrar cada 5 s el pool por instancia y el inicio y final de cada cron. Con acceso SQL de lectura, muestrear esperas y transacciones sin extraer consultas de clientes. Si no se dispone de acceso, usar Query Insights y la telemetría del pool. Repetir sin feed y con feed aislado en staging.

### Filtros de Cloud Logging

Aplicar al proyecto merchsmith-production. Usar intervalos absolutos en UTC en el selector. Primer filtro para solicitudes interactivas lentas o fallidas. Segundo para correlación por labels.instanceId.

```text
resource.type="cloud_run_revision"
resource.labels.service_name=("backend-prd" OR "frontend-prd")
(httpRequest.latency>"5s" OR httpRequest.status>=500 OR httpRequest.status=499)
NOT httpRequest.requestUrl=~"/(messaging|notifications)/stream([?]|$)"
```

```text
resource.type="cloud_run_revision"
resource.labels.service_name="backend-prd"
(jsonPayload.msg:"Starting sync for Midocean" OR jsonPayload.msg:"Transaction already closed"
 OR textPayload:"Container terminated" OR textPayload:"Connection terminated unexpectedly"
 OR textPayload:"Memory limit" OR jsonPayload.msg:"Normalized 2765")
```

Consulta diagnóstica de bajo costo para el DBA. Usar una conexión dedicada con permisos mínimos, sin modificar sesiones ajenas.

```sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '3s';
SELECT state, wait_event_type, wait_event, count(*) AS sessions,
       max(clock_timestamp() - xact_start) AS oldest_transaction,
       count(*) FILTER (WHERE cardinality(pg_blocking_pids(pid)) > 0) AS blocked
FROM pg_stat_activity
WHERE datname = current_database() AND pid <> pg_backend_pid()
GROUP BY state, wait_event_type, wait_event
ORDER BY sessions DESC;
SHOW max_connections;
COMMIT;
```

**Interpretación.** Si crece waitingCount con conexiones ocupadas y SQL poco activo, buscar retención de clientes. Si hay bloqueadores, identificar la transacción y el orden de escritura. Si sube el retraso del event loop sin espera SQL, perfilar CPU, transformación y GC. Si el servidor responde rápido y el navegador sigue esperando, revisar token, red, CORS, JavaScript e hidratación.

## 4. B · Conexiones, tareas y recuperación

Puntos de entrada en merchsmith-backend/src. Revisar prisma/prisma.service.ts, messaging/messaging-events.service.ts y todos los archivos *.scheduler.ts, en especial announcement-bars, orders/bacs-deadline, accounting, mailbox, admin-recovery y messaging-digest.

- [~] **B1. Inventariar conexiones.** Localizar cada Pool, PrismaClient y cliente LISTEN. Verificar qué instancia usa realmente PrismaPg y dónde se registran los eventos. Probar en staging que el manejador recibe el error del pool activo. Instrumentar totalCount, idleCount, waitingCount, espera de adquisición p50/p95/p99 y conexiones descartadas.
- [~] **B2. Limitar esperas.** Probar adquisición de 2 s para API y 5 s para trabajo. Definir presupuestos distintos para consulta, bloqueo, transacción, proveedor y petición completa. Verificar las opciones efectivas del adaptador pg. Aplicar límites SQL por rol o transacción, sin afectar migraciones. Devolver error controlado con identificador y política de reintento antes de agotar el tiempo del navegador.
- [~] **B3. Manejar desconexiones.** Registrar el evento de cliente inactivo, descartar la conexión dañada y comprobar la siguiente adquisición. Fallar una escritura de resultado desconocido y conciliarla por clave antes de repetirla. Reintentar lecturas transitorias una sola vez con demora aleatoria dentro del presupuesto. Cerrar pools y listeners al apagar. Probar desconexión de cliente inactivo, consulta activa y reinicio del proceso en staging.
- [~] **B4. Reproducir el bloqueo.** Usar un pool pequeño de 2–4 conexiones en pruebas. Ejecutar en paralelo anuncios, BACS, recuperación, mensajería y lecturas de sesión. Instrumentar adquisición inicial y llamadas realizadas dentro de cada transacción mediante el cliente global. Repetir después con el tamaño efectivo de producción.
- [~] **B5. Acortar transacciones.** Pasar el cliente tx a las operaciones atómicas. Para trabajo largo, reclamar el registro en una transacción corta con vencimiento, ejecutar fuera de ella y finalizar solo con el identificador de propietario vigente. Evitar mantener una conexión durante HTTP, correo, IA, imágenes o espera de otra conexión. No soltar un bloqueo sin reemplazar su garantía de exclusión.
- [~] **B6. Distribuir horarios.** Inventariar zona horaria, frecuencia, duración máxima, propietario y tolerancia de retraso. Separar trabajos no urgentes y usar dispersión aleatoria. Preservar vencimientos financieros y recordatorios. Medir dos ciclos con todos los trabajos coincidiendo para demostrar que el sistema también tolera esa situación.
- [ ] **B7. Presupuestar capacidad.** Sumar por servicio el máximo de instancias por conexiones por proceso, más tareas simultáneas, listeners, migraciones, administración y solapamiento de revisiones. Mantener de inicio un 25 % libre sobre conexiones utilizables. Ajustar máximos de escalado y paralelismo antes de aumentar pools. Comprobar con una actualización gradual y un pico simultáneo.

**Salida B.** Tres repeticiones de la prueba sin espera circular, sin salida por error de pool y sin transacciones de 120 s. Espera p95 de adquisición inferior a 100 ms bajo la carga acordada. Un error transitorio no duplica cobros, avisos ni pedidos.

## 5. C · Separar procesos y garantizar entrega

### Arquitectura propuesta

```text
Navegador → Next.js → API pública ───────────────→ PostgreSQL
                         │                          ↑
                         └→ trabajo + outbox ───────┘
Cloud Scheduler → despachador privado → gestor de trabajos pendientes
                                      ├→ Cloud Run Job para feeds largos → Storage / PostgreSQL
                                      └→ worker privado para tareas breves → servicios externos
```

El navegador también llama directamente a la API. El diagrama muestra responsabilidades. Empezar con PostgreSQL como registro duradero, un despachador privado y un Job de importación. Reutilizar Pub/Sub si ya está aprovisionado y aporta valor. Introducir Cloud Tasks solo cuando haga falta controlar tasas por cola. Evitar duplicar entregas por varios transportes.

### C1. Separación del código y del despliegue

- [ ] Crear puntos de entrada explícitos para API, despachador y ejecución de importación. Compartir servicios de dominio. En app.module.ts y módulos de funcionalidad impedir que la API registre cron migrados, el consumidor interno o workers. El Job debe iniciar solo las dependencias necesarias, cerrar recursos y terminar con código verificable.
- [ ] Inventariar todas las vías de sincronización, incluidas manual, programada, reintento, importación CSV y herramientas de prueba. Las solicitudes largas devuelven 202 y un ID tras persistir el trabajo. Mantener las vistas previas acotadas con límites de productos, bytes y tiempo.
- [ ] Revisar feed-sync-queue.service.ts, feed-sync-worker.controller.ts, feed-sync.service.ts e infra/pubsub-setup.sh. El consumidor actual confirma antes de finalizar y el productor puede volver al modo local si falta el topic. En modo aislado, impedir esa vuelta automática. Una configuración incompleta debe impedir el arranque del consumidor o dejar el trabajo pendiente con alerta, sin bloquear la API general.
- [ ] Preparar infraestructura versionada en infra/prd y equivalente de pruebas. Usar cuentas separadas para invocación, API, despachador y Job. Limitar secretos, objetos de Storage y acceso SQL por función. Validar identidad, audiencia y permisos de invocación. Ninguna ruta interna pública debe aceptar ejecución de trabajos.
- [ ] Adaptar cloudbuild.yaml y .github/workflows/deploy-production.yml. Construir una imagen por SHA, promover el mismo digest y ejecutar migraciones compatibles una sola vez. Usar deploy-staging.yml del backend y documentar el entorno de prueba del frontend antes de cada promoción. Verificar que dos revisiones simultáneas no registran dos programadores.

### C2. Contrato de ejecución duradera

| Propiedad | Implementación y prueba |
|---|---|
| Identidad | Reutilizar supplier_product_imports si cubre el ciclo o añadir tabla de trabajos ligada al historial. Guardar organización, configuración, versión, origen, ventana programada o clave manual, snapshot y versión de esquema |
| Exclusión | Restricción única por organización, configuración y ventana. Una ejecución activa por feed. Doble clic y redelivery devuelven el mismo ID |
| Entrega | Persistir trabajo y evento de salida en una transacción. Un despachador reclama pendientes por lotes y registra el ID de ejecución. Un reconciliador recupera envíos incompletos |
| Confirmación | Confirmar Pub/Sub solo después de delegación duradera verificable. Si ya existe el trabajo, comprobar su estado y recuperar el pendiente. Un 2xx nunca debe depender de trabajo residente solo en memoria |
| Propiedad | Registrar propietario, versión de reclamación, vencimiento y latido. Probar latido cada 15 s y vencimiento a 90 s. Rechazar escrituras tardías de una ejecución sustituida |
| Progreso | Estados queued, running, retry_wait, succeeded, failed, cancelled y quarantined. Guardar fase, cursor estable, intentos, totales, último error saneado y fechas |
| Reintentos | Un único responsable del presupuesto total. Probar tres reintentos a 1, 5 y 20 min con dispersión. Respetar Retry-After. Errores permanentes o caídas repetidas van a cuarentena con alerta |
| Recuperación | Simular caída antes de publicar, después de lanzar el Job, durante un lote y tras el último commit. Conciliar por ID sin repetir efectos externos |

### C3. Capacidad y expansión

Empezar en staging con una ejecución masiva global, paralelismo 1 y un proveedor por ejecución. Evaluar 2 vCPU/4 GiB y 4 vCPU/8 GiB con el mismo snapshot. Comparar pico de memoria, duración, costo por mil productos y p95 de API. Para API comparar concurrencias 20, 40 y 80 manteniendo los demás parámetros. Incluir streams abiertos. Elegir la configuración más económica que cumpla los objetivos y deje margen. Fijar límite de gasto y alertas antes de ampliar.

| Orden | Trabajo | Protección obligatoria |
|---|---|---|
| 1 | Midocean, luego otros proveedores y CSV | Una ejecución por feed, progreso recuperable y conciliación |
| 2 | Imágenes, IA, documentos y reportes | Límites de tamaño, costo y concurrencia, resultados versionados |
| 3 | Correo, calendario y contabilidad | Cursor por cuenta, cuota por proveedor y deduplicación por objeto externo |
| 4 | Notificaciones críticas, pagos y pedidos | Cola con capacidad reservada, deduplicación por evento, conciliación financiera y auditoría. Mantener validación y registro duradero en el ingreso |

No mover webhooks financieros hasta disponer de pruebas específicas de firma, repetición, orden invertido y confirmación de resultados. El servicio de trabajos breves puede escalar a cero si un disparador externo lo despierta y no depende de temporizadores internos.

## 6. D · Corregir Midocean y generalizar

- [ ] **D1. Reproducción.** Crear un snapshot de prueba autorizado y saneado que conserve tamaños, variantes, precios e imágenes de los 2,765 productos observados. Registrar versión y checksum. Deshabilitar efectos externos reales. Ejecutar con 50, 250 y catálogo completo.
- [ ] **D2. Perfil por fase.** Medir descarga, descompresión, parseo, normalización, creación del historial, persistencia, imágenes y cierre. Cada 5 s capturar RSS, heap usado, memoria externa, buffers, GC, retraso de Node, conexiones y productos por segundo. Examinar especialmente lo que ocurre después de «Normalized». Guardar perfiles solo en staging con acceso restringido.
- [ ] **D3. Memoria acotada.** Revisar concurrency.ts, feed-snapshot.service.ts y los adaptadores del proveedor. Leer por flujo o páginas. Si hacen falta cruces de fuentes completas, almacenar índices temporales compactos o procesar por particiones. Limitar bytes descomprimidos, descargas simultáneas, buffers de imágenes, cachés y detalle de errores. Probar lotes de 25, 50 y 100 con 1, 2 y 4 operaciones concurrentes, cambiando una variable por vez.
- [ ] **D4. Cambios incrementales.** Canonizar campos y calcular hashes separados de catálogo, stock, precios e imágenes. Incluir versión de mapeo y normalización. Evitar reescribir registros idénticos. Descargar imágenes solo si cambian. Preservar overrides, visibilidad, categorías y precios específicos de distribuidores.
- [ ] **D5. Consistencia.** Guardar lote y cursor de forma atómica. Reanudar contra el mismo snapshot. Si cambia la fuente, iniciar otra versión y conciliar. Nunca marcar productos ausentes como eliminados tras un feed parcial, vacío, fallido o con caída anómala de volumen. Exigir revisión ante una caída inicial superior al 10 % respecto del último éxito.
- [ ] **D6. Frescura.** Acordar por proveedor ventanas de stock, precios y catálogo según cuota y contrato. Como punto de partida evaluar stock cada 15–60 min, precios cada 6–24 h y catálogo diario con conciliación completa semanal. No aumentar frecuencia antes de validar costo y duración. Mostrar último éxito, retraso, progreso y causa de pausa.
- [ ] **D7. Validación.** Comparar por SKU productos, variantes, escalas de precio, stock, impuestos, imágenes, asociaciones y excepciones. Reimportar el mismo snapshot con cero duplicados y cero cambios de negocio. Cortar el proceso a mitad, reanudar y verificar el mismo resultado. Exigir tres ejecuciones completas consecutivas, sin tendencias crecientes de memoria y pico inferior al 75 % del límite propuesto.

**Reactivación.** Ejecutar primero en staging, luego una corrida manual aislada en producción con el programador pausado y aprobación. Conciliar antes de restaurar el horario. Vigilar tres ciclos y escalar gradualmente a los demás proveedores. Si falla, poner en cuarentena y conservar la última versión válida.

## 7. E · Sesión, navegación y reducción de tráfico

Trabajar desde merchsmith-frontend/src y los controladores correspondientes de merchsmith-backend/src. Capturar un recorrido antes y después en el mismo dispositivo, región, rol, catálogo y condiciones de red. Medir con caché fría y caliente.

### E1. Inicio de sesión y permisos

- [ ] Revisar features/auth/auth-provider.tsx, lib/auth/identity-platform-auth-client.ts, lib/api/client.ts y app/(protected)/layout.tsx. Medir por separado restauración de Firebase, token, red, API, hidratación y primera interacción. El límite HTTP actual comienza después de obtener el token. Añadir un presupuesto total con salida recuperable para sesión lenta y distinguir cancelación, expiración y falta de permisos.
- [ ] En auth/auth.guard.ts y me/me.controller.ts revisar qué devuelve /api/me. Incluir los permisos efectivos en la misma respuesta bajo el mismo contexto. Conservar /api/me/permissions para clientes antiguos mientras se migra. Comparar ambas respuestas para cada perfil. Migrar después el proveedor de autenticación y evitar trabajo duplicado dentro de una petición.
- [ ] Priorizar selección de columnas, joins medidos y reutilización por petición. Si sigue siendo costoso, cachear catálogos de permisos versionados. Clave de autorización efectiva por usuario real, perfil efectivo, organización, entorno, sesión delegada y versión. Revocar acceso de inmediato en todas las instancias al suspender, cambiar rol, abandonar ghosting o cerrar sesión. Si no se garantiza invalidación, consultar la fuente autoritativa. Nunca confiar en datos persistidos del navegador para autorizar.
- [ ] Probar usuario normal, administrador, proveedor, distribuidor, cliente, MFA pendiente, cuenta suspendida, cambio de entorno y dos pestañas con perfiles distintos. No renderizar contenido privado hasta validar la sesión. Ante error mostrar recuperación y referencia, sin bucles de redirección.

### E2. Panel y navegación

- [ ] Actualizar enlaces internos a /platform y mantener /admin como alias. Revisar app/(protected)/platform/overview/page.tsx y dashboards/dashboards.service.ts. Sustituir la descarga de hasta 1,000 entornos para sumar clientes por un agregado exacto del servidor. Reutilizar totales de suscripciones y evitar leer dos veces los mismos pedidos. Comparar resultados por periodo, moneda, zona y exclusiones de demo.
- [ ] Separar cifras esenciales, actividad y gráficos. Mostrar navegación autorizada y contenido disponible aunque falle un widget. Conservar datos previos solo dentro del mismo contexto. Diferenciar cero, sin datos, actualizado hace tiempo y error. Ofrecer reintento individual.
- [ ] Cancelar lecturas obsoletas al navegar. Propagar AbortSignal y evitar reintentos simultáneos de cliente, proxy y servidor. No repetir escrituras sin idempotencia. Probar desconexión, retorno de red, atrás/adelante y cambio de perfil mientras llegan respuestas anteriores.
- [~] En proxy.ts y lib/store-host/redirect.ts coalescer consultas concurrentes por host y limitar la espera al backend. En me/store-cors.ts separar origen desconocido de fallo temporal. No guardar una caída como denegación durante un minuto. Ante incertidumbre, mantener denegación segura y recuperación rápida. No reutilizar permisos de otro dominio. Probar dominio activo, anterior, suspendido, desconocido y reasignado.
- [ ] Medir OPTIONS por navegación. Probar una duración de caché de preflight acotada para orígenes válidos, con Vary correcto y autorización en cada petición. Comparar dominio principal y personalizado. No ampliar la lista de orígenes aceptados.

### E3. Mensajería y actividad de fondo

- [ ] Instrumentar features/messaging/components/MessagingProvider.tsx, consultas de resumen, notificaciones, llamadas, anuncios y comentarios. Etiquetar el motivo de cada actualización. Ya existe streaming compartido y reconexión. Confirmar que la agrupación de pestañas respeta entorno y perfil.
- [ ] Actualizar contadores por evento y agrupar ráfagas. Tras perder eventos, reconciliar una sola vez al recuperar conexión. Usar polling de respaldo solo cuando haga falta, con espera progresiva y dispersión. Evitar refrescos invisibles sin comprometer avisos críticos. Verificar 1, 3 y 5 pestañas con la misma sesión.
- [ ] Cambiar consultas de comentarios por proyecto a una consulta por conjunto visible. Probar un resumen de contadores comunes si comparten permisos y frecuencia. Mantener indicadores independientes ante fallos parciales. Evitar que un endpoint lento bloquee el resto.
- [ ] Comparar solicitudes por usuario activo y minuto, tráfico sin actividad, tiempo hasta ver un mensaje y conteos tras reconexión. Objetivo inicial de reducción del 50 % en consultas de resumen por sesión equivalente, con actualización p95 inferior a 3 s con stream conectado.

## 8. F · Datos, caché, imágenes y JavaScript

| Tarea | Cambio y evidencia de aceptación |
|---|---|
| F1. Consultas | Ordenar Query Insights por tiempo total, frecuencia y p95. Revisar sesión, catálogo, dashboard, proyectos y contadores. Capturar consultas por petición y detectar N+1. Comparar planes con datos representativos en staging. Revisar índices existentes, cardinalidad y costo de escritura antes de añadir uno |
| F2. Migraciones | Usar cambios aditivos compatibles con la revisión anterior. Para tablas grandes, ensayar creación concurrente de índices fuera de transacción cuando corresponda, límite de espera de bloqueo y recuperación de índices inválidos. Separar backfill por lotes de despliegue. Verificar conteos antes de retirar campos antiguos |
| F3. Caché | Empezar con deduplicación y claves de React Query por contexto. Probar branding 5 min, categorías 5–15 min y ajustes 1 min con invalidación al editar. Separar precios personalizados, stock y permisos. Limpiar al cerrar sesión. Medir aciertos, memoria, obsolescencia y consultas evitadas. Evaluar Redis solo si la coordinación entre instancias lo justifica |
| F4. Catálogo | Paginar y filtrar en servidor. Proyectar campos de lista, cargar detalle bajo demanda y virtualizar tablas grandes si el perfil lo justifica. Comprobar orden estable, selección, teclado, búsquedas y exportaciones |
| F5. Archivos | Inventariar descargas, subidas firmadas ya existentes y pasos que aún atraviesan la API. Crear miniaturas versionadas, formatos WebP/AVIF con alternativa, tamaños adaptativos y dimensiones reservadas. Priorizar la imagen principal y diferir las restantes. Validar caducidad, tipo, tamaño y propiedad de subidas |
| F6. CDN | Clasificar público y privado antes de habilitar caché compartida. Mantener buckets privados y usar acceso controlado al origen. Probar CDN primero con recursos públicos inmutables. Excluir HTML personalizado, sesión, diseños de cliente y archivos internos. Verificar que otra organización no obtiene una variante privada |
| F7. Next.js | Medir JS comprimido, ejecución e hidratación por ruta. Diferir editores, gráficas, modales y asistentes no visibles. Medir prefetch de menú, limitar el de tablas grandes y conservar el de rutas frecuentes. Establecer presupuesto por ruta en CI y revisar aumentos superiores al 10 % |

## 9. Observabilidad y objetivos de servicio

Crear un tablero en Cloud Monitoring con enlaces a trazas y registros. Instrumentar navegador y servidor con OpenTelemetry o las herramientas compatibles existentes. Evaluar Sentry si se necesita diagnóstico de errores del navegador. Revisar costos, retención, consentimiento y eliminación de datos sensibles antes de enviar telemetría a terceros.

| Señal | Objetivo propuesto | Acción inicial |
|---|---|---|
| API interactiva p50/p95/p99 | <200 ms / <800 ms / <2 s | Si p95 supera 2 s durante 5 min, separar por ruta e instancia y revisar pool |
| Solicitudes interactivas >20 s | 0 en prueba controlada | Alertar por 3 en 5 min, incluso con HTTP 200 |
| 5xx | <0.1 % en 24 h | Investigar 1 % en 5 min con al menos 100 peticiones o 3 fallos consecutivos con poco tráfico |
| Pool | Espera p95 <100 ms | Si hay cola sostenida 30 s, revisar propietarios y limitar trabajo masivo |
| Caídas | 0 salidas inesperadas | Aviso inmediato con revisión, motivo y trabajo activo |
| Trabajos | >99 % de éxito final en 7 días y frescura por proveedor | Alertar por vencimiento, cuarentena, dos fallos consecutivos o ausencia de latido |
| Navegador | LCP p75 <2.5 s, INP p75 <200 ms, CLS p75 <0.1 | Separar móvil, escritorio, región, rol, primera carga y navegación interna |
| Transición interna | p95 <2 s hasta contenido útil en los recorridos definidos | Trazar clic, token, datos esenciales y render. Medir abandonos, recargas y spinner >5 s |
| Costos | Presupuesto acordado antes de aumentar recursos | Revisar a 50/80/100 % del presupuesto y costo por 1,000 productos y 1,000 solicitudes |

Usar percentiles del conjunto de observaciones, sin promediar percentiles entre instancias. Mostrar tamaños de muestra y tráfico. Con poco tráfico revisar máximos y eventos individuales. Asignar dueño, canal, severidad y procedimiento a cada alerta. Probar su recepción en staging y su cierre al recuperarse. No usar comprobaciones de vida que reinicien toda la API por una caída compartida de SQL.

## 10. G · Pruebas de aceptación

Preparar entorno aislado con configuración comparable, catálogo sintético o anonimizado, al menos dos distribuidores y credenciales de prueba. Sustituir Stripe, correo, IA y proveedores por simuladores o sandboxes. No ejecutar carga ni inyectar fallos en producción. Usar el runner existente y complementar con k6 o equivalente para API y Playwright para recorridos de navegador.

### Matriz mínima reproducible

| Caso | Ejecución | Resultado requerido |
|---|---|---|
| G1. Línea base | Mantener versión anterior y nueva con la misma semilla y mezcla. 5 min de calentamiento y 15 min por nivel de 10, 25, 50 y 100 usuarios | Documentar solicitudes/s, errores, percentiles, CPU, RSS, SQL y costo. Identificar capacidad sostenible sin prometer 100 usuarios de antemano |
| G2. Carga mixta | Probar 35 % catálogo, 25 % proyectos, 15 % dashboard, 15 % mensajería y 10 % escrituras de prueba. Incluir pausas humanas y conexiones persistentes | Repetir tres veces con y sin importación. A carga objetivo, degradación p95 de API ≤20 % y dentro de objetivos absolutos |
| G3. Hora y media hora | Mantener 90 min de carga con tareas reales de staging en :00 y :30. Ejecutar también sin feed y con feed aislado | Ningún bloqueo de 120 s, sin acumulación persistente ni doble ejecución |
| G4. Caída del worker | Terminar el proceso durante descarga, mitad de lote y cierre. Entregar dos veces el mismo mensaje | La API sigue disponible. Retoma cursor, no hay duplicados ni pérdida de cambios manuales |
| G5. Lentitud externa | Simular 429, 5xx, archivo truncado, imagen enorme y proveedor sin respuesta | Respeta límites, reintentos y cuarentena. Conserva catálogo anterior y libera recursos |
| G6. DB y despliegue | Cortar una conexión de prueba, saturar pool pequeño y solapar revisiones | Error controlado, recuperación posterior, sin duplicar escrituras ni superar presupuesto SQL |
| G7. Navegación | /admin → /platform, dashboard → proyectos → detalle → guardar → volver, tienda → producto, brand assets, login y recarga. Probar red lenta y widget fallido | Sesión recuperable, sin pantalla indefinida, guardado confirmado una sola vez, navegación restante disponible |
| G8. Aislamiento | Probar dos organizaciones simultáneas, dominios personalizados, MFA, ghosting, cambio de rol y revocación con pestañas abiertas | Ninguna exposición cruzada de precios, archivos, permisos o contadores. Revocación efectiva en todas las instancias |
| G9. Resistencia | Ejecutar 6 h a carga objetivo con varias importaciones y reconexiones | Memoria estabilizada, sin crecimiento sostenido de conexiones, cola drenada y frescura cumplida |

Definir la carga objetivo a partir del pico real de sesiones concurrentes y margen acordado. Si se incumplen límites dos intervalos seguidos, detener el incremento y conservar el último nivel estable. Un fallo de integridad o aislamiento detiene la prueba de inmediato.

**Evidencia por entrega.** Guardar SHA, configuración saneada, dataset, región, hora, comandos, resultados sin datos privados, comparación de percentiles, capturas de recorridos y decisión de avanzar o revertir. Probar los cambios de frontend con la API anterior y viceversa.

## 11. Publicación, reversión y seguimiento

1. **Preparar.** Verificar copia recuperable, PITR y ensayo de restauración en entorno separado antes de cambios de datos. Registrar revisiones, digest, valores anteriores y responsable de guardia. Acordar ventana, tolerancia de catálogo desactualizado y canal de incidentes.
2. **Expandir.** Desplegar esquema aditivo y observabilidad. Publicar correcciones del pool y tareas por separado. Comprobar que la versión anterior puede seguir operando. Activar nuevas banderas inicialmente solo en staging.
3. **Desplegar destino.** Crear Job y despachador privados sin programación automática. Validar identidades, conectividad, rechazo de invocación no autorizada y un trabajo sintético. Registrar el único propietario de cada horario.
4. **Transferir.** Pausar el productor antiguo del proveedor piloto, esperar o conciliar trabajos en curso y comprobar exclusión. Cambiar el modo por proveedor. Probar una ejecución controlada. La división de tráfico HTTP por sí sola no evita cron duplicados. Verificar también revisiones antiguas sin tráfico que sigan activas.
5. **Promover API.** Proponer 5 %, 25 %, 50 % y 100 % con al menos 15 min y 100 solicitudes relevantes por tramo. Si el volumen es bajo, ampliar la ventana y complementar con recorridos sintéticos. Cruzar :00 y :30 antes de cerrar. Comparar revisión anterior y nueva.
6. **Promover frontend.** Liberar sesión, panel, mensajería y archivos por separado. Mantener contratos anteriores durante el periodo de reversión. Probar pestañas abiertas antes del despliegue, dominio principal y tienda.
7. **Observar.** Revisar al completar dos ciclos, a las 24 h, 72 h y siete días. Ampliar a más feeds por grupos únicamente si el piloto cumple objetivos. Retirar código antiguo y columnas obsoletas en otra entrega tras verificar ausencia de consumidores.

| Disparador | Respuesta | Verificación |
|---|---|---|
| Nueva caída, 5xx por encima del umbral o regresión p95 >20 % durante 10 min | Detener promoción y devolver tráfico a revisión estable. Desactivar la bandera afectada | Confirmar recuperación de sesión, guardado, tienda y latencia |
| Worker inestable o consumo excesivo | Pausar nuevas reclamaciones, mantener pendientes, aislar proveedor y volver al digest anterior compatible | Reconciliar ejecuciones vivas y último cursor. No devolver sincronizaciones pesadas al proceso web |
| Catálogo incorrecto o duplicado | Detener publicación y barrido de ausentes. Comparar snapshot e historial y restaurar solo registros afectados tras revisión | Revalidar precios, stock, visibilidad y modificaciones posteriores de usuarios |
| Fuga entre organizaciones o fallo de autorización | Desactivar caché o función afectada, invalidar entradas y restringir acceso hasta corregir | Repetir G8 y activar procedimiento de incidentes |
| Migración incompatible | Detener despliegue, conservar esquema aditivo y aplicar corrección hacia delante | Probar compatibilidad de ambas versiones. Evitar restaurar toda producción sobre escrituras recientes |

## 12. Orden propuesto de cambios revisables

| PR | Alcance | Prueba que debe acompañarlo |
|---|---|---|
| 01 | Métricas de pool, cron, importaciones y rutas, filtros y tablero | Comparación con logs y revisión de redacción de datos |
| 02 | Error de pg, adquisición limitada y apagado | Desconexión inactiva y activa sin caída no controlada |
| 03 | Transacciones cortas y exclusión de tareas | Reproducción con pool pequeño y cron simultáneos |
| 04 | Presupuesto de sesión, proxy de dominios y tratamiento de CORS | Fallo temporal de backend y dominio no autorizado |
| 05 | Registro de trabajo, outbox, propietario, cursor y conciliación | Entrega duplicada, caída y reanudación |
| 06 | Entradas separadas, IAM, infraestructura y CI/CD | API sin tareas migradas, Job privado y reversión |
| 07 | Midocean por lotes y cambios incrementales | Tres catálogos completos, repetición y snapshot incompleto |
| 08 | Productores manuales y automáticos, progreso y cuarentena | Un único trabajo efectivo por solicitud, sin ejecución local accidental |
| 09 | Sesión unificada y consultas del panel | Paridad de permisos, cifras y reducción de consultas |
| 10 | Mensajería y contadores | Múltiples pestañas, reconexión y tráfico por sesión |
| 11 | Índices medidos, recursos de frontend, imágenes y cachés en cambios separados | Planes SQL, perfil de navegador, aislamiento y comparación de costos |
| 12 | Pruebas continuas, alertas y guía operativa | Ensayo completo de intervención y reversión |

Cada PR incluye pruebas y mecanismo de reversión propio. Los números organizan el trabajo y no obligan a esperar a cambios independientes. Arrancar las pruebas G y las alertas desde el PR 01. Abrir un cambio independiente por integración secundaria después del piloto.

## 13. Decisiones para la ejecución y cierre

Antes de intervenir, registrar responsable y fecha para la pausa de Midocean, frescura máxima aceptable, presupuesto mensual, carga objetivo, staging disponible y ventana de publicación. Estos acuerdos no impiden avanzar con instrumentación local y pruebas aisladas.

- [ ] Se han reproducido o delimitado por separado los bloqueos periódicos, las terminaciones con señal 9 y la desconexión de pg. Cada incidente tiene evidencia, mitigación y alerta.
- [ ] La API puede servir proyectos y tienda mientras falla un Job. Las importaciones se recuperan sin intervención manual ordinaria y sin duplicar efectos.
- [ ] Se cumplen los objetivos de experiencia y capacidad acordados, con resultados antes/después y cohortes comparables.
- [ ] Se ha probado la reversión y el equipo conoce cómo pausar, reanudar, conciliar y escalar un incidente.
- [ ] Tras siete días, documentar incidencias restantes, costo por operación y decisión sobre capacidad adicional. Evaluar Redis, réplicas, búsqueda especializada o múltiples regiones solo con evidencia de necesidad.
