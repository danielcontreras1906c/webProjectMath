# Constructor de Demostraciones · Grupo 4

Juego web para **demostrar teoremas paso a paso**, en dos modos que corresponden al
tema del Grupo 4:

- **Reglas de inferencia** (Modus Ponens, Silogismo, etc.), incluyendo detección de **falacias**.
- **Leyes de conjuntos** (De Morgan, distributiva, etc.).

El programa **no tiene respuestas guardadas**: valida cada jugada con matemática real
—**tablas de verdad** para la lógica y **tablas de pertenencia** para los conjuntos—, usando
el mismo método del material del curso: *"P ⇒ Q si y sólo si P → Q es una tautología"*.

Curso: **Matemática para la Computación II (ITI-224)**.

---

## ▶ Cómo abrirlo

Haz **doble clic en `index.html`**. Se abre en el navegador.
No hay que instalar nada ni tener internet (la librería KaTeX está guardada en `lib/`).

## 🎮 Cómo se juega

1. Elige un nivel.
2. **Modo inferencia:** elige una regla, selecciona la(s) línea(s) y presiona *Aplicar*, hasta
   llegar a la meta. Si un teorema no se puede demostrar, **declara falacia**.
3. **Modo conjuntos:** elige la transformación válida (las trampas no son iguales y el programa
   las rechaza).
4. Gana puntos por cada paso correcto. Usa **💡 Pista** si te atoras y **Ver comprobación** para
   ver la tabla que lo demuestra.

## 📁 Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura de la página. |
| `estilos.css` | Diseño (tema pizarra). |
| `motor.js` | El algoritmo: tablas de verdad, tautología, equivalencia. |
| `reglas-inferencia.js` | Reglas de inferencia y detección de falacias. |
| `leyes-conjuntos.js` | Validación de leyes de conjuntos por pertenencia. |
| `retos.js` | Datos: niveles y teoremas. |
| `app.js` | El juego: pantallas, puntaje, pistas, recompensas. |
| `lib/katex/` | La librería KaTeX (local, funciona sin internet). |
| `documentacion/` | Explicación de cada archivo (Word) y guion de defensa. |

## 🧰 Tecnología

- **HTML + CSS + JavaScript puro** (sin frameworks ni instalación).
- **KaTeX** (librería moderna, investigación tecnológica) para dibujar las fórmulas.
- **localStorage** (API del navegador) para guardar el mejor puntaje.

## ✅ Pruebas

La lógica (motor, reglas, leyes, datos) y el juego completo se probaron automáticamente con
Node.js y jsdom. Ver `documentacion/Resumen-general-del-proyecto.docx`.
