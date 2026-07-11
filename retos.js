// ============================================================================
//  retos.js  —  LOS DATOS DEL JUEGO (niveles y teoremas a demostrar)
//  Grupo 4 · "Constructor de Demostraciones"
//
//  ¿QUÉ HACE ESTE ARCHIVO?
//  Aquí NO hay lógica de programa: sólo DATOS. Es la lista de niveles con sus
//  retos. Separar los datos del código facilita agregar más retos sin tocar el
//  motor ni el juego (buena práctica: "datos aparte de la lógica").
//
//  Hay dos tipos de nivel:
//   · modo "inferencia": se dan PREMISAS y una META; el jugador construye la
//     demostración con reglas. Algunos retos son FALACIAS (no se pueden
//     demostrar) y el jugador debe DECIDIR si demuestra o declara falacia.
//   · modo "conjuntos": se da una expresión INICIO y una META; el jugador la
//     transforma eligiendo, en cada paso, la opción correcta (las otras son
//     trampas que el motor rechaza por tabla de pertenencia).
//
//  NOTACIÓN aceptada:  ~ o ¬ (negación) · ∧ o & (y) · ∨ o | (o) · → o -> ·
//                      ∪ (unión) · ∩ (intersección) · '  (complemento) ·
//                      ∅ (vacío) · U (universo).
// ============================================================================

(function (global) {
  "use strict";

  const NIVELES = [
    // ========================================================================
    //  NIVEL 1 — Reglas de inferencia (básicas)
    //  Se practican: Simplificación, Modus Ponens, Conjunción, Adición.
    // ========================================================================
    {
      id: 1,
      modo: "inferencia",
      titulo: "Reglas de inferencia · Básico",
      descripcion:
        "Construye la demostración aplicando reglas a las premisas hasta llegar a la meta.",
      // Qué botones de regla aparecen en este nivel:
      reglas: ["SIMP", "MP", "CONJ", "ADIC", "DN", "CONM"],
      retos: [
        {
          nombre: "Calentamiento",
          premisas: ["p ∧ q", "q → r"],
          meta: "r",
          esFalacia: false,
          permiteFalacia: false,
          pista: "Simplifica «p ∧ q» para obtener «q», luego usa Modus Ponens con «q → r».",
        },
        {
          nombre: "Ejemplo 1 del material",
          premisas: ["a ∧ b", "a → c"],
          meta: "b ∧ c",
          esFalacia: false,
          permiteFalacia: false,
          pista: "Simplifica para sacar «a» y «b»; con «a → c» obtén «c»; junta «b» y «c».",
        },
        {
          nombre: "Modus Ponens directo",
          premisas: ["m", "m → n"],
          meta: "n",
          esFalacia: false,
          permiteFalacia: false,
          pista: "Aplica Modus Ponens a «m» y «m → n».",
        },
        {
          nombre: "Juntar con Conjunción",
          premisas: ["p", "q"],
          meta: "p ∧ q",
          esFalacia: false,
          permiteFalacia: false,
          pista: "Usa la regla de Conjunción sobre «p» y «q».",
        },
      ],
    },

    // ========================================================================
    //  NIVEL 2 — Reglas de inferencia (avanzado) + ¿ES FALACIA?
    //  El jugador debe DECIDIR: demostrar la meta... o declarar falacia.
    //  (Los retos de falacia salen de los Ejemplos 4 y 6 del PDF.)
    // ========================================================================
    {
      id: 2,
      modo: "inferencia",
      titulo: "Inferencia avanzada · ¿Válido o falacia?",
      descripcion:
        "Demuestra la meta con reglas... pero cuidado: algunos teoremas son FALACIAS. Si crees que no se puede demostrar, declara falacia.",
      reglas: [
        "MP", "MT", "SH", "SD", "SIMP", "CONJ",
        "DN", "CONM", "CONTRA", "IMPL", "DM", "ADIC",
      ],
      retos: [
        {
          nombre: "Ejemplo 7 del material",
          premisas: ["p → ~q", "q ∨ r", "p"],
          meta: "r",
          esFalacia: false,
          permiteFalacia: true,
          pista: "Modus Ponens con «p» da «~q»; luego Silogismo disyuntivo con «q ∨ r».",
        },
        {
          nombre: "Modus Tollens",
          premisas: ["a → b", "~b"],
          meta: "~a",
          esFalacia: false,
          permiteFalacia: true,
          pista: "De «a → b» y «~b» se obtiene «~a» por Modus Tollens.",
        },
        {
          nombre: "Silogismo hipotético",
          premisas: ["p → q", "q → r"],
          meta: "p → r",
          esFalacia: false,
          permiteFalacia: true,
          pista: "Encadena «p → q» con «q → r».",
        },
        {
          nombre: "Ejemplo 4 del material",
          premisas: ["~f → (b ∧ t)", "b ∧ f"],
          meta: "~t",
          esFalacia: true, // ¡FALACIA! (no se puede demostrar)
          permiteFalacia: true,
          pista: "Intenta demostrarlo... y fíjate si te quedas sin reglas para llegar a «~t». Podría ser falacia.",
        },
        {
          nombre: "Ejemplo 6 del material",
          premisas: ["p → ~q", "p ∨ r", "r"],
          meta: "q",
          esFalacia: true, // ¡FALACIA!
          permiteFalacia: true,
          pista: "Si obtienes «~q» en vez de «q», sospecha que es una falacia.",
        },
        {
          nombre: "Ejemplo 3 del material",
          premisas: ["(s ∨ g) → p", "~a", "p → a"],
          meta: "~s",
          esFalacia: false,
          permiteFalacia: true,
          pista: "Encadena las implicaciones (Silogismo hipotético), aplica Modus Tollens, De Morgan y Simplificación.",
        },
      ],
    },

    // ========================================================================
    //  NIVEL 3 — Leyes de conjuntos (básicas)
    //  Un paso por reto. El jugador elige la transformación correcta; el motor
    //  la comprueba con la tabla de pertenencia. Las trampas NO son iguales.
    // ========================================================================
    {
      id: 3,
      modo: "conjuntos",
      titulo: "Leyes de conjuntos · Básico",
      descripcion:
        "Demuestra cada igualdad eligiendo la transformación válida. El programa lo comprueba con la tabla de pertenencia.",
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
                { ley: "Complemento", expr: "A'" },
                { ley: "Dominación", expr: "U" },
              ],
            },
          ],
        },
        {
          nombre: "Identidad (unión con vacío)",
          inicio: "A ∪ ∅",
          meta: "A",
          pista: "Unir con el conjunto vacío no agrega nada.",
          pasos: [
            {
              opciones: [
                { ley: "Identidad", expr: "A" },
                { ley: "Dominación", expr: "U" },
                { ley: "Complemento", expr: "∅" },
              ],
            },
          ],
        },
        {
          nombre: "Identidad (intersección con universo)",
          inicio: "A ∩ U",
          meta: "A",
          pista: "Intersecar con el universo deja el conjunto igual.",
          pasos: [
            {
              opciones: [
                { ley: "Identidad", expr: "A" },
                { ley: "Dominación", expr: "U" },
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
                { ley: "Identidad", expr: "A" },
                { ley: "Complemento (∩)", expr: "∅" },
              ],
            },
          ],
        },
        {
          nombre: "Idempotencia",
          inicio: "A ∩ A",
          meta: "A",
          pista: "Intersecar un conjunto consigo mismo lo deja igual.",
          pasos: [
            {
              opciones: [
                { ley: "Idempotencia", expr: "A" },
                { ley: "Complemento", expr: "∅" },
                { ley: "Dominación", expr: "U" },
              ],
            },
          ],
        },
      ],
    },

    // ========================================================================
    //  NIVEL 4 — Leyes de conjuntos (avanzado)
    //  De Morgan, distributiva e identidades combinadas (varios pasos).
    // ========================================================================
    {
      id: 4,
      modo: "conjuntos",
      titulo: "Leyes de conjuntos · Avanzado",
      descripcion:
        "Demuestra identidades más difíciles, algunas en varios pasos. Recuerda: el motor comprueba cada paso.",
      retos: [
        {
          nombre: "De Morgan (unión)",
          inicio: "(A ∪ B)'",
          meta: "A' ∩ B'",
          pista: "El complemento de una unión es la intersección de los complementos.",
          pasos: [
            {
              opciones: [
                { ley: "De Morgan", expr: "A' ∩ B'" },
                { ley: "De Morgan (incorrecto)", expr: "A' ∪ B'" },
                { ley: "Distributiva", expr: "A ∩ B" },
              ],
            },
          ],
        },
        {
          nombre: "De Morgan (intersección)",
          inicio: "(A ∩ B)'",
          meta: "A' ∪ B'",
          pista: "El complemento de una intersección es la unión de los complementos.",
          pasos: [
            {
              opciones: [
                { ley: "De Morgan", expr: "A' ∪ B'" },
                { ley: "De Morgan (incorrecto)", expr: "A' ∩ B'" },
                { ley: "Complemento", expr: "A ∪ B" },
              ],
            },
          ],
        },
        {
          nombre: "Distributiva",
          inicio: "A ∩ (B ∪ C)",
          meta: "(A ∩ B) ∪ (A ∩ C)",
          pista: "La intersección se reparte sobre la unión.",
          pasos: [
            {
              opciones: [
                { ley: "Distributiva", expr: "(A ∩ B) ∪ (A ∩ C)" },
                { ley: "Distributiva (incorrecto)", expr: "(A ∩ B) ∩ (A ∩ C)" },
                { ley: "Conmutativa", expr: "A ∪ (B ∩ C)" },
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
                { ley: "De Morgan (incorrecto)", expr: "(A')' ∩ (B')'" },
                { ley: "Complemento", expr: "A' ∪ B'" },
              ],
            },
            {
              opciones: [
                { ley: "Involución", expr: "A ∪ B" },
                { ley: "Complemento", expr: "(A ∪ B)'" },
                { ley: "De Morgan (incorrecto)", expr: "A' ∪ B'" },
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
