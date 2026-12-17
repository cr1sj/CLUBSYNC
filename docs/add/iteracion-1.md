# Criterio 3 · Registro de la primera iteración ADD

## Datos del equipo

- **Proyecto:** ClubSync
- **Integrantes:** Cristhian Alejandro Jara Baldeón (trabajo individual)
- **Repositorio y rama/commit:** COMPLETAR: URL del repositorio y commit de entrega
- **Fecha:** 2026-12-17
- **Iteración:** 1
- **Módulo o elemento seleccionado:** Módulo de Asignación de Horarios y Aulas (caso de uso CS-01)

> Convención: **[Hecho]** existe en el repositorio o en los documentos previos; **[Supuesto]** falta validar; **[Propuesta]** es parte del diseño de esta iteración.

## 1. Propósito y alcance de esta iteración

Se refina el flujo de asignación de horario y aula (CS-01), que hoy está repartido entre un servicio, un controlador y un repositorio de la arquitectura en capas [Hecho]. El objetivo es diseñar un módulo con límites claros que garantice que un aula nunca quede asignada a dos clubes en el mismo día y hora, incluso con solicitudes simultáneas.

- **Dentro de la iteración:** diseño del módulo de asignación, sus interfaces, el flujo de colaboración, la verificación del driver y tres ADR.
- **Fuera de la iteración:** encuestas y votación (CS-02 a CS-04), inscripciones (CS-05), catálogo (CS-06), rendimiento bajo carga y migración completa del resto del sistema a hexagonal. No se exige implementar el módulo nuevo.

## 2. Driver arquitectónico que guiará la iteración

- **ID y nombre del driver:** QA-01 Consistencia de datos (asignación de aulas sin doble reserva). Caso de uso asociado: CS-01. Regla asociada: R-01.
- **Tipo:** atributo de calidad.
- **Fuente:** documento de drivers de la Parte 1 (regla R-01 "un aula no puede tener dos clubes en el mismo horario" y preocupación de calidad "evitar dobles reservas de aula"). El enunciado concreto es un supuesto por validar con el coordinador de actividades.
- **Prioridad e importancia:** COMPLETAR: posición o puntaje de QA-01 en tu árbol de utilidad de la Parte 2 y su justificación. Si un choque de horarios es el problema central que ClubSync resuelve, la importancia para el negocio es alta.
- **Riesgo o incertidumbre:** con solicitudes simultáneas, una validación solo en la aplicación (consultar y luego insertar) puede dejar pasar dos asignaciones. Falta confirmar con el coordinador cuántos administradores asignan a la vez [Supuesto: pocos].

### 2.1 Escenario de calidad

| Parte | Descripción |
|---|---|
| Fuente del estímulo | Dos administradores autenticados |
| Estímulo | Envían casi al mismo tiempo `POST /api/assignments` para la misma aula, día y hora, con clubes distintos |
| Artefacto | Módulo de Asignación y la tabla `assignments` |
| Entorno | Operación normal, una instancia de la API y una base PostgreSQL |
| Respuesta | Se registra exactamente una asignación (201) y la otra se rechaza con 409 y un mensaje claro; no queda ningún registro duplicado |
| Medida de respuesta | 0 duplicados y exactamente un 201 y un 409 en 100 rondas de 2 solicitudes simultáneas; tiempo de respuesta p95 menor o igual a 500 ms (umbral preliminar, hipótesis por validar) |

### 2.3 ¿Por qué se toma este driver ahora?

Es el driver que mejor representa el propósito del sistema (evitar choques), es verificable con una prueba concreta y condiciona decisiones estructurales (dónde se imponen las reglas y cómo se traducen los errores). Otros drivers pendientes, como el rendimiento al abrir una encuesta, dependen de que primero exista un módulo de asignación bien delimitado.

## 3. Elemento que se va a descomponer

- **Elemento elegido:** el monolito ClubSync, concretamente la funcionalidad de asignación de horario y aula.
- **Responsabilidad actual / situación inicial:** [Hecho] la lógica está repartida entre servicio, controlador y repositorio en capas; las reglas de unicidad existen como restricciones en `001_schema.sql` y como validaciones en el servicio.
- **Motivo para seleccionarlo:** concentra el mayor riesgo de consistencia y es el primer flujo migrado a hexagonal en el taller anterior.
- **Drivers asociados:** QA-01 (principal), QA-02 (solo el administrador asigna, regla R-05), modificabilidad (cambiar persistencia o agregar reglas sin romper el núcleo).

## 4. Concepto de diseño seleccionado

- **Patrón, táctica o principio:** arquitectura de puertos y adaptadores (hexagonal) para aislar la regla de negocio, combinada con la táctica de imponer la unicidad en la base de datos (restricción `UNIQUE`) y traducir su violación a un conflicto de negocio.
- **Cómo responde al driver:** la regla vive en el caso de uso, donde se prueba sin infraestructura, y la garantía final la da la base de datos, que es el único punto donde dos peticiones concurrentes se serializan. El adaptador de salida convierte el error `23505` en `ConflictError`, y el adaptador HTTP lo traduce a 409.
- **Alternativa de diseño considerada:** mantener la arquitectura en capas con validación previa en el servicio y sin restricción de base (ver ADR-001 y ADR-002).
- **Compromiso o costo aceptado:** más archivos e indirección, y una regla expresada en dos lugares (aplicación y base), que debe mantenerse coherente.

## 5. Diseño propuesto del módulo

- **Nombre del módulo:** Módulo de Asignación de Horarios y Aulas.
- **Responsabilidad principal:** registrar la asignación de un club a un aula, día y hora aplicando las reglas del negocio sin permitir conflictos.
- **Qué no es responsabilidad del módulo:** autenticar usuarios, administrar clubes y aulas (catálogo), encuestas, votos e inscripciones, ni decidir el formato de las respuestas HTTP.
- **Información o decisiones internas que oculta:** el SQL y los nombres de restricciones, el código de error de PostgreSQL, la generación de identificadores y el framework web.
- **Elementos internos que propone:**

| Elemento interno | Responsabilidad | Colabora con / depende de |
|---|---|---|
| `domain/assignment.ts` (entidad `Assignment`) | Validar rangos: día 1 a 7, hora 7 a 21, ids positivos | Ninguno |
| `ports/in/CreateAssignmentUseCase` | Contrato de entrada del módulo | Dominio |
| `use-cases/CreateAssignment` | Orquestar reglas: existencia, capacidad, club único y aula libre | Puertos de salida y dominio |
| `ports/out/AssignmentRepository`, `ClubRepository`, `RoomRepository`, `IdGenerator` | Contratos de lo que el caso de uso necesita | Dominio |
| `adapters/in/http/AssignmentController` y rutas | Traducir HTTP al caso de uso y errores a 400, 404 y 409 | Puerto de entrada |
| Middleware `requireRole('admin')` | Verificar token y rol antes del caso de uso (ADR-003) | Adaptador HTTP |
| `adapters/out/postgres/PostgresAssignmentRepository` | SQL parametrizado y traducción de `23505` a `ConflictError` | PostgreSQL y puerto de salida |
| `adapters/out/memory/*` | Implementación para pruebas y desarrollo | Puertos de salida |
| `bootstrap/createAssignmentController` | Único lugar que conoce las clases concretas | Todos los anteriores |

### 5.1 Interfaz y colaboración

- **Operaciones que expone:** `CreateAssignmentUseCase.execute(command)` y, por HTTP, `POST /api/assignments`.
- **Datos de entrada y salida:** entrada `clubId`, `roomId`, `dayOfWeek`, `startHour`; salida la asignación creada (`id`, más los campos de entrada) o un error con código 400, 401, 403, 404 o 409. Sin datos personales reales.
- **Dependencias permitidas:** el adaptador HTTP depende del puerto de entrada; el caso de uso depende del dominio y de los puertos de salida; los adaptadores de salida implementan los puertos.
- **Dependencias que deben evitarse:** el dominio y la aplicación no importan Express, `pg` ni los adaptadores; el controlador no contiene reglas de negocio ni SQL.
- **Flujo principal de colaboración:**
  1. El cliente envía `POST /api/assignments` con el token.
  2. El middleware verifica el JWT y el rol administrador (401 o 403 si falla).
  3. `AssignmentController` convierte el cuerpo en el comando y llama al puerto de entrada.
  4. `CreateAssignment` valida el comando con el dominio (400 si es inválido).
  5. Consulta club y aula por sus puertos (404 si no existen) y comprueba la capacidad.
  6. Verifica que el club no tenga asignación y que el aula esté libre (409 si hay conflicto).
  7. Llama a `AssignmentRepository.save`; el adaptador PostgreSQL ejecuta el `INSERT`, y si la base viola `UNIQUE` lanza `ConflictError`.
  8. El controlador responde 201 con la asignación o el código de error correspondiente.

### 5.2 Representación

Una flecha `A --> B` significa que A depende de B; una flecha punteada indica que A implementa el contrato B.

```mermaid
flowchart LR
  MW[requireRole admin] --> C[AssignmentController]
  C --> PI[Puerto in: CreateAssignmentUseCase]
  UC[CreateAssignment] -.-> PI
  UC --> PO[Puertos out: Assignment, Club, Room, IdGenerator]
  UC --> D[Dominio: Assignment]
  PG[PostgresAssignmentRepository] -.-> PO
  MEM[Adaptadores en memoria] -.-> PO
  B[bootstrap] --> C
  B --> UC
  B --> PG
```

## 6. Verificación del driver y refinamiento

- **¿Cómo comprobarían que el diseño responde al driver?** Con tres evidencias: pruebas unitarias del caso de uso con adaptadores en memoria (`CreateAssignment.test.ts`), pruebas HTTP con 201, 400, 404 y 409 (`AssignmentApi.test.ts`) y una prueba de concurrencia contra PostgreSQL real **[Propuesta, pendiente de implementar]**: 100 rondas con dos solicitudes simultáneas a la misma aula, día y hora.
- **Medida o evidencia esperada:** en las 100 rondas, exactamente un 201 y un 409, y la consulta `SELECT room_id, day_of_week, start_hour, count(*) FROM assignments GROUP BY 1,2,3 HAVING count(*) > 1` devuelve 0 filas. Además, p95 menor o igual a 500 ms (hipótesis).
- **Restricciones convertidas en reglas para el módulo:** R-01 aula única por horario; R-04 horarios en bloques de una hora; R-05 solo el administrador asigna; un club tiene un solo horario; el aula debe tener capacidad suficiente.
- **Riesgos o preguntas abiertos:** el adaptador PostgreSQL del flujo hexagonal aún no está implementado; la autorización por rol debe portarse al adaptador HTTP; la cifra de administradores simultáneos no está validada con el coordinador.
- **¿Qué elemento requiere otra iteración y por qué?** El módulo de Encuestas y Votación, por el escenario de integridad del voto (QA-07) y la concurrencia al abrir una encuesta; y las inscripciones, por la condición de carrera sobre el cupo.

## 7. Resumen de la iteración

La primera iteración parte del driver QA-01 (consistencia de datos): evitar que un aula quede asignada a dos clubes en el mismo día y hora, incluso con solicitudes simultáneas. El elemento a descomponer es la asignación de horario y aula (CS-01), hoy repartida entre servicio, controlador y repositorio de la arquitectura en capas. Se aplica el patrón de puertos y adaptadores junto con la táctica de imponer la unicidad en la base de datos, y se propone el Módulo de Asignación de Horarios y Aulas: un caso de uso que orquesta las reglas, puertos de salida para clubes, aulas y asignaciones, un adaptador HTTP que traduce los errores a 400, 404 y 409, y un adaptador PostgreSQL que convierte la violación de unicidad en un conflicto. La verificación combina pruebas unitarias con adaptadores en memoria, pruebas HTTP y una prueba de concurrencia de 100 rondas con dos solicitudes simultáneas, que debe dejar un solo registro por ronda.

## 8. Trazabilidad

| Driver (ID) | Decisión de diseño | Módulo / interfaz afectada | ADR que la registra | Evidencia de verificación |
|---|---|---|---|---|
| QA-01, modificabilidad | Aislar la regla de negocio con puertos y adaptadores | `CreateAssignment` y puertos in/out | [ADR-001](../adr/ADR-001-arquitectura-hexagonal-asignacion.md) | Pruebas unitarias con adaptadores en memoria; ninguna importación de Express o `pg` en `domain` y `application` |
| QA-01, R-01 | Imponer unicidad con `UNIQUE` y traducir `23505` a 409 | `PostgresAssignmentRepository`, `001_schema.sql` | [ADR-002](../adr/ADR-002-unicidad-aula-horario-en-bd.md) | Prueba de concurrencia de 100 rondas y consulta de duplicados |
| QA-02, R-05 | Autorizar por rol en el adaptador HTTP de entrada | Middleware `requireRole` y `AssignmentController` | [ADR-003](../adr/ADR-003-autorizacion-en-adaptador-http.md) | Pruebas HTTP: 401 sin token y 403 con rol estudiante |
