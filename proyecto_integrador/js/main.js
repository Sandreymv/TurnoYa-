/* TurnoYa - JavaScript principal
   Inicializa Materialize e implementa las interacciones:
   0) Accesibilidad: botón flotante y barra (texto, contraste, enlaces, espaciado, letra) y avisos para lectores de pantalla
   1) Toast de bienvenida (inicio)
   2) Mostrar/ocultar detalles, filtro y cambio de color (avances)
   3) Validación del formulario de contacto (contacto)
   4) Turnos: filas compartidas, vista del ciudadano (turnos) y Panel de atención del administrador (admin)
   5) Estilo: comparador antes / ahora
   El sitio no usa animaciones: todo cambia de forma inmediata. */
document.addEventListener("DOMContentLoaded", function () {
  // Inicializar componentes de Materialize (sin animaciones largas)
  // El botón «Menú» está a la derecha: el menú lateral entra por ese lado y el botón anuncia si está abierto
  var botonMenu = document.querySelector(".boton-menu");
  M.Sidenav.init(document.querySelectorAll(".sidenav"), {
    edge: "right",
    inDuration: 150,
    outDuration: 100,
    onOpenStart: function () { if (botonMenu) botonMenu.setAttribute("aria-expanded", "true"); },
    // Al abrir, el foco entra al menú; al cerrar, vuelve al botón «Menú»
    onOpenEnd: function (menu) { var primero = menu.querySelector("a[href]"); if (primero) primero.focus(); },
    onCloseEnd: function () { if (botonMenu) { botonMenu.setAttribute("aria-expanded", "false"); botonMenu.focus(); } }
  });
  // Materialize no cierra el menú lateral con Escape: se agrega
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".sidenav").forEach(function (menu) {
      var instancia = M.Sidenav.getInstance(menu);
      if (instancia && instancia.isOpen) instancia.close();
    });
  });
  M.Collapsible.init(document.querySelectorAll(".collapsible"), {
    accordion: false,
    inDuration: 0,
    outDuration: 0,
    onOpenStart: function (li) { marcarExpandido(li, true); },
    onCloseStart: function (li) { marcarExpandido(li, false); }
  });
  M.Modal.init(document.querySelectorAll(".modal"), { inDuration: 0, outDuration: 0 });

  iniciarAccesibilidad();
  iniciarTablasDesplazables();

  var pagina = document.body.dataset.pagina;
  if (pagina === "inicio") iniciarBienvenida();
  if (pagina === "turnos") iniciarTurnos();
  if (pagina === "avances") iniciarAvances();
  if (pagina === "contacto") iniciarContacto();
  if (pagina === "admin") iniciarAdmin();
  if (pagina === "estilo") iniciarEstilo();
});

function marcarExpandido(li, abierto) {
  var cabecera = li.querySelector(".collapsible-header");
  if (cabecera) cabecera.setAttribute("aria-expanded", abierto ? "true" : "false");
}

/* 0. Accesibilidad */
// Muestra un aviso en pantalla y lo hace leer al lector de pantalla
// soloLector: el cambio ya se ve en pantalla (p. ej. un interruptor), así que solo se anuncia en voz alta
function avisar(texto, duracion, soloLector) {
  if (!soloLector) {
    M.toast({ html: texto, displayLength: duracion || 4000 });
    // El aviso visual ya se anuncia por #aviso-lector: se oculta a los lectores para no leerlo dos veces
    var contenedor = document.getElementById("toast-container");
    if (contenedor) contenedor.setAttribute("aria-hidden", "true");
  }
  var region = document.getElementById("aviso-lector");
  if (region) {
    region.textContent = "";
    setTimeout(function () { region.textContent = texto; }, 50);
  }
}

// Lee y guarda preferencias sin romper la página si el navegador bloquea el almacenamiento
function leerPreferencia(clave) {
  try { return localStorage.getItem(clave); } catch (e) { return null; }
}
function guardarPreferencia(clave, valor) {
  try { localStorage.setItem(clave, valor); } catch (e) { /* sin almacenamiento: solo dura esta página */ }
}

// Opciones que se activan o desactivan: [clave guardada, atributo en <html>, valor]
var OPCIONES_ACC = {
  contraste: ["ty-contraste", "data-contraste", "alto", "Alto contraste"],
  enlaces: ["ty-enlaces", "data-enlaces", "subrayados", "Subrayado de enlaces"],
  espaciado: ["ty-espaciado", "data-espaciado", "amplio", "Espacio entre líneas"],
  fuente: ["ty-fuente", "data-fuente", "legible", "Letra para baja visión"]
};

// Atkinson Hyperlegible: letra diseñada para personas con baja visión (se carga solo si se pide)
function cargarFuenteLegible() {
  if (document.getElementById("fuente-legible")) return;
  var enlace = document.createElement("link");
  enlace.id = "fuente-legible";
  enlace.rel = "stylesheet";
  enlace.href = "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap";
  document.head.appendChild(enlace);
}

function iniciarAccesibilidad() {
  var html = document.documentElement;
  var MAXIMO = 3;
  var nivel = parseInt(leerPreferencia("ty-texto"), 10) || 0;

  function aplicarTexto() {
    if (nivel > 0) html.setAttribute("data-texto", nivel); else html.removeAttribute("data-texto");
    guardarPreferencia("ty-texto", nivel);
    var indicador = document.getElementById("acc-tamano");
    if (indicador) indicador.textContent = (100 + nivel * 12.5) + " %";
    // Medidor de 4 pasos del panel flotante
    document.querySelectorAll("#acc-nivel span").forEach(function (s, i) { s.classList.toggle("activo", i <= nivel); });
    // A− y A+ se marcan como no disponibles en los extremos (siguen enfocables)
    marcarDisponible("menos", nivel > 0);
    marcarDisponible("mas", nivel < MAXIMO);
    actualizarResumen();
  }
  function aplicarOpcion(nombre, activa) {
    var op = OPCIONES_ACC[nombre];
    if (activa) html.setAttribute(op[1], op[2]); else html.removeAttribute(op[1]);
    guardarPreferencia(op[0], activa ? "1" : "0");
    // Todos los botones de esa opción muestran el mismo estado
    document.querySelectorAll('[data-acc="' + nombre + '"]').forEach(function (b) { b.setAttribute("aria-pressed", activa ? "true" : "false"); });
    if (nombre === "fuente" && activa) cargarFuenteLegible();
    actualizarResumen();
  }
  function marcarDisponible(accion, disponible) {
    document.querySelectorAll('[data-acc="' + accion + '"]').forEach(function (b) {
      if (disponible) b.removeAttribute("aria-disabled"); else b.setAttribute("aria-disabled", "true");
    });
  }
  // Cuántos ajustes hay activos: se muestra en el panel y en la insignia del botón flotante
  function actualizarResumen() {
    var activos = nivel > 0 ? 1 : 0;
    Object.keys(OPCIONES_ACC).forEach(function (n) { if (html.getAttribute(OPCIONES_ACC[n][1]) === OPCIONES_ACC[n][2]) activos++; });
    var frase = activos === 0 ? "Sin ajustes activos" : activos === 1 ? "1 ajuste activo" : activos + " ajustes activos";
    var estado = document.getElementById("acc-estado");
    if (estado) estado.textContent = frase;
    var insignia = document.getElementById("acc-insignia");
    if (insignia) { insignia.textContent = activos; insignia.hidden = activos === 0; }
    var lector = document.getElementById("acc-activos-lector");
    if (lector) lector.textContent = activos ? "(" + frase + ")" : "";
    marcarDisponible("restablecer", activos > 0);
  }

  aplicarTexto();
  Object.keys(OPCIONES_ACC).forEach(function (nombre) { aplicarOpcion(nombre, leerPreferencia(OPCIONES_ACC[nombre][0]) === "1"); });

  document.querySelectorAll("[data-acc]").forEach(function (boton) {
    boton.addEventListener("click", function () {
      var accion = boton.dataset.acc;
      if (OPCIONES_ACC[accion]) {
        var activa = html.getAttribute(OPCIONES_ACC[accion][1]) !== OPCIONES_ACC[accion][2];
        aplicarOpcion(accion, activa);
        avisar(OPCIONES_ACC[accion][3] + (activa ? ": activado" : ": desactivado"), 2000, true);
        return;
      }
      if (boton.getAttribute("aria-disabled") === "true") return;
      if (accion === "restablecer") {
        nivel = 0;
        aplicarTexto();
        Object.keys(OPCIONES_ACC).forEach(function (nombre) { aplicarOpcion(nombre, false); });
        avisar("Se restablecieron las opciones de accesibilidad", 2000, true);
        return;
      }
      if (accion === "mas") nivel = Math.min(nivel + 1, MAXIMO);
      if (accion === "menos") nivel = Math.max(nivel - 1, 0);
      if (accion === "normal") nivel = 0;
      aplicarTexto();
      avisar("Tamaño del texto: " + (100 + nivel * 12.5) + " %", 2000, true);
    });
  });

  iniciarPanelAccesibilidad();
}

// Botón flotante: abre y cierra el panel (patrón de «mostrar/ocultar» accesible)
function iniciarPanelAccesibilidad() {
  var boton = document.getElementById("acc-abrir");
  var panel = document.getElementById("acc-panel");
  if (!boton || !panel) return;
  var contenedor = boton.closest(".acc-flotante");
  // Otros botones que también abren el panel (p. ej. el del pie de página)
  var otros = Array.prototype.slice.call(document.querySelectorAll("[data-abrir-acc]"));
  var disparadores = [boton].concat(otros);
  var origen = boton; // a dónde vuelve el foco al cerrar

  function marcar(abierto) {
    disparadores.forEach(function (d) { d.setAttribute("aria-expanded", abierto ? "true" : "false"); });
  }
  function abrir(desde) {
    origen = desde || boton;
    panel.hidden = false;
    marcar(true);
    document.getElementById("acc-titulo").focus();
  }
  function cerrar(devolverFoco) {
    if (panel.hidden) return;
    panel.hidden = true;
    marcar(false);
    if (devolverFoco) origen.focus();
  }
  boton.addEventListener("click", function () { if (panel.hidden) abrir(boton); else cerrar(false); });
  otros.forEach(function (d) { d.addEventListener("click", function () { abrir(d); }); });
  document.getElementById("acc-cerrar").addEventListener("click", function () { cerrar(true); });
  // Escape cierra y devuelve el foco a quien abrió el panel; un clic fuera del panel también lo cierra
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) cerrar(true); });
  document.addEventListener("click", function (e) {
    if (!contenedor.contains(e.target) && !e.target.closest("[data-abrir-acc]")) cerrar(false);
  });
  // Si el foco sale del widget con Tab o Mayús+Tab, el panel se cierra para no quedar abierto encima del contenido
  contenedor.addEventListener("focusout", function (e) {
    if (e.relatedTarget && !contenedor.contains(e.relatedTarget)) cerrar(false);
  });
}

// Tablas que no caben en el celular: su caja se desplaza de lado. Para poder desplazarla con
// el teclado se vuelve enfocable y se nombra (WCAG 2.1.1); si cabe, no agrega una parada de Tab.
function iniciarTablasDesplazables() {
  var cajas = document.querySelectorAll(".tabla-contenedor");
  if (!cajas.length) return;
  function revisar(caja) {
    if (caja.scrollWidth > caja.clientWidth + 1) {
      var titulo = caja.querySelector("caption") || (caja.closest("section, .panel-caja, div") || caja).querySelector("h2, h3");
      caja.tabIndex = 0;
      caja.classList.add("desborda");
      caja.setAttribute("role", "region");
      caja.setAttribute("aria-label", (titulo ? titulo.textContent.trim() : "Tabla") + " (se desplaza de lado)");
    } else if (caja.hasAttribute("tabindex")) {
      caja.removeAttribute("tabindex");
      caja.classList.remove("desborda");
      caja.removeAttribute("role");
      caja.removeAttribute("aria-label");
    }
  }
  if ("ResizeObserver" in window) {
    // Observa la caja y su tabla: la del Panel de atención cambia de tamaño al llegar turnos
    var observador = new ResizeObserver(function (entradas) {
      entradas.forEach(function (e) { revisar(e.target.closest(".tabla-contenedor")); });
    });
    cajas.forEach(function (caja) { observador.observe(caja); if (caja.firstElementChild) observador.observe(caja.firstElementChild); });
  } else {
    cajas.forEach(revisar);
    window.addEventListener("resize", function () { cajas.forEach(revisar); });
  }
}

/* 1. Mensaje de bienvenida */
function iniciarBienvenida() {
  // Se muestra solo una vez por sesión para no molestar al navegar
  var mostrada = false;
  try { mostrada = !!sessionStorage.getItem("bienvenidaMostrada"); } catch (e) { /* sin almacenamiento */ }
  if (!mostrada) {
    avisar("Bienvenido a TurnoYa", 3500);
    try { sessionStorage.setItem("bienvenidaMostrada", "1"); } catch (e) { /* sin almacenamiento */ }
  }
}

/* 2. Avances: interacciones */
function iniciarAvances() {
  // a) Mostrar / ocultar detalle de cada avance
  document.querySelectorAll(".btn-detalle").forEach(function (boton) {
    boton.addEventListener("click", function () {
      var detalle = document.getElementById(boton.getAttribute("aria-controls"));
      var abrir = detalle.hidden;
      detalle.hidden = !abrir;
      boton.setAttribute("aria-expanded", abrir ? "true" : "false");
      boton.querySelector("span").textContent = abrir ? "Ocultar detalle" : "Ver detalle";
      boton.querySelector("i").textContent = abrir ? "expand_less" : "expand_more";
    });
  });

  // b) Filtrar avances por estado
  var chips = document.querySelectorAll(".chips-filtro .chip");
  var items = document.querySelectorAll(".collection-item[data-estado]");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      var filtro = chip.dataset.filtro;
      var visibles = 0;
      items.forEach(function (item) {
        var mostrar = filtro === "todos" || item.dataset.estado === filtro;
        item.style.display = mostrar ? "" : "none";
        if (mostrar) visibles++;
      });
      avisar("Mostrando " + visibles + " avances", 2000);
    });
  });

  // c) Calcular el progreso global a partir de los avances
  var total = items.length;
  var listos = document.querySelectorAll('.collection-item[data-estado="listo"]').length;
  var enProceso = document.querySelectorAll('.collection-item[data-estado="proceso"]').length;
  var porcentaje = Math.round(((listos + enProceso * 0.5) / total) * 100);
  document.getElementById("barra-progreso").style.width = porcentaje + "%";
  document.getElementById("progreso-general").setAttribute("aria-valuenow", porcentaje);
  document.getElementById("texto-progreso").textContent = porcentaje + "% completado";
  document.getElementById("numero-progreso").textContent = porcentaje + "%";

  // d) Cambiar el color de fondo de la página al hacer clic
  // Solo tonos claros de la paleta de TurnoYa: blanco, papel, índigo claro y ámbar claro
  var colores = ["#ffffff", "#faf6ee", "#ececf9", "#fff4dc"];
  var indice = 0;
  document.getElementById("btn-color").addEventListener("click", function () {
    indice = (indice + 1) % colores.length;
    document.body.style.backgroundColor = colores[indice];
    avisar("Color de fondo cambiado", 1500);
  });
}

/* 3. Contacto: validación del formulario */
function iniciarContacto() {
  var formulario = document.getElementById("form-contacto");
  var modal = M.Modal.getInstance(document.getElementById("modal-exito"));

  // El error se escribe como texto real para que el lector de pantalla lo lea
  function mostrarError(campo, mensaje) {
    campo.classList.remove("valid");
    campo.classList.add("invalid");
    campo.setAttribute("aria-invalid", "true");
    document.getElementById("error-" + campo.id).textContent = mensaje;
  }
  function marcarValido(campo) {
    campo.classList.remove("invalid");
    campo.classList.add("valid");
    campo.removeAttribute("aria-invalid");
    document.getElementById("error-" + campo.id).textContent = "";
  }

  function validarNombre() {
    var campo = document.getElementById("nombre");
    var v = campo.value.trim();
    if (v.length < 3) { mostrarError(campo, "Escribe tu nombre (mínimo 3 caracteres)."); return false; }
    marcarValido(campo); return true;
  }
  function validarCorreo() {
    var campo = document.getElementById("correo");
    var v = campo.value.trim();
    var patron = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (v === "") { mostrarError(campo, "Escribe tu correo electrónico."); return false; }
    if (!patron.test(v)) { mostrarError(campo, "Escribe un correo válido, por ejemplo nombre@correo.com."); return false; }
    marcarValido(campo); return true;
  }
  function validarMensaje() {
    var campo = document.getElementById("mensaje");
    var v = campo.value.trim();
    if (v.length < 10) { mostrarError(campo, "El mensaje debe tener al menos 10 caracteres."); return false; }
    marcarValido(campo); return true;
  }

  // Validación al salir de cada campo
  document.getElementById("nombre").addEventListener("blur", validarNombre);
  document.getElementById("correo").addEventListener("blur", validarCorreo);
  document.getElementById("mensaje").addEventListener("blur", validarMensaje);

  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    // Se ejecutan todas (sin cortocircuito) para mostrar todos los errores a la vez
    var resultados = [validarNombre(), validarCorreo(), validarMensaje()];
    if (resultados.every(Boolean)) {
      document.getElementById("resumen-nombre").textContent = document.getElementById("nombre").value.trim();
      modal.open();
      formulario.reset();
      formulario.querySelectorAll(".valid").forEach(function (c) { c.classList.remove("valid"); });
    } else {
      // Se lleva el foco al primer campo con error
      formulario.querySelector(".invalid").focus();
      avisar("Revisa los campos marcados en rojo");
    }
  });
}

/* 4. Turnos por entidad (simulación en el navegador)
   Cada entidad tiene su propia fila, servicios y módulos. Cada servicio se atiende
   en su módulo: el Módulo 1 llama los turnos del primer servicio, y así.
   Un turno se identifica por la entidad (sigla y color) + el código (letra del servicio y número). */
var ENTIDADES = [
  { id: "univalle", sigla: "UV", nombre: "Universidad del Valle", tipo: "Educación", sede: "Sede Tuluá · Registro académico",
    icono: "school", color: "indigo",
    servicios: [{ letra: "A", nombre: "Matrículas" }, { letra: "B", nombre: "Tesorería" }, { letra: "C", nombre: "Certificados" }, { letra: "D", nombre: "Admisiones" }] },
  { id: "banco-andino", sigla: "BA", nombre: "Banco Andino", tipo: "Bancos", sede: "Oficina Centro",
    icono: "account_balance", color: "ambar",
    servicios: [{ letra: "C", nombre: "Caja" }, { letra: "A", nombre: "Asesoría" }, { letra: "R", nombre: "Créditos" }, { letra: "T", nombre: "Tarjetas" }] },
  { id: "hospital-central", sigla: "HC", nombre: "Hospital Central", tipo: "Salud", sede: "Consulta externa",
    icono: "local_hospital", color: "durazno",
    servicios: [{ letra: "P", nombre: "Admisión prioritaria" }, { letra: "C", nombre: "Consulta externa" }, { letra: "L", nombre: "Laboratorio" }, { letra: "F", nombre: "Farmacia" }] },
  { id: "eps-vida-sana", sigla: "EV", nombre: "EPS Vida Sana", tipo: "Salud", sede: "Punto de atención al afiliado",
    icono: "health_and_safety", color: "menta",
    servicios: [{ letra: "A", nombre: "Autorizaciones" }, { letra: "C", nombre: "Citas médicas" }, { letra: "F", nombre: "Afiliaciones" }, { letra: "M", nombre: "Medicamentos" }] },
  { id: "alcaldia", sigla: "AM", nombre: "Alcaldía Municipal", tipo: "Gobierno", sede: "Atención al ciudadano",
    icono: "location_city", color: "lavanda",
    servicios: [{ letra: "I", nombre: "Impuestos" }, { letra: "S", nombre: "SISBÉN" }, { letra: "V", nombre: "Ventanilla única" }, { letra: "C", nombre: "Certificados" }] },
  { id: "laboratorio-vital", sigla: "LV", nombre: "Laboratorio Vital", tipo: "Salud", sede: "Toma de muestras",
    icono: "biotech", color: "rosa",
    servicios: [{ letra: "T", nombre: "Toma de muestras" }, { letra: "R", nombre: "Entrega de resultados" }, { letra: "F", nombre: "Facturación" }] }
];

function entidadPorId(id) { return ENTIDADES.filter(function (e) { return e.id === id; })[0] || null; }
function servicioDe(ent, letra) { return ent.servicios.filter(function (s) { return s.letra === letra; })[0]; }
function moduloDe(ent, letra) { return ent.servicios.indexOf(servicioDe(ent, letra)) + 1; }
function personas(n) { return n === 1 ? "1 persona" : n + " personas"; }
function siglaHtml(ent) { return '<span class="sigla ent-' + ent.color + '">' + ent.sigla + "</span>"; }

/* Estado compartido de las filas
   Se guarda en localStorage para que la página de Turnos (ciudadano) y el Panel de
   atención (administrador), abiertos en dos pestañas, vean la misma fila. Si el
   navegador bloquea el almacenamiento, funciona solo dentro de la página. */
var TURNOS = (function () {
  var CLAVE = "ty-filas-v1";
  var CLAVE_MIS = "ty-mis-turnos-v1";
  var INTERVALO = 5000;          // cada 5 s llegan personas nuevas (y, en modo automático, se llama)
  var UN_DIA = 24 * 60 * 60 * 1000;
  var MAX_LLAMADOS = 3;
  var memoria = {};

  function leer(clave) {
    var texto = null;
    try { texto = localStorage.getItem(clave); } catch (e) { texto = memoria[clave] || null; }
    try { return texto ? JSON.parse(texto) : null; } catch (e) { return null; }
  }
  function escribir(clave, valor) {
    var texto = JSON.stringify(valor);
    memoria[clave] = texto;
    try { localStorage.setItem(clave, texto); } catch (e) { /* solo en memoria */ }
  }

  function alAzar(ent) { return ent.servicios[Math.floor(Math.random() * ent.servicios.length)]; }
  function nuevoTurno(est, entId, letra) {
    var fila = est.entidades[entId];
    fila.contador[letra]++;
    return { codigo: letra + String(fila.contador[letra]).padStart(3, "0"), letra: letra, llegada: Date.now(), llamadas: 0 };
  }

  // Estado inicial: cada módulo atendiendo a alguien y unas cuantas personas en fila
  function crear() {
    var est = { creado: Date.now(), ultimoAvance: Date.now(), automatico: false, entidades: {} };
    ENTIDADES.forEach(function (ent, k) {
      var fila = est.entidades[ent.id] = { contador: {}, cola: [], modulos: [], ultimoLlamado: null, historial: [], cerrados: {}, atendidos: 0, ausentes: 0, cancelados: 0 };
      ent.servicios.forEach(function (s, n) { fila.contador[s.letra] = 5 + ((k * 7 + n * 3) % 20); });
      ent.servicios.forEach(function (s, n) {
        var t = nuevoTurno(est, ent.id, s.letra);
        t.llamadas = 1;
        fila.modulos.push({ numero: n + 1, letra: s.letra, turno: t });
      });
      var primero = fila.modulos[0];
      fila.ultimoLlamado = { codigo: primero.turno.codigo, letra: primero.letra, modulo: 1, llamadas: 1 };
      for (var i = 0; i < 3 + (k % 3); i++) fila.cola.push(nuevoTurno(est, ent.id, alAzar(ent).letra));
    });
    return est;
  }

  function estado() {
    var est = leer(CLAVE);
    // Se reinicia si no existe o si es de otro día
    if (!est || !est.entidades || Date.now() - est.creado > UN_DIA) {
      est = crear();
      escribir(CLAVE, est);
      escribir(CLAVE_MIS, []);
    }
    return est;
  }
  // Lee el estado más reciente, aplica un cambio y lo guarda
  function modificar(cambio) {
    var est = estado();
    var resultado = cambio(est);
    escribir(CLAVE, est);
    return resultado;
  }

  // ¿Dónde está un turno? En la fila, en un módulo o ya cerrado
  function situacion(est, entId, codigo) {
    var fila = est.entidades[entId], i;
    for (i = 0; i < fila.cola.length; i++) {
      if (fila.cola[i].codigo === codigo) return { estado: "espera", turno: fila.cola[i] };
    }
    for (i = 0; i < fila.modulos.length; i++) {
      var m = fila.modulos[i];
      if (m.turno && m.turno.codigo === codigo) return { estado: "llamado", turno: m.turno, modulo: m.numero };
    }
    return { estado: fila.cerrados[codigo] || "desconocido" };
  }
  // Personas delante en el mismo servicio (cada servicio tiene su módulo)
  function delante(est, entId, codigo, letra) {
    var cola = est.entidades[entId].cola, n = 0;
    for (var i = 0; i < cola.length; i++) {
      if (cola[i].codigo === codigo) return n;
      if (cola[i].letra === letra) n++;
    }
    return n;
  }
  function enEspera(est, entId, letra) {
    return est.entidades[entId].cola.filter(function (t) { return t.letra === letra; }).length;
  }

  // --- Acciones del ciudadano ---
  function pedir(est, entId, letra) {
    var t = nuevoTurno(est, entId, letra);
    est.entidades[entId].cola.push(t);
    return t;
  }
  function cancelar(est, entId, codigo) {
    var fila = est.entidades[entId];
    fila.cola = fila.cola.filter(function (t) { return t.codigo !== codigo; });
    fila.cerrados[codigo] = "cancelado";
    fila.cancelados++;
  }

  // --- Acciones del administrador ---
  function llamarSiguiente(est, entId, numero) {
    var fila = est.entidades[entId], m = fila.modulos[numero - 1];
    if (m.turno) return null;
    for (var i = 0; i < fila.cola.length; i++) {
      if (fila.cola[i].letra === m.letra) {
        var t = fila.cola.splice(i, 1)[0];
        t.llamadas = 1;
        t.horaLlamado = Date.now();
        m.turno = t;
        fila.ultimoLlamado = { codigo: t.codigo, letra: t.letra, modulo: numero, llamadas: 1 };
        return t;
      }
    }
    return null;
  }
  function repetir(est, entId, numero) {
    var fila = est.entidades[entId], t = fila.modulos[numero - 1].turno;
    if (!t || t.llamadas >= MAX_LLAMADOS) return null;
    t.llamadas++;
    fila.ultimoLlamado = { codigo: t.codigo, letra: t.letra, modulo: numero, llamadas: t.llamadas };
    return t;
  }
  function cerrar(est, entId, numero, resultado) {
    var fila = est.entidades[entId], m = fila.modulos[numero - 1], t = m.turno;
    if (!t) return null;
    m.turno = null;
    fila.cerrados[t.codigo] = resultado;
    var claves = Object.keys(fila.cerrados);
    if (claves.length > 80) delete fila.cerrados[claves[0]];
    fila.historial.unshift({ codigo: t.codigo, letra: t.letra, modulo: numero, resultado: resultado, hora: Date.now(),
      espera: t.horaLlamado ? Math.round((t.horaLlamado - t.llegada) / 60000) : null });
    fila.historial = fila.historial.slice(0, 20);
    if (resultado === "atendido") fila.atendidos++; else fila.ausentes++;
    return t;
  }

  // Llegan personas nuevas y, en modo automático, se llama sin administrador
  function avanzar() {
    var est = estado();
    if (Date.now() - est.ultimoAvance < INTERVALO) return false;
    est.ultimoAvance = Date.now();
    ENTIDADES.forEach(function (ent) {
      var fila = est.entidades[ent.id];
      if (fila.cola.length < 3 || (fila.cola.length < 7 && Math.random() < 0.4)) fila.cola.push(nuevoTurno(est, ent.id, alAzar(ent).letra));
      if (est.automatico && Math.random() < 0.85) {
        var m = fila.modulos[Math.floor(Math.random() * fila.modulos.length)];
        if (m.turno) cerrar(est, ent.id, m.numero, "atendido");
        llamarSiguiente(est, ent.id, m.numero);
      }
    });
    escribir(CLAVE, est);
    return true;
  }

  // Vuelve a dibujar cuando otra pestaña cambia la fila o cuando llega gente
  function suscribir(dibujar) {
    window.addEventListener("storage", function (e) {
      if (e.key === CLAVE || e.key === CLAVE_MIS || e.key === null) dibujar();
    });
    setInterval(function () { if (avanzar()) dibujar(); }, 1000);
  }

  function reiniciar() {
    escribir(CLAVE, crear());
    escribir(CLAVE_MIS, []);
  }

  return {
    MAX_LLAMADOS: MAX_LLAMADOS,
    MINUTOS_POR_TURNO: 3,
    estado: estado,
    modificar: modificar,
    misTurnos: function () { return leer(CLAVE_MIS) || []; },
    guardarMisTurnos: function (lista) { escribir(CLAVE_MIS, lista); },
    situacion: situacion,
    delante: delante,
    enEspera: enEspera,
    pedir: pedir,
    cancelar: cancelar,
    llamarSiguiente: llamarSiguiente,
    repetir: repetir,
    cerrar: cerrar,
    suscribir: suscribir,
    reiniciar: reiniciar
  };
})();

/* 4a. Turnos: vista del ciudadano */
function iniciarTurnos() {
  var $ = function (id) { return document.getElementById(id); };
  var actual = null;           // entidad abierta (o null en el listado)
  var filtroTipo = "todas";
  var visto = {};              // último estado conocido de cada turno propio, para avisar cambios

  // Mis turnos con su situación actual
  function misTurnos(est) {
    return TURNOS.misTurnos().map(function (t) {
      return { t: t, ent: entidadPorId(t.entidad), s: TURNOS.situacion(est, t.entidad, t.codigo) };
    }).filter(function (m) { return m.ent && m.s.estado !== "desconocido" && m.s.estado !== "cancelado"; });
  }
  function miTurnoEn(est, entId) { return misTurnos(est).filter(function (m) { return m.t.entidad === entId; })[0] || null; }
  function activo(m) { return m && (m.s.estado === "espera" || m.s.estado === "llamado"); }
  function quitarDeMisTurnos(entId, codigo) {
    TURNOS.guardarMisTurnos(TURNOS.misTurnos().filter(function (t) { return !(t.entidad === entId && t.codigo === codigo); }));
  }
  // Solo cambia el HTML si el contenido es distinto (así no se pierde el foco del teclado)
  function poner(el, html) { if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } }

  // --- Avisos cuando el administrador llama, repite o cierra mi turno ---
  function revisarAvisos(est, avisarCambios) {
    misTurnos(est).forEach(function (m) {
      var clave = m.t.entidad + ":" + m.t.codigo;
      var ahora = m.s.estado + "|" + (m.s.turno ? m.s.turno.llamadas : 0);
      if (avisarCambios && visto[clave] && visto[clave] !== ahora) {
        var donde = m.ent.sigla + " " + m.t.codigo + " en " + m.ent.nombre;
        if (m.s.estado === "llamado" && m.s.turno.llamadas > 1) {
          avisar("Te llaman otra vez (llamado " + m.s.turno.llamadas + " de " + TURNOS.MAX_LLAMADOS + "): " + donde + ". Dirígete al Módulo " + m.s.modulo + ".", 8000);
        } else if (m.s.estado === "llamado") {
          avisar("Es tu turno: " + donde + ". Dirígete al Módulo " + m.s.modulo + ".", 8000);
        } else if (m.s.estado === "atendido") {
          avisar("Tu atención con el turno " + donde + " finalizó. Gracias.", 6000);
        } else if (m.s.estado === "ausente") {
          avisar("Tu turno " + donde + " se marcó como ausente porque no te presentaste.", 8000);
        }
      }
      visto[clave] = ahora;
    });
  }

  // --- Vista 1: listado de entidades ---
  // Las tarjetas se crean al filtrar; cada pocos segundos solo se actualizan sus cifras
  function construirListado() {
    var texto = $("buscar-entidad").value.trim().toLowerCase();
    var visibles = ENTIDADES.filter(function (e) {
      var coincide = (e.nombre + " " + e.tipo + " " + e.sede).toLowerCase().indexOf(texto) !== -1;
      return coincide && (filtroTipo === "todas" || e.tipo === filtroTipo);
    });
    $("lista-entidades").innerHTML = visibles.map(function (e) {
      return '<a class="entidad ent-' + e.color + '" href="#' + e.id + '" data-ent="' + e.id + '">' +
        '<span class="tengo-turno sigla ent-' + e.color + '" hidden></span>' +
        '<div class="entidad-cabeza"><span class="entidad-icono"><i class="material-icons" aria-hidden="true">' + e.icono +
        '</i></span><div><span class="entidad-tipo">' + e.tipo + " · " + e.sigla + "</span><h3>" + e.nombre + "</h3></div></div>" +
        '<span class="entidad-sede">' + e.sede + " · " + e.servicios.length + " servicios</span>" +
        '<div class="entidad-pie"><span class="entidad-en-vivo"></span>' +
        '<span class="entidad-entrar">Pedir turno<i class="material-icons" aria-hidden="true">arrow_forward</i></span></div></a>';
    }).join("");
    $("sin-resultados").hidden = visibles.length > 0;
  }
  function actualizarListado(est) {
    document.querySelectorAll("#lista-entidades .entidad").forEach(function (tarjeta) {
      var id = tarjeta.dataset.ent, fila = est.entidades[id];
      var llamado = fila.ultimoLlamado ? " · llamando <b>" + fila.ultimoLlamado.codigo + "</b>" : "";
      poner(tarjeta.querySelector(".entidad-en-vivo"), "<b>" + personas(fila.cola.length) + "</b> en fila" + llamado);
      var mio = miTurnoEn(est, id), etiqueta = tarjeta.querySelector(".tengo-turno");
      etiqueta.hidden = !activo(mio);
      if (activo(mio)) etiqueta.textContent = (mio.s.estado === "llamado" ? "Te llaman: " : "Tu turno ") + mio.t.codigo;
    });
  }

  // --- Tira "Mis turnos" (todas las entidades) ---
  function dibujarMisTurnos(est) {
    var lista = misTurnos(est);
    $("mis-turnos").hidden = lista.length === 0;
    poner($("mis-turnos-lista"), lista.map(function (m) {
      var textos = { espera: personas(TURNOS.delante(est, m.t.entidad, m.t.codigo, m.t.letra)) + " delante",
        llamado: "Te llaman: Módulo " + m.s.modulo, atendido: "Atendido", ausente: "Ausente" };
      return '<a class="mi-turno-chip' + (m.s.estado === "llamado" ? " llamado" : "") + '" href="#' + m.ent.id + '" title="' + m.ent.nombre + '">' +
        siglaHtml(m.ent) + "<b>" + m.t.codigo + "</b><span>" + textos[m.s.estado] + "</span></a>";
    }).join(""));
  }

  // --- Vista 2: pantalla y pedido de turno de una entidad ---
  function dibujarEntidad(est) {
    var ent = actual, fila = est.entidades[ent.id];
    $("ent-nombre").textContent = ent.nombre;
    $("ent-detalle").textContent = ent.tipo + " · " + ent.sede + " · Sigla " + ent.sigla;
    $("ent-icono").className = "entidad-icono ent-" + ent.color;
    $("ent-icono").innerHTML = '<i class="material-icons" aria-hidden="true">' + ent.icono + "</i>";

    // Último llamado (lo que se ve grande en la pantalla de la sala)
    $("llamado-actual").className = "llamado-actual ent-" + ent.color;
    var u = fila.ultimoLlamado;
    $("llamado-codigo").textContent = u ? u.codigo : "---";
    $("llamado-modulo").textContent = u ? "Módulo " + u.modulo : "Sin llamados";
    $("llamado-servicio").textContent = u ? servicioDe(ent, u.letra).nombre + (u.llamadas > 1 ? " · Llamado " + u.llamadas + " de " + TURNOS.MAX_LLAMADOS : "") : "";

    var mio = miTurnoEn(est, ent.id);
    var lista = fila.cola.slice(0, 5);
    var esMio = function (t) { return mio && mio.s.estado === "espera" && t.codigo === mio.t.codigo; };
    if (mio && mio.s.estado === "espera" && !lista.some(esMio)) lista.push(mio.s.turno);
    poner($("cola-lista"), lista.length ? lista.map(function (t) {
      var etiqueta = esMio(t) ? "Tú · " + personas(TURNOS.delante(est, ent.id, t.codigo, t.letra)) + " delante" : "Módulo " + moduloDe(ent, t.letra);
      return "<li" + (esMio(t) ? ' class="es-mio"' : "") + '><span class="cola-codigo">' + t.codigo + '</span><span class="cola-servicio">' +
        servicioDe(ent, t.letra).nombre + '</span><span class="cola-etiqueta">' + etiqueta + "</span></li>";
    }).join("") : '<li class="cola-vacia">No hay nadie en la fila.</li>');

    poner($("modulos"), fila.modulos.map(function (m) {
      var activoAhora = m.turno && u && m.turno.codigo === u.codigo;
      return '<div class="modulo' + (activoAhora ? " activo" : "") + '"><span class="modulo-nombre">Módulo ' + m.numero +
        '</span><span class="modulo-codigo">' + (m.turno ? m.turno.codigo : "Libre") + '</span><span class="modulo-servicio">' +
        servicioDe(ent, m.letra).nombre + "</span></div>";
    }).join(""));

    $("nota-modo").textContent = est.automatico
      ? "Modo demostración: los turnos se llaman solos cada 5 segundos."
      : "Los turnos los llama el personal de la entidad desde el Panel de atención.";

    dibujarMiTurno(est, mio);
  }

  function dibujarServicios() {
    $("servicios").innerHTML = actual.servicios.map(function (s, n) {
      return '<button type="button" class="servicio ent-' + actual.color + '" data-letra="' + s.letra + '">' +
        '<span class="servicio-letra" aria-hidden="true">' + s.letra + '</span><span class="servicio-nombre">' + s.nombre +
        '</span><span class="servicio-modulo">Módulo ' + (n + 1) + "</span></button>";
    }).join("");
  }

  function dibujarMiTurno(est, mio) {
    var tarjeta = $("mi-turno"), boton = $("btn-cancelar");
    $("mi-turno-vacio").hidden = !!mio;
    tarjeta.hidden = !mio;
    if (!mio) return;
    var s = servicioDe(actual, mio.t.letra), modulo = moduloDe(actual, mio.t.letra);
    $("mi-entidad").innerHTML = siglaHtml(actual) + actual.nombre;
    $("mi-codigo").textContent = mio.t.codigo;
    $("mi-servicio").textContent = s.nombre + " · Módulo " + modulo;
    tarjeta.classList.toggle("llamado", mio.s.estado === "llamado");
    tarjeta.classList.toggle("cerrado", mio.s.estado === "atendido" || mio.s.estado === "ausente");
    boton.hidden = false;

    if (mio.s.estado === "espera") {
      var n = TURNOS.delante(est, actual.id, mio.t.codigo, mio.t.letra);
      $("mi-delante").textContent = n;
      $("mi-espera").textContent = n * TURNOS.MINUTOS_POR_TURNO;
      var avance = mio.t.inicial ? (mio.t.inicial - n) / mio.t.inicial : 1;
      $("mi-progreso").style.width = Math.max(0, Math.round(avance * 100)) + "%";
      $("mi-estado").textContent = n === 0 ? "Eres el siguiente. Prepárate." : "En espera.";
      boton.textContent = "Cancelar turno";
    } else if (mio.s.estado === "llamado") {
      $("mi-delante").textContent = "0";
      $("mi-espera").textContent = "0";
      $("mi-progreso").style.width = "100%";
      $("mi-estado").textContent = "Es tu turno. Dirígete al Módulo " + mio.s.modulo + "." +
        (mio.s.turno.llamadas > 1 ? " (Llamado " + mio.s.turno.llamadas + " de " + TURNOS.MAX_LLAMADOS + ")" : "");
      boton.hidden = true;
    } else {
      $("mi-delante").textContent = "0";
      $("mi-espera").textContent = "0";
      $("mi-progreso").style.width = "100%";
      $("mi-estado").textContent = mio.s.estado === "atendido"
        ? "Atención finalizada. Gracias por usar TurnoYa."
        : "No te presentaste a tiempo y el turno se marcó como ausente.";
      boton.textContent = "Pedir otro turno";
    }
  }

  // --- Dibuja todo con el estado más reciente ---
  function dibujar() {
    var est = TURNOS.estado();
    revisarAvisos(est, true);
    if (actual) dibujarEntidad(est); else actualizarListado(est);
    dibujarMisTurnos(est);
  }

  // --- Cambiar de vista según la dirección (#banco-andino, etc.) ---
  function mostrarVista() {
    actual = entidadPorId(location.hash.slice(1));
    $("vista-listado").hidden = !!actual;
    $("como-funciona").hidden = !!actual;
    $("vista-entidad").hidden = !actual;
    if (actual) {
      document.title = actual.nombre + " · Pedir turno | TurnoYa";
      dibujarServicios();
      dibujar();
      // El foco pasa a la nueva vista para que el teclado y el lector de pantalla sigan el cambio
      $("vista-entidad").focus();
    } else {
      document.title = "Turnos en vivo | TurnoYa";
      construirListado();
      dibujar();
    }
  }

  // --- Eventos ---
  $("servicios").addEventListener("click", function (e) {
    var boton = e.target.closest(".servicio");
    if (!boton) return;
    var mio = miTurnoEn(TURNOS.estado(), actual.id);
    if (activo(mio)) {
      avisar("Ya tienes el turno " + actual.sigla + " " + mio.t.codigo + " activo en esta entidad.");
      return;
    }
    if (mio) quitarDeMisTurnos(actual.id, mio.t.codigo);
    var turno = TURNOS.modificar(function (est) { return TURNOS.pedir(est, actual.id, boton.dataset.letra); });
    var n = TURNOS.delante(TURNOS.estado(), actual.id, turno.codigo, turno.letra);
    TURNOS.guardarMisTurnos(TURNOS.misTurnos().concat([{ entidad: actual.id, codigo: turno.codigo, letra: turno.letra, inicial: n }]));
    avisar("Tu turno en " + actual.nombre + " es el " + turno.codigo + ". Tienes " + personas(n) + " delante.", 6000);
    dibujar();
    if (window.innerWidth <= 992) $("mi-turno").scrollIntoView({ block: "center" });
  });

  $("btn-cancelar").addEventListener("click", function () {
    var mio = miTurnoEn(TURNOS.estado(), actual.id);
    if (!mio) return;
    if (mio.s.estado === "espera") {
      TURNOS.modificar(function (est) { TURNOS.cancelar(est, actual.id, mio.t.codigo); });
      avisar("Turno " + mio.t.codigo + " cancelado.");
    }
    quitarDeMisTurnos(actual.id, mio.t.codigo);
    dibujar();
    $("servicios").querySelector(".servicio").focus();
  });

  $("buscar-entidad").addEventListener("input", function () { construirListado(); dibujar(); });
  $("filtro-entidades").addEventListener("click", function (e) {
    var chip = e.target.closest(".chip");
    if (!chip) return;
    filtroTipo = chip.dataset.tipo;
    this.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
    construirListado();
    dibujar();
  });
  document.querySelector(".btn-volver").addEventListener("click", function (e) {
    e.preventDefault();
    history.pushState("", document.title, location.pathname);
    mostrarVista();
    $("titulo-listado").setAttribute("tabindex", "-1");
    $("titulo-listado").focus();
  });
  window.addEventListener("hashchange", mostrarVista);

  function actualizarReloj() {
    $("reloj").textContent = new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
  }
  actualizarReloj();
  setInterval(actualizarReloj, 1000);
  revisarAvisos(TURNOS.estado(), false);
  mostrarVista();
  TURNOS.suscribir(dibujar);
}

/* 4b. Panel de atención: rol de administrador
   El administrador de cada entidad llama al siguiente turno de cada módulo,
   repite el llamado, finaliza la atención o marca la ausencia.
   Acceso de demostración: la clave está aquí porque el sitio no tiene servidor. */
var ADMIN_DEMO = { usuario: "admin", clave: "turnoya" };

function iniciarAdmin() {
  var $ = function (id) { return document.getElementById(id); };
  var ent = null;

  function sesion() { try { return sessionStorage.getItem("ty-admin"); } catch (e) { return null; } }
  function guardarSesion(id) {
    try { if (id) sessionStorage.setItem("ty-admin", id); else sessionStorage.removeItem("ty-admin"); } catch (e) { /* sin almacenamiento */ }
  }
  function hora(ms) { return new Date(ms).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }); }
  function minutos(ms) { var m = Math.floor((Date.now() - ms) / 60000); return m < 1 ? "menos de 1 min" : m + " min"; }

  // --- Ingreso ---
  $("form-acceso").addEventListener("submit", function (e) {
    e.preventDefault();
    var usuario = $("acc-usuario").value.trim().toLowerCase();
    var clave = $("acc-clave").value;
    var error = $("error-acceso");
    if (!usuario || !clave) {
      error.textContent = "Escribe el usuario y la contraseña.";
      (!usuario ? $("acc-usuario") : $("acc-clave")).focus();
      return;
    }
    if (usuario !== ADMIN_DEMO.usuario || clave !== ADMIN_DEMO.clave) {
      error.textContent = "El usuario o la contraseña no son correctos.";
      $("acc-clave").value = "";
      $("acc-clave").focus();
      return;
    }
    error.textContent = "";
    guardarSesion($("acc-entidad").value);
    mostrarPanel();
    avisar("Ingresaste al Panel de atención de " + ent.nombre + ".");
  });

  $("btn-salir").addEventListener("click", function () {
    guardarSesion(null);
    $("form-acceso").reset();
    mostrarPanel();
    $("acc-usuario").focus();
    avisar("Cerraste la sesión.");
  });

  function mostrarPanel() {
    ent = entidadPorId(sesion());
    $("vista-acceso").hidden = !!ent;
    $("vista-panel").hidden = !ent;
    if (!ent) { document.title = "Panel de atención | TurnoYa"; return; }
    document.title = ent.nombre + " · Panel de atención | TurnoYa";
    $("panel-entidad").textContent = ent.nombre;
    $("panel-detalle").textContent = ent.tipo + " · " + ent.sede + " · Sesión: administrador";
    $("panel-icono").className = "entidad-icono ent-" + ent.color;
    $("panel-icono").innerHTML = '<i class="material-icons" aria-hidden="true">' + ent.icono + "</i>";
    $("ver-pantalla").href = "turnos.html#" + ent.id;
    construirModulos();
    dibujar();
    $("panel-entidad").setAttribute("tabindex", "-1");
    $("panel-entidad").focus();
  }

  // --- Tarjetas de módulo: se crean una vez y luego solo se actualizan ---
  function construirModulos() {
    $("modulos-admin").innerHTML = ent.servicios.map(function (s, n) {
      var num = n + 1;
      return '<article class="modulo-admin" data-modulo="' + num + '" aria-labelledby="mod-titulo-' + num + '">' +
        '<div class="modulo-admin-cabeza"><h3 id="mod-titulo-' + num + '">Módulo ' + num + '</h3><span class="sigla ent-' + ent.color + '">' + s.letra + "</span></div>" +
        '<p class="modulo-admin-servicio">' + s.nombre + "</p>" +
        '<p class="modulo-admin-estado" data-campo="estado"></p>' +
        '<p class="modulo-admin-codigo" data-campo="codigo"></p>' +
        '<p class="modulo-admin-info" data-campo="info"></p>' +
        '<div class="modulo-admin-acciones">' +
        '<button type="button" class="btn" data-accion="llamar" aria-describedby="mod-titulo-' + num + '"><i class="material-icons" aria-hidden="true">campaign</i>Llamar siguiente</button>' +
        '<button type="button" class="btn-flat" data-accion="repetir" aria-describedby="mod-titulo-' + num + '"><i class="material-icons" aria-hidden="true">replay</i>Repetir llamado</button>' +
        '<button type="button" class="btn-flat" data-accion="finalizar" aria-describedby="mod-titulo-' + num + '"><i class="material-icons" aria-hidden="true">task_alt</i>Finalizar atención</button>' +
        '<button type="button" class="btn-flat btn-peligro" data-accion="ausente" aria-describedby="mod-titulo-' + num + '"><i class="material-icons" aria-hidden="true">person_off</i>Marcar ausente</button>' +
        "</div></article>";
    }).join("");
  }

  // Se usa aria-disabled (y no disabled) para que el botón no pierda el foco del teclado
  function habilitar(boton, si) { boton.setAttribute("aria-disabled", si ? "false" : "true"); }

  function dibujar() {
    if (!ent) return;
    var est = TURNOS.estado(), fila = est.entidades[ent.id];

    $("cifra-espera").textContent = fila.cola.length;
    $("cifra-atendidos").textContent = fila.atendidos;
    $("cifra-ausentes").textContent = fila.ausentes;
    $("cifra-cancelados").textContent = fila.cancelados;

    document.querySelectorAll(".modulo-admin").forEach(function (tarjeta) {
      var num = Number(tarjeta.dataset.modulo), m = fila.modulos[num - 1];
      var esperando = TURNOS.enEspera(est, ent.id, m.letra);
      var campo = function (n) { return tarjeta.querySelector('[data-campo="' + n + '"]'); };
      var boton = function (a) { return tarjeta.querySelector('[data-accion="' + a + '"]'); };
      tarjeta.classList.toggle("ocupado", !!m.turno);
      if (m.turno) {
        campo("estado").textContent = "Llamando · llamado " + m.turno.llamadas + " de " + TURNOS.MAX_LLAMADOS;
        campo("codigo").textContent = m.turno.codigo;
        campo("info").textContent = personas(esperando) + " esperando en este servicio";
      } else {
        campo("estado").textContent = "Libre";
        campo("codigo").textContent = "—";
        campo("info").textContent = esperando ? personas(esperando) + " esperando en este servicio" : "Nadie esperando en este servicio";
      }
      habilitar(boton("llamar"), !m.turno && esperando > 0);
      habilitar(boton("repetir"), !!m.turno && m.turno.llamadas < TURNOS.MAX_LLAMADOS);
      habilitar(boton("finalizar"), !!m.turno);
      habilitar(boton("ausente"), !!m.turno);
    });

    // Fila de espera
    $("fila-vacia").hidden = fila.cola.length > 0;
    $("tabla-fila-contenedor").hidden = fila.cola.length === 0;
    $("tabla-fila").innerHTML = fila.cola.map(function (t, i) {
      return "<tr><td>" + (i + 1) + '</td><td class="celda-codigo">' + t.codigo + "</td><td>" + servicioDe(ent, t.letra).nombre +
        "</td><td>Módulo " + moduloDe(ent, t.letra) + "</td><td>" + minutos(t.llegada) + "</td></tr>";
    }).join("");

    // Historial
    var textos = { atendido: "Atendido", ausente: "Ausente" };
    $("historial-vacio").hidden = fila.historial.length > 0;
    $("historial").innerHTML = fila.historial.slice(0, 8).map(function (h) {
      return '<li><span class="celda-codigo">' + h.codigo + "</span><span>Módulo " + h.modulo + " · " + hora(h.hora) + "</span>" +
        '<span class="chip estado-' + (h.resultado === "atendido" ? "listo" : "pendiente") + '">' + textos[h.resultado] + "</span></li>";
    }).join("");

    var auto = $("btn-auto");
    auto.setAttribute("aria-pressed", est.automatico ? "true" : "false");
    auto.querySelector("span").textContent = est.automatico ? "Llamado automático: activado" : "Llamado automático: desactivado";
  }

  // --- Acciones de los módulos ---
  $("modulos-admin").addEventListener("click", function (e) {
    var boton = e.target.closest("[data-accion]");
    if (!boton) return;
    var num = Number(boton.closest(".modulo-admin").dataset.modulo);
    var accion = boton.dataset.accion;
    var servicio = ent.servicios[num - 1].nombre;
    if (boton.getAttribute("aria-disabled") === "true") {
      var motivos = {
        llamar: "El Módulo " + num + " ya está atendiendo o no hay nadie esperando para " + servicio + ".",
        repetir: "No hay un turno para repetir, o ya se llamó " + TURNOS.MAX_LLAMADOS + " veces. Puedes marcarlo como ausente.",
        finalizar: "El Módulo " + num + " no está atendiendo a nadie.",
        ausente: "El Módulo " + num + " no está atendiendo a nadie."
      };
      avisar(motivos[accion]);
      return;
    }
    var t = TURNOS.modificar(function (est) {
      if (accion === "llamar") return TURNOS.llamarSiguiente(est, ent.id, num);
      if (accion === "repetir") return TURNOS.repetir(est, ent.id, num);
      if (accion === "finalizar") return TURNOS.cerrar(est, ent.id, num, "atendido");
      if (accion === "ausente") return TURNOS.cerrar(est, ent.id, num, "ausente");
    });
    if (t) {
      var mensajes = {
        llamar: "Llamando al turno " + t.codigo + " al Módulo " + num + ".",
        repetir: "Llamado " + t.llamadas + " de " + TURNOS.MAX_LLAMADOS + " para el turno " + t.codigo + ".",
        finalizar: "Atención del turno " + t.codigo + " finalizada.",
        ausente: "Turno " + t.codigo + " marcado como ausente."
      };
      avisar(mensajes[accion], 3000);
    }
    dibujar();
  });

  $("btn-auto").addEventListener("click", function () {
    var activo = TURNOS.modificar(function (est) { est.automatico = !est.automatico; return est.automatico; });
    avisar(activo ? "Llamado automático activado: los turnos se llaman solos." : "Llamado automático desactivado.", 3000);
    dibujar();
  });
  $("btn-reiniciar").addEventListener("click", function () {
    if (!window.confirm("¿Reiniciar la demostración? Se borran las filas, los turnos pedidos y el historial.")) return;
    TURNOS.reiniciar();
    avisar("Demostración reiniciada.", 3000);
    dibujar();
  });

  mostrarPanel();
  TURNOS.suscribir(dibujar);
}

/* 5. Estilo: comparador antes / ahora
   El deslizador mueve la línea y recorta la imagen de "antes" */
function iniciarEstilo() {
  var comparador = document.getElementById("comparador");
  if (!comparador) return;
  var deslizador = comparador.querySelector("input[type=range]");
  deslizador.addEventListener("input", function () {
    comparador.style.setProperty("--pos", deslizador.value + "%");
  });
}
