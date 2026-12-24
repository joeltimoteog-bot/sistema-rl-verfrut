/* ═══════════════════════════════════════════════════════════════════════════
   at-comparar-bienestar.js — _AT_COMPARAR_V1 (23-dic-2026, pedido de Bienestar via Joel)
   Boton "🔍 Comparar con Bienestar" en Mis Atenciones (junto a "Excel por fechas"). Bienestar sube su Excel, con
   los mismos encabezados que el "Excel por fechas", y el sistema lo cruza con lo que registraron los usuarios en el
   rango. Sale un reporte en pantalla y en Excel (6 hojas): Resumen, Con diferencias, Solo en Bienestar, Solo en el
   sistema, Subsidio que no cuadra, y Fechas y dias. Pensado para verificar el cierre de quincena.
   · El archivo se lee en el navegador: NO se sube ni se guarda en el servidor.
   · Las atenciones salen de la misma consulta de solo lectura del "Excel por fechas" (/atenciones, de 1000 en 1000,
     verificadas contra el total), con comparar=1: el servidor da ambas areas solo a quien tiene la casilla at_comparar.
   · Quien lo ve: la casilla at_comparar (DA acceso: solo a quien Joel marque) · jtimoteo siempre.
   · Llave: N° + DNI si el archivo trae N°; si no, DNI + Documento + F. Inicio Doc.; luego DNI + F. Inicio Doc.;
     luego DNI con fechas que se cruzan. Por defecto compara solo documentos de incapacidad (CITT, descanso medico,
     CMP, maternidad, enfermedad profesional); una casilla permite comparar todos los documentos.
   No guarda ni cambia nada. Apagar en un navegador: localStorage.rl_at_comparar = 'off' · servidor: AT_COMPARAR=off
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  try { if (localStorage.getItem('rl_at_comparar') === 'off') return; } catch (e) {}
  if (window._rlAtCompararOk) return; window._rlAtCompararOk = true;
  var ID_BTN = 'btnAtComparar', ID_OV = 'atCompararOv', MAX_PAG = 40, MARGEN = 20, MAX_VISTA = 300;
  var N = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); };
  var K = function (s) { return N(s).replace(/[^A-Z0-9]/g, ''); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var dos = function (n) { return (n < 10 ? '0' : '') + n; };
  var ymdL = function (d) { return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); };
  var dmy = function (s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : s; };
  var masDias = function (s, n) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  var diasEntre = function (a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000) + 1; };

  function usuario() { try { return String((typeof USER !== 'undefined' && USER && USER.usuario) || '').toLowerCase().trim(); } catch (e) { return ''; } }
  function puede() {
    var u = usuario(); if (!u) return false; if (u === 'jtimoteo') return true;
    try { return (JSON.parse(sessionStorage.getItem('rl_perm_mios') || '{}') || {}).at_comparar === true; } catch (e) { return false; }
  }
  function tipoDoc(t) {
    var x = N(t);
    if (/MATERNIDAD/.test(x)) return 'maternidad';
    if (/ENFERMEDAD PROFESIONAL/.test(x)) return 'profesional';
    if (/CITT|DESCANSO MEDICO|\bCMP\b/.test(x)) return 'incap';
    return null;
  }
  /* fecha de Excel (numero de serie, texto dd/mm/aaaa o aaaa-mm-dd, o fecha) -> aaaa-mm-dd ('' si no es fecha) */
  function fecha(v) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number' && isFinite(v) && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10);
    if (v instanceof Date && !isNaN(v)) return ymdL(v);
    var s = String(v).trim(), m;
    if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + dos(+m[2]) + '-' + dos(+m[3]);
    if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))) return m[3] + '-' + dos(+m[2]) + '-' + dos(+m[1]);
    if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2})$/))) return '20' + m[3] + '-' + dos(+m[2]) + '-' + dos(+m[1]);
    return '';
  }
  var dniDe = function (v) { var s = String(v == null ? '' : v).replace(/\D/g, ''); return s ? (s.length < 8 ? ('00000000' + s).slice(-8) : s) : ''; };
  var num = function (v) { var n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && String(v).trim() !== '' ? n : null; };

  /* encabezados del archivo -> campo. Los del "Excel por fechas" (COLS_AT_TODAS) y algunos nombres usuales */
  var SINON = {
    nro: ['N', 'NRO', 'NUMERO', 'NDEREGISTRO'], fecha_atencion: ['FECHAATENCION', 'FECHADEATENCION'], dni: ['DNI', 'NDNI', 'DOCUMENTODEIDENTIDAD'],
    nombre: ['NOMBRE', 'TRABAJADOR', 'APELLIDOSYNOMBRES', 'NOMBRES'], empresa: ['EMPRESA'], fundo: ['FUNDOSECTOR', 'FUNDO', 'SECTOR'],
    supervisor: ['SUPERVISOR'], detalle_documento: ['DOCUMENTO', 'TIPODEDOCUMENTO', 'DETALLEDOCUMENTO', 'DETALLEDELDOCUMENTO'],
    tipo_licencia: ['TIPODELICENCIA', 'TIPOLICENCIA'], fecha_inicio_doc: ['FINICIODOC', 'FECHAINICIODOC', 'FECHADEINICIODOC', 'FECHAINICIO', 'FINICIO', 'INICIO', 'DESDE'],
    fecha_termino_doc: ['FFINDOC', 'FECHAFINDOC', 'FECHADEFINDOC', 'FECHAFIN', 'FFIN', 'FECHATERMINO', 'FIN', 'HASTA', 'FTERMINODOC'],
    dias_transcurridos: ['DIAS', 'NDIAS', 'CANTDIAS', 'CANTIDADDEDIAS', 'TOTALDIAS'], alerta_subsidio: ['ALERTASUBSIDIO', 'SUBSIDIO', 'ALERTADESUBSIDIO']
  };
  function mapear(cabecera) {
    var m = {};
    try { (window.COLS_AT_TODAS || (typeof COLS_AT_TODAS !== 'undefined' ? COLS_AT_TODAS : [])).forEach(function (c) { if (SINON[c.key] && SINON[c.key].indexOf(K(c.label)) < 0) SINON[c.key].unshift(K(c.label)); }); } catch (e) {}
    cabecera.forEach(function (h, i) {
      var k = K(h); if (!k) return;
      Object.keys(SINON).forEach(function (campo) { if (m[campo] === undefined && SINON[campo].indexOf(k) >= 0) m[campo] = i; });
    });
    return m;
  }
  /* lee el Excel de Bienestar -> { filas, campos, hoja } o lanza un error claro */
  async function leerArchivo(file) {
    var X = window.XLSX; if (!X || !X.read) throw new Error('no se pudo cargar el lector de Excel. Recarga la página.');
    var buf = await file.arrayBuffer();
    var wb = X.read(buf, { type: 'array' });
    var mejor = null;
    wb.SheetNames.forEach(function (nom) {
      var aoa = X.utils.sheet_to_json(wb.Sheets[nom], { header: 1, raw: true, defval: '' });
      for (var r = 0; r < Math.min(15, aoa.length); r++) {
        var m = mapear(aoa[r] || []);
        if (m.dni !== undefined && m.fecha_inicio_doc !== undefined) { if (!mejor) mejor = { nom: nom, aoa: aoa, fila: r, m: m }; break; }
      }
    });
    if (!mejor) throw new Error('el archivo no tiene las columnas "DNI" y "F. Inicio Doc." (usa los mismos encabezados del Excel por fechas).');
    var m = mejor.m, filas = [];
    for (var i = mejor.fila + 1; i < mejor.aoa.length; i++) {
      var row = mejor.aoa[i] || [], g = function (c) { return m[c] === undefined ? '' : row[m[c]]; };
      var dni = dniDe(g('dni')); if (!dni) continue;
      filas.push({ fila: i + 1, nro: String(g('nro') || '').trim(), dni: dni, nombre: String(g('nombre') || '').trim(), empresa: String(g('empresa') || '').trim(),
        fundo: String(g('fundo') || '').trim(), supervisor: String(g('supervisor') || '').trim(), doc: String(g('detalle_documento') || '').trim(),
        tipo_licencia: String(g('tipo_licencia') || '').trim(), fa: fecha(g('fecha_atencion')), ini: fecha(g('fecha_inicio_doc')), fin: fecha(g('fecha_termino_doc')),
        dias: num(g('dias_transcurridos')), alerta: String(g('alerta_subsidio') || '').trim() });
    }
    return { filas: filas, campos: m, hoja: mejor.nom };
  }
  /* atenciones del sistema (misma consulta verificada del Excel por fechas, con comparar=1) */
  async function pagina(d, h, pag) {
    var u = (typeof AZURE_FN_BASE !== 'undefined' ? AZURE_FN_BASE : 'https://rl-fn-verfrut.azurewebsites.net/api') + '/atenciones?limit=1000&page=' + pag + '&desde=' + encodeURIComponent(d) + '&hasta=' + encodeURIComponent(h) + '&todas_areas=1&comparar=1';
    try { if (typeof AZURE_FN_KEY_ATLIST !== 'undefined' && AZURE_FN_KEY_ATLIST) u += '&code=' + encodeURIComponent(AZURE_FN_KEY_ATLIST); } catch (e) {}
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, 30000);
    try {
      var r = await fetch(u, ctl ? { signal: ctl.signal } : undefined);
      if (r.status === 403) throw new Error('no tienes permiso para el Excel por fechas (Acceso a Módulos)');
      if (!r.ok) throw new Error('el servidor respondió ' + r.status);
      var j = await r.json(); if (!j || !j.success || !Array.isArray(j.data)) throw new Error('respuesta sin datos');
      return j;
    } finally { clearTimeout(to); }
  }
  async function traer(d, h, progreso) {
    var j1 = await pagina(d, h, 1), total = Number(j1.total);
    if (!isFinite(total) || total < 0) throw new Error('el servidor no informó el total');
    var pags = Math.ceil(total / 1000);
    if (pags > MAX_PAG) throw new Error('son ' + total + ' atenciones: usa un rango más corto.');
    var lista = j1.data.slice();
    for (var p = 2; p <= pags; p++) { if (progreso) progreso(lista.length, total); lista = lista.concat((await pagina(d, h, p)).data); }
    var vistos = {}, rep = 0; lista.forEach(function (a) { var k = String(a.id != null ? a.id : a.anio + '-' + a.nro); if (vistos[k]) rep++; vistos[k] = 1; });
    if (rep) throw new Error('llegaron filas repetidas (alguien registró mientras se descargaba). Vuelve a intentar.');
    if (lista.length !== total) throw new Error('llegaron ' + lista.length + ' de ' + total + ' atenciones. Vuelve a intentar.');
    return lista.map(function (a) {
      var f10 = function (v) { return v ? String(v).slice(0, 10) : ''; };
      return { nro: String(a.nro || ''), dni: dniDe(a.dni), nombre: a.nombre || '', empresa: a.empresa || '', fundo: a.fundo || '', supervisor: a.supervisor || '',
        usuario: a.usuario_sistema || '', doc: a.detalle_documento || '', tipo_licencia: a.tipo_licencia || '', fa: f10(a.fecha_atencion), ini: f10(a.fecha_inicio_doc),
        fin: f10(a.fecha_termino_doc), dias: num(a.dias_transcurridos), alerta: a.alerta_subsidio || '' };
    });
  }
  var rojo = function (t) { var x = N(t); return /CORRESPONDE SUBSIDIO|YA ESTA EN SUBSIDIO/.test(x) || /^(SI|SUBSIDIO|SUBSIDIO ESSALUD|CON SUBSIDIO)$/.test(x); };

  /* ═══ la comparacion (pura: sin red ni pantalla, para poder probarla) ═══ */
  function comparar(sis, bs, campos, d, h, todos) {
    var esDoc = function (r) { return todos || !!tipoDoc(r.doc); };
    var enRango = function (r) { var f = r.fa || r.ini; return f >= d && f <= h; };
    var sisR = sis.filter(esDoc), bsR = [], ignoradas = 0;
    bs.forEach(function (r) { if (!esDoc(r)) { ignoradas++; return; } if (!enRango(r)) { ignoradas++; return; } bsR.push(r); });
    var usado = {}, idx1 = {}, idx2 = {}, idxN = {}, porDni = {};
    sisR.forEach(function (s, i) {
      (idx1[s.dni + '|' + K(s.doc) + '|' + s.ini] = idx1[s.dni + '|' + K(s.doc) + '|' + s.ini] || []).push(i);
      (idx2[s.dni + '|' + s.ini] = idx2[s.dni + '|' + s.ini] || []).push(i);
      if (s.nro) idxN[s.dni + '|' + s.nro] = i;
      (porDni[s.dni] = porDni[s.dni] || []).push(i);
    });
    var libre = function (arr) { for (var k = 0; arr && k < arr.length; k++) if (!usado[arr[k]]) return arr[k]; return -1; };
    var pares = [], soloBs = [];
    bsR.forEach(function (b) {
      var i = -1, como = '';
      if (b.nro && idxN[b.dni + '|' + b.nro] !== undefined && !usado[idxN[b.dni + '|' + b.nro]]) { i = idxN[b.dni + '|' + b.nro]; como = 'N°'; }
      if (i < 0 && (i = libre(idx1[b.dni + '|' + K(b.doc) + '|' + b.ini])) >= 0) como = 'DNI + Documento + Inicio';
      if (i < 0 && (i = libre(idx2[b.dni + '|' + b.ini])) >= 0) como = 'DNI + Inicio';
      if (i < 0 && b.ini) {
        var cand = (porDni[b.dni] || []).filter(function (k) { var s = sisR[k]; return !usado[k] && s.ini && s.fin && b.ini <= s.fin && (b.fin || b.ini) >= s.ini; });
        if (cand.length) { i = cand[0]; como = 'DNI + fechas que se cruzan'; }
      }
      if (i < 0) { soloBs.push(b); return; }
      usado[i] = 1; pares.push({ s: sisR[i], b: b, como: como });
    });
    var soloSis = sisR.filter(function (s, i) { return !usado[i] && s.fa >= d && s.fa <= h; });
    /* diferencias campo por campo (solo en las columnas que el archivo trae) */
    var difs = [];
    var tiene = function (c) { return campos[c] !== undefined; };
    pares.forEach(function (p) {
      var s = p.s, b = p.b, lst = [];
      var cmp = function (campo, etq, vs, vb, igual) { if ((igual || function (x, y) { return x === y; })(vs, vb)) return; lst.push({ campo: etq, sis: vs, bs: vb }); };
      if (tiene('fecha_inicio_doc')) cmp('ini', 'F. Inicio Doc.', s.ini, b.ini);
      if (tiene('fecha_termino_doc')) cmp('fin', 'F. Fin Doc.', s.fin, b.fin);
      if (tiene('dias_transcurridos') && b.dias !== null) cmp('dias', 'Días', s.dias, b.dias, function (x, y) { return Number(x) === Number(y); });
      if (tiene('detalle_documento')) cmp('doc', 'Documento', s.doc, b.doc, function (x, y) { return K(x) === K(y); });
      if (tiene('tipo_licencia')) cmp('tl', 'Tipo de licencia', s.tipo_licencia, b.tipo_licencia, function (x, y) { return K(x) === K(y); });
      if (tiene('empresa')) cmp('emp', 'Empresa', s.empresa, b.empresa, function (x, y) { return K(x).indexOf(K(y)) >= 0 || K(y).indexOf(K(x)) >= 0; });
      if (tiene('fundo')) cmp('fun', 'Fundo/Sector', s.fundo, b.fundo, function (x, y) { return K(x) === K(y); });
      lst.forEach(function (x) { difs.push({ s: s, b: b, como: p.como, campo: x.campo, vs: x.sis, vb: x.bs }); });
    });
    /* subsidio: la alerta del sistema frente a la columna de Bienestar */
    var subs = [];
    if (tiene('alerta_subsidio')) {
      pares.forEach(function (p) { var a = rojo(p.s.alerta), c = rojo(p.b.alerta); if (a !== c) subs.push({ s: p.s, b: p.b, que: a ? 'El sistema dice que corresponde subsidio; Bienestar no lo tiene' : 'Bienestar lo tiene en subsidio; el sistema no lo alertó' }); });
    } else {
      pares.forEach(function (p) { if (rojo(p.s.alerta)) subs.push({ s: p.s, b: p.b, que: 'Corresponde subsidio según el sistema (el archivo no trae columna de subsidio: verificar)' }); });
    }
    soloSis.forEach(function (s) { if (rojo(s.alerta)) subs.push({ s: s, b: null, que: 'Corresponde subsidio según el sistema y no está en el archivo de Bienestar' }); });
    /* fechas y dias: cada lado por separado */
    var fechas = [];
    var revisar = function (lado, lista) {
      lista.forEach(function (r) {
        if (r.ini && r.fin && r.fin < r.ini) fechas.push({ lado: lado, r: r, que: 'La fecha de fin es anterior a la de inicio' });
        else if (r.ini && r.fin && r.dias !== null && Number(r.dias) !== diasEntre(r.ini, r.fin)) fechas.push({ lado: lado, r: r, que: 'Días = ' + r.dias + ', pero del ' + dmy(r.ini) + ' al ' + dmy(r.fin) + ' son ' + diasEntre(r.ini, r.fin) });
        if (!r.ini) fechas.push({ lado: lado, r: r, que: 'Sin fecha de inicio' });
      });
      var por = {}; lista.forEach(function (r) { if (r.ini && r.fin && r.fin >= r.ini) (por[r.dni] = por[r.dni] || []).push(r); });
      Object.keys(por).forEach(function (dni) {
        var L = por[dni].slice().sort(function (a, b) { return a.ini < b.ini ? -1 : 1; });
        for (var i = 1; i < L.length; i++) {
          var a = L[i - 1], b = L[i];
          if (b.ini <= a.fin && !(a.ini === b.ini && a.fin === b.fin)) fechas.push({ lado: lado, r: b, que: 'Se cruza con otro registro del mismo trabajador (' + dmy(a.ini) + '–' + dmy(a.fin) + ')' });
        }
      });
    };
    revisar('Sistema', sisR.filter(function (s) { return s.fa >= d && s.fa <= h; }));
    revisar('Bienestar', bsR);
    var conDif = {}; difs.forEach(function (x) { conDif[x.s.dni + '|' + x.s.nro] = 1; });
    return { pares: pares, coinciden: pares.length - Object.keys(conDif).length, conDif: Object.keys(conDif).length, difs: difs, soloBs: soloBs, soloSis: soloSis,
      subs: subs, fechas: fechas, ignoradas: ignoradas, nSis: sisR.filter(function (s) { return s.fa >= d && s.fa <= h; }).length, nBs: bsR.length };
  }

  /* ═══ reporte Excel (6 hojas) ═══ */
  function excel(R, d, h, hoja) {
    var X = window.XLSX; if (!X || !X.utils) throw new Error('no se pudo cargar el generador de Excel');
    var wb = X.utils.book_new();
    var add = function (nom, aoa) { var ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = (aoa[0] || []).map(function (c) { return { wch: Math.min(48, Math.max(10, String(c).length + 4)) }; }); X.utils.book_append_sheet(wb, ws, nom); };
    var quien = function (r) { return r ? (r.supervisor || r.usuario || '') : ''; };
    add('Resumen', [['Comparativo con el archivo de Bienestar'], ['Rango', dmy(d) + ' al ' + dmy(h)], ['Hoja del archivo', hoja], ['Generado', new Date().toLocaleString('es-PE')], [],
      ['Atenciones del sistema comparadas', R.nSis], ['Filas del archivo comparadas', R.nBs], ['Filas del archivo no comparadas (otro documento o fuera del rango)', R.ignoradas], [],
      ['Coinciden en todo', R.coinciden], ['Con diferencias', R.conDif], ['Solo en Bienestar (falta registrar en el sistema)', R.soloBs.length], ['Solo en el sistema (falta en el archivo de Bienestar)', R.soloSis.length],
      ['Subsidio que no cuadra', R.subs.length], ['Fechas o días con observación', R.fechas.length]]);
    add('Con diferencias', [['DNI', 'Trabajador', 'N° sistema', 'Fila archivo', 'Cruzado por', 'Campo', 'Sistema', 'Bienestar', 'Registró']].concat(R.difs.map(function (x) {
      return [x.s.dni, x.s.nombre || x.b.nombre, x.s.nro, x.b.fila, x.como, x.campo, /Inicio|Fin/.test(x.campo) ? dmy(x.vs) : x.vs, /Inicio|Fin/.test(x.campo) ? dmy(x.vb) : x.vb, quien(x.s)]; })));
    add('Solo en Bienestar', [['Fila archivo', 'DNI', 'Trabajador', 'Documento', 'F. Inicio Doc.', 'F. Fin Doc.', 'Días', 'Supervisor (archivo)']].concat(R.soloBs.map(function (b) { return [b.fila, b.dni, b.nombre, b.doc, dmy(b.ini), dmy(b.fin), b.dias, b.supervisor]; })));
    add('Solo en el sistema', [['N°', 'Fecha atención', 'DNI', 'Trabajador', 'Documento', 'F. Inicio Doc.', 'F. Fin Doc.', 'Días', 'Registró']].concat(R.soloSis.map(function (s) { return [s.nro, dmy(s.fa), s.dni, s.nombre, s.doc, dmy(s.ini), dmy(s.fin), s.dias, quien(s)]; })));
    add('Subsidio', [['DNI', 'Trabajador', 'N° sistema', 'Fila archivo', 'Qué pasa', 'Alerta del sistema', 'Subsidio en el archivo', 'Registró']].concat(R.subs.map(function (x) { return [x.s.dni, x.s.nombre, x.s.nro, x.b ? x.b.fila : '', x.que, x.s.alerta, x.b ? x.b.alerta : '', quien(x.s)]; })));
    add('Fechas y días', [['Dónde', 'N° / Fila', 'DNI', 'Trabajador', 'Documento', 'F. Inicio Doc.', 'F. Fin Doc.', 'Días', 'Qué revisar', 'Registró']].concat(R.fechas.map(function (x) {
      var r = x.r; return [x.lado, x.lado === 'Sistema' ? r.nro : r.fila, r.dni, r.nombre, r.doc, dmy(r.ini), dmy(r.fin), r.dias, x.que, quien(r)]; })));
    X.writeFile(wb, 'Comparativo_Bienestar_' + d + '_a_' + h + '.xlsx');
  }

  /* ═══ pantalla ═══ */
  function cerrar() { var o = document.getElementById(ID_OV); if (o) o.remove(); }
  function tabla(cab, filas) {
    return '<div style="overflow-x:auto;max-height:46vh;border:1px solid #dbe3f0;border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr>' +
      cab.map(function (c) { return '<th style="position:sticky;top:0;background:#f1f5f9;text-align:left;padding:7px 8px;font-size:11px;text-transform:uppercase;color:#334155">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (filas.length ? filas.slice(0, MAX_VISTA).map(function (f) { return '<tr>' + f.map(function (v) { return '<td style="padding:6px 8px;border-top:1px solid #eef2f7;vertical-align:top">' + v + '</td>'; }).join('') + '</tr>'; }).join('')
        : '<tr><td colspan="' + cab.length + '" style="padding:16px;text-align:center;color:#15803d;font-weight:600">✔ Nada que revisar aquí</td></tr>') +
      '</tbody></table></div>' + (filas.length > MAX_VISTA ? '<div style="font-size:11.5px;color:#475569;margin-top:4px">Se muestran ' + MAX_VISTA + ' de ' + filas.length + '. El Excel trae todas.</div>' : '');
  }
  function vista(R, cual) {
    var q = function (r) { return esc(r ? (r.supervisor || r.usuario || '') : ''); };
    if (cual === 'difs') return tabla(['DNI', 'Trabajador', 'Campo', 'Sistema', 'Bienestar', 'Registró'], R.difs.map(function (x) {
      var f = function (v) { return /Inicio|Fin/.test(x.campo) ? dmy(v) : v; };
      return ['<b>' + esc(x.s.dni) + '</b>', esc(x.s.nombre || x.b.nombre), esc(x.campo), esc(f(x.vs)), '<b style="color:#b45309">' + esc(f(x.vb)) + '</b>', q(x.s)]; }));
    if (cual === 'soloBs') return tabla(['Fila', 'DNI', 'Trabajador', 'Documento', 'Del', 'Al', 'Días'], R.soloBs.map(function (b) { return [b.fila, '<b>' + esc(b.dni) + '</b>', esc(b.nombre), esc(b.doc), dmy(b.ini), dmy(b.fin), esc(b.dias)]; }));
    if (cual === 'soloSis') return tabla(['N°', 'DNI', 'Trabajador', 'Documento', 'Del', 'Al', 'Días', 'Registró'], R.soloSis.map(function (s) { return [esc(s.nro), '<b>' + esc(s.dni) + '</b>', esc(s.nombre), esc(s.doc), dmy(s.ini), dmy(s.fin), esc(s.dias), q(s)]; }));
    if (cual === 'subs') return tabla(['DNI', 'Trabajador', 'Qué pasa', 'Registró'], R.subs.map(function (x) { return ['<b>' + esc(x.s.dni) + '</b>', esc(x.s.nombre), '<span style="color:#6d28d9;font-weight:600">' + esc(x.que) + '</span>', q(x.s)]; }));
    return tabla(['Dónde', 'DNI', 'Trabajador', 'Documento', 'Del', 'Al', 'Días', 'Qué revisar'], R.fechas.map(function (x) { var r = x.r; return [esc(x.lado), '<b>' + esc(r.dni) + '</b>', esc(r.nombre), esc(r.doc), dmy(r.ini), dmy(r.fin), esc(r.dias), esc(x.que)]; }));
  }
  function abrir() {
    if (!puede()) return;
    cerrar();
    var hoy = new Date(), ini = ymdL(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() <= 15 ? 1 : 16));
    var o = document.createElement('div'); o.id = ID_OV;
    o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto;font-family:inherit';
    var inp = 'display:block;width:100%;margin-top:4px;padding:8px;border:1.5px solid #cbd5e1;border-radius:8px;font:inherit;box-sizing:border-box';
    o.innerHTML = '<div role="dialog" aria-label="Comparar con el archivo de Bienestar" style="background:#fff;color:#0f172a;border-radius:14px;max-width:1100px;width:100%;padding:20px 22px;box-shadow:0 20px 50px rgba(0,0,0,.3)">' +
      '<div style="display:flex;align-items:center;gap:10px"><div style="font-weight:800;font-size:17px;flex:1">🔍 Comparar con el archivo de Bienestar</div><button type="button" id="acmpX" aria-label="Cerrar" style="border:0;background:transparent;font-size:20px;cursor:pointer;min-width:44px;min-height:44px">✕</button></div>' +
      '<div style="font-size:12.5px;color:#475569;margin:2px 0 14px">Sube el Excel de Bienestar con los mismos encabezados del «Excel por fechas». Se lee en este equipo: no se sube ni se guarda.</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;align-items:end">' +
      '<label style="font-size:12px;font-weight:700">Desde<input type="date" id="acmpD" style="' + inp + '"></label>' +
      '<label style="font-size:12px;font-weight:700">Hasta<input type="date" id="acmpH" style="' + inp + '"></label>' +
      '<label style="font-size:12px;font-weight:700">Archivo de Bienestar (.xlsx)<input type="file" id="acmpF" accept=".xlsx,.xls,.xlsm,.csv" style="' + inp + '"></label></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:10px 0 4px;font-size:12.5px">' +
      '<span>Atajo: <button type="button" data-q="1" style="font:inherit;font-size:12px;border:1px solid #cbd5e1;background:#fff;border-radius:7px;padding:4px 9px;cursor:pointer">1ª quincena</button> <button type="button" data-q="2" style="font:inherit;font-size:12px;border:1px solid #cbd5e1;background:#fff;border-radius:7px;padding:4px 9px;cursor:pointer">2ª quincena</button> <button type="button" data-q="m" style="font:inherit;font-size:12px;border:1px solid #cbd5e1;background:#fff;border-radius:7px;padding:4px 9px;cursor:pointer">Mes</button></span>' +
      '<label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="acmpT"> Comparar todos los documentos (no solo descansos, CITT, maternidad y SCTR)</label>' +
      '<span style="flex:1"></span><button type="button" id="acmpSi" style="padding:10px 18px;border:0;background:#0a2463;color:#fff;border-radius:9px;font:inherit;font-weight:800;cursor:pointer;min-height:44px">▶ Comparar</button></div>' +
      '<div id="acmpMsg" role="status" style="min-height:18px;font-size:12.5px;font-weight:600;color:#475569;margin:6px 0"></div><div id="acmpRes"></div></div>';
    document.body.appendChild(o);
    var D = o.querySelector('#acmpD'), H = o.querySelector('#acmpH'), F = o.querySelector('#acmpF'), T = o.querySelector('#acmpT'), M = o.querySelector('#acmpMsg'), SI = o.querySelector('#acmpSi'), RES = o.querySelector('#acmpRes');
    D.value = ini; H.value = ymdL(hoy);
    var di = function (t, c) { M.textContent = t; M.style.color = c || '#475569'; };
    o.querySelector('#acmpX').onclick = cerrar;
    Array.prototype.forEach.call(o.querySelectorAll('button[data-q]'), function (b) {
      b.onclick = function () {
        var base = D.value ? new Date(D.value + 'T12:00:00') : new Date(), y = base.getFullYear(), m = base.getMonth(), fm = new Date(y, m + 1, 0).getDate(), q = b.getAttribute('data-q');
        D.value = ymdL(new Date(y, m, q === '2' ? 16 : 1)); H.value = ymdL(new Date(y, m, q === '1' ? 15 : fm));
      };
    });
    SI.onclick = async function () {
      var d = D.value, h = H.value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{4}-\d{2}-\d{2}$/.test(h) || d > h) return di('Elige un rango de fechas válido.', '#b91c1c');
      if (diasEntre(d, h) > 92) return di('El rango máximo es de 3 meses.', '#b91c1c');
      if (!F.files || !F.files[0]) return di('Elige el archivo de Bienestar.', '#b91c1c');
      SI.disabled = true; SI.style.opacity = '.6'; RES.innerHTML = '';
      try {
        di('Leyendo el archivo…');
        var A = await leerArchivo(F.files[0]);
        if (!A.filas.length) throw new Error('el archivo no tiene filas con DNI.');
        di('Trayendo las atenciones del sistema…');
        var sis = await traer(masDias(d, -MARGEN), masDias(h, MARGEN), function (n, t) { di('Trayendo las atenciones del sistema… ' + n + ' de ' + t); });
        var R = comparar(sis, A.filas, A.campos, d, h, T.checked);
        window._rlCompararUltimo = { R: R, d: d, h: h, hoja: A.hoja };
        di('✅ Listo: ' + R.nSis + ' atenciones del sistema y ' + R.nBs + ' filas del archivo (hoja «' + A.hoja + '») del ' + dmy(d) + ' al ' + dmy(h) + '.' + (R.ignoradas ? ' ' + R.ignoradas + ' filas del archivo no se compararon (otro documento o fuera del rango).' : ''), '#15803d');
        var kp = function (n, t, col, borde, cual) { return '<button type="button" data-v="' + cual + '" style="text-align:left;background:#fff;border:1.5px solid ' + borde + ';border-radius:11px;padding:9px 11px;cursor:pointer;font:inherit;min-height:44px"><b style="display:block;font-size:22px;color:' + col + '">' + n + '</b><span style="font-size:11.5px;color:#334155">' + t + '</span></button>'; };
        RES.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:6px 0 10px">' +
          '<div style="border:1.5px solid #bbf7d0;border-radius:11px;padding:9px 11px"><b style="display:block;font-size:22px;color:#15803d">' + R.coinciden + '</b><span style="font-size:11.5px;color:#334155">✔ Coinciden en los datos</span></div>' +
          kp(R.conDif, '≠ Con diferencias', '#b45309', '#fde68a', 'difs') + kp(R.soloBs.length, 'Solo en Bienestar (no registrado)', '#b91c1c', '#fecaca', 'soloBs') +
          kp(R.soloSis.length, 'Solo en el sistema', '#b91c1c', '#fecaca', 'soloSis') + kp(R.subs.length, 'Subsidio que no cuadra', '#6d28d9', '#ddd6fe', 'subs') + kp(R.fechas.length, 'Fechas o días con observación', '#0a2463', '#dbe3f0', 'fechas') +
          '</div><div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button type="button" id="acmpXls" style="padding:9px 14px;border:0;background:#15803d;color:#fff;border-radius:9px;font:inherit;font-weight:800;cursor:pointer;min-height:44px">📥 Descargar reporte Excel (6 hojas)</button></div><div id="acmpVista"></div>';
        var V = RES.querySelector('#acmpVista'), poner = function (c) { V.innerHTML = vista(R, c); Array.prototype.forEach.call(RES.querySelectorAll('button[data-v]'), function (b) { b.style.boxShadow = b.getAttribute('data-v') === c ? '0 0 0 3px #bfdbfe' : 'none'; }); };
        Array.prototype.forEach.call(RES.querySelectorAll('button[data-v]'), function (b) { b.onclick = function () { poner(b.getAttribute('data-v')); }; });
        poner(R.conDif ? 'difs' : R.soloBs.length ? 'soloBs' : R.soloSis.length ? 'soloSis' : R.subs.length ? 'subs' : 'fechas');
        RES.querySelector('#acmpXls').onclick = function () { try { excel(R, d, h, A.hoja); } catch (e) { di('No se pudo generar el Excel: ' + e.message, '#b91c1c'); } };
      } catch (e) {
        di('No se pudo comparar: ' + (e && e.name === 'AbortError' ? 'el servidor tardó demasiado' : (e && e.message) || 'error'), '#b91c1c');
      } finally { SI.disabled = false; SI.style.opacity = '1'; }
    };
  }
  function poner() {
    try {
      var b = document.getElementById(ID_BTN);
      if (!puede()) { if (b) b.remove(); return; }
      if (b) return;
      var ref = document.getElementById('btnAtExcelFechas') || document.querySelector('#sec-atenciones button[onclick="exportarAtenciones()"]'); if (!ref) return;
      b = document.createElement('button'); b.type = 'button'; b.id = ID_BTN; b.className = ref.className; b.textContent = '🔍 Comparar con Bienestar';
      b.title = 'Cruza el Excel de Bienestar con las atenciones registradas en un rango (cierre de quincena)';
      b.style.cssText = 'background:#6d28d9'; b.onclick = abrir;
      ref.parentNode.insertBefore(b, ref.nextSibling);
    } catch (e) {}
  }
  var n = 0, t = setInterval(function () { poner(); if (++n > 40) clearInterval(t); }, 1500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poner); else poner();
  window._rlComparar = { abrir: abrir, comparar: comparar, mapear: mapear, fecha: fecha, leerArchivo: leerArchivo };
  console.log('[_AT_COMPARAR_V1] listo');
})();
