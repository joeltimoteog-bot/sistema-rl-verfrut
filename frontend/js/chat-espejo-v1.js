/* _CHAT_ESPEJO_V1 (10-dic-2026) — fase 4b del retiro de Firebase: COPIA del chat en Supabase.
   Mientras el Monitor esta abierto, cada 2 minutos lee los mensajes del chat en Firebase (/mensajes, de todos los
   sistemas) y copia a Supabase (rl.chat_mensajes) solo lo nuevo o lo que cambio (por ejemplo, "leido").
   Firebase sigue siendo el principal: esto NO cambia como se envian ni como se leen los mensajes.
   Pastilla "💬 Chat en Supabase: N de M" para comparar. Cuando coincidan unos dias, el chat pasa a Supabase (fase 4c).
   Apagar en un navegador: localStorage.rl_chat_espejo = 'off'. */
(function () {
  'use strict';
  if (window._CHAT_ESPEJO_V1) return; window._CHAT_ESPEJO_V1 = true;
  try { if (localStorage.getItem('rl_chat_espejo') === 'off') return; } catch (e) {}
  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/actividad/';
  var REG = '?forceFunctionRegion=sa-east-1';
  var FB = 'https://sistema-rl-verfrut-default-rtdb.firebaseio.com';
  var LS = 'rl_chat_espejo_v1', LOTE = 300, CADA = 2 * 60 * 1000;
  var enviados = {}, enCurso = false, detenido = false, fbTotal = null, sb = null, estado = '…';
  try { enviados = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { enviados = {}; }
  function guardar() { try { localStorage.setItem(LS, JSON.stringify(enviados)); } catch (e) {} }
  function token() { try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; } }
  function pedir(accion, cuerpo) {
    return fetch(API + accion + REG, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify(cuerpo || {}) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.error) || ('HTTP ' + r.status)); return j; }); });
  }
  function firma(m) { return (m.leido ? 1 : 0) + '|' + (m.leido_ts || '') + '|' + String(m.texto || '').length; }
  function aplanar(todo) {
    var L = [];
    Object.keys(todo || {}).forEach(function (conv) {
      var c = todo[conv]; if (!c || typeof c !== 'object') return;
      Object.keys(c).forEach(function (id) {
        var m = c[id]; if (!m || typeof m !== 'object') return;
        if (m.texto == null && !m.de_usuario) return;   /* restos sin mensaje (solo "leido"): no se copian */
        L.push({ fb_id: conv + '/' + id, conversacion: conv, de_usuario: m.de_usuario || '', de: m.de || '', sistema: m.sistema || '',
          texto: typeof m.texto === 'string' ? m.texto : String(m.texto == null ? '' : m.texto), ts: typeof m.ts === 'number' ? m.ts : null,
          leido: m.leido === true, leido_ts: typeof m.leido_ts === 'number' ? m.leido_ts : null });
      });
    });
    return L;
  }
  function pill() {
    var p = document.getElementById('chatSbPill');
    if (!p) {
      var ref = document.getElementById('vivoSbPill') || document.getElementById('cntOn');
      ref = ref && ref.closest ? ref.closest('.pill') : null; if (!ref || !ref.parentNode) return null;
      p = document.createElement('div'); p.className = 'pill'; p.id = 'chatSbPill';
      p.title = 'Copia del chat en Supabase (fase de prueba). Firebase sigue siendo el principal.';
      ref.parentNode.insertBefore(p, ref.nextSibling);
    }
    return p;
  }
  function pintar() {
    var p = pill(); if (!p) return;
    if (estado !== 'ok') { p.textContent = '💬 Chat en Supabase: ' + estado; return; }
    /* _CHAT_SB_V1: Supabase ya recibe mensajes propios (respuestas del RR.LL.), asi que puede tener MAS que Firebase */
    var igual = sb && fbTotal != null && sb.n >= fbTotal;
    p.textContent = (igual ? '✅' : '💬') + ' Chat en Supabase: ' + (sb ? sb.n : '…') + ' (Firebase ' + (fbTotal == null ? '…' : fbTotal) + ')';
  }
  function enviarLotes(L) {
    if (!L.length) return Promise.resolve();
    var lote = L.slice(0, LOTE);
    return pedir('chatEspejo', { mensajes: lote }).then(function (j) {
      if (j && j.falta_tabla) { detenido = true; estado = 'falta la tabla'; throw new Error('falta tabla'); }
      if (!j || !j.success) throw new Error((j && j.error) || 'sin respuesta');
      lote.forEach(function (m) { enviados[m.fb_id] = firma(m); }); guardar();
      return enviarLotes(L.slice(LOTE));
    });
  }
  function ciclo() {
    if (enCurso || detenido || !token()) return;
    enCurso = true;
    fetch(FB + '/mensajes.json?nc=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('Firebase ' + r.status); return r.json(); })
      .then(function (todo) {
        var L = aplanar(todo); fbTotal = L.length;
        var nuevos = L.filter(function (m) { return enviados[m.fb_id] !== firma(m); });
        return enviarLotes(nuevos);
      })
      .then(function () { return pedir('chatContar', {}); })
      .then(function (j) { if (j && j.success) { sb = j; estado = 'ok'; } else if (j && j.falta_tabla) { detenido = true; estado = 'falta la tabla'; } })
      .catch(function (e) { if (!detenido) estado = 'sin conexión'; try { console.warn('[_CHAT_ESPEJO_V1]', e && e.message); } catch (e2) {} })
      .then(function () { enCurso = false; pintar(); });
  }
  window.rlChatEspejo = { ahora: ciclo, estado: function () { return { estado: estado, firebase: fbTotal, supabase: sb }; },
    reiniciar: function () { enviados = {}; guardar(); detenido = false; ciclo(); } };
  setTimeout(function () { pintar(); ciclo(); }, 8000);
  setInterval(ciclo, CADA);
})();
