// ============================================================================
//  retos.js  —  LOS DATOS DEL JUEGO (niveles y preguntas/teoremas)
//  Grupo 4 · "Constructor de Demostraciones"
//
//  ¿QUÉ HACE ESTE ARCHIVO?
//  Aquí NO hay lógica de programa: sólo DATOS. Es la lista de niveles con sus
//  retos. Separar los datos del código facilita agregar más retos sin tocar el
//  motor ni el juego (buena práctica: "datos aparte de la lógica").
//
//  Hay dos tipos de nivel:
//
//   · modo "quiz" (niveles 1 y 2): preguntas de selección con tres variantes:
//       tipo "conclusion" → ¿qué conclusión se obtiene de las premisas?
//       tipo "regla"      → ¿qué regla de inferencia justifica este paso?
//       tipo "validez"    → ¿el razonamiento es VÁLIDO o es una FALACIA?
//     IMPORTANTE: la respuesta correcta NO está guardada en estos datos
//     (salvo el respaldo de las preguntas "regla"). El juego la CALCULA con
//     el motor de tablas de verdad: una conclusión es correcta si
//     (premisas) → conclusión es una TAUTOLOGÍA (método del curso).
//     Además, la app BARAJA las opciones cada vez, para que la correcta
//     nunca quede en una posición fija.
//
//   · modo "conjuntos" (niveles 3 y 4): se da una expresión INICIO y una META.
//     La META NO se muestra durante el juego (si se mostrara, en los retos de
//     un paso la respuesta quedaría a la vista): el jugador debe DESCUBRIR a
//     qué es igual eligiendo, en cada paso, la ley bien aplicada (las otras
//     opciones son trampas que el motor rechaza por tabla de pertenencia).
//     Al demostrar la identidad, el juego la revela completa (inicio = meta).
//
//  NOTACIÓN aceptada:  ~ o ¬ (negación) · ∧ o & (y) · ∨ o | (o) · → o -> ·
//                      ∪ (unión) · ∩ (intersección) · '  (complemento) ·
//                      ∅ (vacío) · U (universo).
// ============================================================================

(function (global) {
  "use strict";

  const NIVELES = [
    // ========================================================================
    //  NIVEL 1 — QUIZ de reglas de inferencia (básico)
    //  Se practican: Modus Ponens, Simplificación, Conjunción, Adición.
    // ========================================================================
    {
      id: 1,
      modo: "quiz",
      titulo: "Quiz de inferencia · Básico",
      descripcion:
        "Responde las preguntas sobre reglas de inferencia. El programa comprueba cada respuesta con tablas de verdad.",
      retos: [
        {
          tipo: "conclusion",
          nombre: "Modus Ponens directo",
          pregunta: "¿Qué conclusión se obtiene de estas premisas?",
          premisas: ["m", "m → n"],
          opciones: [{ texto: "n" }, { texto: "~n" }, { texto: "~m" }],
          pista: "Modus Ponens: de «X → Y» y «X» se concluye «Y».",
          explicacion:
            "Por Modus Ponens: tenemos «m» y «m → n», así que se concluye «n».",
        },
        {
          tipo: "regla",
          nombre: "¿Qué regla se usó?",
          pregunta: "De «p ∧ q» se concluyó «p». ¿Qué regla justifica el paso?",
          premisas: ["p ∧ q"],
          conclusion: "p",
          opciones: [
            { regla: "SIMP", texto: "Simplificación" },
            { regla: "CONJ", texto: "Conjunción" },
            { regla: "ADIC", texto: "Adición" },
            { regla: "MP", texto: "Modus Ponens" },
          ],
          pista: "La regla que «parte» una conjunción en uno de sus lados.",
          explicacion:
            "Simplificación: de «X ∧ Y» se puede concluir «X» (o «Y»).",
        },
        {
          tipo: "conclusion",
          nombre: "Ejemplo 1 del material",
          pregunta: "¿Qué conclusión se obtiene de estas premisas?",
          premisas: ["a ∧ b", "a → c"],
          opciones: [
            { texto: "b ∧ c" },
            { texto: "b ∧ ~c" },
            { texto: "~a ∧ c" },
          ],
          pista:
            "Simplifica para sacar «a» y «b»; con «a → c» obtén «c»; junta «b» y «c».",
          explicacion:
            "De «a ∧ b» salen «a» y «b» (Simplificación); con «a → c» se obtiene «c» (Modus Ponens); y «b» con «c» dan «b ∧ c» (Conjunción).",
        },
        {
          tipo: "regla",
          nombre: "Juntar dos líneas",
          pregunta: "De «p» y «q» se concluyó «p ∧ q». ¿Qué regla justifica el paso?",
          premisas: ["p", "q"],
          conclusion: "p ∧ q",
          opciones: [
            { regla: "CONJ", texto: "Conjunción" },
            { regla: "MP", texto: "Modus Ponens" },
            { regla: "SIMP", texto: "Simplificación" },
            { regla: "SD", texto: "Silogismo disyuntivo" },
          ],
          pista: "Es la regla que JUNTA dos líneas ya demostradas con «∧».",
          explicacion: "Conjunción: de «X» y «Y» se concluye «X ∧ Y».",
        },
        {
          tipo: "conclusion",
          nombre: "Adición",
          pregunta:
            "Con la regla de Adición, ¿qué se puede concluir de la premisa «p»?",
          premisas: ["p"],
          opciones: [{ texto: "p ∨ q" }, { texto: "p ∧ q" }, { texto: "q" }],
          pista: "Adición agrega un término con «∨» (o), nunca con «∧» (y).",
          explicacion:
            "Adición: de «X» se concluye «X ∨ T». Si «p» es verdadera, «p ∨ q» también lo es, sin importar «q».",
        },
        {
          tipo: "validez",
          nombre: "¿Válido o falacia? (I)",
          pregunta: "¿Este razonamiento es válido o es una falacia?",
          premisas: ["p → q", "p"],
          conclusion: "q",
          opciones: [{ texto: "Válido" }, { texto: "Falacia" }],
          pista:
            "Revisa si (premisas) → conclusión es una tautología. ¿Reconoces la forma de Modus Ponens?",
          explicacion:
            "Es VÁLIDO: es exactamente Modus Ponens. La tabla de verdad de (p → q) ∧ p → q da V en todas las filas (tautología).",
        },
        {
          tipo: "validez",
          nombre: "¿Válido o falacia? (II)",
          pregunta: "¿Este razonamiento es válido o es una falacia?",
          premisas: ["p → q", "q"],
          conclusion: "p",
          opciones: [{ texto: "Válido" }, { texto: "Falacia" }],
          pista:
            "Cuidado: tener el CONSECUENTE «q» no garantiza el antecedente «p». Busca un contraejemplo en la tabla.",
          explicacion:
            "Es una FALACIA (afirmar el consecuente): con p = F y q = V las premisas son verdaderas pero la conclusión «p» es falsa.",
        },
      ],
    },

    // ========================================================================
    //  NIVEL 2 — QUIZ de inferencia (avanzado) + falacias del PDF
    //  Modus Tollens, silogismos y los Ejemplos 3, 4, 6 y 7 del material.
    // ========================================================================
    {
      id: 2,
      modo: "quiz",
      titulo: "Quiz de inferencia · Avanzado",
      descripcion:
        "Silogismos, Modus Tollens y los ejemplos del material del curso... incluidas sus falacias. ¡No te dejes engañar!",
      retos: [
        {
          tipo: "conclusion",
          nombre: "Modus Tollens",
          pregunta: "¿Qué conclusión se obtiene de estas premisas?",
          premisas: ["a → b", "~b"],
          opciones: [{ texto: "~a" }, { texto: "a" }, { texto: "b" }],
          pista: "Modus Tollens: de «X → Y» y «¬Y» se concluye «¬X».",
          explicacion:
            "Por Modus Tollens: si «a → b» y «b» es falsa, entonces «a» también debe ser falsa: «~a».",
        },
        {
          tipo: "regla",
          nombre: "Encadenar implicaciones",
          pregunta:
            "De «p → q» y «q → r» se concluyó «p → r». ¿Qué regla justifica el paso?",
          premisas: ["p → q", "q → r"],
          conclusion: "p → r",
          opciones: [
            { regla: "SH", texto: "Silogismo hipotético" },
            { regla: "MP", texto: "Modus Ponens" },
            { regla: "MT", texto: "Modus Tollens" },
            { regla: "SD", texto: "Silogismo disyuntivo" },
          ],
          pista: "Es la regla que ENCADENA dos implicaciones.",
          explicacion:
            "Silogismo hipotético: de «X → Y» y «Y → Z» se concluye «X → Z».",
        },
        {
          tipo: "conclusion",
          nombre: "Silogismo disyuntivo",
          pregunta: "¿Qué conclusión se obtiene de estas premisas?",
          premisas: ["p ∨ q", "~p"],
          opciones: [{ texto: "q" }, { texto: "p" }, { texto: "~q" }],
          pista:
            "Silogismo disyuntivo: si una de las dos opciones queda descartada, queda la otra.",
          explicacion:
            "De «p ∨ q» y «~p»: como «p» queda descartada, tiene que cumplirse «q».",
        },
        {
          tipo: "conclusion",
          nombre: "Ejemplo 7 del material",
          pregunta: "¿Qué conclusión se obtiene de estas premisas?",
          premisas: ["p → ~q", "q ∨ r", "p"],
          opciones: [{ texto: "r" }, { texto: "q" }, { texto: "~r" }],
          pista:
            "Modus Ponens con «p» da «~q»; luego Silogismo disyuntivo con «q ∨ r».",
          explicacion:
            "De «p» y «p → ~q» sale «~q» (Modus Ponens); de «q ∨ r» y «~q» sale «r» (Silogismo disyuntivo).",
        },
        {
          tipo: "conclusion",
          nombre: "Ejemplo 3 del material",
          pregunta: "¿Qué conclusión se obtiene de estas premisas?",
          premisas: ["(s ∨ g) → p", "~a", "p → a"],
          opciones: [{ texto: "~s" }, { texto: "s" }, { texto: "p" }],
          pista:
            "Encadena las implicaciones (Silogismo hipotético), aplica Modus Tollens, De Morgan y Simplificación.",
          explicacion:
            "De «p → a» y «~a» sale «~p» (Modus Tollens); con «(s ∨ g) → p» sale «~(s ∨ g)» (Modus Tollens); por De Morgan «~s ∧ ~g»; y por Simplificación «~s».",
        },
        {
          tipo: "validez",
          nombre: "Ejemplo 4 del material",
          pregunta: "¿Este razonamiento es válido o es una falacia?",
          premisas: ["~f → (b ∧ t)", "b ∧ f"],
          conclusion: "~t",
          opciones: [{ texto: "Válido" }, { texto: "Falacia" }],
          pista:
            "Como «f» es verdadera, la primera premisa no dice NADA sobre «t». Busca el contraejemplo en la tabla.",
          explicacion:
            "Es una FALACIA: con f = V la premisa «~f → (b ∧ t)» se cumple sola (antecedente falso), así que «t» puede ser V o F. La tabla tiene filas F: no es tautología.",
        },
        {
          tipo: "validez",
          nombre: "Ejemplo 6 del material",
          pregunta: "¿Este razonamiento es válido o es una falacia?",
          premisas: ["p → ~q", "p ∨ r", "r"],
          conclusion: "q",
          opciones: [{ texto: "Válido" }, { texto: "Falacia" }],
          pista:
            "Prueba p = F, r = V, q = F: ¿se cumplen las premisas? ¿y la conclusión?",
          explicacion:
            "Es una FALACIA: con p = F, r = V y q = F todas las premisas son verdaderas pero la conclusión «q» es falsa (contraejemplo).",
        },
        {
          tipo: "validez",
          nombre: "¿Válido o falacia? (final)",
          pregunta: "¿Este razonamiento es válido o es una falacia?",
          premisas: ["a → b", "b → c", "a"],
          conclusion: "c",
          opciones: [{ texto: "Válido" }, { texto: "Falacia" }],
          pista:
            "Encadena con Silogismo hipotético y termina con Modus Ponens.",
          explicacion:
            "Es VÁLIDO: «a → b» y «b → c» dan «a → c» (Silogismo hipotético); con «a» se concluye «c» (Modus Ponens). La tabla es tautología.",
        },
      ],
    },

    // ========================================================================
    //  NIVEL 3 — Leyes de conjuntos (básicas)
    //  Un paso por reto. El jugador elige la transformación correcta; el motor
    //  la comprueba con la tabla de pertenencia. Las trampas NO son iguales.
    //  (La app BARAJA las opciones: el orden aquí no importa.)
    // ========================================================================
    {
      id: 3,
      modo: "conjuntos",
      titulo: "Leyes de conjuntos · Básico",
      descripcion:
        "Descubre a qué es igual cada expresión eligiendo la ley correcta (la respuesta no está a la vista). El programa comprueba cada paso con la tabla de pertenencia.",
      retos: [
        {
          nombre: "Involución",
          inicio: "(A')'",
          meta: "A",
          pista: "El complemento del complemento deja el conjunto igual.",
          pasos: [
            {
              opciones: [
                { ley: "Involución", expr: "A" },
                { ley: "Involución", expr: "A'" },
                { ley: "Complemento", expr: "U" },
              ],
            },
          ],
        },
        {
          nombre: "Identidad (unión con vacío)",
          inicio: "A ∪ ∅",
          meta: "A",
          pista: "Unir con el conjunto vacío no agrega nada (ley 2a de la lámina).",
          pasos: [
            {
              opciones: [
                { ley: "Identidad", expr: "A" },
                { ley: "Identidad", expr: "U" },
                { ley: "Identidad", expr: "∅" },
              ],
            },
          ],
        },
        {
          nombre: "Identidad (intersección con universo)",
          inicio: "A ∩ U",
          meta: "A",
          pista: "Intersecar con el universo deja el conjunto igual (ley 2d de la lámina).",
          pasos: [
            {
              opciones: [
                { ley: "Identidad", expr: "A" },
                { ley: "Identidad", expr: "U" },
                { ley: "Complemento", expr: "∅" },
              ],
            },
          ],
        },
        {
          nombre: "Complemento (unión)",
          inicio: "A ∪ A'",
          meta: "U",
          pista: "Un conjunto unido con su complemento llena todo el universo.",
          pasos: [
            {
              opciones: [
                { ley: "Complemento", expr: "U" },
                { ley: "Idempotencia", expr: "A" },
                { ley: "Complemento", expr: "∅" },
              ],
            },
          ],
        },
        {
          nombre: "Idempotencia",
          inicio: "A ∩ A",
          meta: "A",
          pista: "Intersecar un conjunto consigo mismo lo deja igual (ley 1b de la lámina).",
          pasos: [
            {
              opciones: [
                { ley: "Idempotencia", expr: "A" },
                { ley: "Idempotencia", expr: "U" },
                { ley: "Complemento", expr: "∅" },
              ],
            },
          ],
        },
        {
          // La lámina del curso clasifica A ∪ U = U como ley de IDENTIDAD (2c).
          // (En otros libros esta misma ley se llama "dominación".)
          nombre: "Identidad (unión con universo)",
          inicio: "A ∪ U",
          meta: "U",
          pista: "Unir con el universo lo «absorbe» todo: el resultado es U (ley 2c de la lámina).",
          pasos: [
            {
              opciones: [
                { ley: "Identidad", expr: "U" },
                { ley: "Identidad", expr: "A" },
                { ley: "Complemento", expr: "∅" },
              ],
            },
          ],
        },
      ],
    },

    // ========================================================================
    //  NIVEL 4 — Leyes de conjuntos (avanzado)
    //  De Morgan, distributiva e identidades combinadas (varios pasos).
    //  Ojo: algunas trampas usan la MISMA ley con la forma equivocada; hay que
    //  elegir la EXPRESIÓN correcta, no dejarse llevar por el nombre.
    // ========================================================================
    {
      id: 4,
      modo: "conjuntos",
      titulo: "Leyes de conjuntos · Avanzado",
      descripcion:
        "Identidades más difíciles, algunas en varios pasos. El motor comprueba cada paso y, al terminar, verás la identidad completa que demostraste.",
      retos: [
        {
          nombre: "De Morgan (unión)",
          inicio: "(A ∪ B)'",
          meta: "A' ∩ B'",
          pista: "El complemento de una unión es la INTERSECCIÓN de los complementos.",
          pasos: [
            {
              opciones: [
                { ley: "De Morgan", expr: "A' ∩ B'" },
                { ley: "De Morgan", expr: "A' ∪ B'" },
                { ley: "Involución", expr: "A ∩ B" },
              ],
            },
          ],
        },
        {
          nombre: "De Morgan (intersección)",
          inicio: "(A ∩ B)'",
          meta: "A' ∪ B'",
          pista: "El complemento de una intersección es la UNIÓN de los complementos.",
          pasos: [
            {
              opciones: [
                { ley: "De Morgan", expr: "A' ∪ B'" },
                { ley: "De Morgan", expr: "A' ∩ B'" },
                { ley: "Involución", expr: "A ∪ B" },
              ],
            },
          ],
        },
        {
          nombre: "Distributiva",
          inicio: "A ∩ (B ∪ C)",
          meta: "(A ∩ B) ∪ (A ∩ C)",
          pista: "La intersección se REPARTE sobre la unión (∩ afuera → ∩ en cada pedazo).",
          pasos: [
            {
              opciones: [
                { ley: "Distributiva", expr: "(A ∩ B) ∪ (A ∩ C)" },
                { ley: "Distributiva", expr: "(A ∪ B) ∩ (A ∪ C)" },
                { ley: "Asociativa", expr: "(A ∩ B) ∪ C" },
              ],
            },
          ],
        },
        {
          nombre: "De Morgan + Involución (dos pasos)",
          inicio: "(A' ∩ B')'",
          meta: "A ∪ B",
          pista: "Primero De Morgan; luego quita las dobles complementaciones (involución).",
          pasos: [
            {
              opciones: [
                { ley: "De Morgan", expr: "(A')' ∪ (B')'" },
                { ley: "De Morgan", expr: "(A')' ∩ (B')'" },
                { ley: "Involución", expr: "A' ∩ B'" },
              ],
            },
            {
              opciones: [
                { ley: "Involución", expr: "A ∪ B" },
                { ley: "Involución", expr: "A' ∪ B'" },
                { ley: "Complemento", expr: "(A ∪ B)'" },
              ],
            },
          ],
        },
        {
          nombre: "Identidad + De Morgan (dos pasos)",
          inicio: "(A ∩ B)' ∩ U",
          meta: "A' ∪ B'",
          pista: "Primero elimina el «∩ U» (identidad, ley 2d); luego aplica De Morgan.",
          pasos: [
            {
              opciones: [
                { ley: "Identidad", expr: "(A ∩ B)'" },
                { ley: "Identidad", expr: "U" },
                { ley: "Identidad", expr: "A ∩ B" },
              ],
            },
            {
              opciones: [
                { ley: "De Morgan", expr: "A' ∪ B'" },
                { ley: "De Morgan", expr: "A' ∩ B'" },
                { ley: "Involución", expr: "A ∩ B" },
              ],
            },
          ],
        },
      ],
    },
  ];

  global.NIVELES = NIVELES;
  if (typeof module !== "undefined" && module.exports) module.exports = NIVELES;
})(typeof window !== "undefined" ? window : globalThis);
