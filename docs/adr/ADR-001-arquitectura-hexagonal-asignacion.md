# ADR-001: Usar arquitectura hexagonal para el módulo de asignación

- **Estado:** aceptada
- **Fecha:** 2026-12-17
- **Responsables:** Cristhian Alejandro Jara Baldeón
- **Iteración ADD relacionada:** [docs/add/iteracion-1.md](../add/iteracion-1.md)
- **Módulo(s) relacionado(s):** Módulo de Asignación de Horarios y Aulas
- **Drivers relacionados:** QA-01 Consistencia de datos, modificabilidad, CS-01, R-01

## 1. Contexto

### Problema que requiere una decisión

La asignación de horario y aula estaba implementada en la arquitectura en capas: el servicio dependía de una interfaz de repositorio y el SQL vivía en persistencia. La regla de negocio (aula única, capacidad, un horario por club) se probaba mockeando el repositorio, pero el flujo seguía acoplado a Express y a PostgreSQL por la forma de organizar el código. Había que decidir cómo estructurar el módulo para que la regla se pueda probar y cambiar sin tocar la infraestructura.

### Drivers y restricciones

- QA-01: la regla de unicidad debe poder verificarse en pruebas rápidas y repetibles.
- Modificabilidad: se podrían agregar reglas o cambiar la persistencia después.
- Restricción del taller: estructura mínima `domain`, `adapters/in`, `adapters/out`, `application/ports`, `application/use-cases`.
- Supuesto: proyecto individual con un monolito, sin necesidad de despliegues separados.

### Consecuencia de no decidir

El código del flujo seguiría mezclando decisiones de infraestructura con la regla de negocio, y cada cambio de persistencia o de protocolo podría afectar al caso de uso.

## 2. Alternativas consideradas

| Alternativa | Cómo funcionaría | Ventajas respecto a los drivers | Costos, riesgos o límites |
|---|---|---|---|
| A. Mantener capas (presentación, aplicación, persistencia) | Servicio que depende de una interfaz de repositorio | Ya funciona y es simple | La regla queda más ligada a la estructura de capas; la inversión de dependencias es parcial |
| B. Hexagonal para este módulo | Caso de uso con puertos de entrada y salida; adaptadores HTTP, PostgreSQL y memoria | Núcleo independiente de Express y `pg`; pruebas con adaptadores en memoria; cambiar la persistencia sin tocar el caso de uso | Más archivos y más indirección; convivencia temporal con las capas |
| C. Extraer un microservicio de asignación | Servicio independiente con su propia base | Aislamiento y escalado independiente | Complejidad de red y consistencia distribuida que el alcance no justifica |

## 3. Decisión

**Se decide:** aplicar arquitectura hexagonal (puertos y adaptadores) al módulo de asignación, migrando de forma incremental y dejando el resto del sistema en capas hasta futuras iteraciones.

**Justificación:** B ofrece la mejor relación entre el driver de modificabilidad y la verificabilidad de QA-01, con un costo de estructura asumible en un monolito pequeño. C añadiría riesgo de consistencia justo en el atributo que se quiere proteger. Se acepta la indirección extra y la convivencia temporal de dos estilos.

## 4. Consecuencias

### Positivas

- El caso de uso se prueba sin Express ni base de datos (modificabilidad y QA-01).
- Cambiar de memoria a PostgreSQL requiere modificar solo `bootstrap` y un adaptador.

### Costos o consecuencias negativas

- Más archivos y conceptos para explicar.
- Dos estilos conviven hasta migrar los demás flujos.

### Riesgos y mitigaciones

| Riesgo | Mitigación / responsable |
|---|---|
| Que el dominio importe infraestructura por descuido | Revisar los imports de `domain` y `application` en cada cambio; opcionalmente, reglas con dependency-cruiser (responsable: autor) |
| Inconsistencia entre el módulo hexagonal y las capas antiguas | Documentar la migración pendiente en el README y en la bitácora |

## 5. Verificación y condiciones para revisar la decisión

- **Evidencia para comprobarla:** `CreateAssignment.test.ts` pasa usando solo adaptadores en memoria; una búsqueda de imports confirma que `domain` y `application` no referencian `express`, `pg` ni `adapters`.
- **Resultado esperado:** 0 imports prohibidos y pruebas del caso de uso en verde sin infraestructura.
- **Se revisará esta ADR si:** el costo de mantener dos estilos supera el beneficio, o el equipo decide migrar todo el sistema (o volver a capas).

## 6. Trazabilidad y referencias

- **Driver(s):** QA-01, modificabilidad.
- **Sección de la iteración ADD:** secciones 4 y 5.
- **Archivos/código afectados:** `src/domain/assignment.ts`, `src/application/**`, `src/adapters/**`, `src/bootstrap/**`.
- **Fuentes consultadas:** material del curso, semana 5 (arquitectura en capas y contratos de API) e instrucciones del taller de arquitectura hexagonal.
