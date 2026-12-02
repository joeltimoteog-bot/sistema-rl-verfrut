/* ═══════════════════════════════════════════════════════════════════════════════════════════════
   ces-programar.js — _CESES_PROGRAMAR_V1 (30-nov-2026, pedido de Joel)
   Pestañas del modulo Finiquitos y suspensiones (frontend/pages/finiquitos.html):
     · Programar   : lote de suspension / finiquito / sin efecto con los trabajadores del padron de Supabase.
     · Programado  : resumen por fecha o rango de fechas, texto del correo y Excel con el formato de siempre.
     · Retornos    : rutas por retornar (fin de suspension).
     · Modificar   : desde el historial de un trabajador (dejar sin efecto, cambiar medida, retorno anticipado,
                     ajustar fechas, editar datos).
   Las reglas (indeterminado, tope de 30 dias, codigos SPP / RV / NO PROCEDE, solo obreros) las aplica el SERVIDOR;
   esta pantalla solo muestra lo que el servidor calcula. Nada se graba sin pasar por "Validar" y confirmar.
   Programar y modificar solo aparecen a quien tiene la casilla "Finiquitos y suspensiones: programar y modificar".
   ═══════════════════════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._cesProgramar) return;
  var A = null, CAT = null, SEDE = '';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return A.esc(s); }
  function fecha(s) { return A.fecha(s); }
  function miles(n) { return A.miles(n); }
  function hoy() { return (CAT && CAT.hoy) || new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10); }
  function masDias(iso, n) { return new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
  function plural(n, uno, varios) { return miles(n) + ' ' + (Number(n) === 1 ? uno : varios); }
  function aviso(id, texto, tipo) { var m = $(id); if (!m) return; m.textContent = texto || ''; m.className = 'msg' + (tipo === 'err' ? ' err' : tipo === 'ok' ? ' okm' : ''); }

  var CSS = '\
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px}\
.tabs button{border:1px solid #cbd5e1;background:#fff;color:#0a2463;font:inherit;font-weight:700;border-radius:999px;padding:9px 16px;min-height:44px;cursor:pointer}\
.tabs button[aria-selected="true"]{background:#0a2463;color:#fff;border-color:#0a2463}\
.msg.okm{color:#15803d;font-weight:700}\
textarea{font-family:inherit;font-size:16px;border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;width:100%;min-height:110px;color:#0f172a;resize:vertical}\
textarea:focus{outline:3px solid #60a5fa;outline-offset:1px}\
.sub{font-family:"Barlow Condensed",Barlow,sans-serif;font-size:17px;color:#0a2463;margin:16px 0 8px}\
.tablaw{overflow-x:auto;margin-top:10px;border:1px solid #e2e8f0;border-radius:10px}\
table.tb{border-collapse:collapse;width:100%;font-size:14px;min-width:640px}\
table.tb th{background:#f1f5f9;text-align:left;padding:8px 10px;font-size:12px;color:#334155;white-space:nowrap}\
table.tb td{padding:8px 10px;border-top:1px solid #e2e8f0;vertical-align:top}\
table.tb td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}\
table.tb tr.tot td{background:#fff8e1;font-weight:700}\
.al{display:inline-block;font-size:12px;font-weight:700;border-radius:6px;padding:2px 7px;margin:1px 3px 1px 0}\
.al.r{background:#fee2e2;color:#991b1b}.al.a{background:#fef3c7;color:#92400e}.al.g{background:#e2e8f0;color:#334155}\
.caja{border-radius:10px;padding:10px 12px;margin-top:10px;font-size:14px}\
.caja.r{background:#fef2f2;border:1px solid #fecaca;color:#7f1d1d}.caja.a{background:#fffbeb;border:1px solid #fde68a;color:#78350f}.caja.v{background:#f0fdf4;border:1px solid #bbf7d0;color:#14532d}\
.acc{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}\
.btn.rojo{background:#b91c1c}\
iframe.correo{width:100%;height:420px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;margin-top:10px}\
.modp{border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:12px;margin-top:10px}\
.reg .acc{margin-top:6px}\
.linkb{background:none;border:0;color:#0a2463;font:inherit;font-weight:700;font-size:14px;cursor:pointer;padding:8px 0;min-height:44px;text-decoration:underline}\
@media (max-width:768px){.tabs button{flex:1 1 auto}iframe.correo{height:340px}}';

  var TABS = [['Consultar', 'tabConsultar'], ['Programar', 'tabProgramar'], ['Programado y correo', 'tabProgramado'], ['Rutas por retornar', 'tabRetornos'], ['Modificar por ruta', 'tabRuta']];
  function mostrar(id) {
    TABS.forEach(function (t) { var p = $(t[1]); if (p) p.classList.toggle('oculto', t[1] !== id); });
    var bs = $('tabs').querySelectorAll('button'); for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-selected', bs[i].getAttribute('data-tab') === id ? 'true' : 'false');
  }

  /* ───────────────────────── PROGRAMAR ───────────────────────── */
  var VAL = null, grabando = false;
  function pintarProgramar() {
    var P = $('tabProgramar');
    if (!CAT.puedeProgramar) {
      P.innerHTML = '<section class="card"><h2>Programar</h2><div class="caja a">Tu acceso a este módulo es solo de consulta. Para programar o modificar, solicítalo al Coordinador de Relaciones Laborales.</div></section>';
      return;
    }
    /* _CESES_SEDE_LOTE_V1: sede del lote y fundo de la lista de esa sede */
    var FS = CAT.fundosSede || {}, sedesP = ['PIURA', 'OLMOS'].filter(function (x) { return FS[x] && FS[x].length; }), oficiales = [];
    sedesP.forEach(function (x) { FS[x].forEach(function (f) { if (oficiales.indexOf(f) < 0) oficiales.push(f); }); });
    var todosF = oficiales.slice(); (CAT.fundos || []).forEach(function (f) { if (todosF.indexOf(f) < 0) todosF.push(f); });
    var fundos = todosF.sort().map(function (f) { return '<option value="' + esc(f) + '">'; }).join('');
    var fundosLista = oficiales.sort().map(function (f) { return '<option value="' + esc(f) + '">'; }).join('');
    var optSede = (sedesP.length === 1 ? '' : '<option value="">Elige la sede</option>') + sedesP.map(function (x) { return '<option value="' + x + '">' + NOM_SEDE[x] + '</option>'; }).join('');
    P.innerHTML =
      '<section class="card"><h2>Programar suspensiones, finiquitos o sin efecto</h2>' +
        '<form id="fProg" autocomplete="off">' +
        '<div class="fila">' +
          '<div class="campo"><label for="pMedida">Medida</label><select id="pMedida"><option value="SUSPENSION">Suspensión</option><option value="FINIQUITO">Finiquito</option><option value="SIN EFECTO">Sin efecto</option></select></div>' +
          '<div class="campo"><label for="pDoc">Fecha Doc.</label><input id="pDoc" type="date" required></div>' +
          '<div class="campo"><label for="pFirma">Fecha de firma (si es otra)</label><input id="pFirma" type="date"></div>' +
        '</div>' +
        '<div class="fila" id="pSusp" style="margin-top:10px">' +
          '<div class="campo"><label for="pIni">Inicio de la suspensión</label><input id="pIni" type="date"></div>' +
          '<div class="campo"><label for="pFin">Fin de la suspensión</label><input id="pFin" type="date"></div>' +
          '<div class="campo"><label for="pRet">Estado de retorno</label><input id="pRet" type="text" maxlength="120" list="dlRet" value="MISMO SECTOR"><datalist id="dlRet"><option value="MISMO SECTOR"><option value="COMPROMISO ARANDANOS"></datalist></div>' +
        '</div><div class="nota" id="pDias" style="margin:6px 0 0"></div>' +
        '<div class="fila" style="margin-top:10px">' +
          '<div class="campo"><label for="pSede">Sede</label><select id="pSede" required' + (sedesP.length === 1 ? ' disabled' : '') + '>' + optSede + '</select></div>' +
          '<div class="campo"><label for="pFundo">Fundo / Zona</label><select id="pFundo" required></select><datalist id="dlFundo">' + fundos + '</datalist><datalist id="dlFundoLista">' + fundosLista + '</datalist></div>' +
          '<div class="campo"><label for="pRuta">Ruta</label><input id="pRuta" type="text" maxlength="120"></div>' +
          '<div class="campo"><label for="pCod">Código</label><input id="pCod" type="text" maxlength="40"></div>' +
        '</div>' +
        '<div class="campo" style="margin-top:10px"><label for="pObs">Observación (opcional)</label><input id="pObs" type="text" maxlength="500"></div>' +
        '<div class="campo" style="margin-top:10px"><label for="pDnis">DNI de los trabajadores (uno por línea, o pegados desde Excel)</label><textarea id="pDnis" inputmode="numeric" placeholder="01234567&#10;76543210"></textarea></div>' +
        '<p class="nota">Se buscan en el padrón de trabajadores de ' + esc(SEDE === 'OLMOS' ? 'la sede Olmos' : SEDE === 'PIURA' ? 'la sede Piura (Rapel y Verfrut)' : 'Piura y Olmos') + '. Máximo ' + miles(CAT.topes.max_lote) + ' por lote. Primero se valida; nada se graba hasta que confirmes.</p>' +
        '<div class="acc"><button class="btn" type="submit" id="bValidar">Validar</button><button class="btn sec" type="button" id="bLimpiar">Limpiar</button></div>' +
        '</form><div class="msg" id="mProg"></div><div id="pVista"></div>' +
      '</section>';
    $('pDoc').value = hoy();
    llenarFundos();
    $('pSede').addEventListener('change', function () { llenarFundos(); invalidar(); });
    $('fProg').addEventListener('submit', function (e) { e.preventDefault(); validar(); });
    $('bLimpiar').addEventListener('click', function () { $('pDnis').value = ''; $('pRuta').value = ''; $('pCod').value = ''; $('pObs').value = ''; invalidar(); aviso('mProg', ''); });
    $('pMedida').addEventListener('change', verSusp);
    ['pMedida', 'pDoc', 'pFirma', 'pIni', 'pFin', 'pRet', 'pFundo', 'pRuta', 'pCod', 'pObs', 'pDnis'].forEach(function (id) { $(id).addEventListener('input', function () { invalidar(); if (id === 'pIni' || id === 'pFin') verDias(); }); });
    $('pVista').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-acc]') : null; if (!b) return;
      var a = b.getAttribute('data-acc');
      if (a === 'pedir') { $('pConf').classList.remove('oculto'); b.disabled = true; try { $('bGrabarSi').focus(); } catch (x) {} }
      else if (a === 'no') { $('pConf').classList.add('oculto'); var g = $('bGrabar'); if (g) g.disabled = false; }
      else if (a === 'si') grabar();
    });
    verSusp();
  }
  function verSusp() { var s = $('pMedida').value === 'SUSPENSION'; $('pSusp').classList.toggle('oculto', !s); $('pIni').required = s; $('pFin').required = s; verDias(); }
  function verDias() {
    var el = $('pDias'); if (!el) return; var i = $('pIni').value, f = $('pFin').value;
    if ($('pMedida').value !== 'SUSPENSION' || !i || !f) { el.textContent = ''; return; }
    if (f < i) { el.textContent = 'El fin es anterior al inicio.'; return; }
    var n = Math.round((Date.parse(f) - Date.parse(i)) / 86400000) + 1;
    el.textContent = plural(n, 'día calendario', 'días calendario') + (n > CAT.topes.dias_suspension ? ' — supera el tope de ' + CAT.topes.dias_suspension + ' días.' : '.');
  }
  var NOM_SEDE = { PIURA: 'Piura', OLMOS: 'Olmos' };
  function llenarFundos() {
    var s = $('pSede'), f = $('pFundo'); if (!s || !f) return;
    var l = ((CAT && CAT.fundosSede) || {})[s.value] || [];
    f.innerHTML = l.length ? '<option value="">Elige el fundo o zona</option>' + l.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + '</option>'; }).join('') : '<option value="">Primero elige la sede</option>';
    f.disabled = !l.length;
  }
  function invalidar() { if (VAL) { VAL = null; var v = $('pVista'); if (v) v.innerHTML = ''; } }
  function lote() {
    return { medida: $('pMedida').value, fecha_doc: $('pDoc').value, fecha_firma: $('pFirma').value, fecha_inicio_sl: $('pIni').value, fecha_fin_sl: $('pFin').value, estado_retorno: $('pRet').value,
      sede_lote: $('pSede').value, fundo_zona: $('pFundo').value, ruta: $('pRuta').value, codigo: $('pCod').value, observacion: $('pObs').value, dnis: $('pDnis').value };
  }
  var ALERTA = { INDETERMINADO: 'r', SIN_EFECTO: 'r', SUSP_30: 'r', SUSP_ACUM: 'a', PROXIMO: 'a', EMPLEADO: 'a', EMPLEADO_EXCLUIDO: 'g', REGIMEN_POR_DEFINIR: 'a' };
  var nVal = 0;
  async function validar() {
    var L = lote(), yo = ++nVal;
    if (!L.sede_lote) { aviso('mProg', 'Elige la sede del lote: Piura u Olmos.', 'err'); return; }
    if (!L.fundo_zona) { aviso('mProg', 'Elige el Fundo / Zona.', 'err'); return; }
    if (!L.dnis.trim()) { aviso('mProg', 'Pega o escribe al menos un DNI.', 'err'); return; }
    $('bValidar').disabled = true; aviso('mProg', 'Validando…'); $('pVista').innerHTML = ''; VAL = null;
    var d = await A.pedir('cesValidar', L);
    if (yo !== nVal) return;
    $('bValidar').disabled = false;
    if (!d.success) { aviso('mProg', d.error || 'No se pudo validar.', 'err'); return; }
    aviso('mProg', '');
    VAL = { lote: L, r: d };
    var R = d.resumen, h = '';
    h += '<h3 class="sub">Resultado de la validación</h3><div class="kpis">' +
      '<div class="kpi"><b>' + miles(R.a_grabar) + '</b><span>Se grabarán</span></div><div class="kpi"><b>' + miles(R.ya_registrados) + '</b><span>Ya registrados</span></div>' +
      '<div class="kpi"><b>' + miles(R.excluidos) + '</b><span>Excluidos</span></div><div class="kpi"><b>' + miles((d.noEncontrados || []).length) + '</b><span>No encontrados</span></div>' +
      '<div class="kpi"><b>' + miles(R.indeterminados) + '</b><span>Indeterminados</span></div></div>';
    if (R.sin_efecto) h += '<div class="caja r"><b>Personal con contrato indeterminado (más de 4 años y 6 meses):</b> ' + plural(R.sin_efecto, 'finiquito no procede y se grabará', 'finiquitos no proceden y se grabarán') + ' como SIN EFECTO. Coordinar con Legal.</div>';
    else if (R.indeterminados) h += '<div class="caja r"><b>Hay ' + plural(R.indeterminados, 'trabajador', 'trabajadores') + ' con contrato indeterminado</b> (más de 4 años y 6 meses) en este lote.</div>';
    if (R.proximos) h += '<div class="caja a"><b>' + plural(R.proximos, 'trabajador próximo', 'trabajadores próximos') + ' a indeterminado</b> (entre 4 años y 4 años 5 meses). Validar con Legal antes del finiquito.</div>';
    if ((d.noEncontrados || []).length) h += '<div class="caja a"><b>No están en el padrón' + (d.padron && d.padron.olmos === 'pendiente' ? ' (el padrón de la sede Olmos todavía no está cargado)' : '') + ':</b> ' + esc(d.noEncontrados.join(', ')) + '</div>';
    if ((d.otraSede || []).length) h += '<div class="caja a"><b>No corresponden a la sede ' + esc(NOM_SEDE[d.lote.sede] || '') + ' y no se programan en este lote:</b> ' + esc(d.otraSede.join(', ')) + '</div>';
    if ((d.malos || []).length) h += '<div class="caja a"><b>No son DNI y se ignoran:</b> ' + esc(d.malos.join(', ')) + '</div>';
    if (d.padron && (d.padron.piura === 'error' || d.padron.olmos === 'error')) h += '<div class="caja r">No se pudo leer el padrón en este momento. Intenta de nuevo antes de grabar.</div>';
    if (d.filas.length) {
      h += '<div class="tablaw"><table class="tb"><thead><tr><th>DNI</th><th>Trabajador</th><th>Empresa</th><th>Contrato</th><th>Antigüedad</th><th>Se grabará</th><th>Cód.</th>' + (d.lote.medida === 'SUSPENSIÓN' ? '<th>Días</th><th>Retorno</th>' : '') + '<th>Avisos</th></tr></thead><tbody>';
      d.filas.forEach(function (f) {
        var al = (f.alertas || []).map(function (a) { return '<span class="al ' + (ALERTA[a.tipo] || 'g') + '">' + esc(a.msg) + '</span>'; }).join('');
        if (f.ya_registrado) al += '<span class="al g">Ya registrado con esta fecha y medida: no se duplica</span>';
        var que = f.excluido ? '<span class="tag t-x">No se graba</span>' : f.ya_registrado ? '<span class="tag t-x">Ya existe</span>' : '<span class="tag ' + (f.estatus === 'FINIQUITO' ? 't-f' : f.estatus === 'SIN EFECTO' ? 't-x' : 't-s') + '">' + esc(f.estatus) + '</span>';
        h += '<tr><td>' + esc(f.dni) + '</td><td>' + esc(f.nombres) + '<br><span class="d" style="font-size:12px;color:#475569">' + esc(f.cargo || '') + '</span></td><td>' + esc(f.empresa) + '</td><td>' + esc(f.estado || '—') + '</td>' +
          '<td style="white-space:nowrap">' + (f.anios == null ? '—' : esc(f.anios + 'a ' + f.meses + 'm ' + f.dias + 'd')) + '</td><td>' + que + '</td><td>' + esc(f.status02 || '—') + '</td>' +
          (d.lote.medida === 'SUSPENSIÓN' ? '<td class="n">' + esc(f.cant_dias == null ? '—' : f.cant_dias) + '</td><td style="white-space:nowrap">' + esc(fecha(f.fecha_retorno) || '—') + '</td>' : '') + '<td>' + (al || '—') + '</td></tr>';
      });
      h += '</tbody></table></div>';
    }
    if (R.a_grabar > 0) {
      h += '<div class="acc"><button class="btn ok" type="button" id="bGrabar" data-acc="pedir">Grabar ' + plural(R.a_grabar, 'registro', 'registros') + '</button></div>' +
        '<div class="caja a oculto" id="pConf">Se van a grabar <b>' + plural(R.a_grabar, 'registro', 'registros') + '</b> con Fecha Doc. <b>' + esc(fecha(d.lote.fecha_doc)) + '</b> en <b>' + esc(d.lote.fundo_zona || '(sin fundo)') + '</b>' + (NOM_SEDE[d.lote.sede] ? ' (sede ' + NOM_SEDE[d.lote.sede] + ')' : '') + (d.lote.ruta ? ', ruta <b>' + esc(d.lote.ruta) + '</b>' : '') + '. ¿Confirmas?' +
        '<div class="acc"><button class="btn ok" type="button" id="bGrabarSi" data-acc="si">Sí, grabar</button><button class="btn sec" type="button" data-acc="no">No</button></div></div>';
    } else h += '<div class="caja a">No hay nada nuevo que grabar en este lote.</div>';
    h += '<div class="msg" id="mGrab"></div>';
    $('pVista').innerHTML = h;
    try { $('pVista').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) {}
  }
  async function grabar() {
    if (grabando || !VAL) return;
    grabando = true; var si = $('bGrabarSi'); if (si) si.disabled = true; aviso('mGrab', 'Grabando…');
    try {
      var d = await A.pedir('cesGrabar', VAL.lote);
      if (!d.success) { aviso('mGrab', d.error || 'No se pudo grabar. Vuelve a validar: lo ya grabado no se duplica.', 'err'); if (si) si.disabled = false; return; }
      var t = 'Grabados: ' + plural(d.grabados, 'registro', 'registros') + (d.duplicados ? ' · ya existían: ' + miles(d.duplicados) : '') + (d.excluidos ? ' · excluidos: ' + miles(d.excluidos) : '') + ((d.noEncontrados || []).length ? ' · no encontrados: ' + miles(d.noEncontrados.length) : '') + ((d.otraSede || []).length ? ' · de la otra sede: ' + miles(d.otraSede.length) : '') + '.';
      $('pVista').innerHTML = '<div class="caja v"><b>' + esc(t) + '</b>' + (d.ids ? '<br>Registros N.° ' + esc(d.ids.desde) + ' al ' + esc(d.ids.hasta) + '. Puedes verlos en "Programado y correo".' : '') + '</div>';
      VAL = null; $('pDnis').value = '';
    } finally { grabando = false; }
  }

  /* ───────────────────────── PROGRAMADO Y CORREO ───────────────────────── */
  var PROG = null;
  function pintarProgramado() {
    $('tabProgramado').innerHTML =
      '<section class="card"><h2>Programado por fecha de documento</h2>' +
        '<form id="fPg" class="fila"><div class="campo"><label for="gDesde">Desde</label><input id="gDesde" type="date" required></div><div class="campo"><label for="gHasta">Hasta</label><input id="gHasta" type="date" required></div>' +
        '<button class="btn" type="submit" id="bPg">Ver resumen</button></form>' +
        '<div class="msg" id="mPg"></div><div id="gVista"></div></section>';
    $('gDesde').value = hoy(); $('gHasta').value = hoy();
    $('fPg').addEventListener('submit', function (e) { e.preventDefault(); programado(); });
    $('gVista').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-acc]') : null; if (!b || !PROG) return; var a = b.getAttribute('data-acc');
      if (a === 'copiar') copiarCorreo(PROG.html, 'mPg2');
      else if (a === 'excel') excelProgramado();
      else if (a === 'correo') abrirCorreo(PROG.asunto);
      else if (a === 'enviar') pedirEnvio('g', { tipo: 'programado', desde: PROG.desde, hasta: PROG.hasta }, 'el resumen de lo programado del ' + fecha(PROG.desde) + (PROG.hasta !== PROG.desde ? ' al ' + fecha(PROG.hasta) : ''));
      else if (a === 'enviarNo') $('gConf').classList.add('oculto');
      else if (a === 'enviarSi') enviarCorreo('g');
    });
  }
  async function programado() {
    var de = $('gDesde').value, ha = $('gHasta').value;
    if (!de || !ha) { aviso('mPg', 'Indica las dos fechas.', 'err'); return; }
    $('bPg').disabled = true; aviso('mPg', 'Calculando…'); $('gVista').innerHTML = ''; PROG = null;
    var d = await A.pedir('cesProgramado', { desde: de, hasta: ha });
    $('bPg').disabled = false;
    if (!d.success) { aviso('mPg', d.error || 'No se pudo calcular.', 'err'); return; }
    var R = d.resumen, t = R.totales;
    if (!t.registros) { aviso('mPg', 'No hay nada programado con esas fechas de documento.'); return; }
    aviso('mPg', ''); PROG = { desde: d.desde, hasta: d.hasta, html: d.html, asunto: d.asunto };
    var h = '<div class="kpis" style="margin-top:12px"><div class="kpi"><b>' + miles(t.registros) + '</b><span>Registros</span></div><div class="kpi"><b>' + miles(t.suspensiones) + '</b><span>Suspensiones</span></div>' +
      '<div class="kpi"><b>' + miles(t.finiquitos) + '</b><span>Finiquitos</span></div><div class="kpi"><b>' + miles(t.sin_efecto) + '</b><span>Sin efecto</span></div><div class="kpi"><b>' + miles(t.indeterminados) + '</b><span>Finiquitos a indeterminados</span></div></div>';
    h += '<h3 class="sub">Por fecha y sector</h3><div class="tablaw"><table class="tb"><thead><tr><th>Fecha Doc.</th><th>Fundo / Sector</th><th>Rutas</th><th>Suspensiones</th><th>Finiquitos</th><th>Sin efecto</th><th>Total</th></tr></thead><tbody>' +
      R.sectores.map(function (s) { return '<tr><td style="white-space:nowrap">' + esc(fecha(s.fecha_doc)) + '</td><td>' + esc(s.sector) + '</td><td>' + esc((s.rutas || []).join(', ') || '—') + '</td><td class="n">' + miles(s.suspensiones) + '</td><td class="n">' + miles(s.finiquitos) + '</td><td class="n">' + miles(s.sin_efecto) + '</td><td class="n"><b>' + miles(s.total) + '</b></td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<h3 class="sub">Correo del resumen</h3><div class="campo"><label for="gAsunto">Asunto</label><input id="gAsunto" type="text" readonly value="' + esc(d.asunto) + '"></div>' +
      '<iframe class="correo" id="gMarco" title="Vista del correo" sandbox=""></iframe>' +
      '<div class="acc"><button class="btn" type="button" data-acc="copiar">Copiar el correo</button><button class="btn ok" type="button" data-acc="excel">Descargar Excel (detalle)</button><button class="btn sec" type="button" data-acc="correo">Abrir correo nuevo</button></div>' +
      '<div class="msg" id="mPg2"></div>' + cajaEnvio('g');
    $('gVista').innerHTML = h;
    $('gMarco').srcdoc = '<!DOCTYPE html><html><body style="margin:12px">' + d.html + '</body></html>';
  }
  /* ── _CESES_CORREO_V1: envio automatico. La pantalla solo manda el pedido (tipo y fechas) y los destinatarios;
     el contenido lo arma el servidor y lo envia el Apps Script del RR.LL. (accion cesCorreoEnviar) ── */
  function cajaEnvio(pre) {
    if (!CAT.puedeProgramar) return '';
    var g = function (k) { try { return localStorage.getItem('rl_ces_' + k) || ''; } catch (e) { return ''; } };
    return '<h3 class="sub">Enviar por correo</h3><div class="fila"><div class="campo" style="flex:2 1 260px"><label for="' + pre + 'Para">Para (correos @unifrutti.com, separados por coma)</label><input id="' + pre + 'Para" type="text" maxlength="600" autocomplete="off" value="' + esc(g('para')) + '"></div>' +
      '<div class="campo" style="flex:2 1 260px"><label for="' + pre + 'Cc">Con copia (opcional)</label><input id="' + pre + 'Cc" type="text" maxlength="600" autocomplete="off" value="' + esc(g('cc')) + '"></div>' +
      '<button class="btn" type="button" data-acc="enviar">Enviar por correo</button></div>' +
      '<div class="caja a oculto" id="' + pre + 'Conf"></div><div class="msg" id="' + pre + 'Env"></div>';
  }
  var enviando = false;
  function pedirEnvio(pre, pedido, texto) {
    var para = $(pre + 'Para').value.trim(), cc = $(pre + 'Cc').value.trim();
    if (!para) { aviso(pre + 'Env', 'Escribe al menos un destinatario en "Para".', 'err'); return; }
    aviso(pre + 'Env', '');
    var c = $(pre + 'Conf');
    c.innerHTML = 'Se enviará <b>' + esc(texto) + '</b> a <b>' + esc(para) + '</b>' + (cc ? ' con copia a <b>' + esc(cc) + '</b>' : '') + ', con el Excel adjunto. ¿Confirmas?' +
      '<div class="acc"><button class="btn ok" type="button" data-acc="enviarSi">Sí, enviar</button><button class="btn sec" type="button" data-acc="enviarNo">No</button></div>';
    c.classList.remove('oculto'); c._pedido = Object.assign({ action: 'cesCorreoEnviar', para: para, cc: cc }, pedido);
  }
  async function enviarCorreo(pre) {
    var c = $(pre + 'Conf'); if (enviando || !c || !c._pedido) return;
    var api = ''; try { api = sessionStorage.getItem('api') || ''; } catch (e) {}
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(api)) { aviso(pre + 'Env', 'No se encontró la dirección de envío. Vuelve a ingresar al sistema e intenta de nuevo.', 'err'); return; }
    enviando = true; var b = c.querySelector('button[data-acc="enviarSi"]'); if (b) b.disabled = true; aviso(pre + 'Env', 'Enviando el correo…');
    try {
      var d = null;
      try { var r = await fetch(api, { method: 'POST', body: JSON.stringify(c._pedido) }); d = await r.json(); } catch (e) { d = null; }
      if (!d) { aviso(pre + 'Env', 'No se pudo confirmar el envío. Antes de reintentar, revisa si el correo llegó.', 'err'); if (b) b.disabled = false; return; }
      if (!d.success) { aviso(pre + 'Env', d.error || 'No se pudo enviar el correo.', 'err'); if (b) b.disabled = false; return; }
      try { localStorage.setItem('rl_ces_para', c._pedido.para); localStorage.setItem('rl_ces_cc', c._pedido.cc); } catch (e) {}
      c.classList.add('oculto'); c._pedido = null;
      aviso(pre + 'Env', 'Correo enviado a ' + (d.para || []).join(', ') + ((d.cc || []).length ? ' (copia: ' + d.cc.join(', ') + ')' : '') + ' con ' + plural(d.registros, 'registro', 'registros') + ' en el adjunto.' + (d.nota ? ' ' + d.nota : ''), 'ok');
    } finally { enviando = false; }
  }
  async function copiarCorreo(html, idMsg) {
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        var plano = document.createElement('div'); plano.innerHTML = html;
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plano.innerText || plano.textContent || ''], { type: 'text/plain' }) })]);
        aviso(idMsg, 'Correo copiado. Pégalo en un correo nuevo.', 'ok'); return;
      }
    } catch (e) {}
    try {
      var c = document.createElement('div'); c.contentEditable = 'true'; c.style.position = 'fixed'; c.style.left = '-9999px'; c.innerHTML = html; document.body.appendChild(c);
      var r = document.createRange(); r.selectNodeContents(c); var s = getSelection(); s.removeAllRanges(); s.addRange(r); var ok = document.execCommand('copy'); s.removeAllRanges(); document.body.removeChild(c);
      aviso(idMsg, ok ? 'Correo copiado. Pégalo en un correo nuevo.' : 'No se pudo copiar: selecciona el texto de la vista y cópialo a mano.', ok ? 'ok' : 'err');
    } catch (e2) { aviso(idMsg, 'No se pudo copiar: selecciona el texto de la vista y cópialo a mano.', 'err'); }
  }
  function abrirCorreo(asunto) { var a = document.createElement('a'); a.href = 'mailto:?subject=' + encodeURIComponent(asunto || ''); a.click(); }
  async function excelProgramado() {
    if (!PROG) return; aviso('mPg2', 'Preparando el Excel…');
    var d = await A.pedir('cesExportar', { desde: PROG.desde, hasta: PROG.hasta });
    if (!d.success) { aviso('mPg2', d.error || 'No se pudo preparar el Excel.', 'err'); return; }
    var ok = await A.excel(d.data || [], 'Programado_' + PROG.desde + (PROG.hasta !== PROG.desde ? '_a_' + PROG.hasta : ''));
    aviso('mPg2', ok ? 'Excel descargado: ' + plural((d.data || []).length, 'registro', 'registros') + '.' : 'No se pudo generar el Excel. Revisa tu conexión.', ok ? 'ok' : 'err');
  }

  /* ───────────────────────── RUTAS POR RETORNAR ───────────────────────── */
  var RET = null;
  function pintarRetornos() {
    $('tabRetornos').innerHTML =
      '<section class="card"><h2>Rutas por retornar (fin de suspensión)</h2>' +
        '<form id="fRt" class="fila"><div class="campo"><label for="rDesde">Desde</label><input id="rDesde" type="date" required></div>' +
        '<div class="campo"><label for="rDias">Días hacia adelante</label><select id="rDias"><option value="3">3 días</option><option value="7">7 días</option><option value="14">14 días</option><option value="30">30 días</option><option value="60">60 días</option></select></div>' +
        '<button class="btn" type="submit" id="bRt">Ver retornos</button></form><div class="msg" id="mRt"></div><div id="rVista"></div></section>';
    $('rDesde').value = hoy();
    $('fRt').addEventListener('submit', function (e) { e.preventDefault(); retornos(); });
    $('rVista').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-acc]') : null; if (!b || !RET) return; var a = b.getAttribute('data-acc');
      if (a === 'ruta') { irARuta({ ruta: b.getAttribute('data-ruta'), codigo: b.getAttribute('data-cod'), fundo: b.getAttribute('data-fundo'), fecha_retorno: b.getAttribute('data-ret') }); return; }
      if (a === 'copiar') copiarCorreo(RET.html, 'mRt2'); else if (a === 'excel') excelRetornos(); else if (a === 'correo') abrirCorreo(RET.asunto);
      else if (a === 'enviar') pedirEnvio('r', { tipo: 'retornos', desde: RET.desde, dias: RET.dias }, 'las rutas por retornar del ' + fecha(RET.desde) + ' al ' + fecha(RET.hasta));
      else if (a === 'enviarNo') $('rConf').classList.add('oculto');
      else if (a === 'enviarSi') enviarCorreo('r');
    });
  }
  async function retornos() {
    $('bRt').disabled = true; aviso('mRt', 'Calculando…'); $('rVista').innerHTML = ''; RET = null;
    var d = await A.pedir('cesRetornos', { desde: $('rDesde').value, dias: Number($('rDias').value) });
    $('bRt').disabled = false;
    if (!d.success) { aviso('mRt', d.error || 'No se pudo calcular.', 'err'); return; }
    if (!d.resumen.personas) { aviso('mRt', 'No hay retornos del ' + fecha(d.desde) + ' al ' + fecha(d.hasta) + '.'); return; }
    aviso('mRt', ''); RET = d;
    var h = '<div class="kpis" style="margin-top:12px"><div class="kpi"><b>' + miles(d.resumen.personas) + '</b><span>Personas</span></div><div class="kpi"><b>' + miles(d.resumen.rutas) + '</b><span>Rutas</span></div>' +
      '<div class="kpi"><b>' + miles(d.resumen.fundos) + '</b><span>Fundos</span></div><div class="kpi"><b>' + miles(d.resumen.fechas) + '</b><span>Fechas</span></div></div>' +
      '<p class="nota">Del ' + esc(fecha(d.desde)) + ' al ' + esc(fecha(d.hasta)) + '.</p>' +
      '<div class="tablaw"><table class="tb"><thead><tr><th>Fecha de retorno</th><th>Fundo / Sector</th><th>Ruta</th><th>Código</th><th>Empresa</th><th>Estado de retorno</th><th>Personas</th>' + (CAT.puedeProgramar ? '<th></th>' : '') + '</tr></thead><tbody>';
    d.fechas.forEach(function (F) {
      F.fundos.forEach(function (S) { S.rutas.forEach(function (x) {
        var org = Object.keys(x.empresas || {}).map(function (e) { return e + (Object.keys(x.empresas).length > 1 ? ' ' + x.empresas[e] : ''); }).join(' / ');
        h += '<tr><td style="white-space:nowrap"><b>' + esc(fecha(F.fecha)) + '</b></td><td>' + esc(S.fundo) + '</td><td>' + esc(x.ruta) + '</td><td>' + esc(x.codigo || '') + '</td><td>' + esc(org) + '</td><td>' + esc(x.estado_retorno || '') + '</td><td class="n"><b>' + miles(x.cant) + '</b></td>' +
          (CAT.puedeProgramar ? '<td><button type="button" class="btn sec" data-acc="ruta" data-ruta="' + esc(x.ruta) + '" data-cod="' + esc(x.codigo || '') + '" data-fundo="' + esc(S.fundo) + '" data-ret="' + esc(F.fecha) + '">Modificar ruta</button></td>' : '') + '</tr>'; }); });
      h += '<tr class="tot"><td colspan="6" style="text-align:right">Total ' + esc(fecha(F.fecha)) + '</td><td class="n">' + miles(F.total) + '</td>' + (CAT.puedeProgramar ? '<td></td>' : '') + '</tr>';
    });
    h += '</tbody></table></div><div class="acc"><button class="btn" type="button" data-acc="copiar">Copiar el correo</button><button class="btn ok" type="button" data-acc="excel">Descargar Excel (nominal)</button><button class="btn sec" type="button" data-acc="correo">Abrir correo nuevo</button></div><div class="msg" id="mRt2"></div>' + cajaEnvio('r');
    $('rVista').innerHTML = h;
  }
  async function excelRetornos() {
    if (!RET) return;
    var cab = ['FECHA RETORNO', 'FUNDO / SECTOR', 'RUTA', 'CODIGO', 'DNI', 'NOMBRES', 'ORGANIZACION', 'INICIO SL', 'FIN SL', 'DIAS', 'ESTADO RETORNO', 'SEDE', 'SEXO'];   /* _CESES_SEDE_COL_V1 · _CESES_SEXO_V1 */
    var filas = (RET.detalle || []).map(function (x) { return [fecha(x.retorno), x.fundo, x.ruta, x.codigo || '', x.dni, x.nombres, x.empresa, fecha(x.inicio_sl), fecha(x.fin_sl), x.dias == null ? '' : x.dias, x.estado_retorno || '', x.sede || '', x.sexo || '']; });
    var ok = await A.excelAoa([cab].concat(filas), 'Retornos', 'Retornos_' + RET.desde + '_' + RET.hasta);
    aviso('mRt2', ok ? 'Excel descargado: ' + plural(filas.length, 'persona', 'personas') + '.' : 'No se pudo generar el Excel. Revisa tu conexión.', ok ? 'ok' : 'err');
  }

  /* ───────────────────────── MODIFICAR POR RUTA (_CESES_RUTA_V1, 01-dic-2026) ─────────────────────────
     Todos los registros de una ruta de una sola vez: retorno anticipado, ajuste de fechas, sin efecto, cambio de medida
     o correccion de Fecha Doc. / fundo / ruta / codigo. Siempre: buscar -> elegir -> ver el cambio -> aplicar. */
  var RUTA = null, rutaOcupado = false;
  function pintarRuta() {
    var P = $('tabRuta'); if (!P) return;
    if (!CAT.puedeProgramar) { P.innerHTML = '<section class="card"><h2>Modificar por ruta</h2><div class="caja a">Tu acceso a este módulo es solo de consulta.</div></section>'; return; }
    P.innerHTML = '<section class="card"><h2>Modificar una ruta completa</h2>' +
      '<form id="fRu" class="fila" autocomplete="off"><div class="campo"><label for="uRuta">Ruta o código</label><input id="uRuta" type="text" maxlength="120" required></div>' +
      '<div class="campo"><label for="uFundo">Fundo / Zona (opcional)</label><input id="uFundo" type="text" maxlength="120" list="dlFundo"></div>' +
      '<div class="campo"><label for="uDoc">Fecha Doc. (opcional)</label><input id="uDoc" type="date"></div>' +
      '<button class="btn" type="submit" id="bRu">Buscar</button></form>' +
      '<p class="nota">Sin Fecha Doc. trae a los suspendidos vigentes de la ruta (los que aún no retornan). Con Fecha Doc. trae todos los registros de la ruta en esa fecha, de cualquier medida, para corregirlos.</p>' +
      '<div class="msg" id="mRu"></div><div id="uVista"></div></section>';
    $('fRu').addEventListener('submit', function (e) { e.preventDefault(); buscarRuta({ ruta: $('uRuta').value, fundo: $('uFundo').value, fecha_doc: $('uDoc').value }); });
    $('uVista').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-uacc]') : null; if (!b) return; var a = b.getAttribute('data-uacc');
      if (a === 'todos' || a === 'ninguno') { var cs = $('uVista').querySelectorAll('input[data-id]'); for (var i = 0; i < cs.length; i++) cs[i].checked = a === 'todos'; contarRuta(); limpiarVistaRuta(); }
      else if (a === 'ver') verRuta(); else if (a === 'aplicar') aplicarRuta();
    });
    $('uVista').addEventListener('change', function (e) { if (!e.target) return; if (e.target.id === 'uTipo') camposRuta(); else if (e.target.hasAttribute && e.target.hasAttribute('data-id')) { contarRuta(); limpiarVistaRuta(); } });
    $('uVista').addEventListener('input', function (e) { if (e.target && /^um/.test(e.target.id || '')) limpiarVistaRuta(); });
  }
  function irARuta(f) { mostrar('tabRuta'); if (!$('uRuta')) return; $('uRuta').value = f.ruta || ''; $('uFundo').value = f.fundo || ''; $('uDoc').value = ''; buscarRuta(f); }
  var nRuta = 0;
  async function buscarRuta(f) {
    var yo = ++nRuta, ped = { ruta: String(f.ruta || '').trim() };
    if (!ped.ruta) { aviso('mRu', 'Escribe la ruta o el código.', 'err'); return; }
    if (f.fundo) ped.fundo = f.fundo; if (f.fecha_doc) ped.fecha_doc = f.fecha_doc; if (f.fecha_retorno) ped.fecha_retorno = f.fecha_retorno;
    if (f.codigo !== undefined && f.codigo !== null && f.fecha_retorno) ped.codigo = f.codigo;   /* desde Retornos: ruta + codigo exacto (un solo carro) */
    $('bRu').disabled = true; aviso('mRu', 'Buscando…'); $('uVista').innerHTML = ''; RUTA = null;
    var d = await A.pedir('cesRuta', ped);
    if (yo !== nRuta) return;
    $('bRu').disabled = false;
    if (!d.success) { aviso('mRu', d.error || 'No se pudo buscar.', 'err'); return; }
    if (!d.total) { aviso('mRu', ped.fecha_doc ? 'No hay registros de esa ruta con esa Fecha Doc.' : 'No hay suspendidos vigentes en esa ruta.'); return; }
    aviso('mRu', '');
    RUTA = { ped: ped, filas: d.filas, lote: 'R' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) };
    var haySusp = d.filas.some(function (r) { return /^SUSPENSI/i.test(String(r.estatus || '')); });
    var h = '<h3 class="sub">' + esc(d.ruta) + (ped.codigo !== undefined && ped.codigo !== '' ? ' · código ' + esc(ped.codigo) : '') + (ped.fundo ? ' · ' + esc(String(ped.fundo).toUpperCase()) : '') + (ped.fecha_retorno ? ' · retorno ' + esc(fecha(ped.fecha_retorno)) : '') + (ped.fecha_doc ? ' · Fecha Doc. ' + esc(fecha(ped.fecha_doc)) : '') + ' — ' + plural(d.total, 'registro', 'registros') + '</h3>' +
      (d.recortado ? '<div class="caja a">Se muestran los primeros 500. Afina con fundo o Fecha Doc.</div>' : '') +
      '<div class="acc"><button type="button" class="linkb" data-uacc="todos">Marcar todos</button><button type="button" class="linkb" data-uacc="ninguno">Quitar todos</button><span class="msg" id="uCuenta" style="margin:0;align-self:center"></span></div>' +
      '<div class="tablaw"><table class="tb"><thead><tr><th></th><th>DNI</th><th>Trabajador</th><th>Medida</th><th>Fecha Doc.</th><th>Ruta</th><th>Cód.</th><th>Inicio</th><th>Fin</th><th>Retorno</th><th>Días</th></tr></thead><tbody>' +
      d.filas.map(function (r) { return '<tr><td><input type="checkbox" data-id="' + esc(r.id) + '" checked aria-label="Incluir a ' + esc(r.nombres) + '" style="width:22px;height:22px;min-height:0"></td><td>' + esc(r.dni) + '</td><td>' + esc(r.nombres) + '</td><td><span class="tag ' + (r.estatus === 'FINIQUITO' ? 't-f' : r.estatus === 'SIN EFECTO' ? 't-x' : 't-s') + '">' + esc(r.estatus || '—') + '</span></td>' +
        '<td style="white-space:nowrap">' + esc(fecha(r.fecha_doc)) + '</td><td>' + esc(r.ruta || '') + '</td><td>' + esc(r.codigo || '') + '</td><td style="white-space:nowrap">' + esc(fecha(r.fecha_inicio_sl) || '—') + '</td><td style="white-space:nowrap">' + esc(fecha(r.fecha_fin_sl) || '—') + '</td><td style="white-space:nowrap">' + esc(fecha(r.fecha_retorno) || '—') + '</td><td class="n">' + esc(r.cant_dias == null ? '—' : r.cant_dias) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="modp"><div class="fila"><div class="campo"><label for="uTipo">Qué quieres hacer con los marcados</label><select id="uTipo">' +
        (haySusp ? '<option value="RETORNO_ANTICIPADO">Retorno anticipado</option><option value="AJUSTE_FECHAS">Ajustar fechas de la suspensión</option>' : '') +
        '<option value="EDITAR_DATOS">Corregir fecha, fundo, ruta o código</option><option value="SIN_EFECTO">Dejar sin efecto</option><option value="CAMBIO_MEDIDA">Cambiar la medida</option></select></div></div><div id="uCampos"></div>' +
        '<div class="campo" style="margin-top:10px"><label for="uMotivo">Motivo (obligatorio)</label><input id="uMotivo" type="text" maxlength="500"></div>' +
        '<div class="acc"><button type="button" class="btn" data-uacc="ver">Ver el cambio</button></div><div class="msg" id="mRu2"></div><div id="uCambio"></div></div>';
    $('uVista').innerHTML = h; camposRuta(); contarRuta();
  }
  function marcadosRuta() { var cs = $('uVista').querySelectorAll('input[data-id]'), o = []; for (var i = 0; i < cs.length; i++) if (cs[i].checked) o.push(Number(cs[i].getAttribute('data-id'))); return o; }
  function contarRuta() { var c = $('uCuenta'); if (c) c.textContent = plural(marcadosRuta().length, 'marcado', 'marcados'); }
  function limpiarVistaRuta() { var c = $('uCambio'); if (c) c.innerHTML = ''; if (RUTA) RUTA.pedido = null; }
  function camposRuta() {
    var t = $('uTipo').value, r = RUTA.filas[0] || {}, h = '';
    if (t === 'RETORNO_ANTICIPADO') h = '<div class="fila" style="margin-top:10px"><div class="campo"><label for="umRet">Nueva fecha de retorno</label><input id="umRet" type="date"></div></div>';
    else if (t === 'AJUSTE_FECHAS') h = '<div class="fila" style="margin-top:10px"><div class="campo"><label for="umIni">Inicio</label><input id="umIni" type="date" value="' + esc(String(r.fecha_inicio_sl || '').slice(0, 10)) + '"></div><div class="campo"><label for="umFin">Fin</label><input id="umFin" type="date" value="' + esc(String(r.fecha_fin_sl || '').slice(0, 10)) + '"></div><div class="campo"><label for="umRet">Retorno (vacío = se calcula)</label><input id="umRet" type="date"></div></div>';
    else if (t === 'CAMBIO_MEDIDA') h = '<div class="fila" style="margin-top:10px"><div class="campo"><label for="umMedida">Nueva medida</label><select id="umMedida"><option value="SUSPENSION">Suspensión</option><option value="FINIQUITO">Finiquito</option><option value="SIN EFECTO">Sin efecto</option></select></div><div class="campo"><label for="umIni">Inicio (si es suspensión)</label><input id="umIni" type="date"></div><div class="campo"><label for="umFin">Fin (si es suspensión)</label><input id="umFin" type="date"></div></div>';
    else if (t === 'EDITAR_DATOS') h = '<p class="nota" style="margin-top:10px">Llena solo lo que cambia; lo que dejes vacío queda como está.</p><div class="fila"><div class="campo"><label for="umDoc">Nueva Fecha Doc.</label><input id="umDoc" type="date"></div><div class="campo"><label for="umFundo">Nuevo fundo / zona</label><input id="umFundo" type="text" maxlength="120" list="dlFundoLista"></div>' +
      '<div class="campo"><label for="umRuta">Nueva ruta</label><input id="umRuta" type="text" maxlength="120"></div><div class="campo"><label for="umCod">Nuevo código</label><input id="umCod" type="text" maxlength="40"></div></div>';
    $('uCampos').innerHTML = h; limpiarVistaRuta(); aviso('mRu2', '');
  }
  function pedidoRuta() {
    var t = $('uTipo').value, v = function (id) { var e = $(id); return e ? e.value : ''; };
    var b = { ids: marcadosRuta(), motivo: v('uMotivo'), lote_mod: RUTA.lote };
    if (t === 'SIN_EFECTO') { b.tipo = 'CAMBIO_MEDIDA'; b.medida = 'SIN EFECTO'; }
    else if (t === 'CAMBIO_MEDIDA') { b.tipo = t; b.medida = v('umMedida'); b.fecha_inicio_sl = v('umIni'); b.fecha_fin_sl = v('umFin'); }
    else if (t === 'RETORNO_ANTICIPADO') { b.tipo = t; b.fecha_retorno = v('umRet'); }
    else if (t === 'AJUSTE_FECHAS') { b.tipo = t; b.fecha_inicio_sl = v('umIni'); b.fecha_fin_sl = v('umFin'); b.fecha_retorno = v('umRet'); }
    else { b.tipo = 'EDITAR_DATOS'; b.nuevo_fecha_doc = v('umDoc'); b.nuevo_fundo = v('umFundo'); b.nuevo_ruta = v('umRuta'); b.nuevo_codigo = v('umCod'); }
    return b;
  }
  function omitidosHtml(om) {
    if (!om || !om.length) return '';
    var g = {}; om.forEach(function (o) { g[o.motivo] = (g[o.motivo] || 0) + 1; });
    return '<br><b>No se cambian ' + miles(om.length) + ':</b> ' + Object.keys(g).map(function (m) { return esc(m) + ' (' + g[m] + ')'; }).join(' · ');
  }
  async function verRuta() {
    if (!RUTA || rutaOcupado) return;
    var b = pedidoRuta();
    if (!b.ids.length) { aviso('mRu2', 'Marca al menos un registro.', 'err'); return; }
    if (String(b.motivo).trim().length < 5) { aviso('mRu2', 'Escribe el motivo (mínimo 5 letras).', 'err'); return; }
    rutaOcupado = true; aviso('mRu2', 'Calculando…'); $('uCambio').innerHTML = '';
    try {
      var d = await A.pedir('cesModificarVista', b);
      if (!d.success) { aviso('mRu2', d.error || 'No se pudo calcular.', 'err'); return; }
      aviso('mRu2', '');
      if (!d.cambios.length) { $('uCambio').innerHTML = '<div class="caja r"><b>No hay ningún cambio que aplicar.</b>' + omitidosHtml(d.omitidos) + '</div>'; return; }
      RUTA.pedido = b;
      $('uCambio').innerHTML = '<div class="caja a"><b>Se cambiarán ' + plural(d.cambios.length, 'registro', 'registros') + '.</b> Ejemplo: ' + esc(d.cambios[0].nombres || '') + ' — ' + esc(d.cambios[0].resumen) +
        (d.avisos.length ? '<br><b>' + esc(d.avisos.slice(0, 5).join(' · ')) + '</b>' : '') + omitidosHtml(d.omitidos) +
        '<div class="acc"><button type="button" class="btn ok" data-uacc="aplicar">Aplicar a ' + plural(d.cambios.length, 'registro', 'registros') + '</button></div></div>';
    } finally { rutaOcupado = false; }
  }
  async function aplicarRuta() {
    if (!RUTA || !RUTA.pedido || rutaOcupado) return;
    rutaOcupado = true; aviso('mRu2', 'Aplicando…'); var bt = $('uCambio').querySelector('button[data-uacc="aplicar"]'); if (bt) bt.disabled = true;
    try {
      var r = await A.pedir('cesModificar', RUTA.pedido);
      if (!r.success) { aviso('mRu2', r.error || 'No se pudo aplicar. Vuelve a pulsar "Ver el cambio": lo ya aplicado no se repite.', 'err'); if (bt) bt.disabled = false; return; }
      var txt = r.repetido ? 'Este cambio ya estaba aplicado (' + plural(r.modificados, 'registro', 'registros') + ').' : 'Cambio aplicado a ' + plural(r.modificados, 'registro', 'registros') + '.';
      $('uVista').innerHTML = '<div class="caja v"><b>' + esc(txt) + '</b>' + omitidosHtml(r.omitidos) + '</div>'; RUTA = null; aviso('mRu', '');
    } finally { rutaOcupado = false; }
  }

  /* ───────────────────────── MODIFICAR (desde el historial) ───────────────────────── */
  var MOD = null;
  function enHistorial(cont, filas) {
    if (!CAT || !CAT.puedeProgramar || !cont) return;
    var porId = {}; (filas || []).forEach(function (r) { porId[String(r.id)] = r; });
    var regs = cont.querySelectorAll('.reg[data-id]');
    for (var i = 0; i < regs.length; i++) {
      var id = regs[i].getAttribute('data-id'); if (!porId[id]) continue;
      var d = document.createElement('div'); d.className = 'acc';
      d.innerHTML = '<button type="button" class="btn sec" data-mod="' + esc(id) + '">Modificar o dejar sin efecto</button><button type="button" class="linkb" data-cambios="' + esc(id) + '">Ver cambios</button>';
      regs[i].appendChild(d);
    }
    if (cont._cesMod) return; cont._cesMod = true;
    cont.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-mod')) abrirMod(b, porIdActual(cont, b.getAttribute('data-mod')));
      else if (b.hasAttribute('data-cambios')) verCambios(b);
      else if (b.hasAttribute('data-macc')) accionMod(b.getAttribute('data-macc'));
    });
    cont.addEventListener('change', function (e) { if (e.target && e.target.id === 'mTipo') camposMod(); });
    cont._filas = porId;
  }
  function porIdActual(cont, id) { return (cont._filas || {})[String(id)] || { id: id }; }
  function cerrarMod() { var p = $('modPanel'); if (p && p.parentNode) p.parentNode.removeChild(p); MOD = null; }
  function abrirMod(btn, r) {
    cerrarMod();
    var susp = /^SUSPENSI/i.test(String(r.estatus || ''));
    var p = document.createElement('div'); p.className = 'modp'; p.id = 'modPanel';
    p.innerHTML = '<div class="fila"><div class="campo"><label for="mTipo">Qué quieres hacer</label><select id="mTipo">' +
      (String(r.estatus || '').toUpperCase() !== 'SIN EFECTO' ? '<option value="SIN_EFECTO">Dejar sin efecto</option>' : '') +
      '<option value="CAMBIO_MEDIDA">Cambiar la medida</option>' + (susp ? '<option value="RETORNO_ANTICIPADO">Retorno anticipado</option><option value="AJUSTE_FECHAS">Ajustar fechas de la suspensión</option>' : '') +
      '<option value="EDITAR_DATOS">Corregir fecha, fundo, ruta o código</option></select></div></div><div id="mCampos"></div>' +
      '<div class="campo" style="margin-top:10px"><label for="mMotivo">Motivo (obligatorio)</label><input id="mMotivo" type="text" maxlength="500"></div>' +
      '<div class="acc"><button type="button" class="btn" data-macc="ver">Ver el cambio</button><button type="button" class="btn sec" data-macc="cerrar">Cancelar</button></div><div class="msg" id="mMod"></div><div id="mVista"></div>';
    btn.parentNode.parentNode.appendChild(p);
    MOD = { r: r, lote: 'M' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) };
    camposMod();
  }
  function camposMod() {
    var t = $('mTipo').value, r = MOD.r, h = '';
    if (t === 'CAMBIO_MEDIDA') h = '<div class="fila" style="margin-top:10px"><div class="campo"><label for="mMedida">Nueva medida</label><select id="mMedida"><option value="SUSPENSION">Suspensión</option><option value="FINIQUITO">Finiquito</option><option value="SIN EFECTO">Sin efecto</option></select></div>' +
      '<div class="campo"><label for="mIni">Inicio (si es suspensión)</label><input id="mIni" type="date"></div><div class="campo"><label for="mFin">Fin (si es suspensión)</label><input id="mFin" type="date"></div></div>';
    else if (t === 'RETORNO_ANTICIPADO') h = '<div class="fila" style="margin-top:10px"><div class="campo"><label for="mRet">Nueva fecha de retorno</label><input id="mRet" type="date"></div></div>';
    else if (t === 'AJUSTE_FECHAS') h = '<div class="fila" style="margin-top:10px"><div class="campo"><label for="mIni">Inicio</label><input id="mIni" type="date" value="' + esc(String(r.fecha_inicio_sl || '').slice(0, 10)) + '"></div><div class="campo"><label for="mFin">Fin</label><input id="mFin" type="date" value="' + esc(String(r.fecha_fin_sl || '').slice(0, 10)) + '"></div>' +
      '<div class="campo"><label for="mRet">Retorno (vacío = se calcula)</label><input id="mRet" type="date"></div></div>';
    else if (t === 'EDITAR_DATOS') h = '<div class="fila" style="margin-top:10px"><div class="campo"><label for="mDoc">Fecha Doc.</label><input id="mDoc" type="date" value="' + esc(String(r.fecha_doc || '').slice(0, 10)) + '"></div><div class="campo"><label for="mFundo">Fundo / Zona</label><input id="mFundo" type="text" maxlength="120" list="dlFundoLista" value="' + esc(r.fundo_zona || '') + '"></div>' +
      '<div class="campo"><label for="mRuta">Ruta</label><input id="mRuta" type="text" maxlength="120" value="' + esc(r.ruta || '') + '"></div><div class="campo"><label for="mCod">Código</label><input id="mCod" type="text" maxlength="40" value="' + esc(r.codigo || '') + '"></div></div>';
    $('mCampos').innerHTML = h; $('mVista').innerHTML = ''; aviso('mMod', '');
  }
  function pedidoMod() {
    var t = $('mTipo').value, v = function (id) { var e = $(id); return e ? e.value : ''; };
    var b = { id: Number(MOD.r.id), motivo: v('mMotivo'), lote_mod: MOD.lote };
    if (t === 'SIN_EFECTO') { b.tipo = 'CAMBIO_MEDIDA'; b.medida = 'SIN EFECTO'; }
    else if (t === 'CAMBIO_MEDIDA') { b.tipo = t; b.medida = v('mMedida'); b.fecha_inicio_sl = v('mIni'); b.fecha_fin_sl = v('mFin'); }
    else if (t === 'RETORNO_ANTICIPADO') { b.tipo = t; b.fecha_retorno = v('mRet'); }
    else if (t === 'AJUSTE_FECHAS') { b.tipo = t; b.fecha_inicio_sl = v('mIni'); b.fecha_fin_sl = v('mFin'); b.fecha_retorno = v('mRet'); }
    else { b.tipo = 'EDITAR_DATOS'; b.nuevo_fecha_doc = v('mDoc'); b.nuevo_fundo = v('mFundo'); b.nuevo_ruta = v('mRuta'); b.nuevo_codigo = v('mCod'); }
    return b;
  }
  var modOcupado = false;
  async function accionMod(a) {
    if (a === 'cerrar') { cerrarMod(); return; }
    if (!MOD || modOcupado) return;
    var b = pedidoMod();
    if (a === 'ver') {
      if (String(b.motivo).trim().length < 5) { aviso('mMod', 'Escribe el motivo (mínimo 5 letras).', 'err'); return; }
      modOcupado = true; aviso('mMod', 'Calculando…'); $('mVista').innerHTML = '';
      try {
        var d = await A.pedir('cesModificarVista', b);
        if (!d.success) { aviso('mMod', d.error || 'No se pudo calcular.', 'err'); return; }
        if (!d.cambios.length) { aviso('mMod', (d.omitidos[0] && d.omitidos[0].motivo) || 'No hay cambio que aplicar.', 'err'); return; }
        aviso('mMod', '');
        $('mVista').innerHTML = '<div class="caja a"><b>Quedará así:</b> ' + esc(d.cambios[0].resumen) + (d.avisos.length ? '<br><b>' + esc(d.avisos.join(' · ')) + '</b>' : '') +
          '<div class="acc"><button type="button" class="btn ok" data-macc="aplicar">Aplicar el cambio</button></div></div>';
        MOD.pedido = b;
      } finally { modOcupado = false; }
    } else if (a === 'aplicar' && MOD.pedido) {
      modOcupado = true; aviso('mMod', 'Aplicando…');
      try {
        var r = await A.pedir('cesModificar', MOD.pedido);
        if (!r.success) { aviso('mMod', r.error || 'No se pudo aplicar.', 'err'); return; }
        if (!r.modificados && !r.repetido) { aviso('mMod', (r.omitidos[0] && r.omitidos[0].motivo) || 'No se aplicó ningún cambio.', 'err'); return; }
        var dni = MOD.r.dni, nom = MOD.r.nombres; cerrarMod();
        A.historial(dni, nom);
      } finally { modOcupado = false; }
    }
  }
  async function verCambios(btn) {
    var id = Number(btn.getAttribute('data-cambios')), caja = btn.parentNode.parentNode, prev = caja.querySelector('.cambios');
    if (prev) { caja.removeChild(prev); return; }
    var c = document.createElement('div'); c.className = 'cambios msg'; c.textContent = 'Cargando cambios…'; caja.appendChild(c);
    var d = await A.pedir('cesModificaciones', { id: id });
    if (!d.success) { c.className = 'cambios msg err'; c.textContent = d.error || 'No se pudo leer.'; return; }
    if (!d.data.length) { c.textContent = 'Este registro no tiene cambios registrados en este sistema.'; return; }
    c.className = 'cambios'; c.innerHTML = '<div class="tablaw"><table class="tb"><thead><tr><th>Fecha</th><th>Usuario</th><th>Cambio</th><th>Motivo</th></tr></thead><tbody>' +
      d.data.map(function (m) { return '<tr><td style="white-space:nowrap">' + esc(m.fecha_hora) + '</td><td>' + esc(m.usuario) + '</td><td>' + esc(m.tipo) + '</td><td>' + esc(m.motivo) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }

  /* ───────────────────────── COMPARATIVO PIURA / OLMOS (_CESES_COMPARATIVO_V1) ───────────────────────── */
  var CMP = null, MESES_C = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
  var FILAS_C = [['Finiquitos', 'finiquitos'], ['Suspensiones', 'suspensiones'], ['Sin efecto', 'sin_efecto'], ['Sin medida registrada', 'otros'], ['Total de registros', 'total'], ['Trabajadores distintos', 'trabajadores'], ['Retornos de suspensión en el rango', 'retornos']];
  function mesTxt(m) { var p = String(m || '').split('-'); return (MESES_C[Number(p[1]) - 1] || p[1] || '') + ' ' + (p[0] || ''); }
  function pintarComparativo() {
    var P = $('tabComparativo'); if (!P) return;
    P.innerHTML = '<section class="card"><h2>Comparativo Piura y Olmos</h2>' +
      '<form id="fCm" class="fila"><div class="campo"><label for="cDesde">Fecha Doc. desde</label><input id="cDesde" type="date" required></div>' +
      '<div class="campo"><label for="cHasta">Fecha Doc. hasta</label><input id="cHasta" type="date" required></div>' +
      '<button class="btn" type="submit" id="bCm">Comparar</button></form><p class="nota">Cuenta lo programado por fecha de documento en cada sede. Máximo un año por consulta.</p><div class="msg" id="mCm"></div><div id="cVista"></div></section>';
    var h = hoy(); $('cDesde').value = h.slice(0, 8) + '01'; $('cHasta').value = h;
    $('fCm').addEventListener('submit', function (e) { e.preventDefault(); comparar(); });
    $('cVista').addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('button[data-acc]') : null; if (b && CMP && b.getAttribute('data-acc') === 'excel') excelComparativo(); });
  }
  async function comparar() {
    $('bCm').disabled = true; aviso('mCm', 'Calculando…'); $('cVista').innerHTML = ''; CMP = null;
    var d = await A.pedir('cesComparativo', { desde: $('cDesde').value, hasta: $('cHasta').value });
    $('bCm').disabled = false;
    if (!d.success) { aviso('mCm', d.error || 'No se pudo calcular.', 'err'); return; }
    aviso('mCm', ''); CMP = d;
    var P = d.sedes.PIURA, O = d.sedes.OLMOS;
    var h = '<p class="nota">Fecha Doc. del ' + esc(fecha(d.desde)) + ' al ' + esc(fecha(d.hasta)) + '.</p>' +
      '<div class="tablaw"><table class="tb"><thead><tr><th>Concepto</th><th>Piura</th><th>Olmos</th><th>Total</th></tr></thead><tbody>';
    FILAS_C.forEach(function (f) {
      if (f[1] === 'otros' && !P.otros && !O.otros) return;
      var tot = f[1] === 'trabajadores' ? '' : miles(P[f[1]] + O[f[1]]);
      h += '<tr' + (f[1] === 'total' ? ' class="tot"' : '') + '><td>' + f[0] + '</td><td class="n">' + miles(P[f[1]]) + '</td><td class="n">' + miles(O[f[1]]) + '</td><td class="n">' + tot + '</td></tr>'; });
    h += '</tbody></table></div>';
    if (!(P.total + O.total)) h += '<div class="caja a">No hay nada programado con esas fechas de documento en ninguna de las dos sedes.</div>';
    if ((d.porMes || []).length > 1) {
      h += '<h3 style="margin:16px 0 6px;font-size:15px">Por mes</h3><div class="tablaw"><table class="tb"><thead><tr><th rowspan="2">Mes</th><th colspan="3">Piura</th><th colspan="3">Olmos</th></tr><tr><th>Finiquitos</th><th>Suspensiones</th><th>Sin efecto</th><th>Finiquitos</th><th>Suspensiones</th><th>Sin efecto</th></tr></thead><tbody>';
      d.porMes.forEach(function (M) { h += '<tr><td style="white-space:nowrap"><b>' + esc(mesTxt(M.mes)) + '</b></td><td class="n">' + miles(M.PIURA.finiquitos) + '</td><td class="n">' + miles(M.PIURA.suspensiones) + '</td><td class="n">' + miles(M.PIURA.sin_efecto) + '</td><td class="n">' + miles(M.OLMOS.finiquitos) + '</td><td class="n">' + miles(M.OLMOS.suspensiones) + '</td><td class="n">' + miles(M.OLMOS.sin_efecto) + '</td></tr>'; });
      h += '</tbody></table></div>';
    }
    h += '<div class="acc"><button class="btn ok" type="button" data-acc="excel">Descargar Excel</button></div><div class="msg" id="mCm2"></div>';
    $('cVista').innerHTML = h;
  }
  async function excelComparativo() {
    if (!CMP) return;
    var P = CMP.sedes.PIURA, O = CMP.sedes.OLMOS;
    var aoa = [['COMPARATIVO PIURA Y OLMOS', 'Fecha Doc. del ' + fecha(CMP.desde) + ' al ' + fecha(CMP.hasta)], [], ['CONCEPTO', 'PIURA', 'OLMOS', 'TOTAL']];
    FILAS_C.forEach(function (f) { aoa.push([f[0], P[f[1]], O[f[1]], f[1] === 'trabajadores' ? '' : P[f[1]] + O[f[1]]]); });
    aoa.push([]); aoa.push(['MES', 'PIURA FINIQUITOS', 'PIURA SUSPENSIONES', 'PIURA SIN EFECTO', 'OLMOS FINIQUITOS', 'OLMOS SUSPENSIONES', 'OLMOS SIN EFECTO']);
    (CMP.porMes || []).forEach(function (M) { aoa.push([mesTxt(M.mes), M.PIURA.finiquitos, M.PIURA.suspensiones, M.PIURA.sin_efecto, M.OLMOS.finiquitos, M.OLMOS.suspensiones, M.OLMOS.sin_efecto]); });
    var ok = await A.excelAoa(aoa, 'Comparativo', 'Comparativo_sedes_' + CMP.desde + '_a_' + CMP.hasta);
    aviso('mCm2', ok ? 'Excel descargado.' : 'No se pudo generar el Excel. Revisa tu conexión.', ok ? 'ok' : 'err');
  }

  async function iniciar(api, sede) {
    A = api; SEDE = sede || '';
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var d = await A.pedir('cesCatalogos', {});
    if (!d.success) return;   /* sin catalogos la pantalla queda como consulta */
    CAT = d;
    if (d.comparativo && $('tabComparativo') && !TABS.some(function (t) { return t[1] === 'tabComparativo'; })) TABS.push(['Comparativo', 'tabComparativo']);   /* _CESES_COMPARATIVO_V1: solo quien ve las dos sedes */
    var nav = $('tabs');
    nav.innerHTML = TABS.map(function (t, i) { return '<button type="button" role="tab" data-tab="' + t[1] + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '">' + t[0] + '</button>'; }).join('');
    nav.hidden = false;
    nav.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('button[data-tab]') : null; if (b) mostrar(b.getAttribute('data-tab')); });
    pintarProgramar(); pintarProgramado(); pintarRetornos(); pintarRuta(); if (d.comparativo) pintarComparativo();
    var chip = $('chipModo'); if (chip) chip.textContent = d.puedeProgramar ? 'Consulta y programación' : 'Solo consulta';
  }
  window._cesProgramar = { iniciar: iniciar, enHistorial: enHistorial };
})();
