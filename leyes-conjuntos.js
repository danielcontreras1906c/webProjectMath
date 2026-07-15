// ============================================================================
//  leyes-conjuntos.js  —  LAS LEYES DEL ÁLGEBRA DE CONJUNTOS
//  Grupo 4 · "Constructor de Demostraciones"
//
//  ¿QUÉ HACE ESTE ARCHIVO?
//  Sirve para DEMOSTRAR identidades de conjuntos (ej.  (A∪B)' = A'∩B' ).
//  La idea clave es representar cada conjunto por su PERTENENCIA:
//     para un elemento cualquiera, ¿pertenece a A? ¿a B? ¿a C?  (V/F)
//  Con eso, una expresión de conjuntos se comporta como una fórmula lógica:
//        A ∪ B   →   A ∨ B        (unión = disyunción)
//        A ∩ B   →   A ∧ B        (intersección = conjunción)
//        A'      →   ¬A           (complemento = negación)
//        ∅ = Falso     U = Verdadero
//
//  Entonces DOS CONJUNTOS SON IGUALES si tienen la MISMA TABLA DE PERTENENCIA
//  (misma respuesta de "pertenece / no pertenece" para todas las regiones).
//  Esa comprobación la hace el motor (misma idea que una tabla de verdad).
//
//  Gracias a esto el juego NO tiene "respuestas guardadas": cuando el jugador
//  elige una transformación, el programa COMPRUEBA de verdad si es correcta.
//  Las opciones-trampa son expresiones que NO son iguales, y el motor las detecta.
//
//  Depende de motor.js.
// ============================================================================

(function (global) {
  "use strict";

  const Motor =
    global.Motor ||
    (typeof require !== "undefined" ? require("./motor.js") : null);

  // ==========================================================================
  //  CATÁLOGO DE LEYES (para mostrar en pantalla y como referencia de estudio)
  //  Tomado de la lámina "Leyes del Álgebra de Conjuntos".
  // ==========================================================================
  const LEYES = [
    { nombre: "Idempotencia", forma: "A ∪ A = A ,  A ∩ A = A" },
    // La lámina del curso clasifica las CUATRO formas como ley de IDENTIDAD
    // (2a-2d), incluidas A ∪ U = U y A ∩ ∅ = ∅. (En otros libros esas dos
    // últimas se llaman "dominación", pero aquí seguimos la lámina.)
    {
      nombre: "Identidad",
      forma: "A ∪ ∅ = A ,  A ∪ U = U ,  A ∩ U = A ,  A ∩ ∅ = ∅",
    },
    { nombre: "Involución", forma: "(A')' = A" },
    { nombre: "Complemento", forma: "A' ∪ A = U ,  A' ∩ A = ∅" },
    { nombre: "De Morgan", forma: "(A ∪ B)' = A' ∩ B' ,  (A ∩ B)' = A' ∪ B'" },
    { nombre: "Conmutativa", forma: "A ∪ B = B ∪ A ,  A ∩ B = B ∩ A" },
    {
      nombre: "Asociativa",
      forma: "(A ∪ B) ∪ C = A ∪ (B ∪ C) ,  (A ∩ B) ∩ C = A ∩ (B ∩ C)",
    },
    {
      nombre: "Distributiva",
      forma:
        "A ∪ (B ∩ C) = (A ∪ B) ∩ (A ∪ C) ,  A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C)",
    },
  ];

  // ==========================================================================
  //  VALIDAR UNA TRANSFORMACIÓN
  //  Recibe dos expresiones de conjuntos como TEXTO. Devuelve true si son
  //  IGUALES (misma tabla de pertenencia). Este es el "juez" del modo conjuntos.
  // ==========================================================================
  function validarTransformacion(textoAnterior, textoNuevo) {
    const a = Motor.analizar(textoAnterior);
    const b = Motor.analizar(textoNuevo);
    return Motor.equivalentes(a, b);
  }

  // ¿La expresión actual ya es (idéntica a) la meta que queríamos demostrar?
  // Usamos igualdad de FORMA para saber cuándo terminó la demostración.
  function esMeta(textoActual, textoMeta) {
    return Motor.igualEstructural(
      Motor.analizar(textoActual),
      Motor.analizar(textoMeta)
    );
  }

  // ==========================================================================
  //  TABLA DE PERTENENCIA  (para MOSTRAR la comprobación en pantalla)
  //  Cada fila es una "región" del diagrama de Venn: dice, para un elemento,
  //  a qué conjuntos base pertenece (V) o no (F), y si al final pertenece a la
  //  expresión. Comparar dos de estas tablas es "demostrar" la igualdad.
  // ==========================================================================
  function tablaPertenencia(texto) {
    const arbol = Motor.analizar(texto);
    const tabla = Motor.tablaDeVerdad(arbol);
    // La devolvemos tal cual: { variables:['A','B',...], filas:[{asignacion,valor}] }
    return tabla;
  }

  // Compara dos expresiones y devuelve una tabla lado a lado (útil para la
  // pantalla de "ver comprobación"): para cada región, el valor de cada una y
  // si coinciden. Si todas coinciden, las expresiones son iguales.
  function compararPertenencia(textoIzq, textoDer) {
    const izq = Motor.analizar(textoIzq);
    const der = Motor.analizar(textoDer);
    const variables = Array.from(
      new Set(Motor.variablesDe(izq).concat(Motor.variablesDe(der)))
    ).sort();
    const n = variables.length;
    const filas = [];
    let todasCoinciden = true;
    for (let i = 0; i < Math.pow(2, n); i++) {
      const asignacion = {};
      for (let j = 0; j < n; j++) {
        asignacion[variables[j]] = ((i >> (n - 1 - j)) & 1) === 1;
      }
      const vIzq = Motor.evaluar(izq, asignacion);
      const vDer = Motor.evaluar(der, asignacion);
      if (vIzq !== vDer) todasCoinciden = false;
      filas.push({
        asignacion: asignacion,
        izq: vIzq,
        der: vDer,
        coinciden: vIzq === vDer,
      });
    }
    return { variables: variables, filas: filas, iguales: todasCoinciden };
  }

  // ==========================================================================
  //  Publicar para los demás archivos
  // ==========================================================================
  const Conjuntos = {
    LEYES: LEYES,
    validarTransformacion: validarTransformacion,
    esMeta: esMeta,
    tablaPertenencia: tablaPertenencia,
    compararPertenencia: compararPertenencia,
  };

  global.Conjuntos = Conjuntos;
  if (typeof module !== "undefined" && module.exports)
    module.exports = Conjuntos;
})(typeof window !== "undefined" ? window : globalThis);
