# Diseño del proyecto — "Constructor de Demostraciones" (Grupo 4)

**Curso:** Matemática para la Computación II (ITI-224)
**Tema del Grupo 4:** Teoría de conjuntos → *Demostraciones de leyes de conjuntos* y *Demostraciones con reglas de inferencia*.
**Fecha:** 2026-07-11

---

## 1. Idea general

Un juego web donde el jugador **demuestra teoremas paso a paso**. Tiene dos modos, uno por cada
tema asignado al Grupo 4:

- **Modo Lógica** (reglas de inferencia): dadas unas premisas y una conclusión meta, el jugador
  construye la demostración eligiendo una regla (Modus Ponens, Silogismo hipotético, etc.) y las
  líneas anteriores que usa. El programa **aplica la regla, calcula la línea nueva y la valida.**
- **Modo Conjuntos** (leyes de conjuntos): dada una identidad para demostrar, el jugador la
  reescribe eligiendo transformaciones justificadas por leyes (De Morgan, distributiva, etc.). El
  programa **verifica** que cada paso sea correcto.

No es un quiz con "respuesta correcta guardada": el programa **razona** y comprueba matemáticamente
cada jugada.

## 2. El motor matemático (el corazón del proyecto)

Un **evaluador de expresiones booleanas** que usa el mismo método que enseña el material del curso:

> "P ⇒ Q si y sólo si P → Q es una tautología."  *(Reglas de inferencia, sección 3.2)*

Funciones clave:

1. **Analizador (parser):** convierte una fórmula de texto (ej. `p→~q`) en un **árbol**.
2. **Evaluador:** calcula el valor V/F de la fórmula para una asignación dada.
3. **Tabla de verdad:** evalúa la fórmula en **todas** las combinaciones (2^n) de sus variables.
4. **`esTautologia`:** verdadero si la fórmula es V en todas las filas.
5. **`equivalentes`:** dos fórmulas son equivalentes si producen la misma columna de resultados.

Usos del motor:

- **Validar un paso de inferencia:** un paso es válido si `(líneas usadas) → (línea nueva)` es una
  **tautología**.
- **Detectar falacias:** un teorema es falacia si `(todas las premisas) → conclusión` **no** es
  tautología (Ejemplos 4 y 6 del PDF).
- **Validar un paso de conjuntos:** los conjuntos se representan por su **pertenencia**
  (∪↔∨, ∩↔∧, complemento↔¬); dos expresiones de conjuntos son iguales si tienen la **misma tabla de
  pertenencia**. Se reutiliza el mismo evaluador.

Este único algoritmo integra: lógica proposicional, tablas de verdad, leyes de conjuntos, reglas de
inferencia, algoritmos, funciones, arreglos, ciclos, condicionales y validaciones.

## 3. Tecnología

- **HTML + CSS + JavaScript puro.** Se abre con doble clic en `index.html`. Sin instalar nada, sin
  "build".
- **Librería moderna (investigación tecnológica): KaTeX**, guardada localmente en `lib/katex/` para
  funcionar **sin internet**. Renderiza la notación matemática con calidad de libro. Está **aislada
  en una sola función** y tiene **respaldo en símbolos Unicode** por si fallara (la app nunca se
  rompe en vivo).
- **Bonus — API del navegador: `localStorage`** para guardar el mejor puntaje. Fácil de defender y
  sin dependencias.

## 4. Archivos

| Archivo | Responsabilidad única |
|---|---|
| `index.html` | Estructura de la página; carga KaTeX y los scripts. |
| `estilos.css` | Tema visual pizarra / cuaderno de matemática. |
| `motor.js` | Parser + tablas de verdad + tautología + equivalencia. **El algoritmo.** |
| `reglas-inferencia.js` | Catálogo de reglas; aplica una regla a líneas y valida el paso. |
| `leyes-conjuntos.js` | Validación de pasos de conjuntos por tabla de pertenencia. |
| `retos.js` | Datos: niveles y teoremas a demostrar. |
| `app.js` | El juego: pantallas, puntaje, niveles, pistas, recompensas, KaTeX, localStorage. |
| `lib/katex/` | Librería KaTeX vendida localmente (offline). |

Cada archivo se mantiene pequeño y con una sola responsabilidad, para poder entenderlo y defenderlo
por separado.

## 5. Reglas implementadas en el motor

**Reglas de inferencia (aplican sobre líneas completas):**
Modus Ponens, Modus Tollens, Silogismo hipotético, Silogismo disyuntivo, Simplificación, Adición,
Conjunción, y equivalencias de apoyo (doble negación, conmutativa, contrapositiva, implicación).

**Leyes de conjuntos (verificación por pertenencia):**
Idempotencia, identidad, involución (doble complemento), leyes del complemento, De Morgan,
conmutativa, asociativa, distributiva.

## 6. Niveles

1. **Inferencia básica** — Modus Ponens, Simplificación, Adición, Conjunción (incluye Ejemplo 1 del PDF).
2. **Inferencia avanzada** — Silogismo hipotético/disyuntivo, Modus Tollens, contrapositiva, y retos
   "¿es falacia?" (Ejemplos 4 y 6 del PDF).
3. **Leyes de conjuntos básicas** — idempotencia, identidad, complemento, involución.
4. **Leyes de conjuntos avanzadas** — De Morgan, distributiva, identidades combinadas.

## 7. Elementos de juego (rúbrica)

Puntaje y racha, progresión de niveles, **pista** (el motor sugiere una regla válida), animación de
victoria estilo tiza, y un **modo tutorial** para arrancar la presentación con calma.

## 8. Entregables de documentación

- Todo el código comentado en español.
- Un documento Word (.docx) por cada archivo creado, explicando qué hace y los cambios.
- Un **guion de defensa** en Word con qué decir en los 30 minutos.

## 9. Cómo se ejecuta y se defiende

- Se abre con doble clic en `index.html`. Funciona sin internet.
- Defensa: (1) roles de HTML/CSS/JS; (2) KaTeX como librería investigada; (3) el motor de tablas de
  verdad tomado del material del curso; (4) demostración en vivo de un teorema y de una falacia.
