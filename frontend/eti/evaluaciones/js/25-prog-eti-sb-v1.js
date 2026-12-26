/* ════════════════════════════════════════════════════════════════════════════
   25-prog-eti-sb-v1.js — PUENTE FIRESTORE -> SUPABASE de Evaluacion ETI
   _PROG_ETI_SB_V1 (20-dic-2026): programaciones_eti en Supabase (verificado en produccion: 29 = 29).
   _EV_FS_SB_V1   (20-dic-2026): TODAS las colecciones de Evaluacion ETI pasan por Supabase. En el nucleo se envuelve
     fbdb una sola vez (fbdb = etiFsPuente(fbdb)) y cada fbdb.collection(c) de las colecciones de la lista devuelve un
     objeto que se usa EXACTAMENTE como el de Firestore (where, orderBy, limit, get, onSnapshot, doc(id).get/set/update/
     delete/onSnapshot, add, batch, d.ref...), pero lee y guarda con /api/eti/consultar|doc|escribir.
     · Cada escritura se copia tambien a Firestore en segundo plano (respaldo; mientras la copia automatica eti-sync
       Firestore -> Supabase siga encendida, evita que una version vieja de Firestore pise la nueva).
     · Si no hay sesion, o Supabase no responde, se usa Firestore como antes y se anota en Supabase (sistema
       'firestore-ev') para medir cuando ya no hace falta.
     · Las escuchas en vivo se emulan leyendo Supabase cada 60 s (15 s en sesiones y respuestas QR), SOLO con la
       pestana a la vista, y al instante despues de cada escritura propia; lecturas iguales se juntan en una (_EV_FS_AHORRO_V1). El servidor aplica la regla de sedes al leer.
   Volver atras en 1 segundo (sin publicar nada):
     localStorage.eti_fs_motor = 'firestore'   -> todas las colecciones como antes
     localStorage.eti_prog_motor = 'firestore' -> solo programaciones_eti como antes
   Herramienta (F12): progEtiSB.estado()
   ════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.etiFsPuente) return;
  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/', REG = '?forceFunctionRegion=sa-east-1';
  var COLS = ['programaciones_eti', 'respuestas_qr', 'evaluaciones_conocimiento', 'config_eti', 'sesiones_qr', 'programaciones_eval', 'informes_enviados', 'evaluaciones_depuradas', 'banco_historial'];
  var RAPIDAS = ['respuestas_qr', 'sesiones_qr'];   /* escuchas que se miran en vivo durante una sesion QR */
  var CADA_MS = 60000, CADA_RAPIDA_MS = 15000;   /* _EV_FS_AHORRO_V1: cada 60 s (15 s en sesiones/respuestas QR), y solo con la pestana a la vista */
  var est = { lecturas: 0, escrituras: 0, respaldos: 0, erroresRespaldo: 0, usosFirestore: 0, ultimoError: '' };
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function apagadoCol(c) { return ls('eti_fs_motor') === 'firestore' || (c === 'programaciones_eti' && ls('eti_prog_motor') === 'firestore'); }
  function token() { try { return sessionStorage.getItem('eti_token') || ''; } catch (e) { return ''; } }
  function usable() { return !!token(); }
  /* _EV_FS_AHORRO_V1: dos lecturas iguales en menos de 5 s (o una en curso) se atienden con UNA sola llamada al servidor */
  var cacheL = {};
  function leerPost(ruta, cuerpo) {
    var k = ruta + '|' + JSON.stringify(cuerpo), c = cacheL[k], ahora = Date.now();
    if (c && ahora - c.t < 5000) return c.p;
    var p = post(ruta, cuerpo); cacheL[k] = { t: ahora, p: p };
    p.catch(function () { if (cacheL[k] && cacheL[k].p === p) delete cacheL[k]; });
    return p;
  }
  function visible() { try { return document.visibilityState !== 'hidden'; } catch (e) { return true; } }
  function post(ruta, cuerpo) {
    return fetch(API + ruta + REG, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify(cuerpo) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j || j.success !== true) throw new Error((j && j.error) || ('HTTP ' + r.status)); return j; }); });
  }
  var anotados = {};
  function usoFirestore(motivo, col) {   /* cada vez que todavia se usa Firestore: se anota UNA vez por motivo y coleccion en cada pestana */
    est.usosFirestore++;
    try {
      var k = motivo + ':' + col; if (anotados[k] || !token()) return; anotados[k] = 1;
      fetch(API + 'actividad/ingreso' + REG, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
        body: JSON.stringify({ sistema: 'firestore-ev', modulo: k.slice(0, 80) }) }).catch(function () {});
    } catch (e) {}
  }
  function unwrap(db) { return db && db.__real ? db.__real : db; }
  function idNuevo(real, col) {
    try { if (real && real.collection) return real.collection(col).doc().id; } catch (e) {}
    var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', s = '', r = new Uint8Array(20); crypto.getRandomValues(r);
    for (var i = 0; i < 20; i++) s += A[r[i] % A.length]; return s;
  }
  function limpio(o) { return JSON.parse(JSON.stringify(o == null ? {} : o)); }
  function conPunto(o) { return Object.keys(o || {}).some(function (k) { return k.indexOf('.') > 0; }); }   /* 'a.b' = ruta: en Firestore solo update la entiende */
  /* escuchas activas: se refrescan solas y al instante tras cada escritura propia */
  var escuchas = [];
  function refrescar() { escuchas.forEach(function (e) { try { e.tick(true); } catch (x) {} }); }
  try { document.addEventListener('visibilitychange', function () { if (visible()) escuchas.forEach(function (e) { if (e.pendiente) try { e.tick(true); } catch (x) {} }); }); } catch (e) {}
  function copia(real, fn) {   /* respaldo en Firestore en segundo plano: nunca bloquea ni muestra errores */
    try { if (!real || !real.collection) return; Promise.resolve(fn(real)).then(function () { est.respaldos++; }, function (e) { est.erroresRespaldo++; est.ultimoError = 'respaldo: ' + (e && e.message || e); }); }
    catch (e) { est.erroresRespaldo++; }
  }
  function escribirOps(ops) {
    est.escrituras += ops.length;
    return post('eti/escribir', { ops: ops.map(function (o) { return Object.assign({ origen: 'evaluaciones' }, o); }) }).then(function (j) { cacheL = {}; setTimeout(refrescar, 300); return j; });
  }

  /* ── documento ── */
  function docRef(real, col, id) {
    id = String(id == null ? idNuevo(real, col) : id);
    var fs = function () { return real.collection(col).doc(id); };
    var ref = {
      id: id, __col: col, __sb: true,
      get: function () {
        if (!usable()) { usoFirestore('sin-sesion:leer', col); return fs().get(); }
        est.lecturas++;
        return leerPost('eti/doc', { col: col, id: id }).then(function (j) { return docSnap(real, col, id, j.existe ? (j.datos || {}) : null); },
          function (e) { est.ultimoError = e.message; usoFirestore('caida:leer', col); return fs().get(); });
      },
      set: function (datos, opc) {
        if (!usable()) { usoFirestore('sin-sesion:escribir', col); return fs().set(datos, opc); }
        var d = limpio(datos), merge = !!(opc && opc.merge);
        return escribirOps([{ col: col, id: id, op: 'set', datos: d, merge: merge }]).then(function () { copia(real, function (r) { return r.collection(col).doc(id).set(d, merge ? { merge: true } : undefined); }); },
          function (e) { est.ultimoError = e.message; usoFirestore('caida:escribir', col); return fs().set(datos, opc); });
      },
      update: function (cambios) {
        if (!usable()) { usoFirestore('sin-sesion:escribir', col); return fs().update(cambios); }
        var c = limpio(cambios);
        return escribirOps([{ col: col, id: id, op: 'update', datos: c }]).then(function () { copia(real, function (r) { var x = r.collection(col).doc(id); return conPunto(c) ? x.update(c) : x.set(c, { merge: true }); }); },
          function (e) { est.ultimoError = e.message; usoFirestore('caida:escribir', col); return fs().update(cambios); });
      },
      delete: function () {
        if (!usable()) { usoFirestore('sin-sesion:escribir', col); return fs().delete(); }
        return escribirOps([{ col: col, id: id, op: 'delete' }]).then(function () { copia(real, function (r) { return r.collection(col).doc(id).delete(); }); },
          function (e) { est.ultimoError = e.message; usoFirestore('caida:escribir', col); return fs().delete(); });
      },
      onSnapshot: function (cb, errCb) {
        if (!usable()) { usoFirestore('sin-sesion:escuchar', col); return fs().onSnapshot(cb, errCb); }
        return escuchar(function () { est.lecturas++; return leerPost('eti/doc', { col: col, id: id }).then(function (j) { return j.existe ? [{ id: id, datos: j.datos || {} }] : []; }); },
          function (f) { cb(docSnap(real, col, id, f.length ? f[0].datos : null)); },
          function () { usoFirestore('caida:escuchar', col); return fs().onSnapshot(cb, errCb); }, RAPIDAS.indexOf(col) >= 0 ? CADA_RAPIDA_MS : CADA_MS);
      }
    };
    return ref;
  }
  function docSnap(real, col, id, datos) {
    return { id: String(id), exists: datos != null, ref: docRef(real, col, id), data: function () { return datos == null ? undefined : limpio(datos); } };
  }
  function snapDe(real, col, filas) {
    var docs = filas.map(function (f) { return docSnap(real, col, f.id, f.datos || {}); });
    return { docs: docs, size: docs.length, empty: !docs.length, forEach: function (cb) { docs.forEach(cb); } };
  }
  /* escucha emulada: primera lectura; si falla sin haber entregado nada, Firestore como antes */
  function escuchar(leerFn, entregar, aFirestore, cadaMs) {
    var vivo = true, firma = null, fsUnsub = null, t = null;
    var e1 = { tick: function (forzar) {
      if (!vivo || fsUnsub) return;
      if (!forzar && firma !== null && !visible()) { e1.pendiente = true; return; }   /* pestana oculta: no consulta; al volver se pone al dia */
      e1.pendiente = false;
      leerFn().then(function (f) {
        if (!vivo || fsUnsub) return;
        var s = JSON.stringify(f);
        if (s !== firma) { firma = s; try { entregar(f); } catch (x) { console.error(x); } }
      }, function (e) {
        est.ultimoError = e.message;
        if (firma === null && vivo && !fsUnsub) fsUnsub = aFirestore();
      });
    } };
    escuchas.push(e1); e1.tick(true); t = setInterval(function () { e1.tick(false); }, cadaMs || CADA_MS);
    return function () { vivo = false; clearInterval(t); escuchas = escuchas.filter(function (x) { return x !== e1; }); if (fsUnsub) try { fsUnsub(); } catch (e) {} };
  }

  /* ── consulta (coleccion con where / orderBy / limit) ── */
  function cmp(a, b) { return a === b ? 0 : (a == null ? -1 : b == null ? 1 : (a < b ? -1 : 1)); }
  function valorDe(d, campo) { return String(campo).split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, d); }
  function pasa(d, w) {
    var v = valorDe(d, w[0]), x = w[2];
    switch (w[1]) {
      case '==': return JSON.stringify(v) === JSON.stringify(x);
      case '!=': return JSON.stringify(v) !== JSON.stringify(x);
      case '<': return v != null && typeof v === typeof x && v < x;
      case '<=': return v != null && typeof v === typeof x && v <= x;
      case '>': return v != null && typeof v === typeof x && v > x;
      case '>=': return v != null && typeof v === typeof x && v >= x;
      case 'in': return Array.isArray(x) && x.some(function (y) { return JSON.stringify(y) === JSON.stringify(v); });
      case 'array-contains': return Array.isArray(v) && v.some(function (y) { return JSON.stringify(y) === JSON.stringify(x); });
      default: return true;
    }
  }
  function consulta(real, col, q) {
    q = q || { w: [], o: null, l: 0 };
    var fsRef = function () { var r = real.collection(col); q.w.forEach(function (w) { r = r.where(w[0], w[1], w[2]); }); if (q.o) r = r.orderBy(q.o[0], q.o[1]); if (q.l) r = r.limit(q.l); return r; };
    var leer = function () {
      est.lecturas++;
      var cuerpo = { col: col, filtros: q.w.filter(function (w) { return w[1] !== '!='; }), limite: 20000 };
      if (q.o) cuerpo.orden = [q.o[0], q.o[1] || 'asc'];
      if (q.l && q.o && q.w.every(function (w) { return w[1] !== '!='; })) cuerpo.limite = q.l;   /* el servidor ordena y corta igual */
      return leerPost('eti/consultar', cuerpo).then(function (j) {
        var f = (Array.isArray(j.docs) ? j.docs : []).filter(function (x) { return q.w.every(function (w) { return pasa(x.datos || {}, w); }); });   /* mismo criterio que Firestore */
        if (q.o) { var dir = String(q.o[1] || 'asc').toLowerCase() === 'desc' ? -1 : 1; f.sort(function (a, b) { return dir * cmp(valorDe(a.datos || {}, q.o[0]), valorDe(b.datos || {}, q.o[0])) || cmp(a.id, b.id); }); }
        if (q.l) f = f.slice(0, q.l);
        return f;
      });
    };
    var mas = function (cambio) { return consulta(real, col, Object.assign({ w: q.w.slice(), o: q.o, l: q.l }, cambio)); };
    return {
      __sb: true,
      where: function (campo, op, valor) { var w = q.w.slice(); w.push([campo, op, valor]); return mas({ w: w }); },
      orderBy: function (campo, dir) { return mas({ o: [campo, dir || 'asc'] }); },
      limit: function (n) { return mas({ l: parseInt(n, 10) || 0 }); },
      get: function () {
        if (!usable()) { usoFirestore('sin-sesion:leer', col); return fsRef().get(); }
        return leer().then(function (f) { return snapDe(real, col, f); }, function (e) { est.ultimoError = e.message; usoFirestore('caida:leer', col); return fsRef().get(); });
      },
      onSnapshot: function (cb, errCb) {
        if (!usable()) { usoFirestore('sin-sesion:escuchar', col); return fsRef().onSnapshot(cb, errCb); }
        return escuchar(leer, function (f) { cb(snapDe(real, col, f)); }, function () { usoFirestore('caida:escuchar', col); return fsRef().onSnapshot(cb, errCb); }, RAPIDAS.indexOf(col) >= 0 ? CADA_RAPIDA_MS : CADA_MS);
      },
      doc: function (id) { return docRef(real, col, id); },
      add: function (datos) {
        if (!usable()) { usoFirestore('sin-sesion:escribir', col); return real.collection(col).add(datos); }
        var r = docRef(real, col, null), d = limpio(datos);
        return escribirOps([{ col: col, id: r.id, op: 'set', datos: d }]).then(function () { copia(real, function (x) { return x.collection(col).doc(r.id).set(d); }); return r; },
          function (e) { est.ultimoError = e.message; usoFirestore('caida:escribir', col); return real.collection(col).add(datos); });
      }
    };
  }
  function colSB(db, col) { var real = unwrap(db); if (!real || !real.collection) return null; return apagadoCol(col) || COLS.indexOf(col) < 0 ? real.collection(col) : consulta(real, col); }

  /* ── lote (batch): todas las operaciones en una sola orden a Supabase ── */
  function lote(real) {
    var ops = [], fsOps = [];
    var refDe = function (ref) { return { col: ref.__col || (ref.parent && ref.parent.id) || '', id: String(ref.id) }; };
    var b = {
      set: function (ref, d, opc) { var r = refDe(ref), x = limpio(d); ops.push({ col: r.col, id: r.id, op: 'set', datos: x, merge: !!(opc && opc.merge) }); fsOps.push(['set', r, x, opc]); return b; },
      update: function (ref, d) { var r = refDe(ref), x = limpio(d); ops.push({ col: r.col, id: r.id, op: 'update', datos: x }); fsOps.push(['update', r, x]); return b; },
      delete: function (ref) { var r = refDe(ref); ops.push({ col: r.col, id: r.id, op: 'delete' }); fsOps.push(['delete', r]); return b; },
      commit: function () {
        var aFs = function (copiaDeRespaldo) { var fb = real.batch(); fsOps.forEach(function (o) { var rr = real.collection(o[1].col).doc(o[1].id); if (o[0] === 'delete') fb.delete(rr); else if (o[0] === 'update') { if (copiaDeRespaldo && !conPunto(o[2])) fb.set(rr, o[2], { merge: true }); else fb.update(rr, o[2]); } else fb.set(rr, o[2], o[3] || {}); }); return fb.commit(); };
        var todasSB = ops.length && ops.every(function (o) { return COLS.indexOf(o.col) >= 0 && !apagadoCol(o.col); });
        if (!usable() || !todasSB) { usoFirestore(usable() ? 'lote-mixto' : 'sin-sesion:escribir', ops[0] ? ops[0].col : '?'); return aFs(false); }
        var tandas = []; for (var i = 0; i < ops.length; i += 450) tandas.push(ops.slice(i, i + 450));
        return tandas.reduce(function (p, t) { return p.then(function () { return escribirOps(t); }); }, Promise.resolve())
          .then(function () { copia(real, function () { return aFs(true); }); }, function (e) { est.ultimoError = e.message; usoFirestore('caida:escribir', ops[0].col); return aFs(false); });
      }
    };
    return b;
  }

  /* fbdb envuelto: collection() de las colecciones de la lista va a Supabase; batch() tambien; lo demas, Firestore */
  window.etiFsPuente = function (real) {
    if (!real || real.__real || !real.collection) return real;
    return { __real: real, app: real.app, collection: function (c) { return colSB(real, c); }, batch: function () { return lote(real); } };
  };
  window.progEtiCol = function (db) { return colSB(db, 'programaciones_eti'); };
  window.progEtiSB = {
    version: 2,
    listar: function () {
      if (!usable() || apagadoCol('programaciones_eti')) return Promise.resolve(null);
      est.lecturas++;
      return post('eti/consultar', { col: 'programaciones_eti', filtros: [], limite: 20000 }).then(function (j) { return (j.docs || []).map(function (x) { return Object.assign({}, x.datos || {}, { id: String(x.id) }); }); }, function (e) { est.ultimoError = e.message; return null; });
    },
    estado: function () { return Object.assign({}, est, { cadaSeg: CADA_MS / 1000, cadaSegQR: CADA_RAPIDA_MS / 1000, motor: ls('eti_fs_motor') === 'firestore' ? 'firestore' : (token() ? 'supabase' : 'firestore (sin sesion)'), colecciones: COLS.slice(), escuchas: escuchas.length }); },
    _usoFirestore: usoFirestore
  };
})();
