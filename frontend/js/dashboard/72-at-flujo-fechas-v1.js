/* ═══════════════════════════════════════════════════════════════════════════
   _AT_FLUJO_FECHAS_V1 (10-dic-2026, pedido de Joel / Bienestar) — Nueva atencion
   1) ENTER EN ORDEN: al elegir el documento, el cursor ya no salta directo a "Fecha inicio doc."
      Pasa primero por los campos que ese documento pide y que estan vacios:
        N° de licencia (si aplica) -> Tipo de licencia (si aparece y esta vacio) -> Parentesco (si aplica y esta vacio)
        -> Fecha inicio doc. -> Fecha termino doc. -> Estado (como siempre).
   2) FECHAS DEL DOCUMENTO: si la fecha de termino es ANTERIOR a la de inicio (ej. 30/11/2026 al 02/11/2026)
      se marcan las dos en rojo, se avisa con las dos fechas, se borra el contador de dias (antes se quedaba
      con el numero anterior) y NO deja guardar hasta corregirlo.
   Solo presentacion y validacion en pantalla: no cambia como se guarda. Apagar en un navegador:
   localStorage.rl_at_flujo = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._AT_FLUJO_FECHAS_V1) return; window._AT_FLUJO_FECHAS_V1 = true;
  function apagado() { try { return localStorage.getItem('rl_at_flujo') === 'off'; } catch (e) { return false; } }
  var $ = function (id) { return document.getElementById(id); };
  function visible(el) { return !!(el && el.offsetParent !== null && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden'); }
  function vacio(el) { return !String((el && el.value) || '').trim(); }

  /* ── 1) Enter en orden ─────────────────────────────────────────────────── */
  /* campos que van entre el documento y la fecha de inicio, en orden */
  function pendientes() {
    var out = [];
    var nl = $('at_nlic'); if (visible(nl)) out.push(nl);
    var tl = $('at_tlic2'); if (visible(tl) && vacio(tl)) out.push(tl);
    var pa = $('at_parentesco'); if (visible(pa) && vacio(pa)) out.push(pa);
    out.push($('at_fid'));
    return out.filter(Boolean);
  }
  function siguienteDe(id) {
    var L = pendientes();
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i + 1] || $('at_fid');
    return $('at_fid');
  }
  var desdeDoc = 0;   /* momento en que se eligio el documento: el foco que el sistema manda a "Fecha inicio" se redirige */
  function marcarDoc() { desdeDoc = Date.now(); }
  function envolver() {
    ['_selectAtDoc', '_selCGTipo'].forEach(function (fn) {
      var o = window[fn];
      if (typeof o !== 'function' || o._atFlujo) return;
      var w = function () { marcarDoc(); return o.apply(this, arguments); };
      w._atFlujo = true; window[fn] = w;
    });
  }
  envolver(); setTimeout(envolver, 1500); setTimeout(envolver, 4000);
  /* Enter en el documento con la lista cerrada y el documento ya elegido: tambien cuenta */
  document.addEventListener('keydown', function (e) {
    if (apagado() || e.key !== 'Enter' || !e.target) return;
    var id = e.target.id;
    if (id === 'at_doc_txt') { marcarDoc(); return; }
    if (id === 'at_tlic2' || id === 'at_nlic' || id === 'at_parentesco' || id === 'at_tlic2_otro') {
      e.preventDefault();
      var nx = siguienteDe(id === 'at_tlic2_otro' ? 'at_tlic2' : id);
      if (nx) setTimeout(function () { try { nx.focus(); } catch (x) {} }, 0);
    }
  }, true);
  document.addEventListener('focusin', function (e) {
    if (apagado() || !e.target || e.target.id !== 'at_fid') return;
    if (!desdeDoc || Date.now() - desdeDoc > 700) return;
    desdeDoc = 0;
    /* se espera un instante: los campos del documento (licencia, tipo, parentesco) aparecen u ocultan justo ahora */
    var poner = function () {
      try {
        var primero = pendientes()[0] || $('at_fid');
        var act = document.activeElement;
        /* solo si el cursor esta en Fecha inicio o quedo suelto (otro codigo de la pantalla lo suelta al ocultar campos) */
        if (act === primero) return;
        if (!act || act === document.body || act.id === 'at_fid' || !visible(act)) primero.focus();
      } catch (x) {}
    };
    setTimeout(poner, 60); setTimeout(poner, 250); setTimeout(poner, 600);
  }, true);

  /* ── 2) Fechas del documento ───────────────────────────────────────────── */
  function fmt(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; }
  function fechasMal() {
    var fi = String(($('at_fid') || {}).value || ''), ff = String(($('at_ftd') || {}).value || '');
    return !!(fi && ff && ff < fi);
  }
  window._atFechasDocOk = function () { return apagado() || !fechasMal(); };
  function aviso() {
    var a = $('at_fechas_aviso');
    if (!a) {
      var ftd = $('at_ftd'); var fc = ftd ? ftd.closest('.fc') || ftd.parentNode : null; if (!fc) return null;
      a = document.createElement('div'); a.id = 'at_fechas_aviso'; a.setAttribute('role', 'alert');
      a.style.cssText = 'display:none;margin-top:4px;font-size:11.5px;line-height:1.35;padding:5px 8px;border-radius:6px;color:#B42318;background:#FEF3F2;border:1px solid #FECDCA';
      fc.appendChild(a);
    }
    return a;
  }
  function revisar() {
    if (apagado()) return;
    var fi = $('at_fid'), ff = $('at_ftd'), di = $('at_dias'), a = aviso();
    if (!fi || !ff) return;
    if (fechasMal()) {
      fi.style.borderColor = '#B42318'; ff.style.borderColor = '#B42318';
      if (di) di.value = '';
      if (a) { a.textContent = '⚠️ La fecha de término (' + fmt(ff.value) + ') es anterior a la de inicio (' + fmt(fi.value) + '). Revisa las fechas del descanso: así no se puede guardar.'; a.style.display = 'block'; }
    } else {
      fi.style.borderColor = ''; ff.style.borderColor = '';
      if (a) a.style.display = 'none';
    }
  }
  window._atRevisarFechas = revisar;
  ['change', 'input', 'blur'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (e.target && (e.target.id === 'at_fid' || e.target.id === 'at_ftd')) setTimeout(revisar, 0); }, true);
  });
  /* al abrir una atencion nueva o editar, se limpia o se revisa el aviso */
  ['abrirAt', 'editarAt'].forEach(function (fn) {
    var hook = function () {
      var o = window[fn]; if (typeof o !== 'function' || o._atFechas) return;
      var w = function () { var r = o.apply(this, arguments); setTimeout(revisar, 300); return r; };
      w._atFechas = true; window[fn] = w;
    };
    hook(); setTimeout(hook, 1500); setTimeout(hook, 4000);
  });
  /* ── 3) Control al guardar por CUALQUIER via (boton o Enter en Observaciones, que llama guardarAt directo):
        fechas al reves o N° de licencia sin la cantidad de digitos (_LIC_FORMATO_V1) -> no se guarda ── */
  function puedeGuardar() {
    if (apagado()) return true;
    if (fechasMal()) {
      revisar(); var ff = $('at_ftd'); if (ff) ff.focus();
      if (typeof mostrarToast === 'function') mostrarToast('Fechas del documento: la fecha de término es anterior a la de inicio', 'error');
      return false;
    }
    try {
      var doc = String((($('at_doc_txt') || {}).value) || (($('at_doc') || {}).value) || '').trim(), nl = $('at_nlic');
      if (nl && String(nl.value || '').trim() && typeof window._licenciaObligatoria === 'function' && window._licenciaObligatoria(doc) && typeof window._licNumeroOk === 'function' && !window._licNumeroOk()) {
        try { if (window._licPintarAyuda) window._licPintarAyuda(); } catch (x) {}
        nl.focus();
        var c = window._licClase ? window._licClase() : '';
        if (typeof mostrarToast === 'function') mostrarToast('N° de licencia: ' + (c || 'el número') + ' no tiene la cantidad de dígitos correcta', 'error');
        return false;
      }
    } catch (e) {}
    return true;
  }
  window._atPuedeGuardar = puedeGuardar;
  function envolverGuardar() {
    var o = window.guardarAt;
    if (typeof o !== 'function' || o._atFlujoG) return;
    var w = function () { if (!puedeGuardar()) return; return o.apply(this, arguments); };
    w._atFlujoG = true; window.guardarAt = w;
  }
  envolverGuardar(); setTimeout(envolverGuardar, 2500); setTimeout(envolverGuardar, 6000);
  /* si otro modulo envuelve guardarAt despues, se vuelve a poner este control por fuera */
  setInterval(envolverGuardar, 3000);

  /* al guardar: con fechas al reves no se guarda (antes de cualquier otro paso) */
  document.addEventListener('click', function (e) {
    try {
      var b = e.target && e.target.closest ? e.target.closest('#btnGuardarAt') : null;
      if (!b || apagado() || !fechasMal()) return;
      e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
      revisar();
      var ff = $('at_ftd'); if (ff) ff.focus();
      var m = 'Fechas del documento: la fecha de término es anterior a la de inicio';
      if (typeof mostrarToast === 'function') mostrarToast(m, 'error');
    } catch (x) {}
  }, true);
})();
