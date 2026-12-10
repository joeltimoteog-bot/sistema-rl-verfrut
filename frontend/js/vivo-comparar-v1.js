/* _VIVO_SB_V1 (09-dic-2026) — fase 4a del Monitor en vivo sin Firebase: COMPARACION en paralelo.
   Agrega al Monitor una pastilla "Supabase: N en línea" y, al tocarla, un cuadro que pone lado a lado lo que dice
   Firebase (lo de siempre) y lo que dice Supabase (lo nuevo): quien esta en linea y cuantas acciones hubo en la ultima hora.
   Solo lee. No cambia nada del Monitor. Cuando las dos fuentes coincidan unos dias, se pasa el Monitor a Supabase (fase 4b).
   Apagar en un navegador: localStorage.rl_vivo_sb = 'off'. */
(function () {
  'use strict';
  if (window._VIVO_CMP_V1) return; window._VIVO_CMP_V1 = true;
  try { if (localStorage.getItem('rl_vivo_sb') === 'off') return; } catch (e) {}
  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/actividad/vivo?forceFunctionRegion=sa-east-1';
  var FB = 'https://sistema-rl-verfrut-default-rtdb.firebaseio.com';
  var EN_LINEA_MS = 3 * 60 * 1000;   /* Supabase recibe un latido cada 2 min o al cambiar de pantalla */
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var ultimo = null, fbUlt = null, err = '';
  function token() { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } }
  function pedirSb() {
    return fetch(API, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: '{}' })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw new Error(j.error || ('HTTP ' + r.status)); return j; }); });
  }
  function pedirFb() {
    var hora = Date.now() - 3600e3;
    return Promise.all([
      fetch(FB + '/presencia.json?nc=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; }),
      fetch(FB + '/trafico.json?orderBy=%22$key%22&startAt=%22' + hora + '%22', { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return null; })
    ]);
  }
  /* _VIVO_SB_V3 (10-dic-2026): Supabase guarda una fila por usuario y sistema; a la persona se la cuenta una vez
     y se muestran sus pantallas de cada sistema (RR.LL., Evaluaciones ETI, Capacitaciones ETI). */
  function personas(lista) { var u = {}; (lista || []).forEach(function (p) { u[String(p.usuario || '').toLowerCase()] = 1; }); return Object.keys(u).length; }
  function enLineaSb(j) { var a = j.ahora || Date.now(); return (j.presencia || []).filter(function (p) { return p.online && a - p.ultimo < EN_LINEA_MS; }); }
  function enLineaFb(pres) {
    var a = Date.now(); return Object.keys(pres || {}).map(function (k) { return pres[k]; }).filter(function (p) { return p && typeof p === 'object' && p.usuario && p.online && a - (+p.ultimo_ping || 0) < EN_LINEA_MS; });
  }
  function pill() {
    var p = $('vivoSbPill');
    if (!p) {
      var ref = $('cntOn'); ref = ref && ref.closest ? ref.closest('.pill') : null; if (!ref) return null;
      p = document.createElement('div'); p.className = 'pill'; p.id = 'vivoSbPill'; p.style.cursor = 'pointer'; p.title = 'Comparar Firebase con Supabase (fase de prueba)';
      p.innerHTML = '🟢 Supabase: <span id="vivoSbN">…</span> en línea'; ref.parentNode.insertBefore(p, ref.nextSibling);
      p.addEventListener('click', abrir);
    }
    return p;
  }
  function tick() {
    if (document.hidden) return;
    pedirSb().then(function (j) { ultimo = j; err = ''; var p = pill(); if (p) $('vivoSbN').textContent = personas(enLineaSb(j)); if ($('vivoCmp')) pintar(); })
      .catch(function (e) { err = e.message; var p = pill(); if (p) $('vivoSbN').textContent = '—'; if ($('vivoCmp')) pintar(); });
  }
  function abrir() {
    var o = $('vivoCmp');
    if (!o) {
      o = document.createElement('div'); o.id = 'vivoCmp';
      o.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,17,.65);z-index:60;display:flex;align-items:center;justify-content:center';
      o.innerHTML = '<div class="card" style="width:min(860px,95vw);max-height:88vh;display:flex;flex-direction:column"><div class="hd"><h2>🔁 Firebase vs Supabase (prueba en paralelo)</h2><span class="cnt" id="vivoCmpX" style="cursor:pointer;font-size:16px">✕</span></div><div id="vivoCmpB" style="overflow:auto;padding:12px 16px 16px;font-size:13px">⏳ Cargando…</div></div>';
      document.body.appendChild(o);
      $('vivoCmpX').addEventListener('click', function () { o.remove(); });
    }
    pedirFb().then(function (r) { fbUlt = r; pintar(); });
    tick();
  }
  function pintar() {
    var b = $('vivoCmpB'); if (!b) return;
    if (err && !ultimo) { b.innerHTML = '<div style="color:#f87171">Supabase no respondió: ' + esc(err) + '</div>'; return; }
    if (!ultimo || !fbUlt) { b.innerHTML = '⏳ Cargando…'; return; }
    var sb = enLineaSb(ultimo), fb = enLineaFb(fbUlt[0]);
    var nom = function (p) { return String(p.usuario || '').toLowerCase(); };
    var S = {}, F = {}, P = {}; sb.forEach(function (p) { S[nom(p)] = p; (P[nom(p)] = P[nom(p)] || []).push((p.sistema && p.sistema !== 'RR.LL' ? p.sistema + ': ' : '') + (p.modulo || p.pagina || '')); }); fb.forEach(function (p) { F[nom(p)] = p; });
    var todos = Object.keys(Object.assign({}, S, F)).sort();
    var evFb = fbUlt[1] ? Object.keys(fbUlt[1]).length : 0, evSb = (ultimo.eventos || []).length;
    b.innerHTML = '<p style="margin:0 0 8px;color:var(--mut)">"En línea" = activo en los últimos 3 minutos. Supabase recibe un latido cada 2 min o al cambiar de pantalla, así que puede tardar hasta 2 min en mostrar un cambio. Las páginas abiertas antes de publicar no envían a Supabase hasta que se recarguen.</p>' +
      '<table style="width:100%;border-collapse:collapse"><tr style="color:var(--mut);text-align:left"><th style="padding:5px">Usuario</th><th>Firebase</th><th>Supabase</th><th>Pantalla (Supabase)</th></tr>' +
      (todos.length ? todos.map(function (u) {
        var f = !!F[u], s = !!S[u], dif = f !== s;
        return '<tr style="border-top:1px solid var(--line);' + (dif ? 'background:rgba(250,204,21,.10)' : '') + '"><td style="padding:5px">' + esc((S[u] || F[u]).nombre || u) + '</td><td>' + (f ? '✅' : '—') + '</td><td>' + (s ? '✅' : '—') + '</td><td style="color:var(--mut)">' + esc(P[u] ? P[u].join(' · ') : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="4" style="padding:8px;color:var(--mut)">Nadie en línea en este momento.</td></tr>') + '</table>' +
      '<p style="margin:12px 0 0"><b>Acciones en la última hora:</b> Firebase ' + evFb + ' · Supabase ' + evSb + '</p>' +
      (err ? '<p style="color:#f87171">Último error de Supabase: ' + esc(err) + '</p>' : '');
  }
  setTimeout(tick, 2000);
  setInterval(tick, 20000);
  window.RLVivoComparar = { abrir: abrir };
})();
