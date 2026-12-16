/* ═══════════════════════════════════════════════════════════════════════════
   89-subcasillas-cva-v1.js — _SUBCASILLAS_V1 (15-dic-2026, decision de Joel)
   Casillas por funcion de Atenciones, Casos, Visitas, Solicitudes de edicion y Fusiones (Acceso a Modulos). SOLO QUITAN:
   desmarcada = el boton no se ve y la funcion no corre (el servidor tambien rechaza registrar, editar y eliminar);
   sin casilla guardada = como hoy. jtimoteo nunca se restringe. Usa js/subcasillas.js.
   Los permisos del dashboard llegan despues de cargar (y pueden cambiar sin recargar): se repinta cuando cambian.
   Apagar en un navegador: localStorage.rl_subcasillas = 'off'.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (!window.rlSub || window._rlSubCva) return;
  window._rlSubCva = true;
  rlSub.aplicar({
    css: [
      { casilla: 'at_nueva', sel: '#sec-atenciones [onclick*="abrirAt()"]' },
      { casilla: 'at_editar', sel: '[onclick*="editarAt("]' },
      { casilla: 'at_eliminar', sel: '[onclick*="eliminarAt("]' },
      { casilla: 'at_exportar', sel: '[onclick*="exportarAtenciones("], #btnAtExcelFechas' },
      { casilla: 'cs_nuevo', sel: '[onclick*="abrirNuevoCaso("]' },
      { casilla: 'cs_editar', sel: '[onclick*="editarCaso("], [onclick*="concluirCasoDirecto("]' },
      { casilla: 'cs_eliminar', sel: '#btnEliminarCaso, [onclick*="abrirModalEliminarCaso("]' },
      { casilla: 'cs_exportar', sel: '[onclick*="exportarCasosExcel("]' },
      { casilla: 'cs_indicadores', sel: '[onclick*="mostrarCumplimientoCasos("]' },
      { casilla: 'vi_nueva', sel: '[onclick*="abrirNuevaVisita("]' },
      { casilla: 'vi_editar', sel: '[onclick*="editarVisita("]' },
      { casilla: 'vi_eliminar', sel: '[onclick*="eliminarVisitaConfirmada("]' },
      { casilla: 'vi_exportar', sel: '[onclick*="exportarVisitas("]' },
      /* 16-dic-2026: Solicitudes de edicion y Fusiones */
      { casilla: 'so_edicion', sel: '#tabBtnEdicion, #tabEdicion, [onclick*="resolverSolicitud("]' },
      { casilla: 'fu_nueva', sel: '[onclick*="abrirNuevaFusion("]' }, { casilla: 'fu_editar', sel: '[onclick*="editarFusion("]' },
      { casilla: 'fu_exportar', sel: '[onclick*="exportarFusiones("]' }
    ],
    fns: {
      abrirAt: 'at_nueva', editarAt: 'at_editar', eliminarAt: 'at_eliminar', exportarAtenciones: 'at_exportar',
      abrirNuevoCaso: 'cs_nuevo', editarCaso: 'cs_editar', concluirCasoDirecto: 'cs_editar', abrirModalEliminarCaso: 'cs_eliminar', confirmarEliminarCaso: 'cs_eliminar',
      exportarCasosExcel: 'cs_exportar', mostrarCumplimientoCasos: 'cs_indicadores',
      abrirNuevaVisita: 'vi_nueva', editarVisita: 'vi_editar', eliminarVisitaConfirmada: 'vi_eliminar', exportarVisitas: 'vi_exportar',
      resolverSolicitud: 'so_edicion', abrirNuevaFusion: 'fu_nueva', editarFusion: 'fu_editar', exportarFusiones: 'fu_exportar'
    }
  });
  /* cuando llegan o cambian los permisos del usuario, se vuelve a pintar. permAplicar vive dentro de su archivo (no se puede
     envolver): se mira cada 1,5 s si cambiaron los permisos de la sesion (sessionStorage.rl_perm_mios, que deja permAplicar) */
  var ultimo = null;
  function mirar() { var v = null; try { v = sessionStorage.getItem('rl_perm_mios'); } catch (e) {} if (v !== ultimo) { ultimo = v; try { rlSub.refrescar(); } catch (e) {} } }
  setInterval(mirar, 1500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mirar); else mirar();
})();
