# Merchsmith · Plan de rendimiento, estabilidad y escalabilidad

**15 de diciembre de 2026 · Ejecución progresiva · Producción en europe-west2**

El primer objetivo es que los usuarios puedan iniciar sesión, navegar, preparar cotizaciones y guardar proyectos durante una importación, incluso si el proceso que la ejecuta termina abruptamente. El segundo es que el catálogo se actualice sin omisiones, duplicados ni interferencia entre distribuidores.

**Decisión recomendada.** Contener por proveedor, medir la espera de conexiones y aislar las importaciones en ese orden. Mantener un repositorio backend, una imagen versionada y una base PostgreSQL. Separar procesos, permisos y límites de recursos. Reservar la ampliación de Cloud SQL, Redis o réplicas para cuellos de botella medidos.

Este archivo es un plan de trabajo. Las casillas abiertas indican tareas pendientes. Las cifras objetivo, los tamaños y los plazos son propuestas para validar. Ningún cambio de producción queda ejecutado por crear este plan.

## Estado general

**22 de diciembre de 2026 · Sesión 53.** Este es el plan activo en `Merchsmith-rendimiento`, rama `codex/rendimiento-estabilidad` en raíz, backend y frontend. La copia en main solo conserva la referencia histórica. Ninguna fase global cerrada.

[Continuación](#continuación-para-la-siguiente-sesión) · [Entornos](#estado-por-entorno) · [Historial](#historial-de-sesiones) · [Plan técnico](#1-evidencia-y-preguntas-pendientes)

**Situación tras la sesión 53.** Trabajo subido a codex/rendimiento-estabilidad, sin PR ni despliegue. La causa del P1 de reservas era ordenar y concatenar 6,3 millones de revisiones para firmar el catálogo. La firma nueva no ordena y el caso denso de 100.000 productos, que expiraba a los 10 s, tarda entre 5,0 y 7,8 s en esta máquina. Sigue abierto hasta medirlo en Cloud SQL. Las migraciones integradas se aplican en los dos órdenes posibles sin renombrarlas.

**Decisión de producto resuelta.** El usuario confirma el 22/12 que qty=250 explícito conserva 250. Solo la cantidad ausente se ajusta al tramo más cercano. Implementado en local.

### Seguimiento de tareas

- [x] P0 permisos · Sesión 53. GET /api/project-collaborators filtraba solo por entorno. Un cliente con el UUID de un proyecto ajeno del mismo distribuidor podía leer nombres y correos de su equipo. Corregido con visibilityWhere, igual que las líneas. Publicado el 22/12 con Merchsmith/merchsmith-backend#149 (dev) y #150 (main). Staging backend-dev-00128-xzs c6ddca4, producción backend-prd-00057-dp9 86c5209. Con datos de desarrollo en solo lectura, las filas de otros clientes pasan de 10 a 0 y el distribuidor conserva sus 26. Sin probar con sesión de cliente en navegador. Reversión, tráfico a backend-prd-00056-ghv.
- [>] E3 parcial · Sesión 54. Chat y avisos en vivo agrupados, sin lecturas en pestañas ocultas ni recarga doble al abrir la página. Solo frontend, subido a la rama sin desplegar.
- [>] E3 parcial · Sesión 53. Contadores de comentarios agrupados en GET /api/project-comments/unread. Publicar el backend antes que el frontend.
- [x] P0 · Sesión 53. Orden de migraciones ensayado en PostgreSQL privado con y sin las migraciones de dev ya aplicadas. Sin deriva y sin renombrar.
- [>] P1 D5 · Sesión 53. Firma de catálogo sin ordenación global. Validada en local con ambos motores. Falta Cloud SQL.
- [-] Sesión 53. Retirado el piloto FEED_RESERVATION_BATCH_SIZE, que solo repartía el coste de la ordenación. Se conserva apagado FEED_RESERVATION_WORK_MEM_MB, que aporta entre un 6 y un 14 %.
- [>] P1 · Sesión 53. Ante un 409 al guardar, el proyecto y sus colaboradores se vuelven a pedir. Falta comprobarlo en navegador con dos sesiones.
- [>] E1 parcial · Sesión 53. Una petición autorizada al abrir sesión en lugar de dos, y un solo SELECT de organizaciones en /api/me. Falta medir en desarrollo.
- [>] A4 · Sesión 53. Los 5xx registran tipo, código y pila sin mensaje, y devuelven requestId. Falta validar en Cloud Logging.
- [x] Validación remota en lectura. Sesión 53, Cloud Run y bases de desarrollo y producción. Mismas migraciones, sin feed_product_baselines. Mayor proveedor en producción, 2.756 productos.

- [>] B2/A4. Timeout de adquisición con 503, identificador y registro HTTP acotado en backend local. Falta validar en Cloud SQL y completar la correlación con proxy, navegador y SQL.
- [~] G. Integración local de dev. Validar migraciones y flujos reales antes de promover.

- [x] Sesión 37 · D5/G. Suite completa local y ensayos de contención sintética verificados.
- [>] D5. Sesión 51 amplía la firma puntual de 32 a 1.000 productos por proveedor en local. La captura conserva su límite independiente de 32 claves. Falta medir en desarrollo antes de promover.
- [x] G local. Cinco ciclos SQL, tres ventanas de Job por motor y concurrencia de GET de proyecto, índice de tienda y PATCH del nombre de proyecto en dos entornos.
- [~] P1 · Verificar el margen de la reserva con el Job completo antes de promover. Sesión 42, publicación simplificada local de 75.000 productos hasta 6,11 s de 10 s.
- [~] G local. Sesión 51, Job denso con 100.000 productos correcto en adapter. Primera ejecución native en cuarentena y repetición correcta sin margen. Mantener P1 hasta acreditar margen de reserva estable.
- [-] Sesión 51. Descartada la ruta puntual sin límite para proveedores grandes por su coste de lectura.
- [x] D5. Sesión 50 identifica derrames y errores de estimación en la copia local.
- [x] Sesión 49 · C2. Modal completo en Chrome y prueba automatizada con dos feeds y pérdida de respuesta simulada.
- [x] Sesión 48 · B/G. Cuatro reservas de 50.000 con roles efectivos y fichas complejas, repetidas sin Vitest. Corregidas tres expectativas obsoletas.
- [x] D5. Sesión 49 separa temporales de la preparación del índice, la reserva y la captura en el clúster privado.
- [x] G local. Sesión 50, Job completo con 100.000 productos de una variante, HTTP concurrente y cancelación remota en ambos controladores, con y sin lotes.
- [>] P1 D5. El límite de 10 s se agotaba con 100.000 densos en las sesiones 49 y 50. En la 53 se cumple en local. Producción tiene 2.756 productos en su mayor proveedor, unas 36 veces menos. Falta medir la reserva completa en desarrollo. No aceptar catálogos cercanos a 100.000 sin medirlos en Cloud SQL.
- [>] P1 D5. SKU por índice en la misma instantánea. Menos temporales en local. Falta validar el margen de 10 s con Job completo denso, varios proveedores y planes reales.
- [x] Sesión 48 · C2. Cancelación desde Chrome con la función del cliente, Nest y permisos de PostgreSQL privado. Página de prueba con transporte mínimo.
- [>] Sesión 48 · C2. Modal cubierto en sesión 49. Pendiente sesión real y validación en desarrollo autorizado.
- [x] Sesión 47 · C2. Dos solicitudes HTTP simultáneas, conexión cortada tras commit y reintento tras comenzar otra importación en local.
- [>] Sesión 47 · C2 y B/G. Cliente y servidor con importId. Pendiente validación integrada con permisos reales, despliegue ordenado y retirada futura del modo antiguo.
- [x] Sesión 46 · C2. Contención y dos timeouts, salida tras commit y reintento en local.
- [>] Sesión 46 · B/G. Atributos en presentación y cálculo de decoración simplificado. Validación local, pendientes perfiles reales y RLS.
- [x] Sesión 45 · C2. Fallo SQL y salida del operador antes del desbloqueo con reintento en PostgreSQL privado.
- [>] Sesión 45 · C2 y B/G. Transacción de cancelación y fichas densas validadas localmente. Faltan permisos, concurrencia y distribución reales en desarrollo y despliegue.
- [x] Sesión 44 · C2. Cancelación entre procesos y fallo de cierre con reconciliación concurrente en PostgreSQL privado.
- [>] Sesión 44 · B/G y C2. Presentación de producto y cierre remoto implementados en local. Pendientes permisos reales, servicios distribuidos y despliegue.
- [x] Sesión 43 · D5. Ciclo local del Job con catálogo de 50.000 y entrada parcial de dos productos, pausa y cancelación en el mismo proceso.
- [>] Sesión 43 · C2. Evitar escritura y progreso tardíos tras cancelación conocida. Prueba entre procesos cubierta en sesión 44. Falta desarrollo.
- [>] Sesión 43 · B/G. Consulta de membresías y presentación de ficha consolidadas. Verificar RLS y planes reales antes de promover.
- [x] Sesión 42 · B/G. Perfil local de 12 combinaciones de catálogo, rol y aprobación de proveedor, con comprobaciones de acceso y precios.
- [>] Sesión 42 · D5. Reserva local con marcador compacto y margen transaccional específico. Validar colación, capacidad y límites antes de promover.
- [x] Sesión 41 · D5. Medición local de huella física con 50.000 productos. Mantener el piloto apagado.
- [>] Sesión 41 · B/G. Menos adquisiciones en detalle. Falta validar con RLS y roles reales de desarrollo.
- [x] Sesión 41 · G. Recuperadas las seis suites HTTP locales con 73 casos, incluidos dos nuevos rechazos.
- [>] Sesión 40 · D5. Piloto de memoria acotado a la transacción y desactivado. Pendiente de presupuesto y validación fuera de local.
- [x] Sesión 40 · B/D5/G. Comparar coste de la reserva y contención con varios proveedores. Medir adquisición del pool de fichas.
- [x] Sesión 39 · Regresión local y comparación HTTP de reservas y fichas en dos entornos sintéticos.
- [>] P1 · Sesión 53. qty=250 explícito conserva 250 en ficha, listado y búsqueda. Falta validarlo en desarrollo.
- [>] Sesión 39 · G. Fichas con una lectura de ruta y una de precios por petición autorizada, pendientes de validación en desarrollo.
- [>] Sesión 39 · D5. Preparación transaccional antes del bloqueo exclusivo y revalidación al publicar. Pendiente validación externa.
- [>] Sesión 38 · P0. Clientes solo en su organización y distribuidores solo en su entorno. Alta y reasignación con control de contacto y rechazo de escrituras desactualizadas. Pendiente validar tras la integración con ronda 10.
- [x] G local. 32 clientes HTTP, ficha y precios, doble sesión y conflicto de asignación probado en dos motores.
- [x] D5 local. Mediciones de 32/33 y espera en la fila del Job con mezcla de 1, 8 y 32 variantes.
- [-] Aumentar el umbral de reserva a 128. Empeoró el caso de proveedor único. Mantener 32.

- [>] Sesión 36 · D5/C2/G. Reserva compacta y captura parcial probadas en local. Falta validar latencias repetidas y compatibilidad de revisiones en desarrollo.
- [x] G local, alcance limitado. Concurrencia de activity-logs con dos roles y dos entornos, Jobs de dos productos y ensayo SQL de 50.000 ordinales.

- [>] Sesión 35 · D5/C2. Reserva por producto, protección de la descarga y medición con ocho conexiones SQL validadas en local. Pendientes carga de API y piloto autorizado.

- [>] Sesión 34 · D5/C2. Evidencia de reserva, carreras de variantes, entrada compacta e índice probados localmente. Falta validar en desarrollo.

- [>] D5/C2 · Sesión 33. Firmas por conjuntos, detección de SKU ambiguos y retención manual en local. Falta validar en desarrollo y acordar el plazo.

Leyenda: [ ] pendiente · [~] en progreso · [x] validada en su alcance · [!] bloqueada · [>] implementada pendiente de validación o despliegue · [-] sustituida con justificación.

- [>] P0 C2/D5. Evidencia de importación y snapshot al crear cada fila. Escrituras protegidas para publicación de snapshot, alta y cierre de importación, horario, precios y barrido en el Job. Requiere 20261219140000 y 20261219150000. No aplicar fuera de PostgreSQL efímero sin autorización.
- [~] P0 D5. Reemplazo atómico de tarifas, plazos y portes por producto. Falta medir volúmenes grandes y contención del bloqueo por trabajo. Sesión 25 cubre variantes, stock, galería, decoración, atributos, progreso y marca final en el Job. Las subidas externas y la resolución de categorías quedan fuera de la transacción.
- [>] C2/D5. Escritura por producto y comprobación de importación activa en rutas completas y sin cambios del Job. Validación sintética con 8 variantes. Falta medir catálogos grandes, cambios de operador durante descargas y decoración compleja.
- [>] C2. Inspector local de solo lectura. No decide automáticamente el resultado ni libera cuarentenas. G4 parcial con cierre abrupto de proceso hijo y dos fronteras de commit en tablas sintéticas.
- [~] D2/A4. Métricas de fase del Job optativo en local. Faltan medición de memoria pico real, desglose por fuente y consumo por fase en entorno de prueba.
- [>] D5. Actualizaciones de variantes y stock existentes por lotes para Jobs programados. Pruebas locales con dos motores. Falta validar con la distribución real, triggers y SQL de destino antes de activar.
- [>] P0 C2/D5. Inventario bidireccional con verificación de referencias, tamaño, generación y CRC32C en imágenes nuevas. Pruebas locales. Falta validar permisos, rendimiento e integridad con almacenamiento de prueba.
- [>] C2. Reencolada explícita y única si se agotaron los cuatro vencimientos previos a la reserva. La versión, el ámbito, la ventana, los propietarios y el historial se verifican en SQL.
- [~] C2. Cierre manual de reservas con commit limpio y bloqueo propio. Siguen pendientes efectos parciales o ambiguos. La inspección aporta evidencia para el operador. La repetición de efectos, liberación de locks y limpieza de objetos requieren un diseño y autorización separados.
- [ ] P0 D5. Comprobar si un error de imagen autenticada debe bloquear la actualización completa de ese producto antes de activar. Conservar el comportamiento vigente de la API.
- [~] A1. Revisiones, digest, conexiones, Jobs y Pub/Sub comprobados en sesión 12. Programación manual y última finalización parcial verificadas en sesión 13. Falta reconstruir el horario anterior. La revisión de la sesión 12 no tenía topic y su pool informaba máximo 5.
- [~] A5/A6. Muestra de 9 h 40 min en producción. Persisten picos breves de cola. Falta medir con feed aislado y segmentar descargas y rutas interactivas.
- [x] A2 parcial. Midocean Main Feed global en manual por decisión del usuario. Fecha de próxima ejecución residual ignorada por cron. Sin intervención del agente.
- [~] A3. Comparativa en revisión 48 con dos horas posteriores a la pausa, ver sesión 13. Persisten esperas en :00 y :30. Falta contrastar carga equivalente, otros proveedores y vigencia de precios y stock.
- [!] P0 A2/D6. Acordar frescura máxima, conciliar la ejecución interrumpida y verificar datos antes de proponer reactivación. No liberar locks, borrar snapshots ni reiniciar sin autorización.
- [>] P0 D3. Escritura de snapshots por bloques y lectura por registro probadas en local. Retención de las tres últimas copias listas. Validar contra almacenamiento de pruebas, memoria y carga concurrente antes de promover.
- [~] P0 D3. Selección por rangos en las tres rutas implementada localmente. Falta comprobar con varias fuentes de escala representativa y almacenamiento de prueba. No se conoce si la copia de Midocean cabe en los límites del índice y la selección. Limitar también el consumo al normalizar y mantener varias fuentes en memoria.
- [>] P0 D3. Normalización de fuentes secundarias optimizada en sesión 16. Validada con datos sintéticos. Falta medir la ruta integrada y verificar en desarrollo y staging.
- [>] P0 D3. Índice compacto y selección de rangos probados localmente con más de 124.001 filas. Falta validar latencias y consumo con almacenamiento de pruebas.
- [>] P0 D3. Claves escalares compactadas en fuentes secundarias. Validación local en sesión 18. Pendientes GCS de prueba y validación en desarrollo y staging.
- [>] P0 D3. Reutilización durante cambios de mapeo validada localmente, siete lecturas completas reducidas a una en el escenario de sesión 19. Falta validar en almacenamiento de pruebas.
- [>] P0 D3. Índice con claves extensas y varias columnas validado localmente en los escenarios de sesión 20. Pendiente de pruebas con distribución representativa y GCS.
- [>] P0 D3. Selección dispersa de 300.000 filas y ensayos por encima de 32.768 productos en local. Ver sesión 21. Pendiente de transporte real y carga representativa.
- [~] P0 D3. 220000 interleaved 64 varying 50000 sigue superando el presupuesto de indexación. Verificar cardinalidad representativa antes de ampliar el alcance. No elevar límites sin medir.
- [ ] P1 D5. Reproducir las nueve colisiones de products.slug con nombres sintéticos y escrituras simultáneas. No dar por conciliado un completed con failed_rows positivos.
- [~] A4 y A6. Pool y seis cron instrumentados. Faltan trazas HTTP, fases del feed, otros cron y captura con feed aislado. A5 parcial.
- [>] B1–B3 parciales. En local hay telemetría, timeout de adquisición, recuperación de pg y cierre. Respuesta controlada para adquisición en sesión 52. Faltan presupuestos por rol, conciliación y staging.
- [x] B4 parcial. Espera circular reproducida localmente con cuatro tareas vacías y con dos tareas con trabajo. Regresión cubierta con seis tareas vacías. Corrección de BACS y anuncios verificada con dos clientes y dos entornos sintéticos. Falta repetir con configuración efectiva y el resto de tareas activas.
- [>] B5 parcial. Avisos y evento BACS atómicos, entrega posterior al commit, anuncios por páginas de 50 usuarios. Falta staging. Revertir conjuntamente servicios de avisos, anuncios y BACS y sus schedulers. Conservar la tabla adicional si llegó a desplegarse.
- [~] B5–B6. Digest separado por persona, aún retiene la conexión durante un envío en modo compatible. Recuperación administrativa separada por solicitud en local. Contabilidad y buzón aún retienen conexiones si la bandera está apagada. Recordatorios con bloqueo transaccional por grupo en local. Snapshots y recálculo Evermerch usan locks de transacción en local. B7 parcial, ver sesión 12.
- [>] B5. Reservas de Mailbox y contabilidad validadas en PostgreSQL aislado con dos controladores y proveedores simulados. SYNC_ROUND_LEASES apagada por defecto.
- [>] B5/C2. Cuarta migración probada exclusivamente en PostgreSQL aislado. SYNC_SAFE_RECOVERY y NOTIFICATION_PENDING_RECOVERY apagadas. Probados 52 pendientes y RLS con lector local. Faltan permisos del servicio real, fallos con proveedor y métricas representativas del coste por destinatario.
- [>] B5. Recuperación administrativa por solicitud. Probar reenvío y auditoría en caso de caída tras confirmar. Drenar revisiones antiguas antes de confiar en escrituras condicionales de objeciones y cancelaciones.
- [x] RLS de las cuatro tablas nuevas, derechos del rol de Doppler y cinco checksums verificados en desarrollo/staging y producción. No certifica permisos de futuros workers ni equivalencia exacta con secretos montados.
- [~] B7. Producción 400 conexiones, 397 ordinarias antes de otros consumidores. API 6 × (5 + 1 LISTEN) = 36 teóricas, 72 con dos revisiones completas. Falta sumar otros consumidores y comprobar margen en solapamiento real.
- [>] C2. Presupuesto de operaciones de avisos restablecido tras integrar dev, con pruebas multientorno en ambos controladores. Falta medir con índices y distribución representativos.
- [>] B5/C2. Recordatorios por grupo y gestores BACS por lote probados en local. Falta validar con distribución representativa y medir consultas simultáneas de descubrimiento por instancia.
- [>] B5. Platform Plans y Evermerch sin locks de sesión en local. Falta medir bajo carga representativa, validar compatibilidad durante drenaje de revisiones y recuperación ante terminación abrupta.
- [>] C2. BACS un recorrido inicial y páginas revalidadas. Validado con 500 y 20.000 pedidos históricos más 210 pendientes. Falta perfil de volumen y distribución de eventos reales.
- [!] P1. Mailbox y Evermerch AI comparten 72_410_934. Pueden saltarse rondas entre sí. Decidir si se permite simultaneidad y estimar costo. Una clave nueva sin transición podría duplicar ejecuciones entre revisiones.
- [>] C2 parcial para correo. Migración de avisos verificada en sesión 11, bandera desactivada por defecto. Sin autorización para activar servicios remotos.
- [>] B5/C2 chat. Intentos de chat probados en PostgreSQL local aislado. Migración 20261219100000 confirmada en sesión 11. CHAT_DIGEST_OUTBOX sigue apagada por defecto.
- [~] C1. Entradas separadas en local. Pendientes aceptación asíncrona de solicitudes, entrega, alertas, infraestructura, permisos y validación fuera de local.
- [>] C2. Lanzamiento optativo de programados con presupuesto por trabajo, vencimiento y control de ejecuciones tardías. Falta validar Cloud Run y ADC reales. La operación recibida no demuestra finalización.
- [>] P0 C2. Consulta de operaciones sin reclamar y límite compartido de un feed programado por base. Validar en piloto antes de activar.
- [>] P0 D5. Reanudación manual limitada desde el mismo snapshot tras interrupción del Job programado. Sin barrido. Validación pendiente en desarrollo y staging con GCS y Cloud Run.
- [>] P0 C2/D5. Reintento manual de reanudación vencida, cierre desde snapshot completo y auditoría transaccional de Jobs. Faltan piloto y carga representativa.
- [>] P0 D5. Cambios en escalas de precios, portes, plazos, atributos e imágenes, borrados físicos después de la captura y competencia por el SKU de producto. Validación sintética en Jobs recuperables. Pendiente piloto con datos representativos.
- [~] P0 D5. Evaluar amplificación de escritura y temporales en reservas de catálogos grandes, altas entre productos posteriores al último control y contención en API. Las rutas sin snapshot recuperable no aplican esta comprobación.
- [~] P0 C2. Historial por intento y lectura de los 20 más recientes. Faltan política de retención, conciliación de recibos ausentes y alertas.
- [ ] P0 C2. Conciliar operaciones agotadas y validar permisos, coste, latencia de arranque, paralelismo global y alertas antes de activar.
- [>] C1/C2 programados. Propiedad, latidos, recuperación antes de reservar y cuarentena probadas en local. Requiere migración aditiva 20261219140000 solo tras autorización fuera de la base efímera.
- [~] C2 feeds. fdaa1cd incluye 20261219130000_feed_sync_jobs y recordFeedDelivery. FEED_SYNC_DURABLE_RECEIPTS apagada por defecto. No activar sin despachador e identidad verificada. En modo habitual aún ejecuta en memoria. Para Pub/Sub faltan exclusión por ejecución lógica, recuperación, snapshot y conciliación.
- [>] D3/G5 parcial. Lectura acotada y timeout de imágenes probados en local. 2fb34e0 anticipa next_import_at y limita imágenes a seis por instancia del servicio. Pendiente perfil de memoria del proceso y del conjunto de páginas.
- [>] D5 parcial. Ejecuciones con maxProducts y señales de paginación incompleta inhiben el barrido. Falta cubrir cancelación concurrente, conciliación y descenso frente al último éxito. El umbral existente de 20 % sobre el catálogo asociado difiere del 10 % propuesto frente al último éxito. Conservar hasta disponer de una referencia fiable y acuerdo de negocio.
- [>] P0 C2/D5 parcial. Liberación condicionada por fecha y comprobación del estado al cancelar y recuperar. La cancelación aún puede coincidir con el barrido o una escritura en curso. Falta identidad duradera del propietario, versión y comprobación dentro de las escrituras.
- [>] E2 parcial. Proxy y CORS con deduplicación local y recuperación. Falta validar dominios en staging.
- [ ] E1, resto de E2, E3 y F. Falta medir navegación y consultas antes de cambiar cachés.
- [~] G6 parcial en local. Pendientes matriz completa, alertas, carga objetivo, presupuesto, ventana y ensayo de reversión.

### Estado por entorno

| Entorno | Evidencia |
|---|---|
| Local | Sesión 53, firma sin ordenación, migraciones, sesión y errores en PostgreSQL 16.16 privado. Sesión 52 integra dev y prueba saturación por socket privado. Sin cambios remotos. Sesión 51, proveedores desiguales y prueba de catálogo denso. Sesión 50, diagnóstico PostgreSQL 16.16 privado. Sesión 49, modal React y reservas en PostgreSQL privado. Sesión 48, Chrome y PostgreSQL 16.16 privado. Sesión 47, dos API Nest en loopback, PostgreSQL privado y frontend local en fd8ae28. Sesión 46 en copia temporal con PostgreSQL 16.16 privado. Sesión 45, cancelación y fichas densas en copia temporal. Sesión 44, cierre y fichas en PostgreSQL privado. Sesión 43, permisos, presentación y cancelación con PostgreSQL 16.16 privado. Sesión 42 en copia de rendimiento con PostgreSQL 16.16 aislado. Sesión 41, fichas, seis suites e2e y ensayo de 50.000 productos privados. Sesión 40 con PostgreSQL 16.16 privado, piloto optativo. Sesión 39 en copia aislada, cambios de reservas y fichas sobre sesión 38. Sesión 38 en árboles de rendimiento separados. Sesión 37, PostgreSQL 16.16 privado, dos motores, 24 clientes HTTP y Jobs sintéticos. Sesión 36, 3.528 pruebas y concurrencia HTTP en PostgreSQL privado. Sesión 35, 4.105 transacciones, cambios durante descarga y contención SQL en PostgreSQL privado. Sesión 34, reserva con concurrencia, altas de variantes y cinco proveedores sintéticos. Sesión 33, captura, reanudación, SKU y retención en PostgreSQL privado. Sesión 32, firmas de catálogo y carreras de SKU en PostgreSQL privado con ambos motores. Sesión 31, reintento manual acotado, cierre con auditoría atómica y pruebas de edición concurrente en PostgreSQL temporal. Sesión 30, registro por producto y reanudación con PostgreSQL privado, datos y almacenamiento sintéticos. Sesión 29, consulta de operaciones con transporte simulado, exclusión global y parada parcial condicionada. Sesión 28, conciliación reservada y lanzamiento con transporte simulado y PostgreSQL privado. Sesión 27, verificación bidireccional de imágenes, interrupción HTTP y reencolada en base aislada. Sesión 26, actualizaciones agrupadas e inventario de objetos con PostgreSQL temporal y SDK apuntado a loopback. Sesión 25, PostgreSQL privado y pruebas de interrupción en backend, sin cambios de frontend. Desde sesión 24 en codex/rendimiento-estabilidad de raíz y backend, frontend dev 8211b65. Sesión 23, recuperación de trabajos programados con PostgreSQL temporal. Sesión 22, C1 parcial. Validación con PostgreSQL temporal, ejecutables compilados y 3.339 pruebas del backend. Sesión 21, tarifas dispersas y entre 2.000 y 50.000 productos sintéticos. Sesión 20, 12 escenarios sintéticos de índice y selección. Sesión 19, reutilización con datos sintéticos. Sesión 18, claves escalares con datos sintéticos y PostgreSQL efímero. Sesión 17, índice y rangos probados solo con datos sintéticos. Sesión 16, normalizador y mediciones sintéticas en backend. Sesión 15, lectura selectiva con datos sintéticos. Sesión 14, snapshots solo en backend local. Sesión 10, backend dev e8efeeb y frontend dev fd8ae28 limpios al inicio. Plan ya versionado en raíz main. Sesión 10 con 3279 pruebas correctas en backend, cambios solo locales. Referencia anterior, backend dev 068bc15, frontend dev 2a65dc6. Ambos limpios al iniciar la segunda sesión, con los cambios anteriores incorporados. Sesiones 2–9 con implementación solo en backend local. En las sesiones 2–9 las cuatro migraciones se probaron exclusivamente en esquemas efímeros con datos sintéticos. Durante la sesión 9 aparecieron cambios ajenos en ProjectWorkspace.tsx, ProjectPrintSheet.tsx y ProjectQuoteSheet.tsx. Se conservaron sin editar. El plan inicialmente no tenía seguimiento git. |
| Desarrollo | Sesión 53, lectura en transacción READ ONLY. PostgreSQL 17.12 db-g1-small, work_mem 4 MB, 50 conexiones. Migraciones aplicadas hasta 20261221100000 sin fallidas, faltan las diez de rendimiento. De las tablas feed_* solo existe feed_sync_jobs. Sesión 26, solo catálogo de triggers en transacción READ ONLY sobre la base compartida. Sin ejecución de feeds ni promoción. Sesión 11, Cloud SQL PostgreSQL 17 db-g1-small en ejecución. Cinco migraciones confirmadas en la base compartida. La base de desarrollo se comparte con staging, evitar pruebas de fallos ahí. |
| Staging | Sesión 53, backend-dev-00128-xzs al 100 % con c6ddca4, igual a origin/dev. Sesión 24, us-central1, backend-dev-00121-75j y frontend-dev-build-2026-12-18-001 al 100 %. Sin Jobs en la región. Solo metadatos. Referencia anterior de sesión 12, backend-dev-00120-pkw al 100 %, e8efeeb, 1 CPU/4 GiB, 1–4, concurrencia 80, sin CLOUD_SQL_CONNECTION_NAME. frontend-dev-build-2026-12-16-003 al 100 %. Sin Job en la región. Dos topics de feeds y cero suscripciones. Cinco migraciones verificadas en sesión 11. |
| Producción | Sesión 53, solo metadatos. backend-prd-00057-dp9 con 86c5209 y frontend-prd-00047-wqn con fd783e9 al 100 %, publicados el 22/12 e iguales a origin/main. De este trabajo solo incluyen la corrección de project-collaborators. Según el registro de backend-migrate, 266 migraciones, última aplicada 20261221100000 y ninguna pendiente a las 08:12 UTC. Lectura directa autorizada en transacción READ ONLY, PostgreSQL 17.12, shared_buffers 2.648 MB, work_mem 4 MB, 400 conexiones. Unos 13.600 productos, 70.600 variantes y 230.000 tarifas. Mayores proveedores, 2.756, 2.740, 2.144, 1.509 y 1.171 productos. De feed_* solo existe feed_sync_jobs. Sesión 24, europe-west2, backend-prd-00050-cbk y frontend-prd-00042-28b al 100 %. Único Job listado backend-migrate. Solo metadatos. Sesión 13, Midocean en manual, último intento interrumpido, sin reactivación. europe-west2. backend-prd-00049-pkd y frontend-prd-00041-vj4 al 100 %, concurrencia 80. API 2 CPU/4 GiB, 1–6. Web 1 CPU/1 GiB, 1–10. SQL PostgreSQL 17 db-custom-2-8192. Cinco migraciones confirmadas, sin cambios locales de sesión 10. |

Referencia histórica. Revisiones creadas el 16/12 a las 07:11 y 07:10 UTC. Árboles Git idénticos a los commits locales e8efeeb y fd8ae28 respectivamente.

- API 274082d8ec515963ce32f14b2de7e09c37e32de1 · sha256:00ad0ad331fd5a158b10cbf92fbd66f67b48f2ffd635c906dc883e35f38f9cd6
- Web 2ace156f9738d4faed150e3af103cd1433965dec · sha256:59d5de55668ceb22b8bb08ef4ac5695f5d1ad1f1efe4afcacdd48b74f5ad4c20

Referencia histórica. Revisiones creadas el 14/12 a las 20:47 y 20:46 UTC respectivamente, anteriores al incidente. Etiquetas resueltas en git y digest observado:

- API 51096f00e7f3c0af474d78c5ec6046bf6af5c2ab · sha256:390d17fc940a38bc63e93afb72412da6d25e4a6910181bfdb14fa6f1d2adfbd4
- Web 09cc78b34aa346ecf2d9f98728ae4dedc99f7df4 · sha256:26ea42f52ab3a0787b41495a3664d424be1b68307242ff25911783af78cebe64

### Continuación para la siguiente sesión

**Prioridades tras sesión 54, en orden.**

1. Comprobar git status en raíz y ambas aplicaciones. Backend a5f5ac6 y frontend c251902 en codex/rendimiento-estabilidad, subidos el 22/12 e incluyen origin/dev hasta ronda 11. Incluyen los bloques E3 de comentarios y de chat y avisos. Falta integrar origin/dev, que ya lleva la corrección de project-collaborators con contenido idéntico. Con autorización expresa, abrir los PR a dev. El merge a dev despliega backend-dev y frontend-dev. Las diez migraciones de rendimiento deben aplicarse antes a la base compartida, también con autorización.
2. Al validar en desarrollo, comprobar un producto con tramos 108 y 252. Con ?qty=250 debe cotizar 250 al coste del tramo 108, sin cantidad debe mostrar 252.
3. Volumen de producción ya leído, ver Estado por entorno. Usar 3.000 productos por proveedor como caso real y 100.000 como prueba de capacidad.
4. P1 D5. La consulta de firma ya se midió en desarrollo con el mayor proveedor, 2.740 productos. Falta la reserva completa con escritura y concurrencia, tras desplegar allí con autorización. Si supera 7 s, no promover ni subir el límite. Repetición local: compilar y ejecutar MERCH_TEST_PG_SOCKET=/tmp/merch-pg.XXXXXXXX node scripts/check-feed-resume-locks.cjs 100000 mixed 1 index detail partial 3 100000 0 4 16 con MERCH_TEST_MULTI, MERCH_TEST_DENSE_DETAIL y MERCH_TEST_EXTRA_ROLES activas.
5. Probar en navegador el 409 con dos sesiones y la apertura de sesión para cada perfil, incluidos MFA pendiente, suspendido y actuación como cliente, según la lista de E1.
6. C2. Decidir la retirada de cancelaciones sin importId. Actualizar primero todas las instancias de API. Mantener pilotos, Jobs y Midocean apagados.
7. E3. Con la aplicación desplegada en desarrollo, probar chat y avisos con 1, 3 y 5 pestañas, cierre de la pestaña que mantiene la conexión y vuelta desde segundo plano. En reposo quedan por usuario y minuto 2 lecturas de anuncios, 1 de avisos y 1 de llamadas, calculadas por los intervalos. Decidir si los anuncios pueden tardar 60 s en aparecer.
8. Seguir con el resto de E1 (tiempos por fase y salida recuperable), E2, E3 y F.

**Comprobaciones adicionales de sesiones previas**

1. Confirmar que MERCH_TEST_PG_SOCKET apunta exclusivamente al socket del clúster privado.
2. Repetir cron-pending.spec.ts y las pruebas de feed-sync con el socket privado indicado más abajo. Leer src/feed-sync/feed-sync.service.ts (prepareImages, productWrite, persistProduct, replaceFeedPricing), scheduled-feed-jobs.ts y las migraciones 140000 y 150000. Tras compilar en copia aislada, ejecutar MERCH_TEST_PG_SOCKET=/tmp/merch-pg.XXXXXXXX node scripts/check-feed-job-crash.cjs sustituyendo la ruta. Solo PostgreSQL local efímero. El ensayo usa dos procesos y tablas mínimas.
3. D5. Leer catalogue-updates.ts y persistProduct en feed-sync.service.ts. Repetir desde backend MERCH_TEST_PG_SOCKET=/tmp/merch-pg.XXXXXXXX pnpm exec jest --runInBand src/prisma/cron-pending.spec.ts -t 'bounds scheduled updates|rejects duplicate, archived|commits scheduled catalogue' usando el socket real. Mantener las 104 operaciones para 8 × 32. Perfilar proporción real de altas y cambios, bloqueos y catálogos con decoración y medios antes de extender el SQL fuera del Job. Verificar triggers de destino. No activar el Job aún.
4. C2/D5. Leer feed-object-inventory.ts, main-feed-inspect.ts y gcs-storage.provider.ts. Con conexión aislada, ejecutar node dist/src/main-feed-inspect.js UUID para evidencia SQL. Añadir --objects para objeto → fila o --references para imagen activa → objeto. Cada modo devuelve su propio resumeAfter para pasar como argumento siguiente. El inverso usa índice (last_import_id, id), limita a 100 referencias y 4 comprobaciones simultáneas. Confirmar índice válido tras aplicar 20261219160000 y medir con almacenamiento de prueba autorizado. Activos de versiones anteriores pueden quedar sin checksum verificable. Un 404 confirmado cuenta como ausente. Permisos o red cuentan como desconocido. Snapshots usan la evidencia de tamaño disponible.
5. C2. En scheduled-feed-jobs.ts revisar requeueUnreservedFeed. La CLI mutante requiere --requeue-unreserved VERSION con autorización de uso en el entorno. Solo aplica al cuarto vencimiento anterior a reservar, con versión vigente, ventana intacta, feed habilitado, lock libre y sin importación activa. Conserva el ID y consume un permiso adicional. Para reservas con commit limpio, revisar feed-job-evidence.ts y los requisitos de --close-verified VERSION en sesión 28. No cerrar con inventario incompleto. Mantener aisladas importaciones parciales.
6. C2. Leer feed-launch.ts, main-feed-dispatcher.ts, main-feed-job.ts y 20261219170000_feed_launch. Repetir la suite local con socket privado. Revisar también feed-capacity.ts. Probar fallos prolongados del plano de control. Revisar historial de intentos local y conciliar agotados. Una operación desconocida retiene la única plaza. Antes del piloto validar permisos mínimos, arranque tardío y dos revisiones compatibles en un proyecto de prueba autorizado. No activar dos planificadores. Midocean continúa manual.

7. D5. En feed-job-evidence.ts revisar stopPartialFeed y en feed-sync.service.ts revisar productWrite y processedCount. La parada y la reanudación son alternativas. Parar marca la importación fallida y descarta la opción de reanudar. Revisar sesiones 30–35, feed-catalogue-version.ts, feed-progress.ts, scheduled-feed-jobs.ts y migraciones 180000 a 200000. No usar processed_rows como cursor porque hay productos en paralelo. Repetir scripts/check-feed-resume-locks.cjs 50000 dense tras compilar, aislado de Jest. Revisar los límites pendientes de sesión 35 y cambios en rutas manuales. Evaluar memoria y temporales de PostgreSQL con varios proveedores, índices reales y planes de ejecución. Leer feed-retention.ts antes de cualquier limpieza. Acordar plazo y archivo recuperable antes de habilitarla. Revisar compatibilidad de xmin con copias restauradas. No reanudar automáticamente tras una restauración. No liberar la cuarentena por edad.

**Guía de reproducción y pendientes previos**

0. Mantener Midocean manual. El usuario autorizó únicamente lectura operativa de Midocean. No abrir la vista previa para verificar la pausa ni usar getById o list de importaciones como lectura inocua, pueden modificar datos. Revisar src/feed-sync/{snapshot-stream,feed-snapshot.service}.ts, src/storage-provider/providers/gcs-storage.provider.ts y src/product-imports/product-imports.service.ts. Ejecutar pnpm exec jest --runInBand src/feed-sync/ src/product-imports/ src/storage-provider/. Para la prueba de retención usar cron-pending.spec.ts con PostgreSQL aislado. Revisar snapshot-preview.ts y snapshot-preview.spec.ts. Revisar scripts/benchmark-feed-normalization.ts y src/feed-sync/adapters/configurable.adapter.ts. Ya se midió la normalización aislada con 122.001 filas secundarias. Repetir scripts/benchmark-preview-index.ts con 220000 interleaved 64 varying 40000 y cambiar a 50000 para reproducir el límite. El último argumento indica productos primarios. Revisar readPreview en feed-snapshot.service.ts y previewPaths en snapshot-preview.ts. La reutilización por cobertura está implementada. Repetir snapshot-preview.spec.ts. Revisar SparseSample, prepareKeys y select. La muestra de cinco claves no cubre toda edición ni todos los grupos. Priorizar C1/C2 antes de D5. Evitar unir rutas sin presupuesto. Medir latencia y coste de lecturas con y sin muestra en almacenamiento de prueba si se autoriza. Mantener los límites actuales y la integridad por fila. Verificar lectura y subida GCS de prueba únicamente con autorización. Revisar el trigger merchsmith_set_slug_from_name y productos con el mismo nombre. No procesar la copia real sin autorización.
0.1. Continuar C1/C2 en src/feed-sync/{scheduled-feed-jobs,import-job.module,run-once,feed-runtime}.ts y src/prisma/cron-pending.spec.ts. Revisar también 20261219140000_feed_job_leases. Ya se registran los identificadores al crear las filas. En sesión 25 se probó caída durante un lote y tras el último commit con efectos sintéticos. Extender a almacenamiento y procesos completos. Conciliar sin repetir efectos antes de levantar una cuarentena. No liberar bloqueos por edad sin consultar la importación activa. Drenar o conciliar trabajos running previos sin lease_until antes de cambiar de versión. Completar la conciliación remota del lanzador local y configurar alertas. Después persistir solicitudes manuales y CSV con autorización por organización, devolver 202 e ID y adaptar clientes antes de habilitar la API aislada. Probar dos revisiones y mantener separado el flujo Pub/Sub del programado.

1. Revisar src/feed-sync/{feed-sync.service,source-request,response-body,feed-sync-crash-guard.spec}.ts. Repetir pnpm exec jest --runInBand src/feed-sync/ desde backend. Revisar también supplier-product-imports.service.ts y cron-pending.spec.ts. Ya se probó la liberación tardía con ambos motores. Probar cancelación después del último latido y antes del barrido con dos ejecutores, incluyendo una escritura en vuelo. Evitar reutilizar timestamps como identificador duradero. Mantener los límites de 1–10 productos para sincronizaciones y no tocar proveedores. No usar last_import_at como éxito, también se escribe al fallar. Identificar snapshot completo antes de variar el umbral.
2. D2/D3. Instrumentar fases, RSS y retraso del event loop sin URLs ni cuerpos. Revisar feed-snapshot.service.ts y el acumulado de páginas y fuentes. Acordar snapshot saneado antes de perfilar Midocean. Revisar si los registros recibidos de fuentes secundarias parciales pueden sustituir datos válidos. El barrido protegido no cubre esa ruta.
3. C1/C2. Revisar feed-sync-{job,queue.service,worker.controller}.ts, migración 20261219130000 y cron-pending.spec.ts. No activar recibos sin despachador. La identidad de entrega no deduplica dos publicaciones con distinto messageId de la misma ventana. Revisar IAM y aislamiento del endpoint antes de habilitar. La sesión 12 confirmó que no hay suscripciones. Para E revisar preflight, resumen de mensajería y ráfagas de proyectos.
4. Retomar los siguientes pendientes de B, E, A y G con sus instrucciones de reproducción.

**Detalle de los bloques anteriores.**

1. Desde merchsmith-backend revisar src/prisma/{database-pool,locked-cron,cron-concurrency.spec}.ts y src/messaging/messaging-events.service.ts. Para repetir, iniciar PostgreSQL 16 desechable sin TCP en socket privado /tmp/merch-pg.XXXXXXXX (sufijo alfanumérico), puerto 55469, usuario y base postgres. Ejecutar MERCH_TEST_PG_SOCKET=/tmp/merch-pg.XXXXXXXX pnpm exec jest --runInBand src/prisma/ --verbose con la ruta real. Sin esa variable se omiten las pruebas PostgreSQL. No apuntar a una base compartida.
2. B5/C2 P0. Revisar src/prisma/cron-pending.spec.ts, src/notifications/notification-delivery.ts, src/messaging/{digest-attempt,messaging-digest.scheduler}.ts y las primeras cuatro migraciones del 19/12. Las primeras cuatro migraciones ya constaban en ambas bases en sesión 11. Usar solo PostgreSQL aislado para pruebas. Revisar intentos sin evidencia y compatibilidad entre revisiones antes de promover. El pipeline de producción aplica todos los archivos pendientes aunque las banderas estén desactivadas. No promover estas migraciones sin aprobación.
3. B5 P0 independiente. En src/notifications/notifications.service.ts revisar sendCurrent y recoverPending. Ya se probaron dos lotes de 25 y uno de 2 con fallo persistente. Revalidar el acceso RLS para roles de los nuevos procesos. Verificar en lectura el propietario y BYPASSRLS antes de proponer políticas. En sesión 7 se redujeron las operaciones de pedidos y anuncios. Sesión 8 cubre 20.000 pedidos pagados y gestores. Sesión 9 cubre 20 lotes seguidos con dos proporciones de impagos. Falta probar varios eventos por pedido, especialmente con distribuciones reales, antes de decidir sobre índices. Revisar src/orders/bacs-{deadline.service,recipients}.ts y src/notifications/delivery-scope.ts. Mantener pruebas de paridad con kindsOf y orgAdminIds si cambia el catálogo. Los pendientes históricos carecen de origen. Conservarlos para revisión manual. Para chat, definir procedimiento para intentos sin evidencia, revalidar membresías durante rondas largas y medir presión por destinatario. Revisar src/prisma/sync-round.ts, mailbox y accounting. Probar fallos a mitad de buzón, pagos con respuesta incierta, solapamiento manual/cron y parada forzada. Para reservas vencidas sin prueba de preflight, comprobar que el propietario terminó y contrastar los efectos con el proveedor antes de acordar una liberación condicionada por propietario. Nunca liberar por antigüedad. Validar invitaciones reales en modo privado y reenvío manual tras caída. No soltar locks sin exclusión equivalente.
4. B5. En src/platform-plans/platform-plans.service.ts y src/evermerch/evermerch.service.ts revisar la escritura en lote y el reloj de cada cálculo. Medir concurrencia con cambios de reglas, IA y edición manual en un catálogo extenso. Ya existe un ensayo de excepción entre páginas y reanudación desde otro pool. Falta terminación real del proceso. Al desplegar en el futuro, drenar las revisiones con locks de sesión. Verificar que no queden propietarios anteriores en pg_locks. No terminar sesiones sin autorización.
5. A1/A6/B7. Usar los límites verificados en sesión 12 y completar el presupuesto. Presupuestar por revisión hasta 6 × (límite + 1 LISTEN) más otros procesos. Obtener aprobación de despliegue a staging y entorno aislado antes de pruebas con fallos. Medir dos ciclos, arranque frío, errores, cola, RSS y retraso del event loop. No inferir OOM de señal 9. Para A2 acordar frescura y ventana de recuperación.
6. E2. Verificar dominio actual, anterior, suspendido y reasignado con dos organizaciones y cambios de rol. Revisar src/me/store-host.ts y frontend src/proxy.ts. La resolución actual no comprueba en todas las ramas el estado del entorno. Acordar política de suspensión y caducidad antes de modificar acceso. Seguir con E1 sin reutilizar permisos entre contextos.

### Historial de sesiones

[Historial íntegro de las sesiones 1–50](docs/rendimiento/sesiones-01-50.md)

**2026-12-21 · Sesión 51 · D5, B y G**

- En copia privada PostgreSQL 16.16, scripts/check-feed-resume-locks.cjs con 100000 mixed 5 index explain partial 1 1000. Mismo catálogo, SKU coincidentes, cuatro ejecuciones alternadas control, puntual, puntual, control con rollback. Se reutilizó pointVersion sobre todo el proveedor en una sentencia sin orden global de inserción, solo en copia experimental.
- Control 6.208/6.107 ms, 75.439 bloques temporales escritos y 70.661–74.438 bloques compartidos leídos. Puntual 7.914/8.011 ms, 170 temporales y 565.229–578.216 leídos. La ordenación por producto evitó el sort global de 6,32 millones de revisiones pero fue más lenta. Se mantiene el control para proveedores grandes.

- Invirtiendo la distribución con 1000 mixed 5 index explain partial 1 50000, la consulta habitual necesitó 511/441 ms y 18.147 bloques temporales escritos. La puntual necesitó 122/84 ms y cero temporales. Estas mediciones exploratorias excluyen el Job y el tráfico.
- Primeros ensayos densos inválidos. El límite de Jest de 20 s en cycles-remote vencía en la carga de los datos. El límite de 90 s citado para la prueba grande pertenecía a otro caso. Se cancelaron las cargas sintéticas que seguían activas tras fallar el test y se aisló el ajuste del tiempo de Jest para la prueba densa. El límite transaccional sigue en 10 s.

- src/feed-sync/feed-catalogue-version.ts mantiene una muestra limitada en la misma instantánea. Hasta 1.000 productos reutiliza pointVersion y evita el ordenamiento global de revisiones. La fila 1.001 activa el conjunto completo, sin truncar. El umbral se refiere al catálogo del proveedor, independientemente de los SKU recibidos. Se conserva el orden final de inserción. No se cambia el piloto de lotes, la memoria, el formato de firma ni el lector. Para revertir, devolver pointLimit a 32.
- Versión final compilada, alternancia control/cambio/cambio/control con 1.000 productos densos y cuatro proveedores de 50.000. Control 560/421 ms y 18.151 bloques temporales escritos, cambio 129/83 ms y cero. Se evita ordenar en conjunto 63.200 revisiones. Sin otros proveedores 60/58 → 63/63 ms y 273 → 0 bloques. Son dos medidas por ruta, no un percentil. Se acepta el coste local de unos 4 ms para evitar escanear relaciones de otros proveedores. Para repetir, compilar ambas versiones cambiando solo pointLimit y ejecutar la sonda explain sobre los mismos datos sintéticos.
- src/prisma/cron-pending.spec.ts añade fronteras de 1.000 y 1.001, 16 casos dirigidos correctos con ambos motores. Build Nest, tsc --noEmit, Prisma validate y 73 e2e correctas. La variable MERCH_TEST_DENSE_JOB=1 junto a las opciones de sesión 50 añade 1/8/32 variantes, cinco precios por variante, stock, atributos de variante y producto, cuatro imágenes, plazo y entrega. La configuración predeterminada de tests sigue siendo ligera.

- Para repetir la prueba densa usar las variables indicadas en sesión 50 más MERCH_TEST_DENSE_JOB=1, sin pilotos y con socket privado, jest --runInBand src/prisma/cron-pending.spec.ts -t cycles-remote. Catálogo sintético de 100.000 productos y 690.000 variantes, 3.450.000 tarifas y dos SKU entrantes. Tráfico HTTP Nest en otro esquema del clúster, identidad simulada. Adapter completó tres ciclos y canceló el cuarto con interrupción y respuesta perdida, conservando un commit y liberando bloqueo y reservas. 38.085 solicitudes con respuestas esperadas, 3.127 fichas p95 44,61 ms. Primer intento native en cuarentena en el primer ciclo. No se registró un resultado HTTP completo para ese intento.

- Repetición aislada con native sobre nueva carga, misma configuración y tráfico, instrumentando solo en copia la duración externa de la transacción de reserva en scheduled-feed-jobs.ts. Tres éxitos y cancelación remota correcta. Reservas de 8.598, 8.675, 9.294 y 9.999 ms por reloj de aplicación, incluyendo apertura y cierre. No son tiempos internos exactos de Prisma. 37.001 solicitudes, 3.040 fichas p95 52,57 ms. Total de las ventanas completas 75.086 solicitudes. No se capturó el código del primer fallo y el segundo intento no lo reprodujo. No atribuir la cuarentena de forma concluyente a timeout. Sin margen operativo fiable. La instrumentación temporal se retiró.
- Cierre local. 3.572 pruebas en 336 suites, check-feed-job-crash.cjs y git diff --check correctos. Backend sin script lint. No se tocaron frontend, ramas, datos ni servicios externos. Desarrollo, staging y producción sin validación nueva. No promover hasta completar el punto 5 y disponer de autorización. La validación cubre un feed parcial local sobre un catálogo denso, no una descarga de 100.000 SKU ni Cloud Run.

**2026-12-22 · Sesión 52 · Integración de dev, B2 y A4**

- Se inició en la copia histórica de main, se cotejó el trabajo con el worktree de sesión 51 y se trasladaron los siete archivos de backend. Ambas aplicaciones originales quedaron limpias en dev. README y CLAUDE indican dónde trabajar. Historial 1–50 extraído sin cambios de contenido y verificado contra a2fdece. La sesión 51 y el plan técnico permanecen aquí.
- Tras fetch de origin, merges locales a23c09e (5ca30f3 + 822dce6) y 0f86c3f (49191c5 + 7551aa7). En feed-sync.service.ts se conservan métodos renombrados y se archivan los retirados dentro de la transacción. Prueba adaptada a createMany. En frontend se mantienen la galería compartida, las pestañas de precios controladas y la cobertura de permisos de edición y navegación. Sin merge en raíz, que carece de dev.
- En notifications.service.ts se conservan destinatario y marca por entorno, registro de correo pausado y dominio activo. La primera integración hizo 259 operaciones por 52 pendientes. Se incorporó el dominio a la consulta existente con clave única por entorno y tipo. Resultado con PostgreSQL 16.16 privado, 208 operaciones por motor, adapter 42 ms y native 18 ms. cron-pending.spec.ts, 10/10 casos seleccionados, incluidos aislamiento de enlaces y rollback. Sin modificar el presupuesto.
- En src/prisma/{database-pool,acquisition-timeout}.ts, src/common/{http-exception.filter,http-logging}.ts y app.module.ts, error de adquisición pg identificado en el origen y P2024 nativo con 503. Retry-After solo en GET y HEAD. Sin replay automático. UUID de petición, ruta normalizada y serializadores HTTP sin URL cruda ni cabeceras. Verificar la visibilidad de diagnósticos de 5xx en staging, se omiten mensaje y pila en el filtro. Falta correlación con navegador y SQL.
- Build Nest correcto tras la corrección. Validación local dirigida, 77/77 pruebas backend en siete suites además de las diez de integración. Frontend tsc y 47/47 pruebas en cinco archivos. ESLint en tres archivos de conflicto detecta tres errores y un aviso en la ficha de tienda, líneas de USPStrip y addProjRef.current presentes en ambos padres. Sin script lint backend. Sin suite completa, build Next, pruebas de carga ni navegador. Sin validación remota nueva, gcloud solicitó reautenticación. No se aplicaron migraciones remotas ni se desplegó.
- Revisar antes de promover las dos carpetas con prefijo 20261219140000 (feed_job_leases y line_item_archived_by_role) y el orden completo sobre copia aislada. No renombrar migraciones aplicadas. Reversión por bloques, retirar juntos filtro, configuración y clasificación del pool, conservar la consulta de dominio con su prueba. Si hay que deshacer la integración, conservar primero el trabajo pendiente y revertir cada merge sobre su primer padre. No se requiere revertir datos.

**2026-12-22 · Sesión 53 · P0 de integración, D5, proyectos, E1 y A4**

- Inicio conforme a la sesión 52. No se descartó ningún cambio previo. Con autorización del usuario se subieron backend ff6cdc1, frontend f5951f4 y los punteros de la raíz a la rama de rendimiento. Sin PR, merge ni despliegue.
- Migraciones. Dos ensayos en PostgreSQL 16.16 privado, con las de dev ya aplicadas y con todas pendientes. prisma migrate deploy correcto y sin deriva en ambos. Prisma identifica por nombre completo, compartir el prefijo 20261219140000 no crea conflicto. La base se generó desde el esquema, sin los triggers, CHECK y RLS históricos.
- D5. En feed-catalogue-version.ts la firma pasa de ordenar, concatenar y aplicar SHA-256 a combinar con XOR dos hashes de 64 bits por fila, más el recuento. Detecta altas, ediciones, bajas y sustituciones. Es un detector de cambios, no una firma criptográfica. Cambia el formato, admisible porque esas tablas no están en origin/dev ni origin/main. Reversión, restaurar juntos las funciones, la prueba y la expresión de check-feed-resume-locks.cjs. Sin migración.
- Consulta sobre 100.000 productos, 690.000 variantes y 3,45 millones de tarifas, 6.676/6.196 ms antes y 3.840/3.282/3.245 ms después. Bloques temporales escritos 119.712 → 104.461. Sonda con tres importaciones y 16 clientes HTTP, 10.214 ms con expiración → 5.003/5.391/5.148 ms, ficha p95 57–71 ms.
- Job denso completo con interrupción y cancelación remota. Adapter 6.936/5.404/5.453/5.504 ms y native 7.844/6.625/6.055/6.458 ms, tiempos de sentencia en PostgreSQL. 48.254 respuestas HTTP esperadas, ficha p95 61,7 y 73,1 ms. En la sesión 51 native llegó a 9.999 ms, medidos entonces por reloj de aplicación.
- Descartados por medición, preagregar tarifas por variante (6,9 s), uniones directas (3,9 s) y CTE estrecha (3,6 s, sin ganancia).
- Proyectos. useProjectMutations.ts invalida proyecto y colaboradores ante un 409. Antes la copia obsoleta podía seguir cinco minutos. La interfaz no ofrece desvincular el contacto, el servidor lo admite con null.
- E1. auth-provider.tsx y me.controller.ts. De dos peticiones con guarda completa a una, y los nombres de organización en una lectura. Si esa lectura falla, la sesión sigue con los nombres disponibles. Corrige además que un refresco al actuar como cliente guardara permisos del cliente en la sesión del distribuidor. Reversión independiente por archivo.
- A4. http-exception.filter.ts registra nombre, código y hasta 12 marcos sin el mensaje. La versión de la sesión 52 dejaba los 5xx sin diagnóstico.
- Cancelación. Revisada sin cambios. El latido detecta el cierre desde otra instancia y cancelSync es transaccional.
- E3. project-comments-batch.controller.ts, unreadByProjectIds y features/project-comments/api/project-comments.ts. Las insignias pedidas a la vez viajan juntas, hasta 100 proyectos, sin mezclar entornos. En PostgreSQL 16.16 privado, página con 20 líneas 21 → 1 peticiones, 126 → 4 consultas y p50 11 → 1 ms por ronda. Tablero de 50 proyectos 50 → 1, 300 → 4 y 25,3 → 6,6 ms. Tiempos del servicio sin guardas ni HTTP. Resultados idénticos en ambos casos y un cliente solo recibe sus 25 de 50 proyectos. La ruta unread-count se conserva para clientes antiguos. Reversión, restaurar las llamadas del frontend.
- DistributorDashboard.tsx, con una petición por proyecto, no se importa en ningún sitio. Sin cambios. La descarga de 1.000 entornos en platform/overview sigue pendiente, con impacto bajo mientras haya pocos distribuidores.
- Regresión propia detectada y corregida. El e2e de /api/me simulaba solo findUnique. Se actualizó el simulacro y ahora comprueba también el nombre.
- Precio guía. guideSellPrice en src/store/price-matrix.util.ts distingue cantidad ausente de explícita. Antes un 250 pedido subía a 252. El mínimo de pedido se sigue respetando. Cambio posterior a la validación completa, con pruebas dirigidas. Reversión, restaurar la función y su prueba.
- Validación final. Backend 3.636 pruebas (3.388 en 345 suites y 248 con PostgreSQL en ambos motores), 73 e2e, caída de procesos, build Nest, tipos y Prisma validate. Frontend 1.442 pruebas en 223 archivos, tipos y build Next con webpack y valores públicos sintéticos. git diff --check correcto. ESLint conserva un error previo en auth-provider.tsx, línea 202, no modificada.
- Una pasada de PostgreSQL falló 1 de 248 al abrir la conexión en la preparación, con presión de memoria. No se repitió en las dos pasadas siguientes. La tabla simulada distributor_store_domains no tenía id y ocultaba la lectura real tras el valor de reserva. Se añadió a cron-pending.spec.ts.
- Lectura remota tras reautenticar gcloud. El estado de desarrollo coincide con el primer ensayo de migraciones, por lo que feed_job_leases se aplicaría después de archived_by_role sin renombrar. Sin feed_product_baselines, el cambio de formato de firma es seguro allí.
- Firma medida en Cloud SQL de desarrollo con su mayor proveedor, 2.740 productos. 1.682 ms en frío y 310–342 ms en las tres siguientes, sin temporales. Unos 47.000 variantes y 215.000 tarifas en toda la base. Firmas puntual y conjunta idénticas en 300 de 300 productos. No incluye la inserción ni concurrencia. El caso de 100.000 es una prueba de capacidad muy por encima de este volumen.
- Sin validar, navegador, reserva completa en Cloud SQL, RLS y triggers con las migraciones nuevas, y Cloud Logging. En producción se leyeron solo migraciones, configuración y recuentos agregados, con permiso expreso.

**2026-12-22 · Sesión 54 · E3**

- lib/shared-stream.ts. Una pestaña sola se tomaba por sucesora de otra porque el navegador nunca concede el lock antes de setTimeout(0), 100 de 100 en Chromium. Cada carga repetía las lecturas activas de chat y avisos. Ahora pide el lock con ifAvailable y solo reconcilia al relevar a otra pestaña, 100 de 100 correctas.
- Reconexión. Una conexión que se abría y caía reiniciaba la espera y reintentaba cada 2 s. Solo se reinicia si duró 30 s, con dispersión de 0,5 a 1,5 veces la espera para no volver todas a la vez tras un despliegue.
- lib/live-refresh.ts, nuevo, usado por MessagingProvider y NotificationsProvider. El primer evento se lee al momento, el resto comparte una lectura cada 2 s, o 1 s en la conversación abierta, sin reiniciar una lectura en curso. Una pestaña oculta no lee y se pone al día al volver. Un aviso ya no vuelve a pedir las preferencias.
- Lecturas en prueba de componentes con reloj simulado, seis consultas activas. 40 mensajes en 4 s, 202 → 16. Pestaña oculta, 202 → 0. Un mensaje y nueve lecturas de otros, 15 → 10. No es una medición de red.
- Cambio visible. Una conversación abierta en una pestaña oculta ya no se marca como leída hasta mirarla, así que puede llegar el correo de mensajes sin leer.
- Validación. Frontend 1.452 pruebas en 225 archivos, tipos, ESLint de lo modificado y build. Sin probar en la aplicación con sesión real. Reversión, restaurar los cuatro archivos de messaging y notifications y retirar live-refresh.ts.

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
- [~] **A2. Proteger el catálogo.** Identificar Midocean Main Feed por proveedor, entorno e ID. Registrar horario, próxima ejecución, último éxito, stock y precios vigentes. Con autorización, cambiar únicamente su programación a manual mediante el control soportado. Confirmar que no altera la visibilidad de productos, no limpia datos ni previene otros proveedores. Si hay ejecución activa, revisar su estado y evitar iniciar otra. No liberar bloqueos a ciegas.
- [~] **A3. Medir el efecto.** Observar al menos dos ciclos de 30 minutos con usuarios activos y comparar con una hora de tráfico similar. Contar reinicios, 503, 504, latencias de sesión y feed, errores de transacción y antigüedad del catálogo. Verificar que otras sincronizaciones continúan. Si el catálogo supera la frescura acordada, avisar a operaciones y evaluar una importación aislada y acotada.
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

- [~] Crear puntos de entrada explícitos para API, despachador y ejecución de importación. Compartir servicios de dominio. En app.module.ts y módulos de funcionalidad impedir que la API registre cron migrados, el consumidor interno o workers. El Job debe iniciar solo las dependencias necesarias, cerrar recursos y terminar con código verificable.
- [~] Inventariar todas las vías de sincronización, incluidas manual, programada, reintento, importación CSV y herramientas de prueba. Las solicitudes largas devuelven 202 y un ID tras persistir el trabajo. Mantener las vistas previas acotadas con límites de productos, bytes y tiempo.
- [~] Revisar feed-sync-queue.service.ts, feed-sync-worker.controller.ts, feed-sync.service.ts e infra/pubsub-setup.sh. El consumidor actual confirma antes de finalizar y el productor puede volver al modo local si falta el topic. En modo aislado, impedir esa vuelta automática. Una configuración incompleta debe impedir el arranque del consumidor o dejar el trabajo pendiente con alerta, sin bloquear la API general.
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
- [~] **D3. Memoria acotada.** Revisar concurrency.ts, feed-snapshot.service.ts y los adaptadores del proveedor. Leer por flujo o páginas. Si hacen falta cruces de fuentes completas, almacenar índices temporales compactos o procesar por particiones. Limitar bytes descomprimidos, descargas simultáneas, buffers de imágenes, cachés y detalle de errores. Probar lotes de 25, 50 y 100 con 1, 2 y 4 operaciones concurrentes, cambiando una variable por vez.
- [ ] **D4. Cambios incrementales.** Canonizar campos y calcular hashes separados de catálogo, stock, precios e imágenes. Incluir versión de mapeo y normalización. Evitar reescribir registros idénticos. Descargar imágenes solo si cambian. Preservar overrides, visibilidad, categorías y precios específicos de distribuidores.
- [ ] **D5. Consistencia.** Guardar lote y cursor de forma atómica. Reanudar contra el mismo snapshot. Si cambia la fuente, iniciar otra versión y conciliar. Nunca marcar productos ausentes como eliminados tras un feed parcial, vacío, fallido o con caída anómala de volumen. Exigir revisión ante una caída inicial superior al 10 % respecto del último éxito.
- [ ] **D6. Frescura.** Acordar por proveedor ventanas de stock, precios y catálogo según cuota y contrato. Como punto de partida evaluar stock cada 15–60 min, precios cada 6–24 h y catálogo diario con conciliación completa semanal. No aumentar frecuencia antes de validar costo y duración. Mostrar último éxito, retraso, progreso y causa de pausa.
- [ ] **D7. Validación.** Comparar por SKU productos, variantes, escalas de precio, stock, impuestos, imágenes, asociaciones y excepciones. Reimportar el mismo snapshot con cero duplicados y cero cambios de negocio. Cortar el proceso a mitad, reanudar y verificar el mismo resultado. Exigir tres ejecuciones completas consecutivas, sin tendencias crecientes de memoria y pico inferior al 75 % del límite propuesto.

**Reactivación.** Ejecutar primero en staging, luego una corrida manual aislada en producción con el programador pausado y aprobación. Conciliar antes de restaurar el horario. Vigilar tres ciclos y escalar gradualmente a los demás proveedores. Si falla, poner en cuarentena y conservar la última versión válida.

## 7. E · Sesión, navegación y reducción de tráfico

Trabajar desde merchsmith-frontend/src y los controladores correspondientes de merchsmith-backend/src. Capturar un recorrido antes y después en el mismo dispositivo, región, rol, catálogo y condiciones de red. Medir con caché fría y caliente.

### E1. Inicio de sesión y permisos

- [ ] Revisar features/auth/auth-provider.tsx, lib/auth/identity-platform-auth-client.ts, lib/api/client.ts y app/(protected)/layout.tsx. Medir por separado restauración de Firebase, token, red, API, hidratación y primera interacción. El límite HTTP actual comienza después de obtener el token. Añadir un presupuesto total con salida recuperable para sesión lenta y distinguir cancelación, expiración y falta de permisos.
- [~] /api/me ya incluía los permisos del mismo contexto. Desde la sesión 53 el proveedor de autenticación los usa y solo pide /api/me/permissions si faltan o al actuar como cliente. Se conserva esa ruta. Falta comparar ambas respuestas para cada perfil en desarrollo.
- [ ] Priorizar selección de columnas, joins medidos y reutilización por petición. Si sigue siendo costoso, cachear catálogos de permisos versionados. Clave de autorización efectiva por usuario real, perfil efectivo, organización, entorno, sesión delegada y versión. Revocar acceso de inmediato en todas las instancias al suspender, cambiar rol, abandonar ghosting o cerrar sesión. Si no se garantiza invalidación, consultar la fuente autoritativa. Nunca confiar en datos persistidos del navegador para autorizar.
- [ ] Probar usuario normal, administrador, proveedor, distribuidor, cliente, MFA pendiente, cuenta suspendida, cambio de entorno y dos pestañas con perfiles distintos. No renderizar contenido privado hasta validar la sesión. Ante error mostrar recuperación y referencia, sin bucles de redirección.

### E2. Panel y navegación

- [ ] Actualizar enlaces internos a /platform y mantener /admin como alias. Revisar app/(protected)/platform/overview/page.tsx y dashboards/dashboards.service.ts. Sustituir la descarga de hasta 1,000 entornos para sumar clientes por un agregado exacto del servidor. Reutilizar totales de suscripciones y evitar leer dos veces los mismos pedidos. Comparar resultados por periodo, moneda, zona y exclusiones de demo.
- [ ] Separar cifras esenciales, actividad y gráficos. Mostrar navegación autorizada y contenido disponible aunque falle un widget. Conservar datos previos solo dentro del mismo contexto. Diferenciar cero, sin datos, actualizado hace tiempo y error. Ofrecer reintento individual.
- [ ] Cancelar lecturas obsoletas al navegar. Propagar AbortSignal y evitar reintentos simultáneos de cliente, proxy y servidor. No repetir escrituras sin idempotencia. Probar desconexión, retorno de red, atrás/adelante y cambio de perfil mientras llegan respuestas anteriores.
- [~] En proxy.ts y lib/store-host/redirect.ts coalescer consultas concurrentes por host y limitar la espera al backend. En me/store-cors.ts separar origen desconocido de fallo temporal. No guardar una caída como denegación durante un minuto. Ante incertidumbre, mantener denegación segura y recuperación rápida. No reutilizar permisos de otro dominio. Probar dominio activo, anterior, suspendido, desconocido y reasignado.
- [ ] Medir OPTIONS por navegación. Probar una duración de caché de preflight acotada para orígenes válidos, con Vary correcto y autorización en cada petición. Comparar dominio principal y personalizado. No ampliar la lista de orígenes aceptados.

### E3. Mensajería y actividad de fondo

- [~] Instrumentar features/messaging/components/MessagingProvider.tsx, consultas de resumen, notificaciones, llamadas, anuncios y comentarios. Etiquetar el motivo de cada actualización. Confirmado en sesión 54 que compartir la conexión por usuario es correcto, el servidor también emite solo por usuario. Falta la instrumentación.
- [~] Agrupación, pestañas ocultas, espera progresiva y dispersión hechas en sesión 54, ver historial. Actualizar contadores por evento y agrupar ráfagas. Tras perder eventos, reconciliar una sola vez al recuperar conexión. Usar polling de respaldo solo cuando haga falta, con espera progresiva y dispersión. Evitar refrescos invisibles sin comprometer avisos críticos. Verificar 1, 3 y 5 pestañas con la misma sesión.
- [~] Contadores de comentarios agrupados en sesión 53, 21 y 50 peticiones por ronda pasan a una. Pendiente medir en desarrollo y el resto de contadores. Probar un resumen de contadores comunes si comparten permisos y frecuencia. Mantener indicadores independientes ante fallos parciales. Evitar que un endpoint lento bloquee el resto.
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
