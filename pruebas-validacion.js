// ============================================================================
//  pruebas-validacion.js  —  PRUEBAS AUTOMÁTICAS DE LOS DATOS DEL JUEGO
//  Grupo 4 · "Constructor de Demostraciones"
//
//  ¿QUÉ HACE ESTE ARCHIVO?
//  Comprueba, usando el MISMO motor del juego, que los datos de retos.js estén
//  bien construidos:
//    · Cada pregunta del quiz tiene EXACTAMENTE UNA opción correcta.
//    · Los Ejemplos 4 y 6 del PDF son falacias de verdad (no tautologías).
//    · Cada paso de conjuntos tiene EXACTAMENTE UNA transformación equivalente
//      y la cadena de pasos llega a la meta.
//
//  ¿CÓMO SE CORRE?  Desde esta carpeta, en una terminal:
//        node pruebas-validacion.js
//  Si todo está bien imprime "TODO CORRECTO" y termina con código 0.
//
//  (Este archivo NO lo usa el navegador: es sólo para probar. Por eso los
//   módulos del proyecto también se exportan con module.exports.)
// ============================================================================
"use strict";

const Motor = require("./motor.js");
const Reglas = require("./reglas-inferencia.js");
const Conjuntos = require("./leyes-conjuntos.js");
const NIVELES = require("./retos.js");

let errores = 0;
function ok(msg) {
  console.log("  ✔ " + msg);
}
function mal(msg) {
  errores++;
  console.log("  ✘ ERROR: " + msg);
}

// Réplica de la lógica del juego (app.js) para preguntas tipo "regla":
// ¿la regla 'clave' aplicada a las premisas produce exactamente la conclusión?
function reglaProduce(clave, reto) {
  const r = Reglas.REGLAS[clave];
  if (!r) return false;
  const prem = reto.premisas.map(Motor.analizar);
  const concl = Motor.analizar(reto.conclusion);
  if (r.necesitaTermino) {
    // Adición: produce X ∨ T a partir de X (T es libre).
    return (
      prem.length === 1 &&
      concl.tipo === "o" &&
      Motor.igualEstructural(concl.a, prem[0])
    );
  }
  if (r.lineas !== prem.length) return false;
  let res = r.aplicar(prem);
  if (r.lineas === 2) res = res.concat(r.aplicar([prem[1], prem[0]]));
  return res.some((x) => Motor.igualEstructural(x, concl));
}

// El mismo "juez" del quiz que usa app.js.
function esOpcionCorrecta(reto, opcion) {
  if (reto.tipo === "conclusion") {
    const prem = reto.premisas.map(Motor.analizar);
    return Motor.implicaTautologicamente(prem, Motor.analizar(opcion.texto));
  }
  if (reto.tipo === "validez") {
    const prem = reto.premisas.map(Motor.analizar);
    const valido = Motor.implicaTautologicamente(
      prem,
      Motor.analizar(reto.conclusion)
    );
    return (opcion.texto === "Válido") === valido;
  }
  return reglaProduce(opcion.regla, reto);
}

for (const niv of NIVELES) {
  console.log("\nNivel " + niv.id + " (" + niv.modo + "): " + niv.titulo);

  if (niv.modo === "quiz") {
    for (const reto of niv.retos) {
      const correctas = reto.opciones.filter((op) => esOpcionCorrecta(reto, op));
      const etiqueta = "«" + reto.nombre + "» (" + reto.tipo + ")";
      if (correctas.length === 1) {
        ok(etiqueta + " → correcta: «" + (correctas[0].texto || correctas[0].regla) + "»");
      } else {
        mal(etiqueta + " tiene " + correctas.length + " opciones correctas");
      }
      // Las preguntas de validez de los Ejemplos 4 y 6 deben ser FALACIAS.
      if (reto.tipo === "validez" && /Ejemplo [46]/.test(reto.nombre)) {
        const prem = reto.premisas.map(Motor.analizar);
        if (Motor.implicaTautologicamente(prem, Motor.analizar(reto.conclusion)))
          mal(etiqueta + " debería ser falacia y el motor dice que es válido");
        else ok(etiqueta + " confirmado como FALACIA por el motor");
      }
    }
  } else {
    for (const reto of niv.retos) {
      let actual = reto.inicio;
      const camino = [actual];
      let bien = true;
      for (let p = 0; p < reto.pasos.length; p++) {
        const paso = reto.pasos[p];
        const equivalentes = paso.opciones.filter((op) =>
          Conjuntos.validarTransformacion(actual, op.expr)
        );
        if (equivalentes.length !== 1) {
          mal("«" + reto.nombre + "» paso " + (p + 1) + " tiene " +
            equivalentes.length + " opciones equivalentes a «" + actual + "»");
          bien = false;
          break;
        }
        actual = equivalentes[0].expr;
        camino.push(actual);
      }
      if (bien) {
        if (Conjuntos.esMeta(actual, reto.meta)) {
          ok("«" + reto.nombre + "»: " + camino.join("  →  ") + "  (llega a la meta)");
        } else {
          mal("«" + reto.nombre + "» termina en «" + actual +
            "» pero la meta es «" + reto.meta + "»");
        }
      }
    }
  }
}

console.log(
  "\n" + (errores === 0
    ? "TODO CORRECTO ✅ (todas las preguntas tienen exactamente una respuesta válida)"
    : errores + " ERROR(ES) ❌")
);
process.exit(errores === 0 ? 0 : 1);
