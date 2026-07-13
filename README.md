# Constructor de Demostraciones · Grupo 4

Juego web sobre **reglas de inferencia** y **leyes de conjuntos**, los dos temas del
Grupo 4:

- **Quiz de inferencia** (niveles 1 y 2): preguntas de selección — elegir la conclusión
  correcta, identificar la regla usada, y decidir si un razonamiento es **válido o falacia**
  (con los ejemplos del PDF del curso).
- **Leyes de conjuntos** (niveles 3 y 4): demostrar identidades (De Morgan, distributiva,
  identidad, complemento, idempotencia...) transformando una expresión paso a paso, con
  los mismos nombres de leyes de la lámina del curso.

El programa **no tiene respuestas guardadas**: valida cada jugada con matemática real
—**tablas de verdad** para la lógica y **tablas de pertenencia** para los conjuntos—, usando
el mismo método del material del curso: *"P ⇒ Q si y sólo si P → Q es una tautología"*.
Además, **las opciones se barajan** (algoritmo Fisher–Yates) cada vez que se carga una
pregunta, así que la respuesta correcta nunca está en una posición fija.

Curso: **Matemática para la Computación II (ITI-224)**.

---

## ▶ Cómo abrirlo

Haz **doble clic en `index.html`**. Se abre en el navegador.
No hay que instalar nada ni tener internet (la librería KaTeX está guardada en `lib/`).

## 🎮 Cómo se juega

1. Elige un nivel.
2. **Quiz (niveles 1-2):** lee las premisas y responde. Si fallas, la opción queda
   descartada y pierdes 5 puntos; al acertar ves la **explicación** y puedes ver la
   **tabla de verdad** que lo comprueba.
3. **Conjuntos (niveles 3-4):** descubre **a qué es igual** la expresión eligiendo la ley
   bien aplicada en cada paso — la respuesta no está a la vista. Las trampas no son iguales
   y el programa las rechaza con la tabla de pertenencia; al demostrar la identidad, el
   juego la muestra completa (inicio = resultado).
4. Ganas puntos por acierto, con **bono por racha**. Al terminar un nivel recibes
   **estrellas** (3 = sin errores, 2 = máximo 2 errores, 1 = completado) y un **resumen**
   con tus estadísticas. El progreso se guarda en el navegador (localStorage).
5. El botón **📜 Reglas del juego** (en el inicio) muestra el reglamento completo:
   objetivo, tabla de puntaje (+15 acierto, +2 por racha, +25 por identidad, −5 por
   error, pista gratis), estrellas y reglas de juego limpio.

## 📁 Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura de la página. |
| `estilos.css` | Diseño (tema pizarra). |
| `motor.js` | El algoritmo: tablas de verdad, tautología, equivalencia. |
| `reglas-inferencia.js` | Reglas de inferencia (el quiz valida respuestas con ellas). |
| `leyes-conjuntos.js` | Validación de leyes de conjuntos por pertenencia. |
| `retos.js` | Datos: niveles, preguntas del quiz y retos de conjuntos. |
| `app.js` | El juego: pantallas, barajado, puntaje, estrellas, pistas. |
| `pruebas-validacion.js` | Pruebas automáticas de los datos (se corre con `node pruebas-validacion.js`). |
| `lib/katex/` | La librería KaTeX (local, funciona sin internet). |
| `documentacion/` | Explicación de cada archivo (Word) y guion de defensa. |

## 🧰 Tecnología

- **HTML + CSS + JavaScript puro** (sin frameworks ni instalación).
- **KaTeX** (librería moderna, investigación tecnológica) para dibujar las fórmulas.
- **localStorage** (API del navegador) para guardar el mejor puntaje y las estrellas.

## ✅ Pruebas

Los datos del juego se validan automáticamente con Node.js: cada pregunta del quiz tiene
**exactamente una** opción correcta según el motor, y cada reto de conjuntos tiene
**exactamente una** transformación equivalente por paso y llega a la meta. El juego
completo se probó además en el navegador (quiz, conjuntos, resumen, barajado y tutorial).
Ver `documentacion/Resumen-general-del-proyecto.docx`.
