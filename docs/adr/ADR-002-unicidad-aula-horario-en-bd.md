# ADR-002: Garantizar la unicidad aula-horario con una restricción en PostgreSQL

- **Estado:** aceptada
- **Fecha:** 2026-12-17
- **Responsables:** Cristhian Alejandro Jara Baldeón
- **Iteración ADD relacionada:** [docs/add/iteracion-1.md](../add/iteracion-1.md)
- **Módulo(s) relacionado(s):** Módulo de Asignación de Horarios y Aulas (`PostgresAssignmentRepository`, `001_schema.sql`)
- **Drivers relacionados:** QA-01 Consistencia de datos, R-01, CS-01

## 1. Contexto

### Problema que requiere una decisión

Dos administradores pueden intentar asignar la misma aula, día y hora casi al mismo tiempo. Un esquema de "consultar si está libre y luego insertar" tiene una ventana de tiempo en la que ambas solicitudes ven el aula libre y ambas insertan.

### Drivers y restricciones

- QA-01: 0 duplicados y un único 201 por cada par de solicitudes simultáneas (medida de la iteración).
- R-01: un aula no puede tener dos clubes en el mismo horario; el documento de drivers ya señalaba la necesidad de validación transaccional.
- Restricción técnica: PostgreSQL como base de datos del proyecto.
- Supuesto: una sola base de datos central y pocos administradores simultáneos.

### Consecuencia de no decidir

Se mantendría la posibilidad de dobles reservas bajo concurrencia, justo el defecto que el sistema debe evitar.

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Solo validación en la aplicación | `findBySlot` y luego `save` | Mensajes de error claros; sin dependencia de la base | Condición de carrera: no garantiza QA-01 con solicitudes simultáneas |
| B. Restricción `UNIQUE (room_id, day_of_week, start_hour)` y traducción de `23505` a conflicto | La base rechaza el segundo `INSERT`; el adaptador lanza `ConflictError`; el controlador responde 409 | La base serializa las inserciones concurrentes; es simple y barata; cubre también otros clientes de la base | La regla queda en dos sitios (aplicación y base); el código de error depende de PostgreSQL y debe quedar oculto en el adaptador |
| C. Transacción con bloqueo (`SERIALIZABLE`, `SELECT ... FOR UPDATE` o bloqueo consultivo) | Se bloquea el recurso antes de comprobar e insertar | Control explícito de la concurrencia | Mayor complejidad y riesgo de bloqueos y reintentos; innecesario para esta regla simple |

## 3. Decisión

**Se decide:** mantener la restricción `UNIQUE (room_id, day_of_week, start_hour)` (y `UNIQUE (club_id)`) en `assignments`, conservar la comprobación previa en el caso de uso para dar mensajes claros y traducir el error `23505` a `ConflictError` en el adaptador PostgreSQL.

**Justificación:** B es la única opción simple que garantiza QA-01 con independencia del número de solicitudes concurrentes, porque delega la atomicidad en la base. La comprobación previa se conserva por usabilidad, no por seguridad. Se acepta duplicar la regla porque el costo es bajo y cada copia cumple un propósito distinto.

## 4. Consecuencias

### Positivas

- Imposible persistir dos asignaciones para el mismo aula y horario (QA-01).
- Sin bloqueos explícitos ni reintentos en el código.

### Costos o consecuencias negativas

- La regla debe mantenerse coherente en aplicación y base.
- El adaptador conoce el código `23505` de PostgreSQL (aceptable, porque está aislado).

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| Que otro error `23505` (por ejemplo, club repetido) se confunda con aula ocupada | Distinguir por el nombre de la restricción (`detail` o `constraint`) y dar un mensaje genérico de conflicto si no se identifica (autor) |
| Cambio futuro de motor de base de datos | El traductor de errores está aislado en el adaptador; se reescribe solo ese archivo |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia para comprobarla:** prueba de concurrencia contra PostgreSQL real, con 100 rondas de dos `POST /api/assignments` simultáneos a la misma aula, día y hora **[pendiente de implementar]**, más la consulta de duplicados sobre `assignments`.
- **Resultado esperado:** en cada ronda, un 201 y un 409; 0 filas duplicadas; p95 menor o igual a 500 ms (hipótesis).
- **Se revisará esta ADR si:** las asignaciones pasan a abarcar rangos de horas que se solapan (la igualdad exacta ya no basta, y habría que usar restricciones de exclusión o bloqueo), o si se usa más de una base de datos.

## 6. Trazabilidad y referencias

- **Driver(s):** QA-01, R-01.
- **Sección de la iteración ADD:** secciones 2.1, 4 y 6.
- **Archivos/código afectados:** `db/init/001_schema.sql`, `src/adapters/out/postgres/PostgresAssignmentRepository.ts` (previsto), `src/application/use-cases/CreateAssignment.ts`.
- **Fuentes consultadas:** documento de drivers de la Parte 1 (R-01); documentación de PostgreSQL sobre restricciones de unicidad y códigos de error.
