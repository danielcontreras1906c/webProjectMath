# Diseño del proyecto — "Constructor de Demostraciones" (Grupo 4)

**Curso:** Matemática para la Computación II (ITI-224)
**Tema del Grupo 4:** Teoría de conjuntos → *Demostraciones de leyes de conjuntos* y *Demostraciones con reglas de inferencia*.
**Fecha:** 2026-07-11 (rediseño de niveles: misma fecha)

---

## 1. Idea general

Un juego web con dos modos, uno por cada tema asignado al Grupo 4:

- **Quiz de inferencia** (niveles 1 y 2): preguntas de selección con tres variantes:
  1. *¿Qué conclusión se obtiene de estas premisas?*
  2. *¿Qué regla de inferencia justifica este paso?*
  3. *¿El razonamiento es válido o es una falacia?* (con los Ejemplos 3, 4, 6 y 7 del PDF)
- **Modo Conjuntos** (niveles 3 y 4): el jugador debe **descubrir a qué es igual** una
  expresión, reescribiéndola con transformaciones justificadas por leyes (De Morgan,
  identidad, etc.). La meta **no se muestra durante el juego** (en los retos de un paso la
  respuesta quedaría a la vista); al demostrar la identidad, el juego la revela completa.
  El programa **verifica** que cada paso sea correcto.

Aunque parece un quiz, **no hay respuestas guardadas**: la respuesta correcta la CALCULA el
motor en tiempo de ejecución. Una conclusión es correcta si *(premisas) → conclusión* es una
**tautología**; una transformación de conjuntos es correcta si ambas expresiones tienen la
**misma tabla de pertenencia**. Además, las opciones se **barajan** (Fisher–Yates) en cada
carga: la correcta nunca queda en una posición fija.

## 2. El motor matemático (el corazón del proyecto)

Un **evaluador de expresiones booleanas** que usa el mismo método que enseña el material del curso:

> "P ⇒ Q si y sólo si P → Q es una tautología."  *(Reglas de inferencia, sección 3.2)*

Funciones clave:

1. **Analizador (parser):** convierte una fórmula de texto (ej. `p→~q`) en un **árbol**.
2. **Evaluador:** calcula el valor V/F de la fórmula para una asignación dada.
3. **Tabla de verdad:** evalúa la fórmula en **todas** las combinaciones (2^n) de sus variables.
4. **`esTautologia`:** verdadero si la fórmula es V en todas las filas.
5. **`equivalentes`:** dos fórmulas son equivalentes si producen la misma columna de resultados.

Usos del motor en el juego:

- **Preguntas de conclusión:** una opción es correcta ⟺ `(premisas) → opción` es tautología
  (`implicaTautologicamente`).
- **Preguntas de regla:** la regla elegida es correcta ⟺ su función `aplicar` produce
  exactamente la conclusión mostrada.
- **Preguntas de validez:** el motor decide si es válido o falacia; los Ejemplos 4 y 6 del
  PDF resultan falacias (hay contraejemplo en la tabla).
- **Pasos de conjuntos:** los conjuntos se representan por su **pertenencia**
  (∪↔∨, ∩↔∧, complemento↔¬); dos expresiones son iguales si tienen la misma tabla.

Este único algoritmo integra: lógica proposicional, tablas de verdad, leyes de conjuntos,
reglas de inferencia, algoritmos, funciones, arreglos, ciclos, condicionales y validaciones.

## 3. Tecnología

- **HTML + CSS + JavaScript puro.** Se abre con doble clic en `index.html`. Sin instalar nada, sin
  "build".
- **Librería moderna (investigación tecnológica): KaTeX**, guardada localmente en `lib/katex/` para
  funcionar **sin internet**. Renderiza la notación matemática con calidad de libro. Está **aislada
  en una sola función** y tiene **respaldo en símbolos Unicode** por si fallara (la app nunca se
  rompe en vivo).
- **Bonus — API del navegador: `localStorage`** para guardar el mejor puntaje y las estrellas de
  cada nivel (en JSON, con try/catch por si el navegador lo bloquea en file://).

## 4. Archivos

| Archivo | Responsabilidad única |
|---|---|
| `index.html` | Estructura de la página; carga KaTeX y los scripts. |
| `estilos.css` | Tema visual pizarra / cuaderno de matemática. |
| `motor.js` | Parser + tablas de verdad + tautología + equivalencia. **El algoritmo.** |
| `reglas-inferencia.js` | Catálogo de reglas; el quiz lo usa para validar "¿qué regla se usó?". |
| `leyes-conjuntos.js` | Validación de pasos de conjuntos por tabla de pertenencia. |
| `retos.js` | Datos: preguntas del quiz y retos de conjuntos. |
| `app.js` | El juego: pantallas, barajado, puntaje, racha, estrellas, resumen, KaTeX, localStorage. |
| `lib/katex/` | Librería KaTeX vendida localmente (offline). |

Cada archivo se mantiene pequeño y con una sola responsabilidad, para poder entenderlo y defenderlo
por separado.

## 5. Reglas y leyes implementadas

**Reglas de inferencia (catálogo usado por el quiz):**
Modus Ponens, Modus Tollens, Silogismo hipotético, Silogismo disyuntivo, Simplificación, Adición,
Conjunción, y equivalencias de apoyo (doble negación, conmutativa, contrapositiva, implicación,
De Morgan).

**Leyes de conjuntos (verificación por pertenencia):**
Idempotencia (1a/1b), identidad (2a–2d de la lámina, incluida A ∪ U = U), involución (3a),
leyes del complemento (4a–4d), De Morgan (5a/5b), conmutativa, asociativa, distributiva.

## 6. Niveles

1. **Quiz de inferencia · Básico** (7 preguntas) — Modus Ponens, Simplificación, Conjunción,
   Adición, el Ejemplo 1 del PDF y dos preguntas ¿válido o falacia? (una es la falacia de
   "afirmar el consecuente").
2. **Quiz de inferencia · Avanzado** (8 preguntas) — Modus Tollens, silogismos y los Ejemplos
   3, 4, 6 y 7 del PDF (los Ejemplos 4 y 6 son falacias reales del material).
3. **Leyes de conjuntos · Básico** (6 retos) — involución, identidad (2a, 2c y 2d de la lámina),
   complemento e idempotencia.
4. **Leyes de conjuntos · Avanzado** (5 retos) — De Morgan, distributiva y dos demostraciones
   de **dos pasos** (De Morgan + involución; identidad + De Morgan).

## 7. Elementos de juego (rúbrica)

- **Puntos** por acierto (+15) con **bono por racha**; −5 por error (nunca menos de 0).
- **Animación del puntaje:** el marcador "salta" y muestra un +N / −N flotante.
- **Barra de progreso** del nivel ("Pregunta 3 de 7").
- **Estrellas por nivel** (3 = sin errores, 2 = ≤2 errores, 1 = completado), guardadas con
  localStorage y visibles en el menú.
- **Resumen de nivel** con aciertos, errores, racha máxima y confeti.
- **Pista** por pregunta y **"Ver comprobación"** (la tabla que demuestra la respuesta).
- **Tutorial** ("¿Cómo se juega?") para arrancar la presentación con calma.
- **📜 Reglas del juego**: pantalla con el reglamento oficial — objetivo, mecánica por modo,
  tabla de puntaje (+15 acierto, +2 por racha, +25 por identidad completada, −5 por error,
  pista gratis, puntaje nunca menor a 0), estrellas por nivel y reglas de juego limpio
  (sin respuestas guardadas, opciones barajadas, sin límite de tiempo).

## 8. Entregables de documentación

- Todo el código comentado en español.
- Un documento Word (.docx) por cada archivo creado, explicando qué hace y los cambios.
- Un **guion de defensa** en Word con qué decir en los 30 minutos.

## 9. Cómo se ejecuta y se defiende

- Se abre con doble clic en `index.html`. Funciona sin internet.
- Defensa: (1) roles de HTML/CSS/JS; (2) KaTeX como librería investigada; (3) el motor de tablas de
  verdad tomado del material del curso; (4) demostración en vivo: una pregunta del quiz con su
  tabla, una falacia del PDF detectada por el motor, y una identidad de conjuntos paso a paso.
