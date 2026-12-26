/* ═══════════════════════════════════════════════════════════════════════════
   _ACCESO_UI_V3 (15-oct-2026) — nueva pantalla "Acceso a Módulos y Horarios"
   ---------------------------------------------------------------------------
   Reemplaza SOLO la presentacion del modal de permisos (_PERMISOS_UI_V1 + _HORARIOS_UI_V2).
   Usa exactamente las mismas acciones del servidor que antes:
     lectura:   permisosListar (todos:true), accesoHorarioListar, /usuarios/lista (Azure) o permisosUsuarios
     escritura: permisosGuardar, accesoHorarioGuardar, accesoHorarioEliminar
   Si esta pantalla no pudiera construirse, se abre la de siempre (window.permAbrir).

   Que trae:
     · Un solo panel: a la izquierda TODOS los usuarios con cuantos modulos tienen, su horario y
       su estado (buscador y filtros); a la derecha la ficha de la persona elegida.
     · Modulos agrupados por area, como tarjetas con interruptor; "copiar de otro usuario".
     · Horario con vista previa en palabras (a. m./p. m., horas de acceso, cruce de medianoche).
     · Aviso de cambios sin guardar; guardado con confirmacion visual; todo cargado UNA sola vez.
   Para desactivar: quitar la etiqueta <script src=".../acceso-ui.js"> (vuelve la pantalla anterior).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._ACCESO_UI_V3) return;
  window._ACCESO_UI_V3 = true;

  var DIAS = [['1', 'Lun'], ['2', 'Mar'], ['3', 'Mié'], ['4', 'Jue'], ['5', 'Vie'], ['6', 'Sáb'], ['7', 'Dom']];
  var GEN_INI = '05:30', GEN_FIN = '17:00';
  var GRUPOS = [
    { n: 'Principal', ic: '🏠', c: ['mod_dashboard', 'navAt', 'at_nueva', 'at_editar', 'at_eliminar', 'at_exportar', 'at_comparar', 'at_subsidio_todos', 'mod_trabajadores', 'mod_consulta', 'mod_consulta-masiva', 'navMisEstadisticas'] },
    { n: 'Operación RR.LL.', ic: '🗂️', c: ['navCorreo', 'navVisitas', 'vi_nueva', 'vi_editar', 'vi_eliminar', 'vi_exportar', 'navCasos', 'cs_nuevo', 'cs_editar', 'cs_eliminar', 'cs_exportar', 'cs_indicadores', 'navFusiones', 'fu_nueva', 'fu_editar', 'fu_exportar', 'mod_capacitaciones', 'cap_nueva', 'cap_anterior', 'cap_excel', 'cap_registros', 'cap_editar', 'cap_eliminar', 'cap_exportar', 'cap_listas', 'cap_informes', 'navMantenimiento', 'mt_nueva', 'mt_mis', 'mt_admin', 'mt_ficha', 'navSolicitudes', 'so_edicion', 'navHoras', 'hr_registrar', 'hr_individual', 'hr_general', 'hr_aprobaciones', 'hr_usuarios', 'hr_config', 'navAlmuerzos', 'al_programacion', 'al_editar', 'al_agregar', 'al_eliminar', 'al_indicadores', 'al_correo', 'navInventario', 'inv_recepcion', 'inv_armar', 'inv_entrega', 'inv_reporte', 'inv_cierre', 'inv_config', 'inv_actividad', 'inv_merma', 'inv_gerencia', 'navPreaviso', 'pv_nuevo', 'pv_registros', 'pv_desenlace', 'pv_apelacion', 'navCeses', 'ce_consultar', 'ce_exportar', 'ce_programar_tab', 'ce_programado', 'ce_retornos', 'ce_ruta', 'ce_modificar', 'ce_eliminar', 'ce_comparativo', 'ce_estadisticas', 'ce_firmas', 'ces_programar', 'navCalcRemu', 'navBienestar'] },
    { n: 'Análisis y gerencia', ic: '📈', c: ['navRes', 'navEstadisticas', 'navKpis', 'navEval360', 'e3_nueva', 'e3_eliminar', 'e3_informe', 'e3_exportar', 'navEquipo', 'equipo_correo'] },
    { n: 'Sistema ETI', ic: '🎓', c: ['navProgEti', 'navAppEti', 'eti_acceso', 'etiv_dashboard', 'etiv_programacion', 'etiv_registro', 'etiv_tabla', 'etiv_ranking', 'etiv_estadisticas', 'etiv_usuarios', 'etiv_mipanel'] },
    { n: 'Bienestar Social (otro sistema)', ic: '💚', c: ['bs_acceso', 'bs_admin', 'bs_ficha', 'bs_sugerencias_acceso', 'bs_quejas', 'bs_accidentes', 'bs_hostigamiento', 'bs_subsidios', 'bs_rendiciones', 'bs_panel', 'bs_estadisticas', 'bs_expediente', 'bs_auditoria', 'bs_descansos', 'bs_gestion_social', 'bs_gs_gestantes', 'bs_gs_canal', 'bs_gs_condiciones', 'bs_gs_datos', 'bs_gs_comite', 'bs_gs_adolescentes', 'bs_gs_lactario', 'bs_gs_discapacidad', 'bs_gs_lactancia'] },   /* _BS_GESTION_SOCIAL_V1 (14-nov-2026) · V5: submódulos separados */
    { n: 'Evaluaciones ETI (otro sistema)', ic: '📝', c: ['ev_acceso', 'ev_p_estadisticas', 'ev_p_indicadores', 'ev_p_trafico', 'ev_p_evaluar', 'ev_p_qr', 'ev_p_encuesta', 'ev_p_mis', 'ev_p_cumplimiento', 'ev_p_alertas', 'ev_p_conectados', 'ev_p_informes', 'ev_p_usuarios'] },
    { n: 'Administración', ic: '🛡️', c: ['navUsr', 'navPermisos', 'navActividad', 'act_todos', 'navMonitor', 'navFbAlertas', 'cumpl_equipo'] }
  ];
  /* _ACCESOS_POR_MODULO_V1 (22-dic-2026): cada modulo con su encabezado ("Puede ingresar") y debajo todos sus accesos.
     Solo cambia como se muestran: las mismas casillas, los mismos valores y el mismo guardado (permisosGuardar).
     a = area, k = casilla de ingreso, h = sus accesos, libre = sus casillas dan acceso por si solas (no se avisa). */
  var MODULOS = [
    { a: 'Principal', n: 'Mi Dashboard', ic: '🏠', k: 'mod_dashboard', h: [] },
    { a: 'Principal', n: 'Mis Atenciones', ic: '📋', k: 'navAt', h: ['at_nueva', 'at_editar', 'at_eliminar', 'at_exportar', 'at_comparar', 'at_subsidio_todos'] },
    { a: 'Principal', n: 'Trabajadores', ic: '👷', k: 'mod_trabajadores', h: [] },
    { a: 'Principal', n: 'Consulta', ic: '🔎', k: 'mod_consulta', h: [] },
    { a: 'Principal', n: 'Consulta masiva', ic: '📑', k: 'mod_consulta-masiva', h: [] },
    { a: 'Principal', n: 'Mis Estadísticas', ic: '📈', k: 'navMisEstadisticas', h: [] },
    { a: 'Operación RR.LL.', n: 'Enviar Reporte', ic: '📧', k: 'navCorreo', h: [] },
    { a: 'Operación RR.LL.', n: 'Visitas de Campo', ic: '🏕️', k: 'navVisitas', h: ['vi_nueva', 'vi_editar', 'vi_eliminar', 'vi_exportar'] },
    { a: 'Operación RR.LL.', n: 'Registro de Casos', ic: '⚖️', k: 'navCasos', h: ['cs_nuevo', 'cs_editar', 'cs_eliminar', 'cs_exportar', 'cs_indicadores'] },
    { a: 'Operación RR.LL.', n: 'Fusiones de Buses', ic: '🚌', k: 'navFusiones', h: ['fu_nueva', 'fu_editar', 'fu_exportar'] },
    { a: 'Operación RR.LL.', n: 'Capacitaciones', ic: '🎓', k: 'mod_capacitaciones', h: ['cap_nueva', 'cap_anterior', 'cap_excel', 'cap_registros', 'cap_editar', 'cap_eliminar', 'cap_exportar', 'cap_listas', 'cap_informes'] },
    { a: 'Operación RR.LL.', n: 'Solicitud de Mantenimiento', ic: '🔧', k: 'navMantenimiento', h: ['mt_nueva', 'mt_mis', 'mt_admin', 'mt_ficha'] },
    { a: 'Operación RR.LL.', n: 'Solicitudes', ic: '🔔', k: 'navSolicitudes', h: ['so_edicion'] },
    { a: 'Operación RR.LL.', n: 'Acumulación de Horas', ic: '⏱️', k: 'navHoras', h: ['hr_registrar', 'hr_individual', 'hr_general', 'hr_aprobaciones', 'hr_usuarios', 'hr_config'] },
    { a: 'Operación RR.LL.', n: 'Programador de Almuerzos', ic: '🍽️', k: 'navAlmuerzos', h: ['al_programacion', 'al_editar', 'al_agregar', 'al_eliminar', 'al_indicadores', 'al_correo'] },
    { a: 'Operación RR.LL.', n: 'Inventario Canastas', ic: '📦', k: 'navInventario', h: ['inv_recepcion', 'inv_armar', 'inv_entrega', 'inv_reporte', 'inv_cierre', 'inv_config', 'inv_actividad', 'inv_merma', 'inv_gerencia'] },
    { a: 'Operación RR.LL.', n: 'Cartas de Preaviso', ic: '⚖️', k: 'navPreaviso', h: ['pv_nuevo', 'pv_registros', 'pv_desenlace', 'pv_apelacion'] },
    { a: 'Operación RR.LL.', n: 'Finiquitos y suspensiones', ic: '📑', k: 'navCeses', h: ['ces_programar', 'ce_consultar', 'ce_exportar', 'ce_programar_tab', 'ce_programado', 'ce_retornos', 'ce_ruta', 'ce_modificar', 'ce_eliminar', 'ce_comparativo', 'ce_estadisticas', 'ce_firmas'] },
    { a: 'Operación RR.LL.', n: 'Cálculo Remunerativo', ic: '🧮', k: 'navCalcRemu', h: [] },
    { a: 'Análisis y gerencia', n: 'Resumen General', ic: '📈', k: 'navRes', h: [] },
    { a: 'Análisis y gerencia', n: 'Estadísticas Admin', ic: '📊', k: 'navEstadisticas', h: [] },
    { a: 'Análisis y gerencia', n: 'KPIs RR.LL.', ic: '🎯', k: 'navKpis', h: [] },
    { a: 'Análisis y gerencia', n: 'Evaluación 360°', ic: '🔄', k: 'navEval360', h: ['e3_nueva', 'e3_eliminar', 'e3_informe', 'e3_exportar'] },
    { a: 'Análisis y gerencia', n: 'Seguimiento del equipo', ic: '👥', k: 'navEquipo', h: ['equipo_correo'] },
    { a: 'Sistema ETI', n: 'Programación ETI', ic: '📅', k: 'navProgEti', h: [] },
    { a: 'Sistema ETI', n: 'Capacitaciones ETI', ic: '🎓', k: 'navAppEti', h: ['eti_acceso', 'etiv_dashboard', 'etiv_programacion', 'etiv_registro', 'etiv_tabla', 'etiv_ranking', 'etiv_estadisticas', 'etiv_usuarios', 'etiv_mipanel'], libre: true },
    { a: 'Sistema ETI', n: 'Evaluaciones ETI', ic: '📝', k: 'ev_acceso', h: ['ev_p_estadisticas', 'ev_p_indicadores', 'ev_p_trafico', 'ev_p_evaluar', 'ev_p_qr', 'ev_p_encuesta', 'ev_p_mis', 'ev_p_cumplimiento', 'ev_p_alertas', 'ev_p_conectados', 'ev_p_informes', 'ev_p_usuarios'] },
    { a: 'Bienestar Social', n: 'Bienestar Social', ic: '💚', k: 'bs_acceso', h: ['navBienestar', 'bs_admin', 'bs_ficha', 'bs_sugerencias_acceso', 'bs_quejas', 'bs_accidentes', 'bs_hostigamiento', 'bs_subsidios', 'bs_rendiciones', 'bs_panel', 'bs_estadisticas', 'bs_expediente', 'bs_auditoria', 'bs_descansos', 'bs_gestion_social', 'bs_gs_gestantes', 'bs_gs_canal', 'bs_gs_condiciones', 'bs_gs_datos', 'bs_gs_comite', 'bs_gs_adolescentes', 'bs_gs_lactario', 'bs_gs_discapacidad', 'bs_gs_lactancia'] },
    { a: 'Administración', n: 'Gestión Usuarios', ic: '👥', k: 'navUsr', h: [] },
    { a: 'Administración', n: 'Acceso a Módulos', ic: '🔐', k: 'navPermisos', h: [] },
    { a: 'Administración', n: 'Actividad de Usuarios', ic: '📊', k: 'navActividad', h: ['act_todos'] },
    { a: 'Administración', n: 'Monitor en Vivo', ic: '🛰️', k: 'navMonitor', h: [] },
    { a: 'Administración', n: 'Alertas Sistema', ic: '⚡', k: 'navFbAlertas', h: [] },
    { a: 'Administración', n: 'Alertas del equipo de Gestión Humana', ic: '🚨', k: 'cumpl_equipo', h: [] }
  ];
  var AREA_IC = { 'Principal': '🏠', 'Operación RR.LL.': '🗂️', 'Análisis y gerencia': '📈', 'Sistema ETI': '🎓', 'Bienestar Social': '💚', 'Administración': '🛡️', 'Otros': '▫️' };
  var ROL_COLOR = { administrador: '#7c3aed', coordinador: '#0369a1', jefa_rl: '#0369a1', supervisor: '#15803d' };

  var S = { usuarios: [], permisos: {}, horarios: {}, sel: null, tab: 'mod', dirty: false, cat: [], filtro: '', vista: 'todos', cargado: false };
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function usr() { try { return (typeof USER !== 'undefined' && USER && USER.usuario) ? USER : JSON.parse(sessionStorage.getItem('user') || 'null'); } catch (e) { return null; } }
  function esAdmin() { var u = usr(); if (!u) return false; var r = String(u.rol || '').toLowerCase().trim(); return ['administrador', 'administrador 01', 'administrador 02', 'admin', 'admin01', 'admin02'].indexOf(r) >= 0 || String(u.usuario).toLowerCase() === 'jtimoteo'; }
  function hTxt(h) { var m = String(h || '').match(/^(\d{1,2}):(\d{2})/); if (!m) return h || ''; var hh = +m[1], ap = hh >= 12 ? 'p. m.' : 'a. m.'; hh = hh % 12 || 12; return hh + ':' + m[2] + ' ' + ap; }
  function hMin(h) { var m = String(h || '').match(/^(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function ini(n) { return String(n || '?').trim().charAt(0).toUpperCase(); }
  function rolColor(r) { r = String(r || '').toLowerCase(); for (var k in ROL_COLOR) if (r.indexOf(k) === 0) return ROL_COLOR[k]; return '#475569'; }

  /* ── catalogo de modulos (del menu, igual que _PERMISOS_UI_V1) ── */
  function catalogo() {
    var cat = (typeof window.permCatalogo === 'function') ? window.permCatalogo() : [];
    var out = cat.map(function (m) {
      var ic = ''; try { var i = m.boton.querySelector('.ic'); ic = i ? i.textContent.trim() : ''; } catch (e) {}
      return { clave: m.clave, etiqueta: m.etiqueta, ic: ic || '▫️' };
    });
    var hay = {}; out.forEach(function (m) { hay[m.clave] = m; });
    if (!hay.navPermisos) out.push({ clave: 'navPermisos', etiqueta: 'Acceso a Módulos', ic: '🔐' });
    /* _ACCESOS_CENTRAL_V1 (29-oct-2026): accesos a los OTROS sistemas, desde este mismo panel.
       Se guardan con permisosGuardar igual que los modulos; cada sistema los lee al iniciar sesion. */
    [['eti_acceso', 'ETI Capacitaciones: ingresar como supervisor', '🎓'],
     /* _ETI_PANTALLAS_V2 (26-nov-2026): una casilla por pantalla de Capacitaciones ETI; DAN y QUITAN (Mi Panel y Usuarios solo quitan) */
     ['etiv_dashboard', 'ETI Capacitaciones: Dashboard (da y quita)', '📊'], ['etiv_programacion', 'ETI Capacitaciones: Programación (da y quita)', '🗓️'], ['etiv_registro', 'ETI Capacitaciones: Registrar Capacitación (da y quita)', '➕'], ['etiv_tabla', 'ETI Capacitaciones: Registros (da y quita)', '📋'], ['etiv_ranking', 'ETI Capacitaciones: Ranking (da y quita)', '🏆'], ['etiv_estadisticas', 'ETI Capacitaciones: Estadísticas (da y quita)', '📈'], ['etiv_usuarios', 'ETI Capacitaciones: Usuarios', '👥'], ['etiv_mipanel', 'ETI Capacitaciones: Mi Panel (supervisor)', '🧑‍🏫'],
     ['bs_acceso', 'Bienestar: puede ingresar', '🔑'], ['bs_admin', 'Bienestar: administrador', '🛡️'],
     ['bs_quejas', 'Bienestar: Quejas y Sugerencias', '📣'], ['bs_accidentes', 'Bienestar: Accidentes Laborales', '🚑'],
     ['bs_hostigamiento', 'Bienestar: Hostigamiento Sexual', '🔒'], ['bs_subsidios', 'Bienestar: Subsidios', '💊'],
     ['bs_rendiciones', 'Bienestar: Rendiciones', '🧾'], ['bs_panel', 'Bienestar: Panel / Dashboard', '📊'],
     ['bs_estadisticas', 'Bienestar: Estadísticas Empresariales', '📈'], ['bs_ficha', 'Bienestar: Ficha del Trabajador', '👤'], ['bs_sugerencias_acceso', 'Bienestar: Sugerencias de Mejora', '💡'], ['bs_expediente', 'Bienestar: Expediente de auditoría', '📁'],   /* _BS_TODOS_MODULOS_V1 (24-nov-2026) */
     ['bs_auditoria', 'Bienestar: Auditoría', '🕘'], ['bs_descansos', 'Bienestar: Descansos Médicos', '🩺'],   /* _BS_AUDITORIA_ACCESO_V1 (24-nov-2026) */ ['bs_gestion_social', 'Bienestar: Gestión Social', '🤝'], ['bs_gs_gestantes', 'Bienestar: Gestantes y lactancia', '🤱'], ['bs_gs_canal', 'Bienestar: Canal anónimo (QR)', '🗣️'], ['bs_gs_condiciones', 'Bienestar: Condiciones en campo', '🌾'], ['bs_gs_datos', 'Bienestar: Protección de datos', '🛡️'], ['bs_gs_comite', 'Bienestar: Comité de hostigamiento', '📜'], ['bs_gs_adolescentes', 'Bienestar: Adolescentes autorizados', '🧒'], ['bs_gs_lactario', 'Bienestar: Lactarios', '🍼'], ['bs_gs_discapacidad', 'Bienestar: Discapacidad y cuota 3 %', '♿'], ['bs_gs_lactancia', 'Bienestar: Lactancia · acumulación de horas', '🍼'],
     ['ev_acceso', 'Evaluaciones ETI: puede ingresar', '📝'],
     /* _EV_PANTALLAS_V1 (25-nov-2026): una casilla por pantalla de Evaluaciones ETI; solo quitan */
     ['ev_p_estadisticas', 'Evaluaciones ETI: Estadísticas', '📊'], ['ev_p_indicadores', 'Evaluaciones ETI: Indicadores / Dashboard', '📈'], ['ev_p_trafico', 'Evaluaciones ETI: Tráfico en vivo', '📡'], ['ev_p_evaluar', 'Evaluaciones ETI: Nueva Evaluación', '📝'], ['ev_p_qr', 'Evaluaciones ETI: Evaluación QR', '📱'], ['ev_p_encuesta', 'Evaluaciones ETI: Encuesta de satisfacción', '⭐'], ['ev_p_mis', 'Evaluaciones ETI: Evaluaciones por supervisor / Mis evaluaciones', '🗂️'], ['ev_p_cumplimiento', 'Evaluaciones ETI: Cumplimiento', '🎯'], ['ev_p_alertas', 'Evaluaciones ETI: Alertas de reforzamiento', '🔔'], ['ev_p_conectados', 'Evaluaciones ETI: Conectados', '🟢'], ['ev_p_informes', 'Evaluaciones ETI: Centro de informes', '📑'], ['ev_p_usuarios', 'Evaluaciones ETI: Usuarios', '👥'],
     ['ces_programar', 'Finiquitos y suspensiones: programar y modificar', '📝'],
     /* _SUBCASILLAS_V1 (16-dic-2026): partes de Finiquitos y suspensiones; SOLO QUITAN (programar sigue exigiendo ademas "programar y modificar") */
     ['e3_nueva', 'Evaluación 360: Nueva evaluación (solo quita)', '➕'], ['e3_eliminar', 'Evaluación 360: Eliminar evaluación (solo quita)', '🗑️'],
     ['e3_informe', 'Evaluación 360: Informes (integral y gerencial) (solo quita)', '📑'], ['e3_exportar', 'Evaluación 360: Exportar y reportes PDF/Excel (solo quita)', '📥'],
     ['fu_nueva', 'Fusiones: Nueva fusión (solo quita)', '➕'], ['fu_editar', 'Fusiones: Editar (solo quita)', '✏️'], ['fu_exportar', 'Fusiones: Excel (solo quita)', '📥'],
     ['mt_nueva', 'Mantenimiento: Nueva solicitud (solo quita)', '📝'], ['mt_mis', 'Mantenimiento: Mis solicitudes (solo quita)', '📋'],
     ['mt_admin', 'Mantenimiento: Panel admin (estado y programación) (solo quita)', '⚙️'], ['mt_ficha', 'Mantenimiento: Ficha del conductor (solo quita)', '🪪'],
     ['so_edicion', 'Solicitudes: ver y resolver solicitudes de edición (solo quita)', '✏️'],
     ['cap_nueva', 'Capacitaciones: Nueva capacitación (solo quita)', '➕'], ['cap_anterior', 'Capacitaciones: Fecha anterior / reutilizar (solo quita)', '📅'],
     ['cap_excel', 'Capacitaciones: Cargar Excel (solo quita)', '📤'], ['cap_registros', 'Capacitaciones: Registros (solo quita)', '📋'],
     ['cap_editar', 'Capacitaciones: Editar datos (solo quita)', '✏️'], ['cap_eliminar', 'Capacitaciones: Eliminar (solo quita)', '🗑️'],
     ['cap_exportar', 'Capacitaciones: Exportar Excel (solo quita)', '📥'], ['cap_listas', 'Capacitaciones: Gestionar listas (temas, fuentes, fundos…) (solo quita)', '🗂️'],
     ['cap_informes', 'Capacitaciones: Informes (emitir y ver) (solo quita)', '📝'],
     ['ce_consultar', 'Finiquitos: Consultar (buscar e historial) (solo quita)', '🔎'], ['ce_exportar', 'Finiquitos: Descargar Excel (solo quita)', '📥'],
     ['ce_programar_tab', 'Finiquitos: Programar (solo quita)', '📝'], ['ce_programado', 'Finiquitos: Programado y correo (solo quita)', '📧'],
     ['ce_retornos', 'Finiquitos: Rutas por retornar (solo quita)', '🚌'], ['ce_ruta', 'Finiquitos: Modificar por ruta (solo quita)', '🛣️'],
     ['ce_modificar', 'Finiquitos: Modificar o dejar sin efecto (solo quita)', '✏️'], ['ce_eliminar', 'Finiquitos: Eliminar (solo quita)', '🗑️'],
     ['ce_comparativo', 'Finiquitos: Comparativo (solo quita)', '⚖️'], ['ce_estadisticas', 'Finiquitos: Estadísticas (solo quita)', '📊'], ['ce_firmas', 'Finiquitos: Firmas y responsables (solo quita)', '✍️'],   /* _CESES_PROGRAMAR_V1 (30-nov-2026): sin esta casilla el modulo es solo de consulta */
     /* _INV_CASILLAS_V1 (12-dic-2026): partes del Inventario de canastas; sin la casilla esa parte no aparece y el servidor la rechaza */
     ['inv_recepcion', 'Inventario: Recepción (registrar lo que llega)', '📦'], ['inv_armar', 'Inventario: Armar canastas', '🧺'], ['inv_entrega', 'Inventario: Entrega del día (conteo, donaciones y cerrar el día)', '🚚'],
     ['inv_reporte', 'Inventario: Reporte del día (PDF)', '📄'], ['inv_cierre', 'Inventario: Justificar el saldo', '🔒'], ['inv_config', 'Inventario: Configuración (eventos, fechas y lista de productos)', '⚙️'],
     ['inv_actividad', 'Inventario: Actividad (ver quién registró qué y a qué hora)', '📡'],
     ['inv_merma', 'Inventario: Merma (registrar, corregir y anular lo que se daña al abrir cajas o paquetes)', '🧯'],   /* _INV_MERMA_V1 */
     ['inv_gerencia', 'Inventario: Reporte para gerencia (indicadores, gráficos, responsables; solo a quien se marque)', '📑'],   /* _INV_GERENCIA_V1 */
     /* _SUBCASILLAS_V1 (15-dic-2026): partes de Acumulación de Horas; SOLO QUITAN (desmarcada = no la ve y el servidor la rechaza) */
     ['hr_registrar', 'Horas: Registrar (solo quita)', '📝'], ['hr_individual', 'Horas: Resumen Individual (solo quita)', '📊'], ['hr_general', 'Horas: Resumen General (solo quita)', '🌐'],
     ['hr_aprobaciones', 'Horas: Aprobaciones (solo quita)', '✅'], ['hr_usuarios', 'Horas: Por Usuario (solo quita)', '👥'], ['hr_config', 'Horas: Config (motivos y horarios) (solo quita)', '⚙️'],
     ['pv_nuevo', 'Preavisos: Nuevo preaviso (solo quita)', '➕'], ['pv_registros', 'Preavisos: Registros (ver la lista) (solo quita)', '📋'], ['pv_desenlace', 'Preavisos: Desenlace (solo quita)', '⚖️'], ['pv_apelacion', 'Preavisos: Apelación (solo quita)', '📨'],
     ['at_nueva', 'Atenciones: Nueva atención (solo quita)', '➕'], ['at_editar', 'Atenciones: Editar (solo quita)', '✏️'], ['at_eliminar', 'Atenciones: Eliminar (solo quita)', '🗑️'], ['at_exportar', 'Atenciones: Excel y Excel por fechas (solo quita)', '📥'],
     /* _AT_COMPARAR_V1 · _SUBSIDIO_PANEL_V1 (23-dic-2026): DAN acceso (sin casilla guardada en SI no se ven) */
     ['at_comparar', 'Atenciones: Comparar con el archivo de Bienestar (solo a quien se marque)', '🔍'], ['at_subsidio_todos', 'Atenciones: Alertas de subsidio de todos los trabajadores (solo a quien se marque; para administradores)', '🏥'],
     ['cs_nuevo', 'Casos: Nuevo caso (solo quita)', '➕'], ['cs_editar', 'Casos: Editar / concluir (solo quita)', '✏️'], ['cs_eliminar', 'Casos: Eliminar (solo quita)', '🗑️'], ['cs_exportar', 'Casos: Exportar Excel (solo quita)', '📥'], ['cs_indicadores', 'Casos: Indicadores de cumplimiento (solo quita)', '📊'],
     ['vi_nueva', 'Visitas: Nueva visita (solo quita)', '➕'], ['vi_editar', 'Visitas: Editar (solo quita)', '✏️'], ['vi_eliminar', 'Visitas: Eliminar (solo quita)', '🗑️'], ['vi_exportar', 'Visitas: Exportar Excel (solo quita)', '📥'],
     ['al_programacion', 'Almuerzos: Programación (ver la lista) (solo quita)', '📋'], ['al_editar', 'Almuerzos: Editar la programación (solo quita)', '✏️'], ['al_agregar', 'Almuerzos: Agregar colaborador (solo quita)', '➕'], ['al_eliminar', 'Almuerzos: Dar de baja colaborador (cese / renuncia) (solo quita)', '🗑️'], ['al_indicadores', 'Almuerzos: Indicadores (solo a quien se marque)', '📊'], ['al_correo', 'Almuerzos: Enviar resumen por correo (solo quita)', '📧'],   /* _INV_ACTIVIDAD_V1 (12-dic-2026) */
     ['cumpl_equipo', 'Alertas del equipo de Gestión Humana (cumplimiento)', '🚨'],
     ['equipo_correo', 'Seguimiento del equipo: recibe el correo diario (7:30)', '✉️'],   /* _EQUIPO_V1 (05-dic-2026): tambien se marca desde el modulo */   /* _CUMPL_EQUIPO_CASILLA_V1 (25-nov-2026) */
     ['navActividad', 'Actividad de Usuarios', '📊'], ['act_todos', 'Actividad: ver a TODOS los usuarios', '👥']].forEach(function (x) { if (!hay[x[0]]) out.push({ clave: x[0], etiqueta: x[1], ic: x[2] }); });
    return out;
  }
  function grupos() {
    var cat = catalogo(), usado = {}, out = [];
    GRUPOS.forEach(function (g) {
      var ms = []; g.c.forEach(function (k) { cat.forEach(function (m) { if (m.clave === k && !usado[k]) { usado[k] = 1; ms.push(m); } }); });
      if (ms.length) out.push({ n: g.n, ic: g.ic, ms: ms });
    });
    var resto = cat.filter(function (m) { return !usado[m.clave]; });
    if (resto.length) out.push({ n: 'Otros', ic: '▫️', ms: resto });
    return out;
  }

  /* _ACCESOS_POR_MODULO_V1: areas -> modulos (ingreso + accesos); lo que no esta en MODULOS sale suelto en "Otros" */
  function porModulo() {
    var cat = catalogo(), hay = {}, usado = {}, areas = [], porA = {};
    cat.forEach(function (m) { hay[m.clave] = m; });
    function area(n) { if (!porA[n]) { porA[n] = { n: n, ic: AREA_IC[n] || '▫️', mods: [] }; areas.push(porA[n]); } return porA[n]; }
    MODULOS.forEach(function (d) {
      var ing = (hay[d.k] && !usado[d.k]) ? hay[d.k] : null;
      var hs = d.h.filter(function (k) { return hay[k] && !usado[k]; }).map(function (k) { return hay[k]; });
      if (!ing && !hs.length) return;
      if (ing) usado[d.k] = 1; hs.forEach(function (m) { usado[m.clave] = 1; });
      area(d.a).mods.push({ n: d.n, ic: d.ic, ing: ing, hs: hs, libre: !!d.libre });
    });
    cat.forEach(function (m) { if (!usado[m.clave]) { usado[m.clave] = 1; area('Otros').mods.push({ n: m.etiqueta, ic: m.ic, ing: m, hs: [], libre: true }); } });
    return areas;
  }
  /* "Casos: Nuevo caso (solo quita)" -> "Nuevo caso" + etiqueta "solo quita" */
  function subEtq(t, modN) {
    var s = String(t || ''), i = s.indexOf(': ');
    if (i > 0 && i < 40) s = s.slice(i + 2);
    var nota = ''; var m = s.match(/\s*\((solo quita|da y quita|solo a quien se marque)\)\s*$/i); if (m) { nota = m[1]; s = s.slice(0, m.index); }
    return { t: s, nota: nota };
  }

  /* ── datos ── */
  async function listaUsuarios() {
    var yo = usr(), _sinSede = false;
    try {
      var tk = sessionStorage.getItem('rl_token');
      if (tk && typeof AZURE_FN_BASE !== 'undefined' && window.AbortController) {
        var ctl = new AbortController(); var t = setTimeout(function () { ctl.abort(); }, 9000);
        var r = await fetch(AZURE_FN_BASE + '/usuarios/lista', { method: 'GET', signal: ctl.signal, headers: { 'Authorization': 'Bearer ' + tk } });
        clearTimeout(t);
        var j = await r.json();
        if (j && j.sin_sede) _sinSede = true;   /* _SEDE_USR_V1 (12-dic-2026): si el servidor no pudo comprobar la sede, no se pide la lista a Google */
        if (j && j.success && Array.isArray(j.data) && (j.data.length || j.sede)) {   /* _SEDE_USR_V1: una lista por sede vale aunque venga vacia */
          return j.data.map(function (u) { return { usuario: String(u.usuario || '').toLowerCase(), nombre: u.nombre || '', rol: u.rol || '', empresa: u.empresa || '', sector: u.sector || '', activo: u.activo !== false }; });
        }
      }
    } catch (e) { console.warn('[_ACCESO_UI_V3] usuarios Supabase: ' + (e && e.message) + ' -> Google'); }
    if (_sinSede) throw new Error('No se pudo comprobar tu sede en este momento. Intenta de nuevo en unos segundos.');
    var d = await apiPost({ action: 'permisosUsuarios', usuario: yo.usuario, rol: yo.rol });
    if (!d || !d.success) { await new Promise(function (r) { setTimeout(r, 1500); }); d = await apiPost({ action: 'permisosUsuarios', usuario: yo.usuario, rol: yo.rol }); }
    if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo leer la lista de usuarios');
    return (d.usuarios || []).map(function (u) { return { usuario: String(u.usuario || '').toLowerCase(), nombre: u.nombre || '', rol: u.rol || '', empresa: u.empresa || '', sector: u.sector || '', activo: u.activo !== false }; });
  }
  async function cargarTodo(forzar) {
    if (S.cargado && !forzar) return;
    var yo = usr();
    var rU = listaUsuarios();
    var rP = apiPost({ action: 'permisosListar', usuario: yo.usuario, rol: yo.rol, todos: true }).catch(function () { return null; });
    var rH = apiPost({ action: 'accesoHorarioListar', usuario: yo.usuario, rol: yo.rol }).catch(function () { return null; });
    S.usuarios = (await rU).sort(function (a, b) { return (a.activo === b.activo ? 0 : a.activo ? -1 : 1) || String(a.nombre || a.usuario).localeCompare(String(b.nombre || b.usuario)); });
    var p = await rP, h = await rH;
    S.permisos = {}; if (p && p.success && p.permisos) Object.keys(p.permisos).forEach(function (k) { S.permisos[String(k).toLowerCase()] = p.permisos[k]; });
    S.horarios = {}; if (h && h.success) (h.horarios || []).forEach(function (x) { S.horarios[String(x.usuario || '').toLowerCase()] = x; });
    S.errP = !(p && p.success); S.errH = !(h && h.success);
    S.cargado = true;
  }
  /* _BS_TODOS_MODULOS_V1 (24-nov-2026), decision de Joel: todos los modulos se designan desde aqui. Estos tres ya se usaban sin casilla;
     mientras el usuario no tenga la casilla guardada, se muestra (y vale en el servidor) lo que ya tenia: Ficha y Sugerencias = quien
     ingresa a Bienestar; Expediente = quien tiene Estadisticas. Asi nadie pierde acceso hasta que el administrador lo decida. */
  var DEF_BS = { bs_ficha: function (p) { return !!p.bs_acceso; }, bs_sugerencias_acceso: function (p) { return !!p.bs_acceso; }, bs_expediente: function (p) { return !!p.bs_acceso && !!p.bs_estadisticas; },
    cumpl_equipo: function (p) { return true; },
    /* _SUBCASILLAS_V1: sin casilla guardada se muestran MARCADAS (solo quitan: marcar no da nada que el usuario no tenga). Asi, guardar
       a alguien sin tocarlas no le quita nada, aunque entre al modulo por las listas fijas y no por su casilla. En Horas, los basicos
       (jsiancas, dsanchez, lmorales) ven General/Aprobaciones/Config desmarcadas porque hoy no las tienen. */
    hr_registrar: function () { return true; }, hr_individual: function () { return true; }, hr_usuarios: function () { return true; },
    hr_general: function (p, u) { return !hrBasico(u); }, hr_aprobaciones: function (p, u) { return !hrBasico(u); }, hr_config: function (p, u) { return !hrBasico(u); },
    pv_nuevo: function () { return true; }, pv_registros: function () { return true; }, pv_desenlace: function () { return true; }, pv_apelacion: function () { return true; },
    at_nueva: function () { return true; }, at_editar: function () { return true; }, at_eliminar: function () { return true; }, at_exportar: function () { return true; },
    cs_nuevo: function () { return true; }, cs_editar: function () { return true; }, cs_eliminar: function () { return true; }, cs_exportar: function () { return true; }, cs_indicadores: function () { return true; },
    vi_nueva: function () { return true; }, vi_editar: function () { return true; }, vi_eliminar: function () { return true; }, vi_exportar: function () { return true; },
    al_programacion: function () { return true; }, al_eliminar: function () { return true; },
    e3_nueva: function () { return true; }, e3_eliminar: function () { return true; }, e3_informe: function () { return true; }, e3_exportar: function () { return true; },
    fu_nueva: function () { return true; }, fu_editar: function () { return true; }, fu_exportar: function () { return true; }, mt_nueva: function () { return true; }, mt_mis: function () { return true; }, mt_admin: function () { return true; }, mt_ficha: function () { return true; }, so_edicion: function () { return true; },
    cap_nueva: function () { return true; }, cap_anterior: function () { return true; }, cap_excel: function () { return true; }, cap_registros: function () { return true; }, cap_editar: function () { return true; }, cap_eliminar: function () { return true; }, cap_exportar: function () { return true; }, cap_listas: function () { return true; }, cap_informes: function () { return true; },
    ce_consultar: function () { return true; }, ce_exportar: function () { return true; }, ce_programar_tab: function () { return true; }, ce_programado: function () { return true; }, ce_retornos: function () { return true; }, ce_ruta: function () { return true; }, ce_modificar: function () { return true; }, ce_eliminar: function () { return true; }, ce_comparativo: function () { return true; }, ce_estadisticas: function () { return true; }, ce_firmas: function () { return true; }, al_editar: function () { return true; }, al_agregar: function () { return true; }, al_correo: function () { return true; },
    /* _ETI_PANTALLAS_V2 (26-nov-2026): sin casilla nueva guardada se muestra lo que hoy ve: apagada si la anterior (eti_p_) estaba apagada; las del equipo segun "Capacitaciones ETI (programar)"; Mi Panel y Usuarios encendidas */
    etiv_dashboard: function (p) { return p.eti_p_dashboard === false ? false : !!p.navAppEti; }, etiv_programacion: function (p) { return p.eti_p_programacion === false ? false : !!p.navAppEti; }, etiv_registro: function (p) { return p.eti_p_registro === false ? false : !!p.navAppEti; }, etiv_tabla: function (p) { return p.eti_p_tabla === false ? false : !!p.navAppEti; }, etiv_ranking: function (p) { return p.eti_p_ranking === false ? false : !!p.navAppEti; }, etiv_estadisticas: function (p) { return p.eti_p_estadisticas === false ? false : !!p.navAppEti; }, etiv_usuarios: function (p) { return p.eti_p_usuarios === false ? false : true; }, etiv_mipanel: function (p) { return p.eti_p_mipanel === false ? false : true; },
    ev_p_estadisticas: function (p) { return true; }, ev_p_indicadores: function (p) { return true; }, ev_p_trafico: function (p) { return true; }, ev_p_evaluar: function (p) { return true; }, ev_p_qr: function (p) { return true; }, ev_p_encuesta: function (p) { return true; }, ev_p_mis: function (p) { return true; }, ev_p_cumplimiento: function (p) { return true; }, ev_p_alertas: function (p) { return true; }, ev_p_conectados: function (p) { return true; }, ev_p_informes: function (p) { return true; }, ev_p_usuarios: function (p) { return true; } };   /* _ETI_PANTALLAS_V1 (25-nov-2026): sin casilla guardada salen encendidas (como hoy) */   /* _CUMPL_EQUIPO_CASILLA_V1: sin casilla guardada sale encendida (como hoy); solo tiene efecto en roles de administrador y solo cuando se guarda APAGADA */
  /* _ACCESO_SIS_DEF_V1 (30-nov-2026): "ETI Capacitaciones: ingresar" y "Evaluaciones ETI: puede ingresar" SIN casilla guardada se
     muestran como el usuario las tiene HOY en el ingreso (misma regla de index.html: aplicarVisibilidadModulos). Antes salian
     desmarcadas aunque el usuario si veia las tarjetas, y al guardar cualquier otro cambio se le grababan en NO y las perdia.
     Si el usuario ya tiene guardada alguna casilla de los otros sistemas (bs_, eti_, ev_), el ingreso ya se guia solo por las
     casillas: ahi lo no guardado vale NO, y asi se muestra. Solo cambia lo que se MUESTRA al abrir; nada se graba hasta Guardar. */
  var SOLO_RRLL_SIS = ['ovilela', 'jchavez', 'dsanchez', 'jsiancas'];
  function defSistema(k, p, u) {
    if (!u) return false;
    if (p && Object.keys(p).some(function (x) { return /^(bs|eti|ev)_/.test(x); })) return false;
    var usu = String(u.usuario || '').toLowerCase().trim(), rol = String(u.rol || '').toLowerCase().trim();
    var adm = ['administrador', 'administrador 01', 'administrador 02', 'admin', 'admin01', 'admin02'].indexOf(rol) >= 0 || usu === 'jtimoteo';
    var sup = rol.indexOf('supervisor') === 0, solo = SOLO_RRLL_SIS.indexOf(usu) >= 0;
    var bien = String(u.sector || '').toUpperCase().trim() === 'BIENESTAR SOCIAL';
    if (k === 'eti_acceso') return !solo && (adm || sup) && !(bien && !adm);
    if (k === 'ev_acceso') return !(solo || (bien && !adm));
    return false;
  }
  function valP(p, k, u) {
    if ((k === 'eti_acceso' || k === 'ev_acceso') && (!p || p[k] === undefined)) return defSistema(k, p, u);
    if (!p) return false; if (p[k] === undefined && DEF_BS[k]) return DEF_BS[k](p, u); return !!p[k]; }
  function hrBasico(u) { return !!u && ['dsanchez', 'lmorales', 'jsiancas'].indexOf(String(u.usuario || '').toLowerCase().trim()) >= 0; }   /* _SUBCASILLAS_V1: misma lista de horas.js */
  function resumenUsuario(u) {
    var p = S.permisos[u.usuario], cat = S.cat, n = 0, tot = cat.length;
    if (p) cat.forEach(function (m) { if (valP(p, m.clave, u)) n++; });
    var h = S.horarios[u.usuario];
    return { tienePerm: !!p, n: n, tot: tot, hor: h || null };
  }

  /* ── estilos ── */
  var CSS = '\
#ac3Ov{position:fixed;inset:0;background:rgba(5,12,30,.66);z-index:10200;display:none;align-items:center;justify-content:center;padding:18px;font-family:inherit}\
#ac3Ov.on{display:flex}\
#ac3{background:#f3f6fb;border-radius:18px;width:100%;max-width:1180px;height:min(92vh,860px);display:flex;flex-direction:column;box-shadow:0 30px 80px rgba(0,0,0,.45);overflow:hidden;color:#0f172a}\
#ac3 *{box-sizing:border-box}\
#ac3 .hd{display:flex;align-items:center;gap:14px;padding:14px 20px;background:linear-gradient(100deg,#0a2463,#1e3a8a 60%,#1d4ed8);color:#fff}\
#ac3 .hd h2{margin:0;font-size:17px;font-weight:800;letter-spacing:.2px}\
#ac3 .hd .sub{font-size:12px;opacity:.85;margin-top:2px}\
#ac3 .kpis{display:flex;gap:8px;margin-left:auto;flex-wrap:wrap}\
#ac3 .kpi{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:6px 12px;font-size:11.5px;line-height:1.2;text-align:center;min-width:74px}\
#ac3 .kpi b{display:block;font-size:17px;font-weight:800}\
#ac3 .x{background:rgba(255,255,255,.15);border:none;color:#fff;width:34px;height:34px;border-radius:10px;font-size:18px;cursor:pointer}\
#ac3 .x:hover{background:rgba(255,255,255,.3)}\
#ac3 .body{flex:1;display:grid;grid-template-columns:340px 1fr;min-height:0}\
#ac3 .izq{border-right:1px solid #dbe3f0;display:flex;flex-direction:column;min-height:0;background:#fff}\
#ac3 .tools{padding:12px 12px 8px;display:flex;flex-direction:column;gap:8px;border-bottom:1px solid #e8edf5}\
#ac3 .tools input{width:100%;padding:9px 12px;border:1.5px solid #c7d2e6;border-radius:10px;font-size:13.5px;outline:none}\
#ac3 .tools input:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.15)}\
#ac3 .seg{display:flex;gap:4px;flex-wrap:wrap}\
#ac3 .seg button{border:1px solid #dbe3f0;background:#f8fafc;color:#475569;border-radius:999px;padding:4px 10px;font-size:11.5px;font-weight:700;cursor:pointer}\
#ac3 .seg button.on{background:#0a2463;color:#fff;border-color:#0a2463}\
#ac3 .lista{flex:1;overflow:auto;padding:8px}\
#ac3 .u{display:grid;grid-template-columns:38px 1fr auto;gap:10px;align-items:center;padding:9px 10px;border-radius:12px;cursor:pointer;border:1px solid transparent;margin-bottom:4px}\
#ac3 .u:hover{background:#f1f5fb}\
#ac3 .u.sel{background:#e8f0ff;border-color:#93b4ff}\
#ac3 .u.inact{opacity:.55}\
#ac3 .av{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;font-size:14px}\
#ac3 .u .n{font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\
#ac3 .u .m{font-size:11px;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}\
#ac3 .u .m i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px;vertical-align:0}\
#ac3 .u .r{text-align:right;font-size:11px;color:#64748b;line-height:1.35;white-space:nowrap}\
#ac3 .u .r b{display:block;font-size:13px;color:#0f172a}\
#ac3 .tag{display:inline-block;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;letter-spacing:.2px}\
#ac3 .tag.hor{background:#fef3c7;color:#92400e}#ac3 .tag.gen{background:#f1f5f9;color:#64748b}#ac3 .tag.sin{background:#fee2e2;color:#991b1b}#ac3 .tag.def{background:#dcfce7;color:#166534}\
#ac3 .der{display:flex;flex-direction:column;min-height:0}\
#ac3 .vacio{flex:1;display:flex;align-items:center;justify-content:center;flex-direction:column;color:#64748b;text-align:center;padding:30px;gap:8px}\
#ac3 .vacio .big{font-size:46px}\
#ac3 .who{display:flex;align-items:center;gap:14px;padding:14px 20px;background:#fff;border-bottom:1px solid #dbe3f0}\
#ac3 .who .av{width:48px;height:48px;font-size:18px}\
#ac3 .who .nm{font-size:16px;font-weight:800}\
#ac3 .who .mt{font-size:12px;color:#64748b;margin-top:2px}\
#ac3 .who .mt b{color:#0f172a}\
#ac3 .tabs{display:flex;gap:4px;margin-left:auto;background:#eef2f9;padding:4px;border-radius:12px}\
#ac3 .tabs button{border:none;background:transparent;padding:8px 16px;border-radius:9px;font-weight:800;font-size:13px;color:#64748b;cursor:pointer}\
#ac3 .tabs button.on{background:#fff;color:#0a2463;box-shadow:0 1px 4px rgba(0,0,0,.12)}\
#ac3 .pane{flex:1;overflow:auto;padding:16px 20px}\
#ac3 .barra{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}\
#ac3 .barra .cnt{font-size:12.5px;color:#475569;margin-right:auto}\
#ac3 .barra .cnt b{color:#0a2463;font-size:14px}\
#ac3 .mini{border:1px solid #dbe3f0;background:#fff;color:#334155;border-radius:9px;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer}\
#ac3 .mini:hover{border-color:#2563eb;color:#1d4ed8}\
#ac3 select.mini{padding:6px 8px}\
#ac3 .grp{margin-bottom:14px}\
#ac3 .grp .gt{display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#475569;margin-bottom:8px}\
#ac3 .grp .gt .ln{flex:1;height:1px;background:#dbe3f0}\
#ac3 .grp .gt .gc{font-weight:700;text-transform:none;letter-spacing:0;color:#64748b}\
#ac3 .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}\
#ac3 .mod{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1.5px solid #e2e8f0;background:#fff;border-radius:12px;cursor:pointer;user-select:none;transition:all .15s}\
#ac3 .mod:hover{border-color:#93b4ff}\
#ac3 .mod.on{border-color:#2563eb;background:#eef4ff}\
#ac3 .mod .mi{font-size:18px;width:26px;text-align:center}\
#ac3 .mod .mt{flex:1;font-size:13px;font-weight:700;line-height:1.2}\
#ac3 .mod .mt small{display:block;font-weight:500;color:#94a3b8;font-size:10px;font-family:monospace}\
#ac3 .sw{width:38px;height:22px;border-radius:999px;background:#cbd5e1;position:relative;flex:none;transition:background .15s}\
#ac3 .sw:after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s;box-shadow:0 1px 3px rgba(0,0,0,.3)}\
#ac3 .mod.on .sw{background:#2563eb}#ac3 .mod.on .sw:after{left:19px}\
#ac3 .ac3m-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 12px}\
#ac3 .ac3m-bar .i{flex:1;min-width:200px;max-width:340px}\
#ac3 .ac3m-ley{font-size:11.5px;color:#475569;display:flex;align-items:center;gap:6px}\
#ac3 .ac3m-ley .lg{display:inline-block;width:12px;height:12px;border-radius:3px;margin-left:6px}#ac3 .ac3m-ley .lg.ing{background:#0a2463}#ac3 .ac3m-ley .lg.sub{background:#dbeafe;border:1px solid #93b4ff}\
#ac3 .ac3m-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px;align-items:start}\
#ac3 .ac3m{border:1.5px solid #dbe3f0;border-radius:14px;background:#fff;overflow:hidden}\
#ac3 .ac3m.dentro{border-color:#93b4ff}#ac3 .ac3m.alerta{border-color:#f59e0b;box-shadow:0 0 0 3px #fef3c7}\
#ac3 .ac3m .mod.ing{border:none;border-radius:0;background:#f1f5f9;padding:11px 12px}\
#ac3 .ac3m .mod.ing.on{background:#0a2463;color:#fff}#ac3 .ac3m .mod.ing.on .mt small{color:#bfdbfe}#ac3 .ac3m .mod.ing.on .sw{background:#22c55e}\
#ac3 .ac3m-sincab{display:flex;align-items:center;gap:10px;padding:11px 12px;background:#f1f5f9;font-size:13px}\
#ac3 .ac3m-subs{padding:8px;display:grid;gap:6px}\
#ac3 .ac3m .mod.sub{padding:7px 10px;border-radius:10px}#ac3 .ac3m .mod.sub .mi{font-size:15px;width:22px}#ac3 .ac3m .mod.sub .mt{font-size:12.5px;font-weight:600}\
#ac3 .ac3m .mod.sub .mt em{font-style:normal;font-size:10px;font-weight:700;color:#64748b;background:#f1f5f9;border-radius:6px;padding:1px 5px;white-space:nowrap}\
#ac3 .ac3m.sin .mod.sub{opacity:.55}#ac3 .ac3m.sin .mod.sub.on .sw{background:#64748b}\
#ac3 .ac3m-pie{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 10px;border-top:1px solid #eef2f7;font-size:11.5px;color:#475569}\
#ac3 .ac3m-pie .ac3m-c{font-weight:700;margin-right:auto}\
#ac3 .ac3m-av{padding:7px 12px;font-size:11.5px;line-height:1.4;color:#64748b;border-bottom:1px solid #eef2f7}#ac3 .ac3m-av:empty{display:none}\
#ac3 .ac3m.alerta .ac3m-av{background:#fffbeb;color:#92400e}#ac3 .ac3m-av .mini{margin-left:6px}\
#ac3 .ac3m-gris{color:#64748b}\
#ac3 .ft{display:flex;align-items:center;gap:10px;padding:12px 20px;border-top:1px solid #dbe3f0;background:#fff}\
#ac3 .ft .est{flex:1;font-size:12.5px;color:#475569;line-height:1.45}\
#ac3 .ft .dirty{color:#b45309;font-weight:700}\
#ac3 .btn{border:none;border-radius:10px;padding:10px 18px;font-size:13px;font-weight:800;cursor:pointer}\
#ac3 .btn.pri{background:#0a2463;color:#fff}#ac3 .btn.pri:hover{background:#1e3a8a}#ac3 .btn.pri:disabled{opacity:.55;cursor:not-allowed}\
#ac3 .btn.sec{background:#f1f5f9;color:#334155}\
#ac3 .btn.danger{background:#fee2e2;color:#b91c1c}\
#ac3 .hcard{background:#fff;border:1px solid #dbe3f0;border-radius:14px;padding:14px 16px;margin-bottom:12px}\
#ac3 .hcard .t{font-size:11.5px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#475569;margin-bottom:10px}\
#ac3 .estado{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;font-size:13px}\
#ac3 .estado.gen{background:#f1f5f9;color:#334155}#ac3 .estado.prop{background:#fef3c7;color:#78350f}\
#ac3 .estado .big{font-size:26px}\
#ac3 .f2{display:grid;grid-template-columns:1fr 1fr;gap:12px}\
#ac3 label.l{display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px}\
#ac3 input.i{width:100%;padding:9px 11px;border:1.5px solid #c7d2e6;border-radius:10px;font-size:14px;font-family:inherit}\
#ac3 input.i:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.15)}\
#ac3 .dias{display:flex;gap:6px;flex-wrap:wrap}\
#ac3 .dia{padding:7px 12px;border:1.5px solid #e2e8f0;border-radius:999px;font-size:12.5px;font-weight:700;cursor:pointer;background:#fff;color:#64748b;user-select:none}\
#ac3 .dia.on{background:#0a2463;color:#fff;border-color:#0a2463}\
#ac3 .prev{margin-top:10px;padding:10px 12px;border-radius:10px;background:#eef4ff;border:1px solid #bfd3ff;font-size:12.5px;line-height:1.5;color:#1e3a8a}\
#ac3 .prev.raro{background:#fef2f2;border-color:#fca5a5;color:#991b1b}\
#ac3 .toast{position:absolute;left:50%;bottom:70px;transform:translateX(-50%);background:#0f172a;color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.3);opacity:0;transition:opacity .3s;pointer-events:none}\
#ac3 .toast.on{opacity:1}\
#ac3 .cargando{flex:1;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:13px;gap:10px}\
#ac3 .spin{width:18px;height:18px;border:3px solid #cbd5e1;border-top-color:#0a2463;border-radius:50%;animation:ac3spin .8s linear infinite}\
@keyframes ac3spin{to{transform:rotate(360deg)}}\
@media(max-width:900px){#ac3 .body{grid-template-columns:1fr}#ac3 .izq{display:none}#ac3 .izq.movil{display:flex}#ac3 .der.oculto{display:none}#ac3 .kpis{display:none}}';

  function construir() {
    if ($('ac3Ov')) return;
    var st = document.createElement('style'); st.id = 'ac3Css'; st.textContent = CSS; document.head.appendChild(st);
    var ov = document.createElement('div'); ov.id = 'ac3Ov';
    ov.innerHTML =
      '<div id="ac3" role="dialog" aria-label="Acceso a módulos y horarios" style="position:relative">' +
        '<div class="hd"><div><h2>🔐 Acceso a Módulos y Horarios</h2><div class="sub">Quién entra a qué módulo y en qué horario · los cambios aplican en el siguiente inicio de sesión</div></div>' +
          '<div class="kpis"><div class="kpi"><b id="ac3K1">–</b>usuarios</div><div class="kpi"><b id="ac3K2">–</b>con permisos</div><div class="kpi"><b id="ac3K3">–</b>horario propio</div><div class="kpi"><b id="ac3K4">–</b>inactivos</div></div>' +
          '<button class="x" id="ac3X" title="Cerrar">✕</button></div>' +
        '<div class="body">' +
          '<div class="izq"><div class="tools"><input id="ac3Buscar" type="search" placeholder="🔎 Buscar por nombre, usuario o rol…" autocomplete="off">' +
            '<div class="seg" id="ac3Seg"><button data-v="todos" class="on">Todos</button><button data-v="sin">Sin permisos</button><button data-v="hor">Con horario propio</button><button data-v="inact">Inactivos</button></div></div>' +
            '<div class="lista" id="ac3Lista"><div class="cargando"><span class="spin"></span>Cargando usuarios, permisos y horarios…</div></div></div>' +
          '<div class="der" id="ac3Der"><div class="vacio"><div class="big">👈</div><div style="font-weight:800;font-size:15px;color:#0f172a">Elige a una persona</div><div>Verás a qué módulos entra y su horario de acceso, y podrás cambiarlos aquí mismo.</div></div></div>' +
        '</div>' +
        '<div class="toast" id="ac3Toast"></div>' +
      '</div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov) cerrar(); });
    $('ac3X').onclick = cerrar;
    $('ac3Buscar').oninput = function () { S.filtro = this.value.toLowerCase().trim(); pintarLista(); };
    $('ac3Seg').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; S.vista = b.getAttribute('data-v'); this.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); pintarLista(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('on')) cerrar(); });
  }
  function toast(msg, ms) { var t = $('ac3Toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, ms || 2600); }
  async function cerrar() {
    if (S.dirty && !await rlConfirmar('Tienes cambios sin guardar. ¿Cerrar de todos modos?')) return;
    var ov = $('ac3Ov'); if (ov) ov.classList.remove('on');
    S.dirty = false;
  }

  /* ── lista ── */
  function colorAv(u) { var cs = ['#0a2463', '#1d4ed8', '#0369a1', '#7c3aed', '#15803d', '#b45309', '#be123c', '#0f766e']; var h = 0; for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) >>> 0; return cs[h % cs.length]; }
  function pintarKpis() {
    var conP = 0, conH = 0, inac = 0;
    S.usuarios.forEach(function (u) { if (S.permisos[u.usuario]) conP++; if (S.horarios[u.usuario]) conH++; if (!u.activo) inac++; });
    $('ac3K1').textContent = S.usuarios.length; $('ac3K2').textContent = conP; $('ac3K3').textContent = conH; $('ac3K4').textContent = inac;
  }
  function pintarLista() {
    var L = $('ac3Lista'); if (!L) return;
    var f = S.filtro, v = S.vista;
    var lista = S.usuarios.filter(function (u) {
      if (f && (u.usuario + ' ' + u.nombre + ' ' + u.rol).toLowerCase().indexOf(f) < 0) return false;
      if (v === 'sin') return !S.permisos[u.usuario];
      if (v === 'hor') return !!S.horarios[u.usuario];
      if (v === 'inact') return !u.activo;
      return true;
    });
    if (!lista.length) { L.innerHTML = '<div class="vacio" style="padding:30px 10px"><div class="big">🔍</div>Ningún usuario coincide.</div>'; return; }
    L.innerHTML = lista.map(function (u) {
      var r = resumenUsuario(u);
      var hor = r.hor ? '<span class="tag hor">⏰ ' + esc(hTxt(r.hor.horaInicio)) + '–' + esc(hTxt(r.hor.horaFin)) + '</span>' : '<span class="tag gen">horario general</span>';
      var pm = r.tienePerm ? '<b>' + r.n + '<span style="color:#94a3b8;font-weight:600"> / ' + r.tot + '</span></b>módulos' : '<span class="tag sin">sin permisos</span>';
      return '<div class="u' + (S.sel === u.usuario ? ' sel' : '') + (u.activo ? '' : ' inact') + '" data-u="' + esc(u.usuario) + '">' +
        '<div class="av" style="background:' + colorAv(u.usuario) + '">' + esc(ini(u.nombre || u.usuario)) + '</div>' +
        '<div><div class="n">' + esc(u.nombre || u.usuario) + '</div><div class="m"><i style="background:' + rolColor(u.rol) + '"></i>' + esc(u.usuario) + ' · ' + esc(u.rol || '—') + (u.activo ? '' : ' · INACTIVO') + '</div><div class="m" style="margin-top:3px">' + hor + '</div></div>' +
        '<div class="r">' + pm + '</div></div>';
    }).join('');
    L.querySelectorAll('.u').forEach(function (el) { el.onclick = function () { seleccionar(el.getAttribute('data-u')); }; });
  }

  /* ── ficha ── */
  async function seleccionar(u) {
    if (S.sel === u) return;
    if (S.dirty && !await rlConfirmar('Tienes cambios sin guardar en ' + S.sel + '. ¿Descartarlos?')) return;
    S.sel = u; S.dirty = false; S.edit = null;
    pintarLista(); pintarFicha();
  }
  function usuarioSel() { for (var i = 0; i < S.usuarios.length; i++) if (S.usuarios[i].usuario === S.sel) return S.usuarios[i]; return null; }
  function pintarFicha() {
    var D = $('ac3Der'), u = usuarioSel(); if (!D || !u) return;
    var r = resumenUsuario(u);
    D.innerHTML =
      '<div class="who"><div class="av" style="background:' + colorAv(u.usuario) + '">' + esc(ini(u.nombre || u.usuario)) + '</div>' +
        '<div><div class="nm">' + esc(u.nombre || u.usuario) + '</div><div class="mt"><b>' + esc(u.usuario) + '</b> · ' + esc(u.rol || '—') + (u.empresa ? ' · ' + esc(u.empresa) : '') + (u.activo ? '' : ' · <span class="tag sin">INACTIVO</span>') +
        ' · ' + (r.tienePerm ? '<span class="tag def">' + r.n + ' de ' + r.tot + ' módulos</span>' : '<span class="tag sin">sin permisos definidos</span>') + ' · ' + (r.hor ? '<span class="tag hor">horario propio</span>' : '<span class="tag gen">horario general</span>') + '</div></div>' +
        '<div class="tabs"><button data-t="mod" class="' + (S.tab === 'mod' ? 'on' : '') + '">🧩 Módulos</button><button data-t="hor" class="' + (S.tab === 'hor' ? 'on' : '') + '">⏰ Horario</button></div></div>' +
      '<div class="pane" id="ac3Pane"></div>' +
      '<div class="ft"><div class="est" id="ac3Est"></div><div id="ac3Btns"></div></div>';
    D.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = async function () { if (S.dirty && !await rlConfirmar('Tienes cambios sin guardar. ¿Cambiar de pestaña y descartarlos?')) return; S.dirty = false; S.edit = null; S.tab = b.getAttribute('data-t'); pintarFicha(); }; });
    if (S.tab === 'mod') pintarModulos(u, r); else pintarHorario(u, r);
  }
  function setDirty(v) { S.dirty = v; var e = $('ac3Est'); if (e && v) e.innerHTML = '<span class="dirty">● Cambios sin guardar</span>'; }

  /* ── pestaña modulos ── */
  function pintarModulos(u, r) {
    var P = $('ac3Pane'), p = S.permisos[u.usuario] || null;
    if (!S.edit) { S.edit = {}; S.cat.forEach(function (m) { S.edit[m.clave] = valP(p, m.clave, u); }); }
    var otros = S.usuarios.filter(function (x) { return x.usuario !== u.usuario && S.permisos[x.usuario]; });
    P.innerHTML =
      (p ? '' : '<div class="estado gen" style="margin-bottom:12px"><span class="big">ℹ️</span><div><b>Todavía no tiene permisos definidos.</b> ' + (u.activo ? 'Si es un usuario antiguo ve el menú de siempre; si es nuevo solo ve Mi Dashboard, Mis Atenciones y Mis Estadísticas. ' : '') + 'En cuanto guardes, mandan los interruptores de abajo.</div></div>') +
      '<div class="barra"><span class="cnt"><b id="ac3N">0</b> de ' + S.cat.length + ' módulos permitidos</span>' +
        '<button class="mini" id="ac3Todos">✔ Marcar todos</button><button class="mini" id="ac3Nada">✕ Ninguno</button>' +
        '<select class="mini" id="ac3Copiar"><option value="">📋 Copiar de otro usuario…</option>' + otros.map(function (x) { return '<option value="' + esc(x.usuario) + '">' + esc(x.nombre || x.usuario) + ' (' + esc(x.usuario) + ')</option>'; }).join('') + '</select></div>' +
      '<div class="ac3m-bar"><input class="i" id="ac3MBus" placeholder="🔎 Buscar módulo o acceso…" autocomplete="off"><span class="ac3m-ley"><span class="lg ing"></span>Puede ingresar al módulo <span class="lg sub"></span>Accesos dentro del módulo</span></div>' +
      porModulo().map(function (A) {
        return '<div class="grp" data-a="' + esc(A.n) + '"><div class="gt"><span>' + A.ic + ' ' + esc(A.n) + '</span><span class="ln"></span><span class="gc" data-g="' + esc(A.n) + '"></span></div><div class="ac3m-grid">' +
          A.mods.map(function (M, i) {
            var idm = A.n + '|' + i;
            var cab = M.ing ? '<div class="mod ing' + (S.edit[M.ing.clave] ? ' on' : '') + '" data-k="' + esc(M.ing.clave) + '" title="' + esc(M.ing.clave) + '"><span class="mi">' + M.ic + '</span><span class="mt">' + esc(M.n) + '<small>' + (M.hs.length ? 'Puede ingresar' : 'Puede ingresar · ' + esc(M.ing.clave)) + '</small></span><span class="sw"></span></div>'
                            : '<div class="ac3m-sincab"><span class="mi">' + M.ic + '</span><b>' + esc(M.n) + '</b></div>';
            var subs = M.hs.map(function (m) { var e = subEtq(m.etiqueta, M.n); return '<div class="mod sub' + (S.edit[m.clave] ? ' on' : '') + '" data-k="' + esc(m.clave) + '" title="' + esc(m.clave) + '"><span class="mi">' + m.ic + '</span><span class="mt">' + esc(e.t) + (e.nota ? ' <em>' + esc(e.nota) + '</em>' : '') + '<small>' + esc(m.clave) + '</small></span><span class="sw"></span></div>'; }).join('');
            return '<div class="ac3m" data-m="' + esc(idm) + '" data-ing="' + esc(M.ing ? M.ing.clave : '') + '" data-libre="' + (M.libre ? 1 : 0) + '" data-bus="' + esc((M.n + ' ' + M.hs.map(function (m) { return m.etiqueta + ' ' + m.clave; }).join(' ') + ' ' + (M.ing ? M.ing.clave : '')).toLowerCase()) + '">' + cab +
              (M.hs.length ? '<div class="ac3m-av"></div><div class="ac3m-subs">' + subs + '</div><div class="ac3m-pie"><span class="ac3m-c"></span><button class="mini" data-acc="todo">✔ Todo el módulo</button><button class="mini" data-acc="nada">✕ Quitar todo</button></div>' : '') + '</div>';
          }).join('') + '</div></div>';
      }).join('');
    function cuenta() {
      var n = 0; S.cat.forEach(function (m) { if (S.edit[m.clave]) n++; }); $('ac3N').textContent = n;
      P.querySelectorAll('.grp').forEach(function (g) { var ms = g.querySelectorAll('.mod'), k = 0; ms.forEach(function (el) { if (S.edit[el.getAttribute('data-k')]) k++; }); var el = g.querySelector('.gc'); if (el) el.textContent = k + '/' + ms.length; });
      /* _ACCESOS_POR_MODULO_V1: por modulo, cuantos accesos tiene y aviso si se le marcaron accesos sin "Puede ingresar" */
      P.querySelectorAll('.ac3m').forEach(function (c) {
        var ing = c.getAttribute('data-ing'), dentro = !ing || !!S.edit[ing], subs = c.querySelectorAll('.mod.sub'), k = 0;
        subs.forEach(function (el) { if (S.edit[el.getAttribute('data-k')]) k++; });
        c.classList.toggle('sin', !dentro); c.classList.toggle('dentro', !!ing && dentro);
        var cc = c.querySelector('.ac3m-c'); if (cc) cc.textContent = k + ' de ' + subs.length + ' accesos';
        var av = c.querySelector('.ac3m-av'); if (!av) return;
        var tocado = S._tocados && S._tocados[ing || c.getAttribute('data-m')];
        if (!dentro && tocado && k && c.getAttribute('data-libre') !== '1') { av.innerHTML = '⚠️ Le marcaste accesos pero no tiene <b>Puede ingresar</b>: no entrará al módulo. <button class="mini" data-acc="ingreso">Dar ingreso</button>'; c.classList.add('alerta'); }
        else { av.innerHTML = !dentro && subs.length ? '<span class="ac3m-gris">Sin ingreso: estos accesos no tienen efecto</span>' : ''; c.classList.remove('alerta'); }
      });
    }
    S._tocados = {};
    function pintaMod(c) { c.querySelectorAll('.mod').forEach(function (el) { el.classList.toggle('on', !!S.edit[el.getAttribute('data-k')]); }); }
    P.querySelectorAll('.mod').forEach(function (el) { el.onclick = function () { var k = el.getAttribute('data-k'); S.edit[k] = !S.edit[k]; el.classList.toggle('on', S.edit[k]); var c = el.closest('.ac3m'); if (c && el.classList.contains('sub')) S._tocados[c.getAttribute('data-ing') || c.getAttribute('data-m')] = 1; cuenta(); setDirty(true); }; });
    P.querySelectorAll('.ac3m').forEach(function (pie) { pie.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-acc]'); if (!b) return; var c = pie, acc = b.getAttribute('data-acc'), ing = c.getAttribute('data-ing');
      if (acc === 'ingreso') { if (ing) S.edit[ing] = true; }
      else c.querySelectorAll('.mod').forEach(function (el) { S.edit[el.getAttribute('data-k')] = acc === 'todo'; });
      pintaMod(c); cuenta(); setDirty(true);
    }); });
    $('ac3MBus').oninput = function () { var q = this.value.toLowerCase().trim(); P.querySelectorAll('.ac3m').forEach(function (c) { c.style.display = !q || c.getAttribute('data-bus').indexOf(q) >= 0 ? '' : 'none'; }); P.querySelectorAll('.grp').forEach(function (g) { var v = false; g.querySelectorAll('.ac3m').forEach(function (c) { if (c.style.display !== 'none') v = true; }); g.style.display = v ? '' : 'none'; }); };
    $('ac3Todos').onclick = function () { S.cat.forEach(function (m) { S.edit[m.clave] = true; }); P.querySelectorAll('.mod').forEach(function (el) { el.classList.add('on'); }); cuenta(); setDirty(true); };
    $('ac3Nada').onclick = function () { S.cat.forEach(function (m) { S.edit[m.clave] = false; }); P.querySelectorAll('.mod').forEach(function (el) { el.classList.remove('on'); }); cuenta(); setDirty(true); };
    $('ac3Copiar').onchange = function () { var o = S.permisos[this.value]; if (!o) return; var uo = null, vo = this.value; S.usuarios.forEach(function (x) { if (x.usuario === vo) uo = x; }); S.cat.forEach(function (m) { S.edit[m.clave] = valP(o, m.clave, uo); }); P.querySelectorAll('.mod').forEach(function (el) { el.classList.toggle('on', !!S.edit[el.getAttribute('data-k')]); }); cuenta(); setDirty(true); toast('Copiado de ' + this.value + ' (aún sin guardar)'); this.value = ''; };
    cuenta();
    $('ac3Est').innerHTML = p ? '<span style="color:#15803d">✔ Permisos definidos: mandan estos interruptores.</span>' : '';
    $('ac3Btns').innerHTML = '<button class="btn pri" id="ac3Guardar">💾 Guardar módulos</button>';
    $('ac3Guardar').onclick = guardarModulos;
  }
  async function guardarModulos() {
    var u = usuarioSel(), yo = usr(), btn = $('ac3Guardar'), est = $('ac3Est'); if (!u) return;
    var mods = {}; S.cat.forEach(function (m) { mods[m.clave] = !!S.edit[m.clave]; });
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      var d = await apiPost({ action: 'permisosGuardar', usuarioObjetivo: u.usuario, modulos: mods, usuario: yo.usuario, rol: yo.rol });
      if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo guardar');
      S.permisos[u.usuario] = Object.assign({}, mods); S.dirty = false;
      est.innerHTML = '<span style="color:#15803d">✔ Guardado: ' + d.permitidos + ' de ' + d.total + ' módulos para <b>' + esc(u.usuario) + '</b>. Lo verá al volver a iniciar sesión.</span>' +
        (String(u.usuario) === String(yo.usuario).toLowerCase() ? '<br><span style="color:#b45309">Ojo: te cambiaste los permisos a ti mismo.</span>' : '');
      /* _ACCESOS_POR_MODULO_V1: no bloquea el guardado; solo recuerda los modulos con accesos marcados y sin ingreso */
      var faltan = []; MODULOS.forEach(function (d) { if (d.libre || mods[d.k] !== false || !(S._tocados && S._tocados[d.k])) return; if (d.h.some(function (k) { return mods[k] === true; })) faltan.push(d.n); });
      if (faltan.length) est.innerHTML += '<br><span style="color:#b45309">⚠️ Sin «Puede ingresar»: ' + esc(faltan.join(', ')) + '. Sus accesos no tienen efecto hasta darle ingreso.</span>';
      toast('✔ Módulos guardados para ' + (u.nombre || u.usuario));
      pintarLista(); pintarKpis();
      var who = $('ac3Der').querySelector('.who .mt'); if (who) { var r = resumenUsuario(u); who.innerHTML = '<b>' + esc(u.usuario) + '</b> · ' + esc(u.rol || '—') + ' · <span class="tag def">' + r.n + ' de ' + r.tot + ' módulos</span> · ' + (r.hor ? '<span class="tag hor">horario propio</span>' : '<span class="tag gen">horario general</span>'); }
    } catch (e) { est.innerHTML = '<span style="color:#dc2626">Error: ' + esc(e.message) + '</span>'; }
    finally { btn.disabled = false; btn.textContent = '💾 Guardar módulos'; }
  }

  /* ── pestaña horario ── */
  function pintarHorario(u, r) {
    var P = $('ac3Pane'), h = r.hor;
    var ini0 = h ? (h.horaInicio || GEN_INI) : GEN_INI, fin0 = h ? (h.horaFin || GEN_FIN) : GEN_FIN;
    var dias0 = h ? (h.dias || [1, 2, 3, 4, 5, 6]).map(Number) : [1, 2, 3, 4, 5, 6];
    P.innerHTML =
      '<div class="estado ' + (h ? 'prop' : 'gen') + '" style="margin-bottom:12px"><span class="big">' + (h ? '⏰' : '🏢') + '</span><div>' +
        (h ? '<b>Tiene horario propio:</b> entra ' + esc(hTxt(h.horaInicio)) + ' y sale ' + esc(hTxt(h.horaFin)) + (h.activo === false ? ' <span class="tag sin">INACTIVO</span>' : '') + (h.desde ? ' · desde ' + esc(h.desde) : '') + (h.hasta ? ' · hasta ' + esc(h.hasta) : '') + (h.nota ? '<br><span style="opacity:.8">📝 ' + esc(h.nota) + '</span>' : '')
           : '<b>Usa el horario general:</b> ' + hTxt(GEN_INI) + ' a ' + hTxt(GEN_FIN) + '. Si guardas uno aquí, mandará el propio.') + '</div></div>' +
      '<div class="hcard"><div class="t">🕒 Franja de acceso</div><div class="f2">' +
        '<div><label class="l">Hora de entrada</label><input class="i" id="ac3Ini" type="time" value="' + esc(ini0) + '"></div>' +
        '<div><label class="l">Hora de salida</label><input class="i" id="ac3Fin" type="time" value="' + esc(fin0) + '"></div></div>' +
        '<div class="prev" id="ac3Prev"></div></div>' +
      '<div class="hcard"><div class="t">📅 Días en que puede entrar</div><div class="dias" id="ac3Dias">' + DIAS.map(function (d) { return '<span class="dia' + (dias0.indexOf(+d[0]) >= 0 ? ' on' : '') + '" data-d="' + d[0] + '">' + d[1] + '</span>'; }).join('') + '</div>' +
        '<div style="display:flex;gap:6px;margin-top:8px"><button class="mini" data-set="1,2,3,4,5">Lun–Vie</button><button class="mini" data-set="1,2,3,4,5,6">Lun–Sáb</button><button class="mini" data-set="1,2,3,4,5,6,7">Todos</button></div></div>' +
      '<div class="hcard"><div class="t">📆 Vigencia y nota (opcional)</div><div class="f2">' +
        '<div><label class="l">Desde</label><input class="i" id="ac3Desde" type="date" value="' + esc(h && h.desde || '') + '"></div>' +
        '<div><label class="l">Hasta</label><input class="i" id="ac3Hasta" type="date" value="' + esc(h && h.hasta || '') + '"></div></div>' +
        '<div style="margin-top:10px"><label class="l">Nota</label><input class="i" id="ac3Nota" type="text" placeholder="Ej.: turno noche campaña" value="' + esc(h && h.nota || '') + '"></div></div>';
    function prev() {
      var i = $('ac3Ini').value, f = $('ac3Fin').value, av = $('ac3Prev');
      if (!i || !f) { av.textContent = 'Indica hora de entrada y de salida.'; return; }
      var mi = hMin(i), mf = hMin(f), cruza = f <= i, dur = cruza ? (1440 - mi + mf) : (mf - mi), dh = Math.floor(dur / 60), dm = dur % 60;
      var raro = !cruza && mf < 12 * 60 && dur < 6 * 60;
      var txt = '🕒 <b>Entra ' + hTxt(i) + '</b> y <b>sale ' + hTxt(f) + (cruza ? ' del día siguiente' : '') + '</b> · ' + dh + ' h' + (dm ? ' ' + dm + ' min' : '') + ' de acceso.';
      if (raro) txt += '<br><b>⚠️ ¿La salida es en la NOCHE?</b> Está como ' + hTxt(f) + ' — si querías ' + ((+f.slice(0, 2)) % 12 || 12) + ':' + f.slice(3, 5) + ' p. m., cambia la salida a <b>p. m.</b>';
      if (cruza) txt += '<br>Este horario <b>cruza la medianoche</b>: los días marcados son los de <b>entrada</b>.';
      av.innerHTML = txt; av.classList.toggle('raro', raro);
    }
    ['ac3Ini', 'ac3Fin'].forEach(function (id) { $(id).onchange = function () { prev(); setDirty(true); }; $(id).oninput = prev; });
    ['ac3Desde', 'ac3Hasta', 'ac3Nota'].forEach(function (id) { $(id).oninput = function () { setDirty(true); }; });
    P.querySelectorAll('.dia').forEach(function (el) { el.onclick = function () { el.classList.toggle('on'); setDirty(true); }; });
    P.querySelectorAll('[data-set]').forEach(function (b) { b.onclick = function () { var s = b.getAttribute('data-set').split(','); P.querySelectorAll('.dia').forEach(function (el) { el.classList.toggle('on', s.indexOf(el.getAttribute('data-d')) >= 0); }); setDirty(true); }; });
    prev();
    $('ac3Est').innerHTML = h ? '<span style="color:#15803d">✔ Horario propio vigente.</span>' : '<span style="color:#64748b">Sin horario propio: entra con el general.</span>';
    $('ac3Btns').innerHTML = (h ? '<button class="btn danger" id="ac3Quitar" style="margin-right:8px">🗑 Quitar horario propio</button>' : '') + '<button class="btn pri" id="ac3GuardarH">💾 Guardar horario</button>';
    $('ac3GuardarH').onclick = guardarHorario;
    if ($('ac3Quitar')) $('ac3Quitar').onclick = quitarHorario;
  }
  async function guardarHorario() {
    var u = usuarioSel(), yo = usr(), btn = $('ac3GuardarH'), est = $('ac3Est'); if (!u) return;
    var dias = []; document.querySelectorAll('#ac3Dias .dia.on').forEach(function (el) { dias.push(el.getAttribute('data-d')); });
    if (!dias.length) { est.innerHTML = '<span style="color:#b45309">Marca al menos un día.</span>'; return; }
    var hi = $('ac3Ini').value, hf = $('ac3Fin').value;
    if (!hi || !hf) { est.innerHTML = '<span style="color:#b45309">Indica hora de entrada y de salida.</span>'; return; }
    if (hf > hi && hMin(hf) < 12 * 60 && (hMin(hf) - hMin(hi)) < 6 * 60 &&
        !await rlConfirmar('La hora de SALIDA está en la MAÑANA: ' + hTxt(hf) + '.\n\nEl usuario solo podrá entrar de ' + hTxt(hi) + ' a ' + hTxt(hf) + '.\n\n¿Es correcto?\n(Si querías de noche, pulsa Cancelar y cambia la salida a p. m.)')) return;
    btn.disabled = true; btn.textContent = 'Guardando…';
    try {
      var d = await apiPost({ action: 'accesoHorarioGuardar', usuario: yo.usuario, rol: yo.rol,
        horario: { usuario: u.usuario, horaInicio: hi, horaFin: hf, dias: dias.join(','), desde: $('ac3Desde').value, hasta: $('ac3Hasta').value, nota: $('ac3Nota').value, activo: true } });
      if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo guardar');
      S.horarios[u.usuario] = { usuario: u.usuario, horaInicio: hi, horaFin: hf, dias: dias.map(Number), desde: $('ac3Desde').value, hasta: $('ac3Hasta').value, nota: $('ac3Nota').value, activo: true };
      S.dirty = false;
      toast('✔ Horario guardado para ' + (u.nombre || u.usuario));
      pintarLista(); pintarKpis(); pintarFicha();
      $('ac3Est').innerHTML = '<span style="color:#15803d">✔ Guardado: <b>' + esc(d.horario || (hTxt(hi) + ' a ' + hTxt(hf))) + '</b>' + (d.cruzaMedianoche ? ' (cruza la medianoche)' : '') + (d.desde ? ' · desde ' + esc(d.desde) : '') + '. ' + esc(d.aviso || '') + '</span>';
    } catch (e) { est.innerHTML = '<span style="color:#dc2626">Error: ' + esc(e.message) + '</span>'; btn.disabled = false; btn.textContent = '💾 Guardar horario'; }
  }
  async function quitarHorario() {
    var u = usuarioSel(), yo = usr(), est = $('ac3Est'); if (!u) return;
    if (!await rlConfirmar('¿Quitar el horario propio de ' + u.usuario + '?\n\nVolverá al horario general ' + hTxt(GEN_INI) + ' a ' + hTxt(GEN_FIN) + '.')) return;
    try {
      var d = await apiPost({ action: 'accesoHorarioEliminar', usuario: yo.usuario, rol: yo.rol, destino: u.usuario });
      if (!d || !d.success) throw new Error((d && d.error) || 'No se pudo quitar');
      delete S.horarios[u.usuario]; S.dirty = false;
      toast('Horario propio quitado: vuelve al general');
      pintarLista(); pintarKpis(); pintarFicha();
      $('ac3Est').innerHTML = '<span style="color:#15803d">' + esc(d.aviso || 'Listo.') + '</span>';
    } catch (e) { est.innerHTML = '<span style="color:#dc2626">Error: ' + esc(e.message) + '</span>'; }
  }

  /* ── abrir ── */
  async function abrir() {
    if (!esAdmin()) { rlAvisar('Solo un administrador puede cambiar permisos.'); return; }
    construir();
    var ov = $('ac3Ov'); ov.classList.add('on');
    S.cat = catalogo();
    if (!S.cargado) {
      $('ac3Lista').innerHTML = '<div class="cargando"><span class="spin"></span>Cargando usuarios, permisos y horarios…</div>';
      try { await cargarTodo(false); }
      catch (e) { $('ac3Lista').innerHTML = '<div class="vacio" style="padding:30px 10px"><div class="big">⚠️</div><div><b>No se pudo cargar.</b><br>' + esc(e.message) + '</div><button class="mini" id="ac3Re">Reintentar</button></div>'; $('ac3Re').onclick = function () { S.cargado = false; abrir(); }; return; }
      if (S.errP) toast('⚠️ No se pudieron leer los permisos guardados (la lista puede mostrar "sin permisos")', 5000);
    } else {
      /* refresco silencioso en segundo plano para no esperar */
      cargarTodo(true).then(function () { pintarLista(); pintarKpis(); if (S.sel && !S.dirty) pintarFicha(); }).catch(function () {});
    }
    pintarKpis(); pintarLista();
    if (S.sel) pintarFicha();
    setTimeout(function () { try { $('ac3Buscar').focus(); } catch (e) {} }, 80);
  }
  window.accesoAbrir = abrir;

  /* el boton del menu (🔐 Acceso a Modulos) abre esta pantalla; si algo fallara, abre la de siempre */
  document.addEventListener('click', function (ev) {
    try {
      var t = ev.target, b = t && t.closest ? t.closest('#navPermisos') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      var respaldo = function (e) { console.warn('[_ACCESO_UI_V3] fallo, se abre la pantalla anterior:', e); try { var o = document.getElementById('ac3Ov'); if (o) o.classList.remove('on'); } catch (x) {} if (typeof window.permAbrir === 'function') window.permAbrir(); };
      try { Promise.resolve(abrir()).catch(respaldo); } catch (e) { respaldo(e); }   /* v8 (17-nov): abrir() es async; antes un error dentro no llegaba al respaldo y el panel quedaba en blanco */
    } catch (e) {}
  }, true);
  console.log('[_ACCESO_UI_V3] listo');
})();
