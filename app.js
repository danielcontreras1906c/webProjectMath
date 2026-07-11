// ============================================================================
//  app.js  —  EL JUEGO (dibuja las pantallas y maneja la interacción)
//  Grupo 4 · "Constructor de Demostraciones"
//
//  ¿QUÉ HACE ESTE ARCHIVO?
//  Es el "director de orquesta". Usa el motor, las reglas, las leyes y los datos
//  para armar la experiencia:
//     · Dibuja las pantallas (inicio, juego, victoria) dentro de <div id="app">.
//     · Maneja los clics del usuario (elegir regla, aplicar, pistas, etc.).
//     · Lleva el puntaje, la racha y guarda el MEJOR puntaje con localStorage.
//     · Muestra las fórmulas con KaTeX (con respaldo si KaTeX no cargara).
//
//  IDEA CLAVE DE PROGRAMACIÓN: hay UN objeto "estado" con toda la información
//  del juego, y UNA función "render()" que vuelve a dibujar la pantalla según
//  ese estado. Cuando algo cambia, actualizamos el estado y llamamos a render().
//  (Es el mismo principio que usan librerías modernas como React, pero a mano.)
//
//  Depende de: motor.js, reglas-inferencia.js, leyes-conjuntos.js, retos.js, KaTeX.
// ============================================================================

(function () {
  "use strict";

  const REGLAS = Reglas.REGLAS; // atajo al catálogo de reglas de inferencia
  const CLAVE_MEJOR = "constructor_demostraciones_mejor"; // clave de localStorage

  // ==========================================================================
  //  UTILIDADES
  // ==========================================================================

  // Escapar texto para insertarlo sin riesgo dentro del HTML.
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // Convertir nuestra notación (∧ ∨ ¬ → ∪ ∩ ' ∅) a LaTeX, que es lo que KaTeX lee.
  function aLatex(t) {
    return String(t)
      .replace(/↔/g, " \\leftrightarrow ")
      .replace(/→|->/g, " \\to ")
      .replace(/∧/g, " \\wedge ")
      .replace(/∨/g, " \\vee ")
      .replace(/∩/g, " \\cap ")
      .replace(/∪/g, " \\cup ")
      .replace(/¬|~/g, "\\neg ")
      .replace(/∅/g, "\\varnothing ")
      .replace(/∴/g, "\\therefore ");
  }

  // Dibujar una fórmula bonita con KaTeX. Si KaTeX no está, usamos el texto tal
  // cual (respaldo). Así la app NUNCA se rompe en la presentación.
  function mate(t) {
    if (window.katex) {
      try {
        return window.katex.renderToString(aLatex(t), { throwOnError: false });
      } catch (e) {
        /* si algo falla, caemos al respaldo de abajo */
      }
    }
    return '<span class="mate-fallback">' + esc(t) + "</span>";
  }

  // Leer / guardar el mejor puntaje (localStorage = memoria del navegador).
  // Va dentro de try/catch porque algunos navegadores BLOQUEAN localStorage
  // cuando la página se abre con doble clic (file://) o en modo privado. Si eso
  // pasa, el juego sigue funcionando igual (solo no recuerda el mejor puntaje).
  function leerMejor() {
    try {
      return parseInt(localStorage.getItem(CLAVE_MEJOR) || "0", 10) || 0;
    } catch (e) {
      return 0;
    }
  }
  function guardarMejor(valor) {
    try {
      localStorage.setItem(CLAVE_MEJOR, String(valor));
    } catch (e) {
      /* sin problema: simplemente no se guarda */
    }
  }

  // ==========================================================================
  //  ESTADO DEL JUEGO (toda la información en un solo lugar)
  // ==========================================================================
  const estado = {
    pantalla: "inicio", // 'inicio' | 'inferencia' | 'conjuntos' | 'victoria'
    nivelIndex: 0,
    retoIndex: 0,
    puntos: 0,
    racha: 0,
    mejor: leerMejor(),
    aviso: null, // { tipo:'ok'|'error'|'info', texto:'...' }
    modal: false, // mostrar el tutorial

    // --- modo inferencia ---
    lineas: [], // [{ arbol, texto, just }]
    seleccion: [], // índices de líneas seleccionadas
    reglaSel: null, // clave de la regla elegida
    pendientes: null, // { tipo:'resultado'|'termino', lista:[...] }
    terminos: [], // términos candidatos para Adición
    verVerdad: false,

    // --- modo conjuntos ---
    actualExpr: "", // expresión actual
    pasoIndex: 0,
    comparacion: null, // tabla de comprobación a mostrar
    verPertenencia: false,

    // --- victoria ---
    motivoVictoria: "",
    bonus: 0,
  };

  function nivelActual() {
    return NIVELES[estado.nivelIndex];
  }
  function retoActual() {
    return nivelActual().retos[estado.retoIndex];
  }

  // ==========================================================================
  //  CARGAR UN RETO (preparar el estado según el modo del nivel)
  // ==========================================================================
  function cargarReto() {
    const niv = nivelActual();
    const reto = retoActual();
    estado.aviso = null;
    estado.verVerdad = false;
    estado.verPertenencia = false;
    estado.comparacion = null;

    if (niv.modo === "inferencia") {
      estado.pantalla = "inferencia";
      // Convertimos cada premisa en una línea con su árbol.
      estado.lineas = reto.premisas.map(function (t) {
        return { arbol: Motor.analizar(t), texto: t, just: "premisa" };
      });
      estado.seleccion = [];
      estado.reglaSel = null;
      estado.pendientes = null;
      // Términos candidatos para Adición = las variables que aparecen en el reto.
      const juntas = reto.premisas.concat([reto.meta]).map(Motor.analizar);
      const setVars = new Set();
      juntas.forEach(function (a) {
        Motor.variablesDe(a).forEach(function (v) {
          setVars.add(v);
        });
      });
      estado.terminos = Array.from(setVars).sort().map(function (v) {
        return { texto: v, arbol: { tipo: "var", nombre: v } };
      });
    } else {
      estado.pantalla = "conjuntos";
      estado.actualExpr = reto.inicio;
      estado.pasoIndex = 0;
    }
  }

  function iniciarNivel(i) {
    estado.nivelIndex = i;
    estado.retoIndex = 0;
    cargarReto();
    render();
  }

  // ==========================================================================
  //  TRANSICIÓN A VICTORIA (con recompensa)
  // ==========================================================================
  function irAVictoria(motivo, bonus) {
    estado.puntos += bonus;
    estado.bonus = bonus;
    estado.motivoVictoria = motivo;
    if (estado.puntos > estado.mejor) {
      estado.mejor = estado.puntos;
      guardarMejor(estado.mejor);
    }
    estado.pantalla = "victoria";
    lanzarConfeti();
    render();
  }

  // Puntos: nunca bajan de 0.
  function sumar(p) {
    estado.puntos = Math.max(0, estado.puntos + p);
  }

  // ==========================================================================
  //  PANTALLA: INICIO
  // ==========================================================================
  function vistaInicio() {
    const tarjetas = NIVELES.map(function (niv, i) {
      const etq = niv.modo === "inferencia" ? "Reglas de inferencia" : "Leyes de conjuntos";
      return (
        '<button class="tarjeta-nivel" data-accion="jugar-nivel" data-nivel="' + i + '">' +
        '<div class="num">Nivel ' + niv.id + "</div>" +
        "<h3>" + esc(niv.titulo) + "</h3>" +
        "<p>" + esc(niv.descripcion) + "</p>" +
        '<span class="etiqueta">' + etq + " · " + niv.retos.length + " retos</span>" +
        "</button>"
      );
    }).join("");

    return (
      encabezado() +
      barra(false) +
      '<div class="panel">' +
      "<h2>¿De qué trata?</h2>" +
      '<p class="descripcion">Demuestra teoremas paso a paso. El programa NO tiene respuestas guardadas: ' +
      "comprueba de verdad cada jugada usando <b>tablas de verdad</b> (para lógica) y <b>tablas de pertenencia</b> " +
      "(para conjuntos), tal como enseña el material del curso.</p>" +
      '<div class="acciones" style="justify-content:flex-start">' +
      '<button class="btn primario" data-accion="tutorial">¿Cómo se juega?</button>' +
      "</div>" +
      "</div>" +
      '<h2 class="tiza-font" style="text-align:center;color:var(--tiza-azul)">Elige un nivel</h2>' +
      '<div class="grid-niveles">' + tarjetas + "</div>" +
      pie()
    );
  }

  // ==========================================================================
  //  PANTALLA: JUEGO (modo INFERENCIA)
  // ==========================================================================
  function vistaInferencia() {
    const niv = nivelActual();
    const reto = retoActual();
    const meta = Motor.analizar(reto.meta);

    // Lista de líneas (premisas + derivadas), todas seleccionables.
    const lineasHTML = estado.lineas.map(function (l, idx) {
      const sel = estado.seleccion.indexOf(idx) >= 0;
      const esMeta = Motor.equivalentes(l.arbol, meta);
      return (
        '<li class="linea ' + (sel ? "seleccionada " : "") + (esMeta ? "es-meta " : "") +
        (l.just === "premisa" ? "premisa" : "") + '" data-accion="sel-linea" data-idx="' + idx + '">' +
        '<span class="n">(' + (idx + 1) + ")</span>" +
        '<span class="formula">' + mate(l.texto) + "</span>" +
        '<span class="just">' + esc(l.just) + "</span>" +
        "</li>"
      );
    }).join("");

    // Paleta de reglas disponibles en el nivel.
    const paletaHTML = niv.reglas.map(function (clave) {
      const r = REGLAS[clave];
      return (
        '<button class="btn chico ' + (estado.reglaSel === clave ? "activo" : "") +
        '" data-accion="sel-regla" data-regla="' + clave + '" title="' + esc(r.descripcion) + '">' +
        esc(r.nombre) + "</button>"
      );
    }).join("");

    // Panel de "pendientes": elegir resultado (cuando hay varios) o término (Adición).
    let pendientesHTML = "";
    if (estado.pendientes && estado.pendientes.tipo === "resultado") {
      const ops = estado.pendientes.lista.map(function (arbol, i) {
        return (
          '<button class="btn chico" data-accion="elegir-resultado" data-i="' + i + '">' +
          mate(Motor.aTexto(arbol, "logica")) + "</button>"
        );
      }).join("");
      pendientesHTML =
        '<div class="aviso info">Esa regla da varios resultados. ¿Cuál quieres agregar? ' +
        '<div class="paleta">' + ops + "</div></div>";
    } else if (estado.pendientes && estado.pendientes.tipo === "termino") {
      const ops = estado.terminos.map(function (t, i) {
        return (
          '<button class="btn chico" data-accion="elegir-termino" data-i="' + i + '">' +
          mate(t.texto) + "</button>"
        );
      }).join("");
      pendientesHTML =
        '<div class="aviso info">Adición: elige qué agregar con «∨». ' +
        '<div class="paleta">' + ops + "</div></div>";
    }

    // Comprobación por tabla de verdad (opcional).
    let verdadHTML = "";
    if (estado.verVerdad) {
      verdadHTML = tablaVerdadTeorema(reto);
    }

    const botonFalacia = reto.permiteFalacia
      ? '<button class="btn peligro" data-accion="falacia">Declarar falacia</button>'
      : "";

    return (
      encabezado() +
      barra(true) +
      '<div class="panel">' +
      "<h2>" + esc(niv.titulo) + " · " + esc(reto.nombre) + "</h2>" +
      '<p class="descripcion">' + esc(niv.descripcion) + "</p>" +
      '<div class="meta-caja"><div class="etq">Meta a demostrar</div>' +
      '<div class="formula">' + mate(reto.meta) + "</div></div>" +
      '<ul class="lineas">' + lineasHTML + "</ul>" +
      avisoHTML() +
      pendientesHTML +
      '<p class="descripcion">1) Elige una regla &nbsp; 2) Selecciona la(s) línea(s) &nbsp; 3) Aplica.</p>' +
      '<div class="paleta">' + paletaHTML + "</div>" +
      '<div class="acciones" style="justify-content:flex-start">' +
      '<button class="btn primario" data-accion="aplicar">Aplicar regla</button>' +
      '<button class="btn" data-accion="pista">💡 Pista</button>' +
      botonFalacia +
      '<button class="btn chico" data-accion="ver-verdad">' +
      (estado.verVerdad ? "Ocultar" : "Ver") + " comprobación</button>" +
      "</div>" +
      verdadHTML +
      "</div>" +
      controlesReto() +
      pie()
    );
  }

  // ==========================================================================
  //  PANTALLA: JUEGO (modo CONJUNTOS)
  // ==========================================================================
  function vistaConjuntos() {
    const niv = nivelActual();
    const reto = retoActual();
    const paso = reto.pasos[estado.pasoIndex];

    // Opciones del paso actual (una es correcta; las otras son trampas que el
    // motor rechaza por tabla de pertenencia).
    const opcionesHTML = paso.opciones.map(function (op, i) {
      return (
        '<button class="opcion" data-accion="sel-opcion" data-i="' + i + '">' +
        '<div class="ley">' + esc(op.ley) + "</div>" +
        '<div class="formula">' + mate(op.expr) + "</div>" +
        "</button>"
      );
    }).join("");

    let comprobacionHTML = "";
    if (estado.verPertenencia && estado.comparacion) {
      comprobacionHTML = tablaPertenenciaHTML(estado.comparacion);
    }

    return (
      encabezado() +
      barra(true) +
      '<div class="panel">' +
      "<h2>" + esc(niv.titulo) + " · " + esc(reto.nombre) + "</h2>" +
      '<p class="descripcion">' + esc(niv.descripcion) + "</p>" +
      '<div class="meta-caja"><div class="etq">Demostrar que es igual a</div>' +
      '<div class="formula">' + mate(reto.meta) + "</div></div>" +
      '<div class="panel" style="text-align:center">' +
      '<div class="etq" style="font-size:.8rem;color:var(--tiza-tenue)">Expresión actual (paso ' +
      (estado.pasoIndex + 1) + " de " + reto.pasos.length + ")</div>" +
      '<div class="formula" style="font-size:1.6rem;margin-top:6px">' + mate(estado.actualExpr) + "</div>" +
      "</div>" +
      avisoHTML() +
      '<p class="descripcion">Elige la transformación válida (las trampas no son iguales):</p>' +
      '<div class="opciones">' + opcionesHTML + "</div>" +
      '<div class="acciones" style="justify-content:flex-start;margin-top:12px">' +
      '<button class="btn" data-accion="pista">💡 Pista</button>' +
      '<button class="btn chico" data-accion="ver-pertenencia">' +
      (estado.verPertenencia ? "Ocultar" : "Ver") + " comprobación</button>" +
      "</div>" +
      comprobacionHTML +
      "</div>" +
      controlesReto() +
      pie()
    );
  }

  // ==========================================================================
  //  PANTALLA: VICTORIA
  // ==========================================================================
  function vistaVictoria() {
    const niv = nivelActual();
    const hayMasRetos = estado.retoIndex < niv.retos.length - 1;
    const hayMasNiveles = estado.nivelIndex < NIVELES.length - 1;

    let acciones = "";
    if (hayMasRetos)
      acciones += '<button class="btn exito" data-accion="sig-reto">Siguiente reto ▶</button>';
    else if (hayMasNiveles)
      acciones += '<button class="btn exito" data-accion="sig-nivel">Siguiente nivel ▶</button>';
    acciones += '<button class="btn" data-accion="reintentar">Repetir reto</button>';
    acciones += '<button class="btn" data-accion="menu">Menú</button>';

    return (
      encabezado() +
      barra(true) +
      '<div class="victoria">' +
      '<div class="estrella">⭐</div>' +
      "<h2>" + esc(estado.motivoVictoria) + "</h2>" +
      '<p class="puntos-gana">+' + estado.bonus + " puntos</p>" +
      (!hayMasRetos && !hayMasNiveles
        ? "<p>¡Completaste todos los niveles! 🎓</p>"
        : "") +
      '<div class="acciones">' + acciones + "</div>" +
      "</div>" +
      pie()
    );
  }

  // ==========================================================================
  //  PARTES REUTILIZABLES (encabezado, barra, avisos, tablas, pie, modal)
  // ==========================================================================
  function encabezado() {
    return (
      '<div class="encabezado">' +
      '<h1 class="tiza-font">Constructor de Demostraciones</h1>' +
      '<p class="sub">Grupo 4 · Teoría de conjuntos y reglas de inferencia</p>' +
      "</div>"
    );
  }

  function barra(enJuego) {
    const marcadores =
      '<div class="marcadores">' +
      '<span class="chip">Puntos: <b>' + estado.puntos + "</b></span>" +
      '<span class="chip">Racha: <b>' + estado.racha + "</b></span>" +
      '<span class="chip">Mejor: <b>' + estado.mejor + "</b></span>" +
      "</div>";
    const boton = enJuego
      ? '<button class="btn chico" data-accion="menu">⬅ Menú</button>'
      : "";
    return '<div class="barra">' + marcadores + boton + "</div>";
  }

  function avisoHTML() {
    if (!estado.aviso) return "";
    return (
      '<div class="aviso ' + estado.aviso.tipo + '">' + estado.aviso.texto + "</div>"
    );
  }

  // Botones comunes de un reto (reiniciar).
  function controlesReto() {
    return (
      '<div class="acciones" style="justify-content:center">' +
      '<button class="btn chico" data-accion="reintentar">↺ Reiniciar reto</button>' +
      "</div>"
    );
  }

  function pie() {
    return (
      '<p class="pie">Hecho por el Grupo 4 · Motor de tablas de verdad + KaTeX · ' +
      "Matemática para la Computación II</p>"
    );
  }

  // Tabla de verdad que comprueba el TEOREMA completo:
  //   (premisa1 ∧ premisa2 ∧ ...) → meta
  // Si es tautología (última columna toda V) → el teorema es VÁLIDO.
  // Si hay una fila F → es una FALACIA (esa fila es el contraejemplo).
  function tablaVerdadTeorema(reto) {
    const premisas = reto.premisas.map(Motor.analizar);
    const meta = Motor.analizar(reto.meta);
    let antecedente = premisas[0];
    for (let k = 1; k < premisas.length; k++)
      antecedente = { tipo: "y", a: antecedente, b: premisas[k] };
    const implicacion = { tipo: "imp", a: antecedente, b: meta };
    const tabla = Motor.tablaDeVerdad(implicacion);

    let filas = tabla.filas.map(function (f) {
      const celdasVars = tabla.variables.map(function (v) {
        return "<td>" + boolCelda(f.asignacion[v]) + "</td>";
      }).join("");
      return "<tr>" + celdasVars + "<td>" + boolCelda(f.valor) + "</td></tr>";
    }).join("");

    const esTaut = tabla.filas.every(function (f) {
      return f.valor;
    });
    const cabecera =
      tabla.variables.map(function (v) {
        return "<th>" + v + "</th>";
      }).join("") + "<th>(Premisas) → Meta</th>";

    return (
      '<div class="aviso info" style="margin-top:12px">' +
      "<b>Comprobación (método del curso):</b> el teorema es válido ⟺ la última columna es " +
      "<span class='v'>V</span> en todas las filas (una tautología)." +
      "</div>" +
      '<table class="tabla-verdad"><thead><tr>' + cabecera + "</tr></thead><tbody>" +
      filas + "</tbody></table>" +
      '<p class="descripcion">Resultado: ' +
      (esTaut
        ? "<span class='v'>es tautología → teorema VÁLIDO</span>"
        : "<span class='f'>NO es tautología → es una FALACIA</span>") +
      "</p>"
    );
  }

  // Tabla que compara la pertenencia de dos expresiones de conjuntos.
  function tablaPertenenciaHTML(comp) {
    const cabecera =
      comp.variables.map(function (v) {
        return "<th>" + v + "</th>";
      }).join("") +
      "<th>Anterior</th><th>Nueva</th><th>¿Igual?</th>";
    const filas = comp.filas.map(function (f) {
      const vs = comp.variables.map(function (v) {
        return "<td>" + boolCelda(f.asignacion[v]) + "</td>";
      }).join("");
      return (
        "<tr>" + vs +
        "<td>" + boolCelda(f.izq) + "</td>" +
        "<td>" + boolCelda(f.der) + "</td>" +
        "<td>" + (f.coinciden ? "<span class='v'>sí</span>" : "<span class='f'>no</span>") + "</td>" +
        "</tr>"
      );
    }).join("");
    return (
      '<div class="aviso info" style="margin-top:12px">' +
      "<b>Comprobación por pertenencia:</b> dos conjuntos son iguales ⟺ pertenecen " +
      "los mismos elementos (las dos columnas coinciden en todas las regiones).</div>" +
      '<table class="tabla-verdad"><thead><tr>' + cabecera + "</tr></thead><tbody>" +
      filas + "</tbody></table>"
    );
  }

  function boolCelda(b) {
    return b
      ? "<span class='v'>V</span>"
      : "<span class='f'>F</span>";
  }

  // Ventana modal del tutorial.
  function modalTutorial() {
    return (
      '<div class="fondo-modal" data-accion="cerrar-modal">' +
      '<div class="modal" data-stop="1">' +
      "<h2>¿Cómo se juega?</h2>" +
      "<ol>" +
      "<li><b>Reglas de inferencia:</b> tienes premisas y una meta. Elige una regla " +
      "(Modus Ponens, etc.), selecciona las líneas y presiona <i>Aplicar</i>. Repite hasta " +
      "llegar a la meta. ¡Cuidado! algunos teoremas son <b>falacias</b>: si no se puede, " +
      "declara falacia.</li>" +
      "<li><b>Leyes de conjuntos:</b> transforma la expresión eligiendo la opción válida. " +
      "Las trampas no son iguales y el programa las rechaza.</li>" +
      "<li>Ganas <b>puntos</b> por cada paso correcto. Usa <b>💡 Pista</b> si te atoras y " +
      "<b>Ver comprobación</b> para ver la tabla que lo demuestra.</li>" +
      "</ol>" +
      '<div class="cerrar"><button class="btn primario" data-accion="cerrar-modal">¡Entendido!</button></div>' +
      "</div></div>"
    );
  }

  // ==========================================================================
  //  RENDER PRINCIPAL: dibuja la pantalla que corresponda
  // ==========================================================================
  function render() {
    let html = '<div class="pizarra">';
    if (estado.pantalla === "inicio") html += vistaInicio();
    else if (estado.pantalla === "inferencia") html += vistaInferencia();
    else if (estado.pantalla === "conjuntos") html += vistaConjuntos();
    else if (estado.pantalla === "victoria") html += vistaVictoria();
    html += "</div>";
    if (estado.modal) html += modalTutorial();
    document.getElementById("app").innerHTML = html;
  }

  // ==========================================================================
  //  MANEJO DE CLICS (un solo manejador para toda la app: "delegación")
  // ==========================================================================
  function onClick(e) {
    const el = e.target.closest("[data-accion]");
    if (!el) return;
    const accion = el.getAttribute("data-accion");

    switch (accion) {
      case "tutorial":
        estado.modal = true;
        return render();
      case "cerrar-modal":
        // Sólo cerrar si se hizo clic en el fondo o en el botón (no dentro del cuadro).
        if (el.getAttribute("data-accion") === "cerrar-modal") {
          estado.modal = false;
          return render();
        }
        return;
      case "jugar-nivel":
        return iniciarNivel(parseInt(el.getAttribute("data-nivel"), 10));
      case "menu":
        estado.pantalla = "inicio";
        return render();
      case "reintentar":
        cargarReto();
        return render();
      case "sig-reto":
        estado.retoIndex++;
        cargarReto();
        return render();
      case "sig-nivel":
        return iniciarNivel(estado.nivelIndex + 1);

      // ---- inferencia ----
      case "sel-regla":
        estado.reglaSel = el.getAttribute("data-regla");
        estado.pendientes = null;
        estado.aviso = null;
        return render();
      case "sel-linea":
        return toggleLinea(parseInt(el.getAttribute("data-idx"), 10));
      case "aplicar":
        return aplicarRegla();
      case "elegir-resultado":
        return agregarPendiente(parseInt(el.getAttribute("data-i"), 10));
      case "elegir-termino":
        return aplicarAdicion(parseInt(el.getAttribute("data-i"), 10));
      case "falacia":
        return declararFalacia();
      case "pista":
        return darPista();
      case "ver-verdad":
        estado.verVerdad = !estado.verVerdad;
        return render();

      // ---- conjuntos ----
      case "sel-opcion":
        return elegirOpcion(parseInt(el.getAttribute("data-i"), 10));
      case "ver-pertenencia":
        estado.verPertenencia = !estado.verPertenencia;
        return render();
    }
  }

  // Evitar que un clic DENTRO del cuadro del modal lo cierre.
  function onClickModalStop(e) {
    if (e.target.closest('[data-stop="1"]') && !e.target.closest("[data-accion]")) {
      e.stopPropagation();
    }
  }

  // ==========================================================================
  //  ACCIONES DEL MODO INFERENCIA
  // ==========================================================================
  function toggleLinea(idx) {
    const pos = estado.seleccion.indexOf(idx);
    if (pos >= 0) estado.seleccion.splice(pos, 1);
    else estado.seleccion.push(idx);
    render();
  }

  function aplicarRegla() {
    if (!estado.reglaSel) {
      estado.aviso = { tipo: "error", texto: "Primero elige una regla." };
      return render();
    }
    const regla = REGLAS[estado.reglaSel];
    if (estado.seleccion.length !== regla.lineas) {
      estado.aviso = {
        tipo: "error",
        texto:
          "«" + regla.nombre + "» usa " + regla.lineas +
          " línea(s). Seleccionaste " + estado.seleccion.length + ".",
      };
      return render();
    }

    // Adición necesita elegir un término: mostramos el selector.
    if (regla.necesitaTermino) {
      estado.pendientes = { tipo: "termino" };
      return render();
    }

    const sel = estado.seleccion.map(function (i) {
      return estado.lineas[i].arbol;
    });
    const resultados = regla.aplicar(sel);

    if (resultados.length === 0) {
      sumar(-5);
      estado.racha = 0;
      estado.aviso = {
        tipo: "error",
        texto: "Esa regla no se puede aplicar a esas líneas. (−5 puntos)",
      };
      return render();
    }
    if (resultados.length === 1) {
      return agregarLinea(resultados[0]);
    }
    // Varios resultados posibles: que el jugador elija.
    estado.pendientes = { tipo: "resultado", lista: resultados };
    render();
  }

  function agregarPendiente(i) {
    const arbol = estado.pendientes.lista[i];
    estado.pendientes = null;
    agregarLinea(arbol);
  }

  function aplicarAdicion(i) {
    const regla = REGLAS[estado.reglaSel];
    const sel = estado.seleccion.map(function (k) {
      return estado.lineas[k].arbol;
    });
    const resultados = regla.aplicar(sel, { termino: estado.terminos[i].arbol });
    estado.pendientes = null;
    if (resultados.length) agregarLinea(resultados[0]);
  }

  function agregarLinea(arbol) {
    const regla = REGLAS[estado.reglaSel];
    const sel = estado.seleccion.map(function (i) {
      return estado.lineas[i].arbol;
    });

    // Red de seguridad: el motor confirma que el paso es válido.
    if (!Reglas.pasoEsValido(sel, arbol)) {
      estado.aviso = { tipo: "error", texto: "Ese paso no es válido." };
      return render();
    }
    // ¿Ya existe esa línea? (evitar repetidos)
    const yaEsta = estado.lineas.some(function (l) {
      return Motor.igualEstructural(l.arbol, arbol);
    });
    if (yaEsta) {
      estado.aviso = { tipo: "info", texto: "Esa línea ya estaba. Prueba otra." };
      return render();
    }

    // Justificación tipo cuaderno: "Modus Ponens de (1) y (3)".
    const nums = estado.seleccion.map(function (i) {
      return "(" + (i + 1) + ")";
    }).join(" y ");
    estado.lineas.push({
      arbol: arbol,
      texto: Motor.aTexto(arbol, "logica"),
      just: regla.nombre + " de " + nums,
    });

    estado.racha++;
    sumar(10 + Math.max(0, estado.racha - 1) * 2); // paso válido + bono por racha
    estado.seleccion = [];
    estado.reglaSel = null;
    estado.aviso = { tipo: "ok", texto: "✔ ¡Paso válido!" };

    // ¿Llegamos a la meta?
    const meta = Motor.analizar(retoActual().meta);
    if (Reglas.metaAlcanzada(arbol, meta)) {
      return irAVictoria("¡Demostración completa!", 40);
    }
    render();
  }

  function declararFalacia() {
    const reto = retoActual();
    if (reto.esFalacia) {
      irAVictoria("¡Falacia detectada! Las premisas no implican la conclusión.", 40);
    } else {
      sumar(-5);
      estado.racha = 0;
      estado.aviso = {
        tipo: "error",
        texto: "No es falacia: este teorema SÍ se puede demostrar. Sigue intentando. (−5)",
      };
      render();
    }
  }

  function darPista() {
    const niv = nivelActual();
    const reto = retoActual();

    if (niv.modo === "conjuntos") {
      estado.aviso = { tipo: "info", texto: "💡 " + reto.pista };
      return render();
    }

    // Inferencia: el motor busca un paso válido automáticamente.
    const arbolesLineas = estado.lineas.map(function (l) {
      return l.arbol;
    });
    const meta = Motor.analizar(reto.meta);
    const paso = Reglas.sugerirPaso(arbolesLineas, niv.reglas, meta);

    if (paso) {
      // Pre-seleccionamos la regla y las líneas sugeridas.
      estado.reglaSel = paso.regla;
      estado.seleccion = paso.indices.slice();
      const nums = paso.indices.map(function (i) {
        return "(" + (i + 1) + ")";
      }).join(" y ");
      estado.aviso = {
        tipo: "info",
        texto: "💡 Prueba «" + REGLAS[paso.regla].nombre + "» con " + nums +
          ". (Ya te lo dejé seleccionado; presiona Aplicar.)",
      };
    } else if (reto.esFalacia) {
      estado.aviso = {
        tipo: "info",
        texto: "💡 No encuentro ningún paso válido que acerque a la meta... ¿será una falacia? 🤔",
      };
    } else {
      estado.aviso = { tipo: "info", texto: "💡 " + reto.pista };
    }
    render();
  }

  // ==========================================================================
  //  ACCIONES DEL MODO CONJUNTOS
  // ==========================================================================
  function elegirOpcion(i) {
    const reto = retoActual();
    const paso = reto.pasos[estado.pasoIndex];
    const op = paso.opciones[i];
    const anterior = estado.actualExpr;

    // El MOTOR comprueba si la transformación es válida (misma pertenencia).
    const valido = Conjuntos.validarTransformacion(anterior, op.expr);
    estado.comparacion = Conjuntos.compararPertenencia(anterior, op.expr);

    if (!valido) {
      sumar(-5);
      estado.racha = 0;
      estado.verPertenencia = true; // mostramos por qué NO es igual
      estado.aviso = {
        tipo: "error",
        texto: "✘ «" + op.expr + "» NO es igual (lo comprueba la tabla de pertenencia). (−5)",
      };
      return render();
    }

    // Paso correcto: avanzamos.
    estado.racha++;
    sumar(15 + Math.max(0, estado.racha - 1) * 2);
    estado.actualExpr = op.expr;
    estado.pasoIndex++;
    estado.aviso = {
      tipo: "ok",
      texto: "✔ ¡Correcto! (" + esc(op.ley) + ", comprobado por pertenencia)",
    };

    // ¿Terminamos la demostración?
    if (Conjuntos.esMeta(estado.actualExpr, reto.meta) || estado.pasoIndex >= reto.pasos.length) {
      return irAVictoria("¡Identidad demostrada!", 40);
    }
    render();
  }

  // ==========================================================================
  //  CONFETI DE TIZA (recompensa visual)
  // ==========================================================================
  function lanzarConfeti() {
    const colores = ["#ffe08a", "#ffa8c5", "#9ad6e8", "#a7e0a0", "#f3f1e7"];
    for (let i = 0; i < 34; i++) {
      const c = document.createElement("div");
      c.className = "confeti";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colores[i % colores.length];
      c.style.animationDuration = 2 + Math.random() * 2 + "s";
      c.style.animationDelay = Math.random() * 0.6 + "s";
      document.body.appendChild(c);
      // Quitar el confeti cuando termina (limpieza).
      setTimeout(function () {
        c.remove();
      }, 4200);
    }
  }

  // ==========================================================================
  //  ARRANQUE
  // ==========================================================================
  function iniciar() {
    const app = document.getElementById("app");
    app.addEventListener("click", onClick);
    app.addEventListener("click", onClickModalStop, true);
    render();
  }

  // Esperar a que el HTML esté listo antes de dibujar.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
