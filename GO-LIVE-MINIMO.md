# Merchsmith — Requisitos mínimos para salir a producción (finales de noviembre 2026)

Objetivo: que un distribuidor real (Mojo Promotions) opere su día a día sin fallos.
Leyenda de prioridad: **P0** = bloquea la salida · **P1** = necesario la primera semana · **Diferido** = fuera del go-live, acordado por escrito.

## 1. Infraestructura (P0)
- [ ] Entorno de producción separado: base de datos propia (hoy dev/stg/prd comparten `merchsmith-dev-pg`), backend y frontend desplegados desde el repo de la organización.
- [ ] Migraciones aplicadas en producción y seed mínimo (sin datos de QA ni personas de prueba).
- [ ] Secretos de producción en Doppler (config `prd`) sincronizados a Secret Manager; ninguna clave de test.
- [ ] Respaldos automáticos de la base de datos + una restauración probada.
- [ ] Dominio, HTTPS y correo saliente (SPF/DKIM) configurados.
- [ ] Modo privado desactivado en producción para que salgan los emails reales; activado en dev.
- [ ] Monitoreo básico: logs de errores y alerta si el backend cae.
- [ ] Desactivar en producción las herramientas de desarrollo (`ENABLE_DEV_PERSONA`, `NEXT_PUBLIC_DEVELOPMENT_MODE`).

## 2. Calidad y seguridad (P0)
- [ ] Corregir las 35 pruebas que fallan en el backend (checkout, carrito, cuenta de cliente/crédito, motor de precios, calendario).
- [ ] Confirmar cerrado **T-100**: un pedido con tarjeta no puede quedar "pagado" si el pago está pendiente o falló.
- [ ] Confirmar cerrado **T-109**: el cliente no ve el nombre del proveedor en el carrito.
- [ ] Aislamiento por distribuidor: un usuario no puede ver datos de otro entorno (prueba con dos cuentas).

## 3. Flujo diario (P0) — probar de punta a punta con datos reales
- [ ] Alta del distribuidor, su equipo y al menos un cliente con sus usuarios.
- [ ] Proveedores conectados y catálogo cargado (PF Concept con una sincronización acotada y verificada).
- [ ] Tienda: el cliente ve solo los productos visibles y el precio correcto (producto + marcaje + setup + envío).
- [ ] Proyecto: crear → agregar productos → las 5 aprobaciones (diseño, muestra, stock, precio, fecha de entrega).
- [ ] Prueba de diseño (proof): subir → el cliente aprueba o rechaza.
- [ ] Fecha de entrega: la fecha límite de pedido (order-by) se calcula, y un plazo vencido **bloquea** el checkout hasta que se fije una fecha nueva.
- [ ] Carrito y checkout: agrupado por proyecto, dirección por producto, PO del cliente.
- [ ] Pago: cliente proforma por **BACS** (con fecha límite en la factura) y cliente con **cuenta a crédito** (se respeta el límite).
- [ ] Pedido al proveedor → el proveedor actualiza en su portal (acuse, producción, envío con tracking, entregado) → el cliente lo ve.
- [ ] Facturación: factura con IVA al entregar, registro de la factura del proveedor, PDF correcto.
- [ ] Notificaciones por email de cada paso clave y comentarios en el proyecto.

## 4. Primera semana (P1)
- [ ] Stripe en modo real (o acordar salir solo con BACS y cuenta a crédito).
- [ ] Decidir el IVA de la comisión por pago con tarjeta (D-27); hoy usa un 20% fijo.
- [ ] Logos de proveedores visibles y pendientes menores de `UPDATES-FIXES-PLAN-2026-11-26.md`.
- [ ] Guía corta de uso para el distribuidor + canal para reportar errores.

## 5. Diferido (acordar por escrito que queda fuera del go-live)
- Login con la marca de cada distribuidor (subdominio y login personalizado).
- Integración contable (T-075) y bandeja de correo (T-148); bloqueadas por credenciales.
- Envío con dos proveedores (sin marcar → marcaje), salvo que Mojo lo necesite desde el día 1.
- Política de muestras por empresa, cliente y proyecto (T-130); reseñas validadas contra la entrega; escritura de `past_due`.
- Fase 2 (Evermerch / sostenibilidad), fuera del MVP.

## Criterio de salida
Todos los P0 marcados y un pedido real completo (de proyecto a entrega y factura) hecho en producción sin intervención manual sobre la base de datos.
