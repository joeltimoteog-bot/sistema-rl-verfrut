/* dashboard.html · bloque 11 (antes en la linea 11264) · extraido el 24-oct-2026 sin cambios (_MODULAR_V1) */

/* ═══════════════════════════════════════════════════════════════════════════
   _NRO_LICENCIA_V1 (25-ago-2026) — Campo "N° de licencia"
   ---------------------------------------------------------------------------
   REGLA (definida por el area): lleva numero de licencia todo lo que sea
   MATERNIDAD, ENFERMEDAD o ACCIDENTE, y los CITT. El certificado medico
   particular (CMP) NO lleva numero, asi que ahi el campo ni se muestra.

   El campo aparece SOLO cuando el documento elegido lo requiere, y en ese caso
   es obligatorio: si falta, sale en el MISMO aviso donde ya salen el DNI, el
   nombre y el documento, para que el usuario vea de una vez todo lo que le
   falta completar.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';

/* Palabras que obligan el numero de licencia.
   _ATENCION_V3 (25-ago-2026): por indicacion de Joel, el certificado medico
   particular (CMP) y el odontologico (COP) TAMBIEN piden numero. Antes estaban
   como excepcion; la lista de excepciones queda vacia. */
var LIC_PALABRAS  = ['CITT', 'CMP', 'ODONTOLOG', 'MATERNIDAD', 'ENFERMEDAD', 'ACCIDENTE', 'DESCANSO MEDICO'];   /* _AT_TIPO_LIC_V1: + DESCANSO MEDICO (ahora es un solo documento) */
var LIC_EXCEPCION = ['FALLECIMIENTO', 'DEFUNCION', 'ENFERMEDAD GRAVE', 'PATERNIDAD'];   /* _LIC_FORMATO_V1 (10-dic-2026, Bienestar / Joel): estas licencias NO llevan N° de licencia (se sustentan con certificado del familiar o acta) */

function _norm(s) {
  return String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function _licenciaObligatoria(doc) {
  try {
    var t = _norm(doc);
    if (!t) return false;
    /* _LIC_FORMATO_V1: "35 DESCANSO MEDICO" con Tipo de licencia PATERNIDAD o ENFERMEDAD GRAVE tampoco lleva numero */
    try { if (t.indexOf('DESCANSO MEDICO') >= 0 && window._atTipoLicValor) { var tl = _norm(window._atTipoLicValor()); if (tl.indexOf('PATERNIDAD') >= 0 || tl.indexOf('ENFERMEDAD GRAVE') >= 0) return false; } } catch (eT) {}
    for (var i = 0; i < LIC_EXCEPCION.length; i++) {
      if (t.indexOf(LIC_EXCEPCION[i]) >= 0) return false;
    }
    for (var j = 0; j < LIC_PALABRAS.length; j++) {
      if (t.indexOf(LIC_PALABRAS[j]) >= 0) return true;
    }
    return false;
  } catch (e) { return false; }
}
window._licenciaObligatoria = _licenciaObligatoria;

/* Crea el campo una sola vez, justo debajo del buscador de documento */
function _crearCampoLicencia() {
  if (document.getElementById('at_nlic')) return;
  var ref = document.getElementById('at_doc_wrap') || document.getElementById('at_doc_txt');
  if (!ref) return;
  var cont = ref.parentNode;
  if (!cont) return;

  var caja = document.createElement('div');
  caja.id = 'at_nlic_wrap';
  caja.className = 'fc';
  caja.style.cssText = 'display:none;margin-top:10px';
  caja.innerHTML =
    '<label>N° de licencia <span style="color:#dc2626">*</span></label>' +
    '<input type="text" id="at_nlic" placeholder="N° de la licencia / CITT" autocomplete="off">' +
    '<div id="at_nlic_ayuda" style="font-size:11.5px;color:#7c2d12;background:#fff7ed;' +
    'border:1px solid #fed7aa;border-radius:7px;padding:6px 9px;margin-top:5px;line-height:1.5">' +
    '⚠️ Este documento lleva número de licencia. Es obligatorio para poder guardar.</div>';
  cont.appendChild(caja);
}

function _refrescarCampoLicencia() {
  try {
    _crearCampoLicencia();
    var caja = document.getElementById('at_nlic_wrap');
    var inp  = document.getElementById('at_nlic');
    if (!caja || !inp) return;

    var txt = document.getElementById('at_doc_txt');
    var ocu = document.getElementById('at_doc');
    var doc = String((txt && txt.value) || (ocu && ocu.value) || '').trim();

    if (_licenciaObligatoria(doc)) {
      caja.style.display = '';
      inp.setAttribute('required', 'required');
    } else {
      caja.style.display = 'none';
      inp.removeAttribute('required');
      inp.value = '';                 // que no se cuele el numero de otro documento
    }
  } catch (e) {}
}
window._refrescarCampoLicencia = _refrescarCampoLicencia;

/* Se recalcula cada vez que se toca el documento */
var _autoOrig2 = window.autoResponsable;
if (typeof _autoOrig2 === 'function') {
  window.autoResponsable = function () {
    var r = _autoOrig2.apply(this, arguments);
    try { _refrescarCampoLicencia(); } catch (e) {}
    return r;
  };
}
['input', 'change', 'blur'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    try {
      if (e.target && (e.target.id === 'at_doc_txt' || e.target.id === 'at_doc')) _refrescarCampoLicencia();
    } catch (x) {}
  }, true);
});

/* Al abrir el formulario y tras limpiarlo */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', _refrescarCampoLicencia);
} else {
  _refrescarCampoLicencia();
}
setTimeout(_refrescarCampoLicencia, 1200);
setTimeout(_refrescarCampoLicencia, 3500);

/* ═══ _LIC_FORMATO_V1 (10-dic-2026, pedido de Bienestar Social, aprobado por Joel) ═══
   Cantidad de digitos del N° de licencia segun el tipo:
     CITT (01, 03 o "Autorizado por: ESSALUD") = 17 caracteres A-278-00015617-26 (11-dic, antes 14 digitos) · CMP (04, 05, 29 o "Autorizado por: CMP") = 7 digitos
     COP / odontologico (06, 07 o "Autorizado por: COP") = 6 digitos, o 1 letra + 6 digitos.
   Si no se sabe el tipo (Autorizado por vacio u OTRO) no se exige formato, como antes.
   Solo se valida en atenciones NUEVAS o si el numero se cambia al editar: lo ya guardado no se toca.
   No se valida EN PROCESO (ahi el numero no se pide). Apagar en un navegador: localStorage.rl_lic_formato = 'off'. */
var FORMATOS = {
  /* _LIC_CITT17_V1 (11-dic-2026, pedido de Joel con un CITT real): letra-3-8-2 = 17 caracteres con guiones, p. ej. A-278-00015617-26 */
  CITT: { re: /^[A-Z]-\d{3}-\d{8}-\d{2}$/, max: 17, txt: '17 caracteres: letra-3-8-2 dígitos con guiones', ej: 'Ej.: A-278-00015617-26' },
  CMP:  { re: /^\d{7}$/,  max: 7,  txt: '7 dígitos',  ej: 'Ej.: 1234567' },
  COP:  { re: /^([A-Z]\d{6}|\d{6})$/, max: 7, txt: '6 dígitos, o 1 letra + 6 dígitos', ej: 'Ej.: 123456 o A123456' }
};
function _formatoApagado() { try { return localStorage.getItem('rl_lic_formato') === 'off'; } catch (e) { return false; } }
function _claseLicencia() {
  var txt = document.getElementById('at_doc_txt'), ocu = document.getElementById('at_doc');
  var d = ' ' + _norm((txt && txt.value) || (ocu && ocu.value) || '') + ' ';
  if (d.indexOf('CITT') >= 0) return 'CITT';
  if (/[^A-Z]CMP[^A-Z]/.test(d)) return 'CMP';
  if (d.indexOf('ODONTOLOG') >= 0 || /[^A-Z]COP[^A-Z]/.test(d)) return 'COP';
  var a = _norm((document.getElementById('at_autoriz') || {}).value || '');
  if (a === 'ESSALUD') return 'CITT';
  if (a === 'CMP') return 'CMP';
  if (a === 'COP') return 'COP';
  return '';
}
var _editVisto = null;
function _seControla() {
  var inp = document.getElementById('at_nlic'); if (!inp) return false;
  var ed = String((document.getElementById('at_nro_edit') || {}).value || '').trim();
  if (!ed) return true;                                  /* atencion nueva */
  return String(inp.value || '').trim() !== String(inp.dataset.orig || '').trim();   /* al editar: solo si cambio el numero */
}
function _licNumeroOk() {
  var inp = document.getElementById('at_nlic'); var v = String((inp && inp.value) || '').trim();
  if (_formatoApagado()) return !!v;
  var c = _claseLicencia(), f = FORMATOS[c];
  if (!f || !_seControla()) return !!v;
  return f.re.test(v.toUpperCase());
}
window._licNumeroOk = _licNumeroOk;
window._licClase = _claseLicencia;
function _pintarAyuda() {
  try {
    var inp = document.getElementById('at_nlic'), ay = document.getElementById('at_nlic_ayuda'); if (!inp || !ay) return;
    var c = _claseLicencia(), f = FORMATOS[c], v = String(inp.value || '').trim().toUpperCase();
    if (_formatoApagado() || !f) { inp.removeAttribute('maxlength'); inp.placeholder = 'N° de la licencia / CITT'; ay.innerHTML = '⚠️ Este documento lleva número de licencia. Es obligatorio para poder guardar.'; ay.style.color = '#7c2d12'; ay.style.background = '#fff7ed'; ay.style.borderColor = '#fed7aa'; return; }
    inp.setAttribute('maxlength', String(f.max)); inp.placeholder = f.ej;
    var lleva = c === 'COP' ? v.replace(/^[A-Z]/, '').length : v.length;
    var ok = f.re.test(v), msg, col, bg, bd;
    if (!v) { msg = '⚠️ ' + c + ': obligatorio · ' + f.txt; col = '#7c2d12'; bg = '#fff7ed'; bd = '#fed7aa'; }
    else if (ok || !_seControla()) { msg = '✓ ' + c + ' correcto (' + f.txt + ')'; col = '#0F6B3A'; bg = '#E4F4EA'; bd = '#A7E3BF'; }
    else { msg = '✕ ' + c + ': debe tener ' + f.txt + ' · lleva ' + lleva; col = '#B42318'; bg = '#FEF3F2'; bd = '#FECDCA'; }
    ay.textContent = msg; ay.style.color = col; ay.style.background = bg; ay.style.borderColor = bd;
  } catch (e) {}
}
window._licPintarAyuda = _pintarAyuda;
/* _LIC_CITT17_V1: arma el CITT como A-278-00015617-26 (una letra al inicio, luego 3, 8 y 2 digitos) */
function _citt(v) {
  v = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  var l = /^[A-Z]/.test(v) ? v.charAt(0) : '', d = v.slice(l ? 1 : 0).replace(/\D/g, '').slice(0, 13), p = [];
  if (d.length) p.push(d.slice(0, 3));
  if (d.length > 3) p.push(d.slice(3, 11));
  if (d.length > 11) p.push(d.slice(11, 13));
  return l + (l && p.length ? '-' : '') + p.join('-');
}
window._licCitt = _citt;
/* solo numeros (COP: una letra al inicio) y largo maximo segun el tipo */
document.addEventListener('input', function (e) {
  try {
    if (!e.target || e.target.id !== 'at_nlic' || _formatoApagado()) { if (e.target && (e.target.id === 'at_doc_txt' || e.target.id === 'at_autoriz')) _pintarAyuda(); return; }
    var c = _claseLicencia(), f = FORMATOS[c];
    if (f) {
      var v = String(e.target.value || '').toUpperCase(), n;
      if (c === 'CITT') n = _citt(v);   /* _LIC_CITT17_V1: los guiones se ponen solos */
      else n = c === 'COP' ? v.replace(/[^A-Z0-9]/g, '').replace(/^([A-Z]?)(.*)$/, function (m, l, r) { return l + r.replace(/\D/g, ''); }) : v.replace(/\D/g, '');
      n = n.slice(0, f.max);
      if (n !== e.target.value) e.target.value = n;
    }
    _pintarAyuda();
  } catch (x) {}
}, true);
document.addEventListener('change', function (e) { try { if (e.target && (e.target.id === 'at_autoriz' || e.target.id === 'at_doc_txt' || e.target.id === 'at_doc' || e.target.id === 'at_est')) _pintarAyuda(); } catch (x) {} }, true);
/* al abrir una atencion para editar se recuerda el numero guardado (no se le exige el formato nuevo).
   Se engancha a editarAt / abrirAt (momento exacto); el sondeo de abajo queda solo como respaldo. */
function _recordarOrig() {
  try {
    var ed = String((document.getElementById('at_nro_edit') || {}).value || '').trim(), inp = document.getElementById('at_nlic');
    if (!inp) return;
    _editVisto = ed; _tecleado = false; inp.dataset.orig = ed ? String(inp.value || '') : ''; inp.dataset.ult = String(inp.value || ''); _pintarAyuda();
  } catch (e) {}
}
function _engancharEdicion() {
  ['editarAt', 'abrirAt'].forEach(function (fn) {
    var o = window[fn];
    if (typeof o !== 'function' || o._licFmt) return;
    var w = function () {
      var r = o.apply(this, arguments); _recordarOrig();
      /* el formulario se llena un instante despues: se vuelve a recordar, salvo que el usuario ya este escribiendo el numero */
      var tarde = function () { if (!_tecleado) _recordarOrig(); };
      [150, 400, 900, 1600].forEach(function (ms) { setTimeout(tarde, ms); });
      try { if (r && typeof r.then === 'function') r.then(tarde, function () {}); } catch (e) {}
      return r;
    };
    w._licFmt = true; window[fn] = w;
  });
}
_engancharEdicion(); setTimeout(_engancharEdicion, 1500); setTimeout(_engancharEdicion, 4000);
/* _LIC_FORMATO_V1b: si el NUMERO cambia sin que el usuario haya escrito (lo puso el sistema al abrir la edicion,
   aunque sea tarde), ese es el numero guardado: se recuerda. No depende de tiempos fijos. */
var _tecleado = false;
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'at_nlic' && e.isTrusted !== false) _tecleado = true; }, true);
document.addEventListener('keydown', function (e) { if (e.target && e.target.id === 'at_nlic') _tecleado = true; }, true);
setInterval(function () {
  try {
    var ed = String((document.getElementById('at_nro_edit') || {}).value || '').trim(), inp = document.getElementById('at_nlic');
    if (!inp) return;
    var val = String(inp.value || '');
    if (ed !== _editVisto) { _editVisto = ed; _tecleado = false; inp.dataset.orig = ed ? val : ''; inp.dataset.ult = val; _pintarAyuda(); return; }
    if (val !== (inp.dataset.ult || '')) {
      if (ed && !_tecleado) inp.dataset.orig = val;
      inp.dataset.ult = val; _pintarAyuda();
    }
  } catch (e) {}
}, 250);
/* al guardar: si el numero no tiene la cantidad de digitos, no se guarda y se avisa (antes de cualquier otro paso) */
document.addEventListener('click', function (e) {
  try {
    var b = e.target && e.target.closest ? e.target.closest('#btnGuardarAt') : null; if (!b || _formatoApagado()) return;
    var txt = document.getElementById('at_doc_txt'), ocu = document.getElementById('at_doc');
    var doc = String((txt && txt.value) || (ocu && ocu.value) || '').trim();
    if (!(typeof window._licenciaObligatoria === 'function' && window._licenciaObligatoria(doc))) return;
    var inp = document.getElementById('at_nlic'); if (!inp || !String(inp.value || '').trim()) return;   /* vacio: lo avisa la validacion de siempre */
    if (_licNumeroOk()) return;
    e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
    var f = FORMATOS[_claseLicencia()];
    _pintarAyuda(); inp.focus(); inp.style.borderColor = '#ef4444'; setTimeout(function () { inp.style.borderColor = ''; }, 2500);
    var m = 'N° de licencia: ' + _claseLicencia() + ' debe tener ' + (f ? f.txt : 'el formato correcto');
    if (typeof mostrarToast === 'function') mostrarToast(m, 'error'); else rlAvisar(m);
  } catch (x) {}
}, true);

})();
