// ============================================================================
//  reglas-inferencia.js  —  LAS REGLAS DE INFERENCIA
//  Grupo 4 · "Constructor de Demostraciones"
//
//  ¿QUÉ HACE ESTE ARCHIVO?
//  Contiene el CATÁLOGO de reglas de inferencia (Modus Ponens, Modus Tollens,
//  Silogismo, etc.) y, por cada una, una función "aplicar" que:
//     - recibe las líneas (fórmulas) que el jugador seleccionó,
//     - y DEVUELVE la línea nueva que se obtiene al usar esa regla.
//  Si la regla NO se puede aplicar a esas líneas, devuelve una lista vacía.
//
//  SEGURIDAD MATEMÁTICA (doble verificación):
//  Cada línea nueva se comprueba además con el motor: el paso es válido sólo si
//     (líneas usadas)  →  (línea nueva)   es una TAUTOLOGÍA.
//  Así, aunque una regla tuviera un error, un paso inválido igual se detecta.
//
//  DETECCIÓN DE FALACIAS:
//  Un teorema es FALACIA si  (todas las premisas) → conclusión  NO es tautología
//  (justo como los Ejemplos 4 y 6 del PDF del curso).
//
//  Depende de motor.js.
// ============================================================================

(function (global) {
  "use strict";

  // Conseguir el motor: en el navegador ya existe (window.Motor); en Node lo
  // pedimos con require. Así este archivo funciona en los dos lados.
  const Motor =
    global.Motor ||
    (typeof require !== "undefined" ? require("./motor.js") : null);

  const igual = Motor.igualEstructural; // atajo para comparar dos árboles

  // Constructores cortos de nodos del árbol (para escribir menos):
  const noNodo = (x) => ({ tipo: "no", a: x });
  const yNodo = (a, b) => ({ tipo: "y", a: a, b: b });
  const oNodo = (a, b) => ({ tipo: "o", a: a, b: b });
  const impNodo = (a, b) => ({ tipo: "imp", a: a, b: b });

  // Quitar resultados repetidos (por estructura). Ej.: Simplificar p∧p da [p,p]→[p].
  function sinRepetidos(lista) {
    const salida = [];
    lista.forEach(function (n) {
      if (!salida.some((m) => igual(m, n))) salida.push(n);
    });
    return salida;
  }

  // ==========================================================================
  //  CATÁLOGO DE REGLAS
  //  Cada regla tiene:
  //    clave        : identificador corto
  //    nombre       : nombre para mostrar
  //    lineas       : cuántas líneas anteriores necesita (1 o 2)
  //    necesitaTermino : true sólo para Adición (hay que elegir qué agregar)
  //    descripcion  : explicación breve (se muestra como ayuda)
  //    aplicar(lineas, opciones) : devuelve un ARREGLO de líneas nuevas posibles
  // ==========================================================================
  const REGLAS = {
    // ---- Modus Ponens:  de  X→Y  y  X   se obtiene   Y ----
    MP: {
      clave: "MP",
      nombre: "Modus Ponens",
      lineas: 2,
      descripcion: "De «X → Y» y «X», se concluye «Y».",
      aplicar: function (ls) {
        const res = [];
        // Probamos las dos formas de emparejar las líneas:
        [
          [ls[0], ls[1]],
          [ls[1], ls[0]],
        ].forEach(function (par) {
          const imp = par[0],
            otra = par[1];
          if (imp.tipo === "imp" && igual(imp.a, otra)) res.push(imp.b);
        });
        return sinRepetidos(res);
      },
    },

    // ---- Modus Tollens:  de  X→Y  y  ¬Y   se obtiene   ¬X ----
    MT: {
      clave: "MT",
      nombre: "Modus Tollens",
      lineas: 2,
      descripcion: "De «X → Y» y «¬Y», se concluye «¬X».",
      aplicar: function (ls) {
        const res = [];
        [
          [ls[0], ls[1]],
          [ls[1], ls[0]],
        ].forEach(function (par) {
          const imp = par[0],
            otra = par[1];
          if (imp.tipo === "imp" && otra.tipo === "no" && igual(otra.a, imp.b))
            res.push(noNodo(imp.a));
        });
        return sinRepetidos(res);
      },
    },

    // ---- Silogismo hipotético:  de  X→Y  y  Y→Z   se obtiene   X→Z ----
    SH: {
      clave: "SH",
      nombre: "Silogismo hipotético",
      lineas: 2,
      descripcion: "De «X → Y» y «Y → Z», se concluye «X → Z».",
      aplicar: function (ls) {
        const res = [];
        [
          [ls[0], ls[1]],
          [ls[1], ls[0]],
        ].forEach(function (par) {
          const p = par[0],
            q = par[1];
          if (p.tipo === "imp" && q.tipo === "imp" && igual(p.b, q.a))
            res.push(impNodo(p.a, q.b));
        });
        return sinRepetidos(res);
      },
    },

    // ---- Silogismo disyuntivo:  de  X∨Y  y  ¬X   se obtiene   Y  (y viceversa) ----
    SD: {
      clave: "SD",
      nombre: "Silogismo disyuntivo",
      lineas: 2,
      descripcion: "De «X ∨ Y» y «¬X», se concluye «Y».",
      aplicar: function (ls) {
        const res = [];
        [
          [ls[0], ls[1]],
          [ls[1], ls[0]],
        ].forEach(function (par) {
          const disy = par[0],
            otra = par[1];
          if (disy.tipo === "o" && otra.tipo === "no") {
            if (igual(otra.a, disy.a)) res.push(disy.b); // niego el izquierdo → queda el derecho
            if (igual(otra.a, disy.b)) res.push(disy.a); // niego el derecho → queda el izquierdo
          }
        });
        return sinRepetidos(res);
      },
    },

    // ---- Simplificación:  de  X∧Y   se obtiene   X   (o   Y) ----
    SIMP: {
      clave: "SIMP",
      nombre: "Simplificación",
      lineas: 1,
      descripcion: "De «X ∧ Y», se concluye «X» (o «Y»).",
      aplicar: function (ls) {
        const l = ls[0];
        if (l.tipo === "y") return sinRepetidos([l.a, l.b]);
        return [];
      },
    },

    // ---- Adición:  de  X   se obtiene   X∨T   (hay que ELEGIR el término T) ----
    ADIC: {
      clave: "ADIC",
      nombre: "Adición",
      lineas: 1,
      necesitaTermino: true,
      descripcion: "De «X», se concluye «X ∨ T» (tú eliges qué agregar, T).",
      aplicar: function (ls, opciones) {
        if (!opciones || !opciones.termino) return [];
        return [oNodo(ls[0], opciones.termino)];
      },
    },

    // ---- Conjunción:  de  X  y  Y   se obtiene   X∧Y ----
    CONJ: {
      clave: "CONJ",
      nombre: "Conjunción",
      lineas: 2,
      descripcion: "De «X» y «Y», se concluye «X ∧ Y».",
      aplicar: function (ls) {
        return [yNodo(ls[0], ls[1])];
      },
    },

    // ---- Doble negación:  ¬¬X → X   (o, si no aplica,  X → ¬¬X) ----
    DN: {
      clave: "DN",
      nombre: "Doble negación",
      lineas: 1,
      descripcion: "«¬¬X» equivale a «X».",
      aplicar: function (ls) {
        const l = ls[0];
        if (l.tipo === "no" && l.a.tipo === "no") return [l.a.a]; // ¬¬X → X
        return [noNodo(noNodo(l))]; // X → ¬¬X
      },
    },

    // ---- Conmutativa:  X∨Y → Y∨X  ;  X∧Y → Y∧X ----
    CONM: {
      clave: "CONM",
      nombre: "Conmutativa",
      lineas: 1,
      descripcion: "El orden no importa: «X ∨ Y» = «Y ∨ X» (igual con ∧).",
      aplicar: function (ls) {
        const l = ls[0];
        if (l.tipo === "o") return [oNodo(l.b, l.a)];
        if (l.tipo === "y") return [yNodo(l.b, l.a)];
        return [];
      },
    },

    // ---- Contrapositiva:  X→Y → ¬Y→¬X ----
    CONTRA: {
      clave: "CONTRA",
      nombre: "Contrapositiva",
      lineas: 1,
      descripcion: "«X → Y» equivale a «¬Y → ¬X».",
      aplicar: function (ls) {
        const l = ls[0];
        if (l.tipo === "imp") return [impNodo(noNodo(l.b), noNodo(l.a))];
        return [];
      },
    },

    // ---- Implicación (equivalencia):  X→Y ↔ ¬X∨Y ----
    IMPL: {
      clave: "IMPL",
      nombre: "Implicación (equivalencia)",
      lineas: 1,
      descripcion: "«X → Y» equivale a «¬X ∨ Y».",
      aplicar: function (ls) {
        const l = ls[0];
        if (l.tipo === "imp") return [oNodo(noNodo(l.a), l.b)]; // X→Y → ¬X∨Y
        if (l.tipo === "o" && l.a.tipo === "no")
          return [impNodo(l.a.a, l.b)]; // ¬X∨Y → X→Y
        return [];
      },
    },

    // ---- De Morgan (equivalencia): ¬(X∨Y) = ¬X∧¬Y  ;  ¬(X∧Y) = ¬X∨¬Y ----
    DM: {
      clave: "DM",
      nombre: "De Morgan",
      lineas: 1,
      descripcion: "«¬(X ∨ Y)» = «¬X ∧ ¬Y» ; «¬(X ∧ Y)» = «¬X ∨ ¬Y».",
      aplicar: function (ls) {
        const l = ls[0];
        const res = [];
        // Hacia adelante: rompemos la negación de un grupo.
        if (l.tipo === "no" && l.a.tipo === "o")
          res.push(yNodo(noNodo(l.a.a), noNodo(l.a.b))); // ¬(X∨Y) → ¬X∧¬Y
        if (l.tipo === "no" && l.a.tipo === "y")
          res.push(oNodo(noNodo(l.a.a), noNodo(l.a.b))); // ¬(X∧Y) → ¬X∨¬Y
        // Hacia atrás: juntamos dos negaciones en la negación de un grupo.
        if (l.tipo === "y" && l.a.tipo === "no" && l.b.tipo === "no")
          res.push(noNodo(oNodo(l.a.a, l.b.a))); // ¬X∧¬Y → ¬(X∨Y)
        if (l.tipo === "o" && l.a.tipo === "no" && l.b.tipo === "no")
          res.push(noNodo(yNodo(l.a.a, l.b.a))); // ¬X∨¬Y → ¬(X∧Y)
        return sinRepetidos(res);
      },
    },
  };

  // ==========================================================================
  //  FUNCIONES DE APOYO PARA EL JUEGO
  // ==========================================================================

  // Doble verificación de un paso: ¿las líneas usadas IMPLICAN la línea nueva?
  // (Es la red de seguridad matemática mencionada arriba.)
  function pasoEsValido(lineasUsadas, lineaNueva) {
    return Motor.implicaTautologicamente(lineasUsadas, lineaNueva);
  }

  // ¿Ya alcanzamos la meta? Aceptamos cualquier forma LÓGICAMENTE equivalente
  // (por ejemplo, «b ∧ c» y «c ∧ b» cuentan como iguales).
  function metaAlcanzada(linea, meta) {
    return Motor.equivalentes(linea, meta);
  }

  // ¿El teorema es una FALACIA? (las premisas NO implican la conclusión)
  function esFalacia(premisas, conclusion) {
    return !Motor.implicaTautologicamente(premisas, conclusion);
  }

  // PISTA: busca automáticamente un paso válido nuevo, probando las reglas
  // disponibles sobre las líneas que ya existen. Devuelve el primero que
  // encuentra (o null). Se salta Adición porque requiere elegir un término.
  //   lineas          : arreglo de árboles (las líneas actuales)
  //   reglasDisponibles : arreglo de claves, p.ej. ["MP","SIMP","CONJ"]
  //   meta            : árbol de la conclusión (para preferir un paso ganador)
  function sugerirPaso(lineas, reglasDisponibles, meta) {
    let respaldo = null;
    for (const clave of reglasDisponibles) {
      const regla = REGLAS[clave];
      if (!regla || regla.necesitaTermino) continue; // saltar Adición
      // Generar las combinaciones de líneas del tamaño que pide la regla:
      const combos =
        regla.lineas === 1
          ? lineas.map((_, i) => [i])
          : parejas(lineas.length);
      for (const combo of combos) {
        const seleccion = combo.map((i) => lineas[i]);
        const resultados = regla.aplicar(seleccion);
        for (const r of resultados) {
          const esNueva = !lineas.some((l) => igual(l, r));
          if (esNueva && pasoEsValido(seleccion, r)) {
            const paso = { regla: clave, indices: combo, resultado: r };
            if (meta && metaAlcanzada(r, meta)) return paso; // ¡paso ganador!
            if (!respaldo) respaldo = paso;
          }
        }
      }
    }
    return respaldo;
  }

  // Todas las parejas de índices distintos (ordenadas) de una lista de tamaño n.
  function parejas(n) {
    const out = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) if (i !== j) out.push([i, j]);
    return out;
  }

  // ==========================================================================
  //  Publicar para los demás archivos
  // ==========================================================================
  const Reglas = {
    REGLAS: REGLAS,
    pasoEsValido: pasoEsValido,
    metaAlcanzada: metaAlcanzada,
    esFalacia: esFalacia,
    sugerirPaso: sugerirPaso,
  };

  global.Reglas = Reglas;
  if (typeof module !== "undefined" && module.exports) module.exports = Reglas;
})(typeof window !== "undefined" ? window : globalThis);
