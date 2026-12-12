/* ═══════════════════════════════════════════════════════════════════════════
   sede-modulo.js — _SEDE_MODULO_V1 (12-dic-2026, decisión de Joel)
   SEDE EN LAS PÁGINAS DE MÓDULO (Horas, Capacitaciones, Mantenimiento, Estadísticas…)
   ---------------------------------------------------------------------------
   Antes solo el panel principal tenía el selector de sede. En las páginas de módulo, quien ve
   las dos sedes veía siempre todo y no podía cambiar de sede sin volver al panel. Ahora:
     · Quien ve las dos sedes (jtimoteo y alcance General) tiene aquí el mismo selector
       (Sede: Ambas / Piura / Olmos). Usa la misma elección del panel (RLSedeVista, sede-vista.js):
       lo que elige en un lado vale en el otro. Al cambiar, la página se recarga con esa sede.
     · Quien es de una sola sede ve la etiqueta de su sede (no puede cambiarla).
   La sede la decide el servidor (auth/sso -> sede); aquí solo se muestra. Necesita sede-vista.js,
   que es quien envía la sede elegida en cada consulta.
   Apagar en un equipo: localStorage.rl_sede_modulo = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  try { if (localStorage.getItem('rl_sede_modulo') === 'off') return; } catch (e) {}
  if (window.RLSedeModulo) return;
  var NOMBRE = { PIURA: 'Piura', OLMOS: 'Olmos' };
  function usuario() { try { var u = JSON.parse(sessionStorage.getItem('user') || 'null'); return u && u.usuario ? String(u.usuario).toLowerCase() : ''; } catch (e) { return ''; } }
  function lugar() {
    var tb = document.querySelector('.topbar');
    if (!tb) { var m = document.querySelector('[data-sede-modulo]'); return m ? { padre: m, antes: m.firstChild } : null; }   /* _SEDE_KPI_V1 (12-dic): paginas sin .topbar (KPIs) marcan el lugar con data-sede-modulo */
    var u = tb.querySelector('.topbar-user'); if (u) return { padre: tb, antes: u };
    var r = tb.querySelector('.tb-r'); if (r) return { padre: r, antes: r.firstChild };
    return { padre: tb, antes: null };
  }
  function dibujar(real) {
    try {
      var viejo = document.getElementById('sedeModCtl'); if (viejo) viejo.remove();
      var L = lugar(); if (!L) return false;
      var el;
      if (real === 'TODO' && window.RLSedeVista) {
        el = document.createElement('select'); el.title = 'Sede que quieres ver';
        [['', 'Sede: Ambas'], ['PIURA', 'Sede: Piura'], ['OLMOS', 'Sede: Olmos']].forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; el.appendChild(op); });
        el.value = window.RLSedeVista.get();
        el.addEventListener('change', function () { window.RLSedeVista.set(el.value); });   /* recarga la página con la sede elegida */
        el.style.cursor = 'pointer';
      } else if (NOMBRE[real]) {
        el = document.createElement('span'); el.textContent = 'Sede ' + NOMBRE[real]; el.title = 'Tu sede';
        try { if (window.RLSedeVista && window.RLSedeVista.get()) sessionStorage.removeItem('rl_sede_vista'); } catch (e) {}   /* una sola sede: no hay elección que valga */
      } else return false;
      el.id = 'sedeModCtl';
      var olmos = real === 'OLMOS' || (real === 'TODO' && el.value === 'OLMOS');
      /* con «important»: las hojas de estilo de cada módulo agrandan todos los <select> (ancho completo, letra grande) */
      var E = { 'flex': '0 0 auto', 'width': 'auto', 'min-width': '0', 'max-width': '160px', 'height': 'auto', 'margin': '0 8px', 'padding': '4px 10px', 'border-radius': '999px', 'font-size': '11.5px', 'font-weight': '700', 'line-height': '1.3',
        'white-space': 'nowrap', 'box-shadow': 'none', 'border': '1px solid ' + (olmos ? '#fdba74' : '#bae6fd'), 'background': olmos ? '#ffedd5' : '#e0f2fe', 'color': olmos ? '#9a3412' : '#075985' };
      Object.keys(E).forEach(function (k) { el.style.setProperty(k, E[k], 'important'); });
      L.padre.insertBefore(el, L.antes);
      return true;
    } catch (e) { return false; }
  }
  function iniciar() {
    var u = usuario(); if (!u) return;
    var real = '';
    try { var g = JSON.parse(sessionStorage.getItem('rl_sede_real') || 'null'); if (g && g.u === u) real = String(g.s || ''); } catch (e) {}
    if (real) { dibujar(real); return; }
    var tk = ''; try { tk = sessionStorage.getItem('rl_token') || ''; } catch (e) {}
    if (!tk) return;
    fetch('https://rl-fn-verfrut.azurewebsites.net/api/auth/sso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'sesion', token: tk }) })   /* azure-token.js lo dirige a Supabase */
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var s = j && j.success && j.user && String(j.user.usuario || '').toLowerCase() === u ? String(j.user.sede || '') : '';
        if (!s) return;
        try { sessionStorage.setItem('rl_sede_real', JSON.stringify({ u: u, s: s })); } catch (e) {}
        dibujar(s);
      }).catch(function () {});
  }
  window.RLSedeModulo = { dibujar: dibujar, iniciar: iniciar };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(iniciar, 0); }); else setTimeout(iniciar, 0);
  console.log('[_SEDE_MODULO_V1] listo: sede en la página de módulo');
})();
