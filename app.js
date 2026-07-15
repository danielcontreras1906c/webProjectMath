// ============================================================================
//  app.js  —  EL JUEGO (dibuja las pantallas y maneja la interacción)
//  Grupo 4 · "Constructor de Demostraciones"
//
//  ¿QUÉ HACE ESTE ARCHIVO?
//  Es el "director de orquesta". Usa el motor, las reglas, las leyes y los datos
//  para armar la experiencia:
//     · Dibuja las pantallas (inicio, quiz, conjuntos, resumen) en <div id="app">.
//     · Maneja los clics del usuario (responder, pistas, avanzar, etc.).
//     · Lleva el puntaje, la racha, las estrellas por nivel y guarda el progreso
//       con localStorage.
//     · Muestra las fórmulas con KaTeX (con respaldo si KaTeX no cargara).
//
//  LOS DOS MODOS DE JUEGO:
//   · modo "quiz" (niveles 1-2): preguntas de selección sobre reglas de
//     inferencia. La respuesta correcta NO está guardada: el programa la
//     CALCULA con el motor (una conclusión es correcta si (premisas) → opción
//     es una tautología, el método del material del curso).
//   · modo "conjuntos" (niveles 3-4): transformar una expresión hasta la meta
//     eligiendo la ley válida; el motor comprueba cada paso por pertenencia.
//
//  IMPORTANTE (antes era un error): las opciones se BARAJAN con Fisher–Yates
//  cada vez que se carga una pregunta o un paso, así la correcta nunca queda
//  en una posición fija.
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
  const CLAVE_GUARDADO = "constructor_demostraciones_v2"; // clave de localStorage
  const CLAVE_VIEJA = "constructor_demostraciones_mejor"; // clave de la versión anterior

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

  // BARAJAR (Fisher–Yates): devuelve los índices 0..n-1 en orden aleatorio.
  // Se usa para que la opción correcta NUNCA quede en una posición fija.
  function mezclar(n) {
    const orden = [];
    for (let i = 0; i < n; i++) orden.push(i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = orden[i];
      orden[i] = orden[j];
      orden[j] = t;
    }
    return orden;
  }

  // Leer / guardar el PROGRESO (mejor puntaje + estrellas por nivel).
  // Va dentro de try/catch porque algunos navegadores BLOQUEAN localStorage
  // cuando la página se abre con doble clic (file://) o en modo privado. Si eso
  // pasa, el juego sigue funcionando igual (solo no recuerda el progreso).
  function leerProgreso() {
    const base = { mejor: 0, niveles: {} };
    try {
      const crudo = localStorage.getItem(CLAVE_GUARDADO);
      if (crudo) {
        const dato = JSON.parse(crudo);
        if (dato && typeof dato === "object") {
          base.mejor = parseInt(dato.mejor, 10) || 0;
          if (dato.niveles && typeof dato.niveles === "object")
            base.niveles = dato.niveles;
        }
      } else {
        // Migración: si existe el guardado de la versión anterior, lo heredamos.
        base.mejor = parseInt(localStorage.getItem(CLAVE_VIEJA) || "0", 10) || 0;
      }
    } catch (e) {
      /* sin problema: empezamos de cero */
    }
    return base;
  }
  function guardarProgreso() {
    try {
      localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(estado.progreso));
    } catch (e) {
      /* sin problema: simplemente no se guarda */
    }
  }

  // ==========================================================================
  //  ESTADO DEL JUEGO (toda la información en un solo lugar)
  // ==========================================================================
  const estado = {
    pantalla: "inicio", // 'inicio' | 'reglas' | 'quiz' | 'conjuntos' | 'resumen'
    nivelIndex: 0,
    retoIndex: 0,
    puntos: 0,
    racha: 0,
    progreso: leerProgreso(), // { mejor, niveles: { "1": estrellas, ... } }
    aviso: null, // { tipo:'ok'|'error'|'info', texto:'...' }
    modal: false, // mostrar el tutorial
    delta: null, // último cambio de puntos (para la animación +N / −N)

    // Estadísticas del nivel en curso (para el resumen y las estrellas).
    stats: { aciertos: 0, fallos: 0, rachaMax: 0, puntosInicio: 0 },

    // --- compartido por quiz y conjuntos ---
    orden: [], // orden BARAJADO de las opciones (índices reales)
    descartadas: [], // opciones ya falladas (quedan deshabilitadas)

    // --- modo quiz ---
    acertada: null, // índice real de la opción correcta ya elegida
    verComprobacion: false,

    // --- modo conjuntos ---
    actualExpr: "",
    pasoIndex: 0,
    retoListo: false, // identidad demostrada; esperando "siguiente reto"
    // "Foto" de los marcadores al ENTRAR al reto. Sirve para que «↺ Reiniciar
    // reto» devuelva puntos/racha/estadísticas a como estaban: sin esto se
    // podía reiniciar y volver a cobrar los puntos del mismo paso sin límite.
    fotoReto: null,

    // --- resumen de nivel ---
    estrellas: 0,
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
    estado.descartadas = [];
    estado.verComprobacion = false;

    if (niv.modo === "quiz") {
      estado.pantalla = "quiz";
      estado.acertada = null;
      estado.orden = mezclar(reto.opciones.length); // ¡barajar las opciones!
    } else {
      estado.pantalla = "conjuntos";
      estado.actualExpr = reto.inicio;
      estado.pasoIndex = 0;
      estado.retoListo = false;
      estado.orden = mezclar(reto.pasos[0].opciones.length); // barajar el paso 1
      // Tomar la "foto" de los marcadores al entrar al reto (ver fotoReto).
      estado.fotoReto = {
        puntos: estado.puntos,
        racha: estado.racha,
        aciertos: estado.stats.aciertos,
        fallos: estado.stats.fallos,
        rachaMax: estado.stats.rachaMax,
      };
    }
  }

  function iniciarNivel(i) {
    estado.nivelIndex = i;
    estado.retoIndex = 0;
    estado.racha = 0;
    estado.stats = {
      aciertos: 0,
      fallos: 0,
      rachaMax: 0,
      puntosInicio: estado.puntos,
    };
    cargarReto();
    render();
  }

  // Puntos: nunca bajan de 0. Guardamos el cambio en 'delta' para animarlo, y
  // actualizamos el mejor puntaje al instante. Si se suma dos veces antes de
  // redibujar (p. ej. paso correcto + bono), el flotante muestra el TOTAL.
  function sumar(p) {
    estado.puntos = Math.max(0, estado.puntos + p);
    estado.delta = (estado.delta || 0) + p;
    if (estado.puntos > estado.progreso.mejor) {
      estado.progreso.mejor = estado.puntos;
      guardarProgreso();
    }
  }

  function subirRacha() {
    estado.racha++;
    if (estado.racha > estado.stats.rachaMax)
      estado.stats.rachaMax = estado.racha;
  }

  // ==========================================================================
  //  FIN DE NIVEL: calcular estrellas, guardar progreso y mostrar el resumen
  // ==========================================================================
  function finalizarNivel() {
    const niv = nivelActual();
    const fallos = estado.stats.fallos;
    // 3 estrellas = sin errores · 2 = máximo 2 errores · 1 = completado.
    estado.estrellas = fallos === 0 ? 3 : fallos <= 2 ? 2 : 1;
    const previas = estado.progreso.niveles[niv.id] || 0;
    if (estado.estrellas > previas) {
      estado.progreso.niveles[niv.id] = estado.estrellas;
      guardarProgreso();
    }
    estado.pantalla = "resumen";
    lanzarConfeti();
    render();
  }

  // ==========================================================================
  //  EL "JUEZ" DEL QUIZ: decidir si una opción es correcta USANDO EL MOTOR
  //  (no hay respuestas guardadas; se calcula con tablas de verdad)
  // ==========================================================================
  function esOpcionCorrecta(reto, opcion) {
    if (reto.tipo === "conclusion") {
      // Correcta ⟺ (premisas) → opción es una TAUTOLOGÍA (método del curso).
      const prem = reto.premisas.map(Motor.analizar);
      return Motor.implicaTautologicamente(prem, Motor.analizar(opcion.texto));
    }
    if (reto.tipo === "validez") {
      // El motor decide si el razonamiento es válido; comparamos con la opción.
      const prem = reto.premisas.map(Motor.analizar);
      const valido = Motor.implicaTautologicamente(
        prem,
        Motor.analizar(reto.conclusion)
      );
      return (opcion.texto === "Válido") === valido;
    }
    // tipo "regla": ¿la regla elegida realmente produce esa conclusión?
    return reglaProduce(opcion.regla, reto);
  }

  // ¿La regla 'clave' aplicada a las premisas produce exactamente la conclusión?
  function reglaProduce(clave, reto) {
    const r = REGLAS[clave];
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
    if (r.lineas !== prem.length) return false; // usa otra cantidad de líneas
    let resultados = r.aplicar(prem);
    if (r.lineas === 2) resultados = resultados.concat(r.aplicar([prem[1], prem[0]]));
    return resultados.some(function (x) {
      return Motor.igualEstructural(x, concl);
    });
  }

  // La fórmula "objetivo" cuya tabla se muestra en «Ver comprobación»:
  // en preguntas de conclusión es la opción correcta; en las demás, la conclusión.
  function objetivoComprobacion(reto) {
    if (reto.tipo === "conclusion" && estado.acertada !== null)
      return reto.opciones[estado.acertada].texto;
    return reto.conclusion;
  }

  // ==========================================================================
  //  PANTALLA: INICIO
  // ==========================================================================
  function estrellasHTML(n) {
    let s = "";
    for (let i = 1; i <= 3; i++)
      s += '<span class="' + (i <= n ? "estrella-llena" : "estrella-vacia") + '">★</span>';
    return s;
  }

  function vistaInicio() {
    const tarjetas = NIVELES.map(function (niv, i) {
      const etq = niv.modo === "quiz" ? "Quiz de inferencia" : "Leyes de conjuntos";
      const ganadas = estado.progreso.niveles[niv.id] || 0;
      const progresoNivel = ganadas
        ? '<span class="estrellas-mini">' + estrellasHTML(ganadas) + "</span>"
        : '<span class="estrellas-mini sin-jugar">Sin jugar</span>';
      return (
        '<button class="tarjeta-nivel" data-accion="jugar-nivel" data-nivel="' + i + '">' +
        '<div class="num">Nivel ' + niv.id + "</div>" +
        "<h3>" + esc(niv.titulo) + "</h3>" +
        "<p>" + esc(niv.descripcion) + "</p>" +
        '<div class="tarjeta-pie">' +
        '<span class="etiqueta">' + etq + " · " + niv.retos.length + " retos</span>" +
        progresoNivel +
        "</div>" +
        "</button>"
      );
    }).join("");

    return (
      encabezado() +
      barra(false) +
      '<div class="panel">' +
      "<h2>¿De qué trata?</h2>" +
      '<p class="descripcion">Pon a prueba la lógica y los conjuntos. El programa NO tiene respuestas guardadas: ' +
      "comprueba de verdad cada jugada usando <b>tablas de verdad</b> (para lógica) y <b>tablas de pertenencia</b> " +
      "(para conjuntos), tal como enseña el material del curso. Y las opciones se barajan: ¡no hay patrón que memorizar!</p>" +
      '<div class="acciones" style="justify-content:flex-start">' +
      '<button class="btn primario" data-accion="tutorial">¿Cómo se juega?</button>' +
      '<button class="btn" data-accion="reglas">📜 Reglas del juego</button>' +
      "</div>" +
      "</div>" +
      '<h2 class="tiza-font" style="text-align:center;color:var(--tiza-azul)">Elige un nivel</h2>' +
      '<div class="grid-niveles">' + tarjetas + "</div>" +
      pie()
    );
  }

  // ==========================================================================
  //  PANTALLA: REGLAS DEL JUEGO (el "reglamento oficial")
  //  Es una pantalla completa (no un modal) para poder leerla con calma y
  //  mostrarla en la defensa. Se vuelve al inicio con el botón ⬅ Menú.
  // ==========================================================================
  function vistaReglas() {
    return (
      encabezado() +
      barra(true) +
      '<div class="reglas">' +
      '<h2 class="tiza-font" style="text-align:center;color:var(--tiza-amarilla)">📜 Reglas del juego</h2>' +

      '<div class="panel">' +
      "<h2>🎯 Objetivo</h2>" +
      '<p class="descripcion">Completar los <b>4 niveles</b>: en los niveles 1 y 2 respondes preguntas ' +
      "sobre reglas de inferencia; en los niveles 3 y 4 descubres a qué es igual cada expresión de " +
      "conjuntos aplicando la ley correcta. La meta es lograr la <b>mayor puntuación</b> posible y las " +
      "<b>3 estrellas</b> de cada nivel.</p>" +
      "</div>" +

      '<div class="panel">' +
      "<h2>🕹️ Cómo se juega</h2>" +
      "<ul>" +
      "<li>Se juega <b>una pregunta o reto a la vez</b>, haciendo clic en una de las opciones.</li>" +
      "<li>Las opciones aparecen <b>siempre en orden aleatorio</b> (barajadas): no hay posiciones fijas que memorizar.</li>" +
      "<li><b>Quiz (niveles 1-2):</b> si fallas, esa opción queda <b>descartada</b> (tachada) y puedes " +
      "intentar con las restantes hasta acertar. Al acertar se muestra la explicación.</li>" +
      "<li><b>Conjuntos (niveles 3-4):</b> en cada paso elige la <b>ley bien aplicada</b>. La respuesta " +
      "no está a la vista: debes descubrir a qué es igual. Puedes <b>↺ reiniciar el reto</b> cuando quieras.</li>" +
      "<li>Con <b>Siguiente ▶</b> avanzas; al terminar el último reto de un nivel verás tu <b>resumen</b> con estrellas.</li>" +
      "<li>Botones de ayuda: <b>💡 Pista</b> (una sugerencia para pensar) y, en el quiz, " +
      "<b>Ver comprobación</b> (la tabla de verdad que demuestra la respuesta).</li>" +
      "</ul>" +
      "</div>" +

      '<div class="panel">' +
      "<h2>⭐ Puntaje</h2>" +
      '<table class="tabla-verdad"><thead><tr><th>Jugada</th><th>Puntos</th></tr></thead><tbody>' +
      "<tr><td>Acierto (quiz o paso de conjuntos)</td><td><span class='v'>+15</span></td></tr>" +
      "<tr><td>Bono por racha</td><td><span class='v'>+2</span> por cada acierto seguido adicional</td></tr>" +
      "<tr><td>Completar una identidad de conjuntos</td><td><span class='v'>+25</span> de bono</td></tr>" +
      "<tr><td>Error</td><td><span class='f'>−5</span> y la racha vuelve a 0</td></tr>" +
      "<tr><td>Usar 💡 Pista (o Ver comprobación en el quiz)</td><td>Gratis (no penaliza)</td></tr>" +
      "</tbody></table>" +
      '<p class="descripcion" style="margin-top:8px">El puntaje <b>nunca baja de 0</b>. El marcador ' +
      "<b>🏆 Mejor</b> guarda tu récord histórico (queda guardado en el navegador).</p>" +
      "</div>" +

      '<div class="panel">' +
      "<h2>🔥 Racha</h2>" +
      '<p class="descripcion">Cada acierto <b>consecutivo</b> aumenta la racha y el premio crece: el ' +
      "primer acierto da +15, el segundo seguido +17, el tercero +19, y así sucesivamente. Si fallas, " +
      "la racha vuelve a <b>0</b>. La racha también empieza en 0 al iniciar cada nivel.</p>" +
      "</div>" +

      '<div class="panel">' +
      "<h2>🏆 Estrellas y progreso</h2>" +
      "<ul>" +
      "<li><span class='estrella-llena'>★★★</span> — completar el nivel <b>sin errores</b>.</li>" +
      "<li><span class='estrella-llena'>★★</span><span class='estrella-vacia'>★</span> — completarlo con <b>máximo 2 errores</b>.</li>" +
      "<li><span class='estrella-llena'>★</span><span class='estrella-vacia'>★★</span> — completarlo con más errores.</li>" +
      "<li>Se guarda tu <b>mejor marca</b> por nivel: puedes <b>repetir un nivel</b> las veces que quieras para mejorarla.</li>" +
      "</ul>" +
      "</div>" +

      '<div class="panel">' +
      "<h2>⚖️ Juego limpio</h2>" +
      "<ul>" +
      "<li>El programa <b>no tiene respuestas guardadas</b>: cada jugada se comprueba con <b>tablas de " +
      "verdad</b> (lógica) y <b>tablas de pertenencia</b> (conjuntos), el método del material del curso.</li>" +
      "<li>No hay límite de tiempo: <b>piensa con calma</b>; el juego premia el razonamiento, no la velocidad.</li>" +
      "<li>Fallar no elimina: siempre puedes seguir intentando con las opciones restantes.</li>" +
      "</ul>" +
      "</div>" +

      '<div class="acciones">' +
      '<button class="btn primario" data-accion="menu">⬅ Volver al menú</button>' +
      "</div>" +
      "</div>" +
      pie()
    );
  }

  // ==========================================================================
  //  PANTALLA: JUEGO (modo QUIZ)
  // ==========================================================================
  function vistaQuiz() {
    const niv = nivelActual();
    const reto = retoActual();
    const total = niv.retos.length;
    const respondida = estado.acertada !== null;

    // Premisas mostradas como líneas numeradas (con KaTeX).
    const premisasHTML = reto.premisas.map(function (p, i) {
      return (
        '<div class="premisa"><span class="n">(' + (i + 1) + ")</span>" +
        '<span class="formula">' + mate(p) + "</span></div>"
      );
    }).join("");

    // En preguntas de regla/validez también se muestra la conclusión.
    let conclusionHTML = "";
    if (reto.tipo === "regla" || reto.tipo === "validez") {
      conclusionHTML =
        '<div class="premisa conclusion"><span class="n">∴</span>' +
        '<span class="formula">' + mate(reto.conclusion) + "</span></div>";
    }

    // Opciones EN EL ORDEN BARAJADO. 'data-i' lleva el índice REAL.
    const opcionesHTML = estado.orden.map(function (iReal) {
      const op = reto.opciones[iReal];
      let clase = "opcion";
      if (estado.acertada === iReal) clase += " correcta";
      if (estado.descartadas.indexOf(iReal) >= 0) clase += " descartada";
      const bloqueada = respondida || estado.descartadas.indexOf(iReal) >= 0;
      const contenido =
        reto.tipo === "conclusion"
          ? '<div class="formula">' + mate(op.texto) + "</div>"
          : '<div class="texto-opcion">' + esc(op.texto) + "</div>";
      return (
        '<button class="' + clase + '" data-accion="responder" data-i="' + iReal +
        '"' + (bloqueada ? " disabled" : "") + ">" + contenido + "</button>"
      );
    }).join("");

    // Al acertar: explicación + comprobación opcional + botón para avanzar.
    let despuesHTML = "";
    if (respondida) {
      const esUltima = estado.retoIndex >= total - 1;
      despuesHTML =
        '<div class="explicacion">📘 ' + esc(reto.explicacion) + "</div>" +
        '<div class="acciones" style="justify-content:flex-start">' +
        '<button class="btn exito" data-accion="sig-pregunta">' +
        (esUltima ? "Ver resumen del nivel 🏁" : "Siguiente pregunta ▶") +
        "</button>" +
        '<button class="btn chico" data-accion="ver-comprobacion">' +
        (estado.verComprobacion ? "Ocultar" : "Ver") + " comprobación</button>" +
        "</div>" +
        (estado.verComprobacion
          ? tablaVerdadTeorema(reto.premisas, objetivoComprobacion(reto))
          : "");
    }

    return (
      encabezado() +
      barra(true) +
      progresoHTML("Pregunta", estado.retoIndex, total, respondida) +
      '<div class="panel">' +
      "<h2>" + esc(niv.titulo) + " · " + esc(reto.nombre) + "</h2>" +
      '<p class="pregunta">' + esc(reto.pregunta) + "</p>" +
      '<div class="premisas">' + premisasHTML + conclusionHTML + "</div>" +
      avisoHTML() +
      '<div class="opciones">' + opcionesHTML + "</div>" +
      (respondida
        ? ""
        : '<div class="acciones" style="justify-content:flex-start;margin-top:12px">' +
          '<button class="btn" data-accion="pista">💡 Pista</button>' +
          "</div>") +
      despuesHTML +
      "</div>" +
      pie()
    );
  }

  // ==========================================================================
  //  PANTALLA: JUEGO (modo CONJUNTOS)
  // ==========================================================================
  function vistaConjuntos() {
    const niv = nivelActual();
    const reto = retoActual();
    const total = niv.retos.length;
    const paso = reto.pasos[Math.min(estado.pasoIndex, reto.pasos.length - 1)];

    // Opciones del paso actual EN ORDEN BARAJADO (una es correcta; las otras
    // son trampas que el motor rechaza por tabla de pertenencia).
    const opcionesHTML = estado.orden.map(function (iReal) {
      const op = paso.opciones[iReal];
      let clase = "opcion";
      if (estado.descartadas.indexOf(iReal) >= 0) clase += " descartada";
      const bloqueada = estado.retoListo || estado.descartadas.indexOf(iReal) >= 0;
      return (
        '<button class="' + clase + '" data-accion="sel-opcion" data-i="' + iReal +
        '"' + (bloqueada ? " disabled" : "") + ">" +
        '<div class="ley">' + esc(op.ley) + "</div>" +
        '<div class="formula">' + mate(op.expr) + "</div>" +
        "</button>"
      );
    }).join("");

    // OJO: la meta NO se muestra durante el juego (antes se mostraba y, en los
    // retos de un paso, la respuesta correcta quedaba a la vista). El jugador
    // debe DESCUBRIR a qué es igual; la identidad completa se revela al final.
    let cuerpoHTML = "";
    if (estado.retoListo) {
      const esUltimo = estado.retoIndex >= total - 1;
      cuerpoHTML =
        '<div class="meta-caja"><div class="etq">Identidad demostrada</div>' +
        '<div class="formula">' + mate(reto.inicio + " = " + reto.meta) + "</div></div>" +
        avisoHTML() +
        '<div class="acciones" style="justify-content:flex-start">' +
        '<button class="btn exito" data-accion="sig-pregunta">' +
        (esUltimo ? "Ver resumen del nivel 🏁" : "Siguiente reto ▶") +
        "</button>" +
        "</div>";
    } else {
      cuerpoHTML =
        '<div class="panel" style="text-align:center">' +
        '<div class="etq" style="font-size:.8rem;color:var(--tiza-tenue)">Expresión actual (paso ' +
        (Math.min(estado.pasoIndex, reto.pasos.length - 1) + 1) + " de " + reto.pasos.length + ")</div>" +
        '<div class="formula" style="font-size:1.6rem;margin-top:6px">' + mate(estado.actualExpr) + "</div>" +
        "</div>" +
        avisoHTML() +
        '<p class="descripcion">¿A qué es igual? Elige la ley bien aplicada (las trampas no son iguales):</p>' +
        '<div class="opciones">' + opcionesHTML + "</div>" +
        '<div class="acciones" style="justify-content:flex-start;margin-top:12px">' +
        '<button class="btn" data-accion="pista">💡 Pista</button>' +
        '<button class="btn chico" data-accion="reintentar">↺ Reiniciar reto</button>' +
        "</div>";
    }

    return (
      encabezado() +
      barra(true) +
      progresoHTML("Reto", estado.retoIndex, total, estado.retoListo) +
      '<div class="panel">' +
      "<h2>" + esc(niv.titulo) + " · " + esc(reto.nombre) + "</h2>" +
      '<p class="descripcion">' + esc(niv.descripcion) + "</p>" +
      cuerpoHTML +
      "</div>" +
      pie()
    );
  }

  // ==========================================================================
  //  PANTALLA: RESUMEN DE NIVEL (estrellas + estadísticas)
  // ==========================================================================
  function vistaResumen() {
    const niv = nivelActual();
    const hayMasNiveles = estado.nivelIndex < NIVELES.length - 1;
    const ganados = Math.max(0, estado.puntos - estado.stats.puntosInicio);
    // ¿De verdad están completados TODOS los niveles? (Antes el mensaje salía
    // con sólo terminar el último nivel, aunque faltaran los demás.) El nivel
    // recién terminado ya se guardó en el progreso (finalizarNivel), así que
    // basta revisar que cada nivel tenga al menos una estrella.
    const todosCompletos = NIVELES.every(function (n) {
      return (estado.progreso.niveles[n.id] || 0) > 0;
    });

    let acciones = "";
    if (hayMasNiveles)
      acciones += '<button class="btn exito" data-accion="sig-nivel">Siguiente nivel ▶</button>';
    acciones += '<button class="btn" data-accion="repetir-nivel">↺ Repetir nivel</button>';
    acciones += '<button class="btn" data-accion="menu">Menú</button>';

    return (
      encabezado() +
      barra(true) +
      '<div class="victoria">' +
      '<div class="estrellas-grandes">' + estrellasHTML(estado.estrellas) + "</div>" +
      "<h2>¡Nivel " + niv.id + " completado!</h2>" +
      '<p class="puntos-gana">+' + ganados + " puntos en este nivel</p>" +
      '<div class="resumen-stats">' +
      '<div class="stat"><div class="valor">' + estado.stats.aciertos + '</div><div class="etq">aciertos</div></div>' +
      '<div class="stat"><div class="valor">' + estado.stats.fallos + '</div><div class="etq">errores</div></div>' +
      '<div class="stat"><div class="valor">' + estado.stats.rachaMax + '</div><div class="etq">racha máx.</div></div>' +
      '<div class="stat"><div class="valor">' + estado.puntos + '</div><div class="etq">puntos totales</div></div>' +
      "</div>" +
      (todosCompletos
        ? "<p>¡Completaste todos los niveles! 🎓</p>"
        : !hayMasNiveles
          ? "<p>Este era el último nivel. ¡Aún puedes completar los que te falten desde el menú!</p>"
          : "") +
      '<div class="acciones">' + acciones + "</div>" +
      "</div>" +
      pie()
    );
  }

  // ==========================================================================
  //  PARTES REUTILIZABLES (encabezado, barra, progreso, avisos, tablas, pie)
  // ==========================================================================
  function encabezado() {
    return (
      '<div class="encabezado">' +
      '<h1 class="tiza-font">Constructor de Demostraciones</h1>' +
      '<p class="sub">Grupo 4 · Teoría de conjuntos y reglas de inferencia</p>' +
      '<p class="sub">Integrantes: Daniel Rosales Contreras, Cristopher vargas Centeno, wilmer Guzman Perez</p>' +
      '<p class="sub">Universidad Tecnica Nacional, UTN · 2026 II Cuatrimestre</p>' +
      "</div>"
    );
  }

  // Barra superior con los marcadores. Si acaba de cambiar el puntaje
  // (estado.delta), el chip de puntos "salta" y muestra un +N / −N flotante.
  function barra(enJuego) {
    let flotante = "";
    let bump = "";
    if (estado.delta !== null) {
      const positivo = estado.delta > 0;
      flotante =
        '<span class="flotante ' + (positivo ? "gana" : "pierde") + '">' +
        (positivo ? "+" : "") + estado.delta + "</span>";
      bump = " bump";
    }
    const marcadores =
      '<div class="marcadores">' +
      '<span class="chip' + bump + '">⭐ Puntos: <b>' + estado.puntos + "</b>" + flotante + "</span>" +
      '<span class="chip">🔥 Racha: <b>' + estado.racha + "</b></span>" +
      '<span class="chip">🏆 Mejor: <b>' + estado.progreso.mejor + "</b></span>" +
      "</div>";
    const boton = enJuego
      ? '<button class="btn chico" data-accion="menu">⬅ Menú</button>'
      : "";
    return '<div class="barra">' + marcadores + boton + "</div>";
  }

  // Barra de progreso del nivel: "Pregunta 3 de 7" + relleno proporcional.
  function progresoHTML(etiqueta, indice, total, actualLista) {
    const hechas = indice + (actualLista ? 1 : 0);
    const pct = Math.round((hechas / total) * 100);
    return (
      '<div class="progreso">' +
      '<span class="progreso-texto">' + etiqueta + " " + (indice + 1) + " de " + total + "</span>" +
      '<div class="progreso-barra"><div class="progreso-relleno" style="width:' + pct + '%"></div></div>' +
      "</div>"
    );
  }

  function avisoHTML() {
    if (!estado.aviso) return "";
    return (
      '<div class="aviso ' + estado.aviso.tipo + '">' + estado.aviso.texto + "</div>"
    );
  }

  function pie() {
    return (
      '<p class="pie">Hecho por el Grupo 4 · html, css, js + libreria KaTeX · ' +
      "Matemática para la Computación II, Prof. Katherine Maria Rivas Rosales</p>" 
    );
  }

  // Tabla de verdad que comprueba el TEOREMA completo:
  //   (premisa1 ∧ premisa2 ∧ ...) → objetivo
  // Si es tautología (última columna toda V) → el razonamiento es VÁLIDO.
  // Si hay una fila F → es una FALACIA (esa fila es el contraejemplo).
  function tablaVerdadTeorema(premisasTextos, objetivoTexto) {
    const premisas = premisasTextos.map(Motor.analizar);
    const objetivo = Motor.analizar(objetivoTexto);
    let antecedente = premisas[0];
    for (let k = 1; k < premisas.length; k++)
      antecedente = { tipo: "y", a: antecedente, b: premisas[k] };
    const implicacion = { tipo: "imp", a: antecedente, b: objetivo };
    const tabla = Motor.tablaDeVerdad(implicacion);

    const filas = tabla.filas.map(function (f) {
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
      }).join("") + "<th>(Premisas) → Conclusión</th>";

    return (
      '<div class="aviso info" style="margin-top:12px">' +
      "<b>Comprobación (método del curso):</b> el razonamiento es válido ⟺ la última columna es " +
      "<span class='v'>V</span> en todas las filas (una tautología)." +
      "</div>" +
      '<table class="tabla-verdad"><thead><tr>' + cabecera + "</tr></thead><tbody>" +
      filas + "</tbody></table>" +
      '<p class="descripcion">Resultado: ' +
      (esTaut
        ? "<span class='v'>es tautología → razonamiento VÁLIDO</span>"
        : "<span class='f'>NO es tautología → es una FALACIA</span>") +
      "</p>"
    );
  }

  // (La tabla de pertenencia ya no se muestra en los niveles de conjuntos: el
  //  motor la sigue usando POR DENTRO para validar cada paso, pero en pantalla
  //  sólo se da el veredicto. La tabla de verdad del quiz sí se conserva.)

  function boolCelda(b) {
    return b
      ? "<span class='v'>V</span>"
      : "<span class='f'>F</span>";
  }

  // Ventana modal del tutorial.
  function modalTutorial() {
    return (
      '<div class="fondo-modal" data-accion="cerrar-modal">' +
      '<div class="modal">' +
      "<h2>¿Cómo se juega?</h2>" +
      "<ol>" +
      "<li><b>Quiz de inferencia (niveles 1 y 2):</b> lee las premisas y responde. " +
      "Hay tres tipos de pregunta: elegir la <b>conclusión</b> correcta, identificar la " +
      "<b>regla</b> usada, y decidir si un razonamiento es <b>válido o falacia</b>. " +
      "Las opciones se barajan cada vez.</li>" +
      "<li><b>Leyes de conjuntos (niveles 3 y 4):</b> descubre <b>a qué es igual</b> la " +
      "expresión eligiendo la ley bien aplicada en cada paso (la respuesta no está a la " +
      "vista). Las trampas no son iguales y el programa las rechaza con la tabla de " +
      "pertenencia; al terminar se muestra la identidad completa que demostraste.</li>" +
      "<li>Ganas <b>puntos</b> por acierto (con bono por <b>racha</b>) y pierdes 5 por error. " +
      "Al final de cada nivel recibes <b>estrellas</b> (3 = sin errores). Usa <b>💡 Pista</b> " +
      "si te atoras y, en el quiz, <b>Ver comprobación</b> para ver la tabla que lo demuestra.</li>" +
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
    else if (estado.pantalla === "reglas") html += vistaReglas();
    else if (estado.pantalla === "quiz") html += vistaQuiz();
    else if (estado.pantalla === "conjuntos") html += vistaConjuntos();
    else if (estado.pantalla === "resumen") html += vistaResumen();
    html += "</div>";
    if (estado.modal) html += modalTutorial();
    document.getElementById("app").innerHTML = html;
    // El +N flotante ya quedó dibujado: lo limpiamos para que no se repita en
    // el siguiente render (la animación corre una sola vez).
    estado.delta = null;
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
      case "reglas":
        estado.pantalla = "reglas";
        estado.aviso = null;
        return render();
      case "cerrar-modal":
        // Cerrar SÓLO si el clic fue directamente en el fondo oscuro o en el
        // botón "¡Entendido!". Un clic dentro del cuadro no debe cerrarlo.
        if (el.classList.contains("fondo-modal") && e.target !== el) return;
        estado.modal = false;
        return render();
      case "jugar-nivel":
        return iniciarNivel(parseInt(el.getAttribute("data-nivel"), 10));
      case "menu":
        estado.pantalla = "inicio";
        estado.aviso = null;
        return render();
      case "reintentar":
        // Restaurar los marcadores a la "foto" tomada al entrar al reto:
        // reiniciar NO debe permitir volver a cobrar puntos por pasos que ya
        // se habían acertado (antes se podían inflar los puntos sin límite).
        if (estado.fotoReto) {
          estado.puntos = estado.fotoReto.puntos;
          estado.racha = estado.fotoReto.racha;
          estado.stats.aciertos = estado.fotoReto.aciertos;
          estado.stats.fallos = estado.fotoReto.fallos;
          estado.stats.rachaMax = estado.fotoReto.rachaMax;
        }
        cargarReto();
        estado.aviso = {
          tipo: "info",
          texto: "↺ Reto reiniciado: los marcadores vuelven a como estaban al empezar el reto.",
        };
        return render();
      case "sig-pregunta":
        return siguienteReto();
      case "sig-nivel":
        return iniciarNivel(estado.nivelIndex + 1);
      case "repetir-nivel":
        return iniciarNivel(estado.nivelIndex);

      // ---- quiz ----
      case "responder":
        return responderQuiz(parseInt(el.getAttribute("data-i"), 10));
      case "ver-comprobacion":
        estado.verComprobacion = !estado.verComprobacion;
        return render();
      case "pista":
        return darPista();

      // ---- conjuntos ----
      case "sel-opcion":
        return elegirOpcion(parseInt(el.getAttribute("data-i"), 10));
    }
  }

  // Avanzar al siguiente reto/pregunta; si era el último, mostrar el resumen.
  function siguienteReto() {
    const niv = nivelActual();
    if (estado.retoIndex >= niv.retos.length - 1) return finalizarNivel();
    estado.retoIndex++;
    cargarReto();
    render();
  }

  // ==========================================================================
  //  ACCIONES DEL MODO QUIZ
  // ==========================================================================
  function responderQuiz(iReal) {
    const reto = retoActual();
    if (estado.acertada !== null) return; // ya respondida
    if (estado.descartadas.indexOf(iReal) >= 0) return; // ya descartada

    const opcion = reto.opciones[iReal];

    // EL MOTOR decide si la opción es correcta (tablas de verdad, no datos).
    if (esOpcionCorrecta(reto, opcion)) {
      estado.acertada = iReal;
      estado.stats.aciertos++;
      subirRacha();
      sumar(15 + Math.max(0, estado.racha - 1) * 2); // acierto + bono por racha
      estado.aviso = { tipo: "ok", texto: "✔ ¡Correcto!" };
    } else {
      estado.descartadas.push(iReal);
      estado.stats.fallos++;
      estado.racha = 0;
      sumar(-5);
      estado.aviso = {
        tipo: "error",
        texto: "✘ Esa no es. La opción queda descartada; intenta otra. (−5)",
      };
    }
    render();
  }

  function darPista() {
    estado.aviso = { tipo: "info", texto: "💡 " + retoActual().pista };
    render();
  }

  // ==========================================================================
  //  ACCIONES DEL MODO CONJUNTOS
  // ==========================================================================
  function elegirOpcion(iReal) {
    const reto = retoActual();
    if (estado.retoListo) return;
    const paso = reto.pasos[estado.pasoIndex];
    if (estado.descartadas.indexOf(iReal) >= 0) return;
    const op = paso.opciones[iReal];
    const anterior = estado.actualExpr;

    // El MOTOR comprueba si la transformación es válida (misma pertenencia).
    const valido = Conjuntos.validarTransformacion(anterior, op.expr);

    if (!valido) {
      estado.descartadas.push(iReal);
      estado.stats.fallos++;
      sumar(-5);
      estado.racha = 0;
      estado.aviso = {
        tipo: "error",
        texto: "✘ «" + esc(op.expr) + "» NO es igual (lo comprueba la tabla de pertenencia). (−5)",
      };
      return render();
    }

    // Paso correcto: avanzamos.
    estado.stats.aciertos++;
    subirRacha();
    sumar(15 + Math.max(0, estado.racha - 1) * 2);
    estado.actualExpr = op.expr;
    estado.pasoIndex++;
    estado.descartadas = [];
    estado.aviso = {
      tipo: "ok",
      texto: "✔ ¡Correcto! (" + esc(op.ley) + ", comprobado por pertenencia)",
    };

    // ¿Terminamos la demostración?
    if (Conjuntos.esMeta(estado.actualExpr, reto.meta) || estado.pasoIndex >= reto.pasos.length) {
      estado.retoListo = true;
      sumar(25); // bono por completar la identidad
      estado.aviso = { tipo: "ok", texto: "⭐ ¡Identidad demostrada! (+25 de bono)" };
    } else {
      // Barajar las opciones del paso siguiente.
      estado.orden = mezclar(reto.pasos[estado.pasoIndex].opciones.length);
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
    document.getElementById("app").addEventListener("click", onClick);
    render();
  }

  // Esperar a que el HTML esté listo antes de dibujar.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
