// ============================================================================
//  motor.js  —  EL MOTOR MATEMÁTICO  (el corazón del proyecto)
//  Grupo 4 · "Constructor de Demostraciones"
//
//  ¿QUÉ HACE ESTE ARCHIVO?
//  Es un "evaluador de expresiones booleanas". En palabras simples:
//    1. Recibe una fórmula escrita como texto  (ej.  "p → ~q"  o  "(A∪B)'").
//    2. La convierte en un ÁRBOL (una estructura que la computadora entiende).
//    3. Puede calcular su TABLA DE VERDAD (probar TODAS las combinaciones de V/F).
//    4. Con eso responde tres preguntas matemáticas clave:
//         - ¿Es una TAUTOLOGÍA?  (¿es Verdadera en todos los casos?)
//         - ¿Dos fórmulas son EQUIVALENTES? (¿tienen la misma tabla?)
//         - ¿Unas premisas IMPLICAN una conclusión? (¿premisas → conclusión es tautología?)
//
//  ¿POR QUÉ ES IMPORTANTE PARA LA DEFENSA?
//  Usa EXACTAMENTE el método del material del curso (PDF "Reglas de Inferencia"):
//        «P ⇒ Q si y sólo si P → Q es una tautología».
//  Así, el juego no tiene "respuestas guardadas": REALMENTE comprueba la lógica.
//
//  DETALLE ELEGANTE: los conjuntos y la lógica son la MISMA álgebra (álgebra de
//  Boole). Por eso un solo motor sirve para los dos temas del Grupo 4:
//        unión  (∪)  ≡  disyunción (∨)
//        intersección (∩)  ≡  conjunción (∧)
//        complemento (A')  ≡  negación (¬A)
//        conjunto vacío (∅) ≡ Falso   ·   universo (U) ≡ Verdadero
//  Un conjunto se representa por su "pertenencia": para cada elemento, ¿está o no
//  está? (V/F). Dos conjuntos son iguales si tienen la misma tabla de pertenencia.
//
//  NOTA TÉCNICA: este archivo son FUNCIONES PURAS (matemática). No toca la
//  pantalla (eso lo hace app.js). Así se puede entender y probar por separado.
// ============================================================================

(function (global) {
  "use strict";

  // ==========================================================================
  //  PARTE 1 — NORMALIZAR EL TEXTO
  //  Aceptamos varias formas de escribir el mismo símbolo (por comodidad) y las
  //  convertimos a un símbolo único. Ejemplo: "->" y "⇒" se vuelven "→".
  // ==========================================================================
  function normalizar(texto) {
    return String(texto)
      // Primero los símbolos de DOS o más caracteres (para no romperlos):
      .replace(/<->|<=>|⇔/g, "↔") // doble implicación
      .replace(/->|=>|⇒/g, "→"); // implicación
  }

  // ==========================================================================
  //  PARTE 2 — TOKENIZADOR (partir el texto en "piezas")
  //  Convierte  "p → ~q"  en una lista de piezas:  [var p] [imp] [no] [var q]
  //  A cada tipo de símbolo le damos una etiqueta ('t' = tipo de token).
  // ==========================================================================

  // Conjuntos de símbolos equivalentes para cada operación:
  const SIM_NO = ["~", "¬", "∼", "!"]; // negación / complemento (prefijo)
  const SIM_COMP = ["'", "’", "ᶜ"]; // complemento de conjunto (va DESPUÉS: A')
  const SIM_Y = ["∧", "&", "*", "∩", "·"]; // conjunción / intersección
  const SIM_O = ["∨", "|", "+", "∪"]; // disyunción / unión
  const SIM_VERDAD = ["V", "U", "1", "⊤"]; // constante Verdadero / Universo
  const SIM_FALSO = ["F", "∅", "0", "⊥"]; // constante Falso / conjunto vacío

  function tokenizar(texto) {
    const tokens = [];
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];

      if (c === " " || c === "\t" || c === "\n") continue; // ignorar espacios
      else if (c === "(") tokens.push({ t: "(" });
      else if (c === ")") tokens.push({ t: ")" });
      else if (SIM_NO.includes(c)) tokens.push({ t: "no" });
      else if (SIM_COMP.includes(c)) tokens.push({ t: "comp" });
      else if (SIM_Y.includes(c)) tokens.push({ t: "y" });
      else if (SIM_O.includes(c)) tokens.push({ t: "o" });
      else if (c === "→") tokens.push({ t: "imp" });
      else if (c === "↔") tokens.push({ t: "sii" });
      else if (SIM_VERDAD.includes(c)) tokens.push({ t: "const", v: true });
      else if (SIM_FALSO.includes(c)) tokens.push({ t: "const", v: false });
      else if (/[a-zA-Z]/.test(c)) tokens.push({ t: "var", nombre: c });
      else throw new Error("Símbolo no reconocido: '" + c + "'");
    }
    return tokens;
  }

  // ==========================================================================
  //  PARTE 3 — ANALIZADOR (parser): de la lista de piezas al ÁRBOL
  //  Es un "analizador descendente recursivo". Respeta la PRECEDENCIA
  //  (qué operación se agrupa primero), de mayor a menor fuerza:
  //        ¬  (más fuerte)  >  ∧  >  ∨  >  →  >  ↔  (más débil)
  //
  //  Los nodos del árbol tienen esta forma:
  //     { tipo:'var',   nombre:'p' }
  //     { tipo:'const', valor:true/false }
  //     { tipo:'no',    a: ... }
  //     { tipo:'y',     a: ..., b: ... }   (∧ / ∩)
  //     { tipo:'o',     a: ..., b: ... }   (∨ / ∪)
  //     { tipo:'imp',   a: ..., b: ... }   (→)
  //     { tipo:'sii',   a: ..., b: ... }   (↔)
  // ==========================================================================
  function analizar(texto) {
    const tokens = tokenizar(normalizar(texto));
    let pos = 0; // posición actual dentro de la lista de tokens

    function ver() {
      return tokens[pos];
    } // mirar el token actual sin avanzar
    function comer(tipo) {
      // consumir el token actual (y verificar que sea el esperado, si se pide)
      const tk = tokens[pos];
      if (!tk) throw new Error("Fórmula incompleta: '" + texto + "'");
      if (tipo && tk.t !== tipo)
        throw new Error("Se esperaba '" + tipo + "' en: '" + texto + "'");
      pos++;
      return tk;
    }

    // ↔ (el más débil): se agrupa al final
    function pSii() {
      let izq = pImp();
      while (ver() && ver().t === "sii") {
        comer("sii");
        izq = { tipo: "sii", a: izq, b: pImp() };
      }
      return izq;
    }
    // → (asociativo por la derecha:  p→q→r  =  p→(q→r) )
    function pImp() {
      const izq = pO();
      if (ver() && ver().t === "imp") {
        comer("imp");
        return { tipo: "imp", a: izq, b: pImp() };
      }
      return izq;
    }
    // ∨ / ∪
    function pO() {
      let izq = pY();
      while (ver() && ver().t === "o") {
        comer("o");
        izq = { tipo: "o", a: izq, b: pY() };
      }
      return izq;
    }
    // ∧ / ∩
    function pY() {
      let izq = pNo();
      while (ver() && ver().t === "y") {
        comer("y");
        izq = { tipo: "y", a: izq, b: pNo() };
      }
      return izq;
    }
    // ¬ (prefijo). Permite negaciones seguidas: ~~p
    function pNo() {
      if (ver() && ver().t === "no") {
        comer("no");
        return { tipo: "no", a: pNo() };
      }
      return pAtomo();
    }
    // átomo: variable, constante, o (paréntesis). Además el complemento
    // POSTFIJO de conjuntos: A'  se lee como "no A".
    function pAtomo() {
      const tk = ver();
      let nodo;
      if (!tk) throw new Error("Fórmula incompleta: '" + texto + "'");

      if (tk.t === "(") {
        comer("(");
        nodo = pSii();
        comer(")");
      } else if (tk.t === "var") {
        comer("var");
        nodo = { tipo: "var", nombre: tk.nombre };
      } else if (tk.t === "const") {
        comer("const");
        nodo = { tipo: "const", valor: tk.v };
      } else {
        throw new Error("Token inesperado '" + tk.t + "' en: '" + texto + "'");
      }

      // Complemento postfijo:  A'  ,  (A∪B)'  ,  A''  (doble complemento)
      while (ver() && ver().t === "comp") {
        comer("comp");
        nodo = { tipo: "no", a: nodo };
      }
      return nodo;
    }

    const arbol = pSii();
    if (pos < tokens.length)
      throw new Error("Sobran símbolos en: '" + texto + "'");
    return arbol;
  }

  // ==========================================================================
  //  PARTE 4 — EVALUAR el árbol con valores concretos de V/F
  //  'asignacion' es un objeto tipo  { p:true, q:false }  que dice cuánto vale
  //  cada variable. La función devuelve true o false.
  // ==========================================================================
  function evaluar(nodo, asignacion) {
    switch (nodo.tipo) {
      case "var":
        return asignacion[nodo.nombre];
      case "const":
        return nodo.valor;
      case "no":
        return !evaluar(nodo.a, asignacion);
      case "y":
        return evaluar(nodo.a, asignacion) && evaluar(nodo.b, asignacion);
      case "o":
        return evaluar(nodo.a, asignacion) || evaluar(nodo.b, asignacion);
      case "imp": // p → q  es Falso SOLO cuando p=V y q=F ; equivale a  ¬p ∨ q
        return !evaluar(nodo.a, asignacion) || evaluar(nodo.b, asignacion);
      case "sii": // p ↔ q  es Verdadero cuando ambos valen lo mismo
        return evaluar(nodo.a, asignacion) === evaluar(nodo.b, asignacion);
      default:
        throw new Error("Nodo desconocido: " + nodo.tipo);
    }
  }

  // ==========================================================================
  //  PARTE 5 — VARIABLES de una fórmula (en orden alfabético, sin repetir)
  // ==========================================================================
  function variablesDe(nodo, conjunto) {
    conjunto = conjunto || new Set();
    if (nodo.tipo === "var") conjunto.add(nodo.nombre);
    else if (nodo.tipo === "no") variablesDe(nodo.a, conjunto);
    else if (nodo.a && nodo.b) {
      variablesDe(nodo.a, conjunto);
      variablesDe(nodo.b, conjunto);
    }
    return Array.from(conjunto).sort();
  }

  // ==========================================================================
  //  PARTE 6 — TABLA DE VERDAD  (el "cerebro" del motor)
  //  Si hay n variables, hay 2^n combinaciones posibles de V/F. Las recorremos
  //  TODAS con un ciclo (aquí se usan ARREGLOS, CICLOS y OPERACIONES BINARIAS,
  //  contenidos de Fundamentos de Programación).
  //
  //  Truco: el número 'i' en binario nos da directamente una combinación.
  //  Ej.: con 2 variables, i=0→FF, i=1→FV, i=2→VF, i=3→VV.
  //
  //  Devuelve:  { variables:[...], filas:[ { asignacion:{...}, valor:bool }, ... ] }
  // ==========================================================================
  function tablaDeVerdad(nodo) {
    const variables = variablesDe(nodo);
    const n = variables.length;
    const filas = [];

    const total = Math.pow(2, n); // 2^n combinaciones
    for (let i = 0; i < total; i++) {
      const asignacion = {};
      for (let j = 0; j < n; j++) {
        // El bit j-ésimo de 'i' decide si esa variable es V (1) o F (0):
        const bit = (i >> (n - 1 - j)) & 1;
        asignacion[variables[j]] = bit === 1;
      }
      filas.push({ asignacion: asignacion, valor: evaluar(nodo, asignacion) });
    }
    return { variables: variables, filas: filas };
  }

  // ==========================================================================
  //  PARTE 7 — PREGUNTAS MATEMÁTICAS que responde el motor
  // ==========================================================================

  // ¿Es TAUTOLOGÍA? → Verdadera en TODAS las filas de su tabla.
  function esTautologia(nodo) {
    return tablaDeVerdad(nodo).filas.every(function (fila) {
      return fila.valor === true;
    });
  }

  // ¿Es CONTRADICCIÓN? → Falsa en todas las filas.
  function esContradiccion(nodo) {
    return tablaDeVerdad(nodo).filas.every(function (fila) {
      return fila.valor === false;
    });
  }

  // ¿Son EQUIVALENTES dos fórmulas? → misma respuesta en TODAS las combinaciones.
  // (Se usa tanto para lógica como para IGUALDAD DE CONJUNTOS por pertenencia.)
  function equivalentes(nodoA, nodoB) {
    // Consideramos TODAS las variables que aparecen en cualquiera de las dos.
    const vars = Array.from(
      new Set(variablesDe(nodoA).concat(variablesDe(nodoB)))
    ).sort();
    const n = vars.length;
    const total = Math.pow(2, n);
    for (let i = 0; i < total; i++) {
      const asignacion = {};
      for (let j = 0; j < n; j++) {
        asignacion[vars[j]] = ((i >> (n - 1 - j)) & 1) === 1;
      }
      if (evaluar(nodoA, asignacion) !== evaluar(nodoB, asignacion)) {
        return false; // encontramos una fila donde difieren → NO equivalentes
      }
    }
    return true;
  }

  // ¿Las premisas IMPLICAN la conclusión?
  // Método del curso: es válido si  (premisa1 ∧ premisa2 ∧ ...) → conclusión
  // es una TAUTOLOGÍA. 'premisas' es un arreglo de árboles.
  function implicaTautologicamente(premisas, conclusion) {
    if (!premisas || premisas.length === 0) {
      return esTautologia(conclusion);
    }
    // Unir todas las premisas con ∧:
    let antecedente = premisas[0];
    for (let k = 1; k < premisas.length; k++) {
      antecedente = { tipo: "y", a: antecedente, b: premisas[k] };
    }
    const implicacion = { tipo: "imp", a: antecedente, b: conclusion };
    return esTautologia(implicacion);
  }

  // ==========================================================================
  //  PARTE 8 — Comparar árboles y volver a texto
  // ==========================================================================

  // ¿Dos árboles tienen EXACTAMENTE la misma forma? (misma estructura y variables)
  function igualEstructural(a, b) {
    if (a.tipo !== b.tipo) return false;
    if (a.tipo === "var") return a.nombre === b.nombre;
    if (a.tipo === "const") return a.valor === b.valor;
    if (a.tipo === "no") return igualEstructural(a.a, b.a);
    return igualEstructural(a.a, b.a) && igualEstructural(a.b, b.b);
  }

  // Precedencia (fuerza) de cada operador, para poner paréntesis sólo si hacen falta.
  const FUERZA = { sii: 1, imp: 2, o: 3, y: 4, no: 5, comp: 5, var: 9, const: 9 };

  // Convertir el árbol DE VUELTA a texto legible.
  //  modo 'logica'   → usa  ¬  ∧  ∨  →  ↔   y constantes V / F
  //  modo 'conjuntos'→ usa  '  ∩  ∪            y constantes U / ∅
  function aTexto(nodo, modo) {
    modo = modo || "logica";
    const S =
      modo === "conjuntos"
        ? { y: " ∩ ", o: " ∪ ", imp: " → ", sii: " ↔ ", V: "U", F: "∅" }
        : { y: " ∧ ", o: " ∨ ", imp: " → ", sii: " ↔ ", V: "V", F: "F" };

    function envolver(hijo, fuerzaPadre) {
      const s = ir(hijo);
      return FUERZA[hijo.tipo] < fuerzaPadre ? "(" + s + ")" : s;
    }
    function ir(n) {
      switch (n.tipo) {
        case "var":
          return n.nombre;
        case "const":
          return n.valor ? S.V : S.F;
        case "no":
          if (modo === "conjuntos") {
            // complemento postfijo:  A'  ,  (A∪B)'
            return envolver(n.a, FUERZA.no) + "'";
          }
          return "¬" + envolver(n.a, FUERZA.no);
        case "y":
          return envolver(n.a, FUERZA.y) + S.y + envolver(n.b, FUERZA.y);
        case "o":
          return envolver(n.a, FUERZA.o) + S.o + envolver(n.b, FUERZA.o);
        case "imp":
          return envolver(n.a, FUERZA.imp + 1) + S.imp + envolver(n.b, FUERZA.imp);
        case "sii":
          return envolver(n.a, FUERZA.sii + 1) + S.sii + envolver(n.b, FUERZA.sii);
      }
    }
    return ir(nodo);
  }

  // ==========================================================================
  //  PARTE 9 — Publicar el motor para que los demás archivos lo usen
  //  En el navegador queda como  window.Motor
  //  En Node (para las pruebas) queda como  module.exports
  // ==========================================================================
  const Motor = {
    normalizar: normalizar,
    analizar: analizar,
    evaluar: evaluar,
    variablesDe: variablesDe,
    tablaDeVerdad: tablaDeVerdad,
    esTautologia: esTautologia,
    esContradiccion: esContradiccion,
    equivalentes: equivalentes,
    implicaTautologicamente: implicaTautologicamente,
    igualEstructural: igualEstructural,
    aTexto: aTexto,
  };

  global.Motor = Motor;
  if (typeof module !== "undefined" && module.exports) module.exports = Motor;
})(typeof window !== "undefined" ? window : globalThis);
