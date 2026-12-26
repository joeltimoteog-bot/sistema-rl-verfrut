/* Evaluaciones ETI · index.html · bloque 04-trafico-emisor (antes en la linea 5703) · extraido el 26-oct-2026 sin cambios (_EVAL_MODULAR_V1) */
/* ══════ _TRAFICO_V1 (20-set-2026) — emisor de eventos de tráfico ══════
   Uso:  RLTrafico.emit({ accion:'Guardó atención', destino:'Azure SQL', detalle:'N° 19720', tipo:'ok' })
   Escribe un evento liviano en Firebase RTDB /trafico/<ts>_<azar> con el usuario
   de la sesión (RR.LL: sessionStorage.user · ETI: sessionStorage.eti_session).
   Es "dispara y olvida": si Firebase no responde, no pasa nada.
   El Monitor en Vivo (pestaña Tráfico) lo dibuja como un paquete que viaja
   usuario → sistema → destino. Solo acciones de negocio, nunca datos sensibles. */
window.RLTrafico = (function () {
  var DB = 'https://sistema-rl-verfrut-default-rtdb.firebaseio.com';
  var SIS = 'Evaluaciones ETI';
  var ultimo = {};
  function user() {
    try { var u = JSON.parse(sessionStorage.getItem('user') || 'null'); if (u && u.usuario) return { u: u.usuario, n: u.nombre || u.usuario, rol: u.rol || '' }; } catch (e) {}
    try { var s = JSON.parse(sessionStorage.getItem('eti_session') || 'null'); if (s && s.user) return { u: s.user, n: s.nom || s.user, rol: s.rol || '' }; } catch (e) {}
    try { if (window.usuarioActual && usuarioActual.usuario) return { u: usuarioActual.usuario, n: usuarioActual.nombre || usuarioActual.usuario, rol: usuarioActual.rol || '' }; } catch (e) {}
    return null;
  }
  function emit(o) {
    try {
      o = o || {};
      var us = o.user || user(); if (!us) return;
      var clave = us.u + '|' + o.accion + '|' + (o.detalle || '');
      if (ultimo[clave] && Date.now() - ultimo[clave] < 1500) return;   // anti-duplicado
      ultimo[clave] = Date.now();
      var id = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      var body = { ts: Date.now(), u: String(us.u).toLowerCase().slice(0, 60), n: String(us.n).slice(0, 120), rol: String(us.rol || '').slice(0, 40),
        sis: String(o.sis || SIS).slice(0, 40), accion: String(o.accion || '').slice(0, 80), destino: String(o.destino || '').slice(0, 40),
        detalle: String(o.detalle || '').slice(0, 160), tipo: String(o.tipo || 'ok').slice(0, 12) };
      fetch(DB + '/trafico/' + id + '.json', { method: 'PUT', body: JSON.stringify(body), keepalive: true }).catch(function () {});
      /* _VIVO_SB_V2 (10-dic-2026): el mismo evento tambien a Supabase (en paralelo). Apagar: localStorage.rl_vivo_sb='off' */
      try {
        var tk = sessionStorage.getItem('eti_token') || sessionStorage.getItem('rl_token');
        if (tk && localStorage.getItem('rl_vivo_sb') !== 'off')
          fetch('https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/actividad/trafico?forceFunctionRegion=sa-east-1', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
            body: JSON.stringify({ nombre: body.n, rol: body.rol, sistema: body.sis, accion: body.accion, destino: body.destino, detalle: body.detalle, tipo: body.tipo }) }).catch(function () {});
      } catch (eS) {}
    } catch (e) {}
  }
  return { emit: emit, setSistema: function (s) { SIS = s; }, user: user, DB: DB };
})();

/* _TRAFICO_V1: acciones de negocio de Evaluaciones ETI */
(function(){
  var _c=window.calcular; if(typeof _c==='function'){window.calcular=function(){var r=_c.apply(this,arguments);try{RLTrafico.emit({accion:'Calculó evaluación',destino:'Firebase',detalle:(S&&S.sector?S.sector+' · ':'')+((S&&S.rutas)?S.rutas.length+' ruta(s)':'')});}catch(e){}return r;};}
  var _e=window.enviarCorreo; if(typeof _e==='function'){window.enviarCorreo=function(){try{RLTrafico.emit({accion:'Envió reporte por correo',destino:'Correo'});}catch(e){}return _e.apply(this,arguments);};}
  var _i=window.iniciarSesionCon; if(typeof _i==='function'){window.iniciarSesionCon=function(u){var r=_i.apply(this,arguments);try{RLTrafico.emit({accion:'Entró a Evaluaciones ETI',destino:'Firebase',user:{u:u.user,n:u.nom||u.user,rol:u.rol||''}});}catch(e){}return r;};}
})();
