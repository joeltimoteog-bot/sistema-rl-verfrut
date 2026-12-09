/* _TIEMPO_INGRESO_V1 (09-dic-2026) — cuanto tarda el ingreso al Sistema RR.LL.
   El login (index.html) deja en sessionStorage 'rl_t_ing': ms de la clave, por donde se valido (supabase / reintento / google),
   ms hasta decidir a donde entrar y si es la primera vez en ese equipo. Al quedar listo el panel (evento 'rl-preload-listo'
   de 04-nucleo) se envia UNA vez a Supabase (rl.ingreso_tiempos) con el ms del panel. Solo tiempos: sin datos personales.
   Si el panel no termina en 3 min, se envia igual sin ese tiempo. Nunca bloquea nada.
   Apagar en un navegador: localStorage.rl_tiempo_ingreso = 'off'. */
(function () {
  try { if (localStorage.getItem('rl_tiempo_ingreso') === 'off') return; } catch (e) {}
  var BASE = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api';
  var enviado = false;
  function enviar(panelMs) {
    if (enviado) return;
    enviado = true;
    var tk = null, d = null;
    try { tk = sessionStorage.getItem('rl_token'); d = JSON.parse(sessionStorage.getItem('rl_t_ing') || 'null'); sessionStorage.removeItem('rl_t_ing'); } catch (e) {}
    if (!tk || !d) return;   /* solo el primer panel despues de ingresar */
    var c = '';
    try { c = (navigator.connection && navigator.connection.effectiveType) || ''; } catch (e) {}
    try {
      fetch(BASE + '/actividad/tiempoIngreso', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
        body: JSON.stringify({ credenciales_ms: d.cred, via: d.via, ingreso_ms: d.ing, panel_ms: panelMs == null ? null : panelMs, equipo_nuevo: !!d.nuevo, conexion: c, pagina: 'dashboard' })
      }).catch(function () {});
    } catch (e) {}
  }
  if (typeof window._rlPreloadMs === 'number') enviar(window._rlPreloadMs);
  window.addEventListener('rl-preload-listo', function (ev) { enviar(ev && ev.detail ? ev.detail.ms : null); });
  setTimeout(function () { enviar(null); }, 180000);
})();
