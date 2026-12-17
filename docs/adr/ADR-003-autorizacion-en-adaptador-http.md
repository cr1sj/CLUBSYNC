# ADR-003: Aplicar la autorización por rol en el adaptador HTTP de entrada

- **Estado:** propuesta
- **Fecha:** 2026-12-17
- **Responsables:** Cristhian Alejandro Jara Baldeón
- **Iteración ADD relacionada:** [docs/add/iteracion-1.md](../add/iteracion-1.md)
- **Módulo(s) relacionado(s):** Módulo de Asignación de Horarios y Aulas (`AssignmentController`, middleware `requireRole`)
- **Drivers relacionados:** QA-02 Seguridad (control de acceso), R-05, CS-01

## 1. Contexto

### Problema que requiere una decisión

Solo el administrador puede asignar horario y aula (R-05). El sistema actual verifica el token y el rol en la capa de presentación, pero el flujo hexagonal de CS-01 todavía no aplica esa verificación. Hay que decidir en qué parte del módulo se controla el acceso al migrarlo.

### Drivers y restricciones

- QA-02: un estudiante o un usuario sin token no puede asignar; debe recibir 403 o 401 sin que el caso de uso se ejecute.
- Modificabilidad: el caso de uso debe seguir siendo independiente de HTTP y de JWT.
- Restricción: la autenticación es propia del sistema (supuesto del documento de drivers).

### Consecuencia de no decidir

El endpoint hexagonal quedaría abierto, lo que violaría QA-02 y R-05 en cuanto se conecte a la interfaz.

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Middleware en el adaptador HTTP de entrada | `requireRole('admin')` verifica el JWT antes del controlador | Reutiliza el middleware existente; el caso de uso queda libre de JWT y HTTP; el rechazo ocurre antes de cualquier lógica | Si se añade otro adaptador de entrada (por ejemplo, una línea de comandos), podría saltarse la autorización |
| B. Verificar el rol dentro del caso de uso | El comando incluye el actor y su rol; `CreateAssignment` lo comprueba | La regla R-05 viaja con el caso de uso, sea cual sea el adaptador | Mezcla un asunto de acceso con la lógica de asignación; el caso de uso necesita conocer roles |
| C. Delegar en un proxy o gateway externo | Un componente delante de la API valida los accesos | Centraliza la seguridad | Añade infraestructura que el proyecto no tiene ni justifica |

## 3. Decisión

**Se decide:** aplicar la autorización por rol en el adaptador HTTP de entrada mediante el middleware `requireRole('admin')`, sin pasar información de JWT al caso de uso.

**Justificación:** A responde a QA-02 con el menor costo, reutiliza código ya verificado y mantiene el núcleo libre de detalles de transporte, lo que coincide con ADR-001. Se acepta el riesgo de que futuros adaptadores de entrada deban volver a aplicar la regla, y se mitiga manteniendo HTTP como único punto de entrada.

## 4. Consecuencias

### Positivas

- QA-02: rechazo con 401 o 403 antes de ejecutar el caso de uso.
- Caso de uso sin dependencia de JWT.

### Costos o consecuencias negativas

- La seguridad depende de que cada ruta use el middleware.
- La regla R-05 no queda en el núcleo.

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| Olvidar el middleware en una ruta nueva | Pruebas HTTP que verifiquen 401 y 403 para cada ruta protegida (autor) |
| Aparece otro adaptador de entrada | Revisar esta ADR y evaluar la alternativa B |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia para comprobarla:** pruebas HTTP de `POST /api/assignments` sin token (401) y con rol estudiante (403), comprobando que el caso de uso no se invoca.
- **Resultado esperado:** 401 y 403 en el 100 % de los intentos no autorizados; el caso de uso se ejecuta 0 veces en esos casos.
- **Se revisará esta ADR si:** se agrega un adaptador de entrada distinto de HTTP, o si cambian los roles y permisos del sistema.

## 6. Trazabilidad y referencias

- **Driver(s):** QA-02, R-05.
- **Sección de la iteración ADD:** secciones 5 y 5.1 (paso 2 del flujo).
- **Archivos/código afectados:** `src/adapters/in/http/assignmentRoutes.ts` y el middleware de autenticación existente (portado al adaptador).
- **Fuentes consultadas:** documento de drivers de la Parte 1 (R-05 y preocupación de seguridad); material del curso sobre controles de acceso.
