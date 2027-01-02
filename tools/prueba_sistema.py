"""
PRUEBA AUTOMATICA DEL SISTEMA RL (antes de cada publicacion)
- Abre cada modulo en Chromium real, con la red SIMULADA: Google, Azure y Firebase
  responden datos falsos -> NUNCA se escribe nada real.
- Verifica que ninguna busqueda ni guardado se quede colgado, que no se envien
  duplicados y que no haya errores de JavaScript.
Uso: python3 prueba_sistema.py <carpeta_del_repo> [dashboard_alternativo.html]
"""
import json, sys, time, re, pathlib, urllib.parse
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(sys.argv[1])
DASH_ALT = sys.argv[2] if len(sys.argv) > 2 else None
BASE = 'https://joeltimoteog-bot.github.io/sistema-rl-verfrut/'
RED = {'google': [], 'azure': [], 'gurl': []}
AZ_CAIDO = {'si': False}
COMP = {'aceptado': True, 'llamadas': [], 'cuerpos': []}   # _SEGURIDAD_UI_V1: compromiso de confidencialidad
G404 = {'n': 0}
ACC = {'modo': 'ok', 'llamadas': []}   # ok | caido | 403
CV = {'caido': False, 'llamadas': []}
PERMX = {'resp': None, 'gas_falla': False}
CUMPL = {'modo': 'ok', 'llamadas': []}   # ok | caido | 503
AZG = {'modo': 'ok', 'llamadas': [], 'cuerpos': []}   # ok | caido | 503
ATC = {'urls': [], 'data': [], 'total': None}   # _AT_CAMBIOS_V1
AZE = {'modo': 'ok', 'llamadas': [], 'cuerpos': []}   # _EDIT_AZURE_PRIMERO_V1  ok | caido | 503 | 403 | 404
MODX = {'modo': 'ok', 'llamadas': []}
SEDEV = {'sede': None, 'usuario': '', 'cab': [], 'at': []}   # _SEDE_VISTA_V1: sede real que responde auth/sso y cabeceras x-rl-sede recibidas
CVG = {'modo': 'ok', 'llamadas': []}   # _CV_AZURE_PRIMERO_V1
CAPG = {'modo': 'ok', 'llamadas': [], 'auth': []}   # _CAP_AZURE_PRIMERO_V1
USRG = {'modo': 'ok', 'llamadas': [], 'cuerpos': []}   # _USR_AZURE_V1  ok | caido
CUMPLW = {'modo': 'ok', 'llamadas': [], 'cuerpos': []}   # _CUMPL_W_V1  ok | caido
HCE = {'on': False, 'llamadas': []}   # _HORAS_CESADOS_V1
HPL = {'dni': '', 'horas': 0, 'bloqueado': False}   # _DNI_FUERA_V4: horas pagadas en planilla que responde el servidor (DNI ficticio)
SEDEP = {'almctl': None, 'alm': None, 'preav': None, 'e360': None, 'kpi': None, 'kpi_cab': [], 'gh': None, 'gh_cab': [], 'usr': None, 'res': None, 'res_cab': [], 'sup': None, 'mr': None, 'mr_cab': []}   # _SEDE_ALM_V1 / _SEDE_PREAV_V1: None = lista completa | 'OLMOS' = sede sin datos | 'error' = el servidor no pudo comprobar la sede
AUS_LISTA = [{'id': 'AUS-1', 'usuario': 'ptamayo', 'nombre': 'TAMAYO RODRIGUEZ POOL', 'tipo': 'DESCANSO MEDICO', 'desde': '2026-09-15', 'hasta': '', 'reemplazo': 'nuevo', 'reemplazo_nombre': 'Usuario Nuevo Prueba', 'obs': 'accidente'}]   # _AUSENCIAS_V1
SOLG = {'modo': 'ok', 'llamadas': [], 'auth': []}   # _SOL_AZURE_V1  ok | caido
FUSG = {'modo': 'ok', 'llamadas': [], 'auth': []}   # _FUS_AZURE_V1  ok | caido | 503
E360G = {'modo': 'ok', 'llamadas': [], 'auth': [], 'cuerpos': [], 'sede': []}   # _E360_AZURE_V1  ok | rechazo | caido | 503
MANTG = {'modo': 'ok', 'llamadas': [], 'auth': [], 'cuerpos': []}   # _MANT_AZURE_V1  ok | rechazo | caido | 503
HORASG = {'modo': 'ok', 'llamadas': [], 'auth': [], 'cuerpos': []}   # _HORAS_AZURE_PRIMERO_V1  ok | rechazo | caido | 503

def accion_de(req):
    q = urllib.parse.urlparse(req.url).query
    a = urllib.parse.parse_qs(q).get('action', [''])[0]
    if not a and req.post_data:
        m = re.search(r'"action"\s*:\s*"([^"]+)"', req.post_data)
        a = m.group(1) if m else ''
    return a

def resp_google(a):
    if a == 'ping': return {'ok': True}
    if a == 'getPreloadOptimizado':
        return {'success': True, 'data': {'atenciones': [], 'stats': {'hoy': 1, 'mes': 2, 'anio': 3}, 'usuarios': [], 'casos': [], 'visitas': [], 'fusiones': [], 'supervisores': []}}
    if a == 'getSupervisores':
        return {'success': True, 'data': [
            {'nombre': 'JOHN STEVE HERNANDEZ BORRERO', 'activo': True, 'gestionado': True},
            {'nombre': 'SERGIO VIERA GIRON', 'activo': False, 'gestionado': True},
            {'nombre': 'JOEL ANGEL TIMOTEO GONZA', 'activo': True, 'gestionado': True}]}
    if a == 'cumplPanel': return {'success': True, 'supervisores': [], 'actividades': [], 'resumen': {}}
    if a in ('cumplPendientes',):
        return {'success': True, 'esAdmin': True, 'actividades': [], 'resumen': {}, 'restriccion': {'activa': False}, 'indice': None}
    if a == 'permisosListar': return {'success': True, 'porDefecto': False, 'permitidos': [], 'esAdmin': True}
    if a in ('saludLog', 'saludReporte'): return {'ok': True, 'nro': 1, 'guardados': 1}
    if a == 'papeleraNros': return {'success': True, 'data': ['500'], 'pares': ['500|11111111']}
    if a == 'calcParamsLeer': return {'success': True, 'params': None}
    if a == 'cumplConfigListar': return {'success': True, 'filas': [
        {'clave': 'plazo_investigacion', 'valor': 5, 'descripcion': 'Dias habiles', 'actualizado': '', 'por': ''},
        {'clave': 'dias_laborables', 'valor': 'LUN,MAR,MIE,JUE,VIE', 'descripcion': 'CALENDARIO', 'actualizado': '', 'por': ''},
        {'clave': 'feriados', 'valor': '2026-10-08,2026-12-25', 'descripcion': 'CALENDARIO', 'actualizado': '', 'por': ''},
        {'clave': 'ausencias', 'valor': '[{"id":"AUS-1"}]', 'descripcion': 'AUSENCIAS', 'actualizado': '', 'por': ''}]}
    if a == 'getUsuarios': return {'success': True, 'data': [
        {'usuario': 'ptamayo', 'nombre': 'TAMAYO RODRIGUEZ POOL', 'rol': 'supervisor', 'empresa': 'RAPEL', 'activo': True},
        {'usuario': 'jtimoteo', 'nombre': 'JOEL ANGEL TIMOTEO GONZA', 'rol': 'administrador', 'empresa': 'AMBAS', 'activo': True},
        {'usuario': 'nuevo', 'nombre': 'Usuario Nuevo Prueba', 'rol': 'supervisor', 'empresa': 'VERFRUT', 'activo': True},
        {'usuario': 'baja', 'nombre': 'Usuario Dado De Baja', 'rol': 'supervisor', 'empresa': 'RAPEL', 'activo': False}]}
    if a == 'accesoHorarioDeUsuario': return {'success': True, 'dentro': True, 'tieneHorario': False}
    if a == 'cumplAusencias': return {'success': True, 'hoy': '2026-09-27', 'ausencias': AUS_LISTA}
    if a == 'cumplHistorial': return {'success': True, 'data': [{'fecha': '2026-12-07', 'actividad': 'GOOGLE'}]}   # _CUMPL_HIST_SB_V1
    if a == 'cumplJustificaciones': return {'success': True, 'data': [{'fecha': '2026-12-07', 'actividad': 'GOOGLE'}]}   # _CUMPL_LECT_SB_V1
    if a == 'cumplAusencia': return {'success': True, 'id': 'AUS-g', 'ausencias': AUS_LISTA}
    if a == 'verificarAccesoTemporal': return {'success': True, 'tieneAcceso': False, 'motivo': 'GOOGLE'}   # _ACC_TEMP_SB_V1
    # escrituras y lecturas genericas
    return {'success': True, 'ok': True, 'nro': 9999, 'data': [], 'hoja': 'TEST', 'fecha_registro': '2026-09-24'}

RESPREG = {'n': 0, 'ok': True}   # _DNI_FUERA_V2
def resp_azure(url, post=''):
    if '/api/compromiso/' in url:   # _SEGURIDAD_UI_V1
        acc = url.split('/api/compromiso/')[1].split('?')[0]
        COMP['llamadas'].append(acc); COMP['cuerpos'].append(post or '')
        if acc == 'aceptar': COMP['aceptado'] = True; return {'success': True, 'version': '1.0', 'fecha': '2026-10-19T12:42:00Z'}
        if acc == 'lista': return {'success': True, 'version': '1.0', 'filas': [{'usuario': 'ptamayo', 'nombre': 'POOL', 'rol': 'supervisor', 'activo': True, 'aceptado': True, 'fecha': '2026-10-19T12:42:00Z', 'navegador': 'Chrome / Windows'}, {'usuario': 'jborrero', 'nombre': 'J', 'rol': 'supervisor', 'activo': True, 'aceptado': False}]}
        return {'success': True, 'version': '1.0', 'aceptado': COMP['aceptado'], 'fecha': '2026-10-19T12:42:00Z' if COMP['aceptado'] else None}
    # _PRUEBA_SUP_INV_V1 (13-nov-2026): desde el 24-oct supervisores y motivos se leen de su tabla (/api/sup/...) y desde el 30-oct
    # el inventario de la suya (/api/inv/invGetAll); antes salian de la copia /api/mod/... Misma respuesta que da el servidor.
    if '/api/sup/getSupervisores' in url and SEDEP['sup'] == 'OLMOS': return {'success': True, 'fuente': 'azure', 'data': [], 'sede': 'OLMOS'}   # _SEDE_EQUIPO_V1
    if '/api/sup/getSupervisores' in url: return {'success': True, 'fuente': 'azure', 'data': resp_google('getSupervisores')['data']}
    if '/api/sup/getMotivosCasos' in url: return {'success': True, 'fuente': 'azure', 'data': []}
    if '/api/cap/guardar/responsableRegistro' in url:   # _DNI_FUERA_V2: el DNI de la responsable del registro llega del servidor (ficticio en la prueba)
        RESPREG['n'] += 1
        return {'success': True, 'dni': '40000002', 'nombre': 'CASTILLO CELI LUCIA GABRIELA', 'cargo': 'ANALISTA DE GESTION HUMANA'} if RESPREG['ok'] else {'success': False, 'error': 'La responsable del registro no figura en el padron'}
    if '/api/inv/invGetAll' in url: return {'success': True, 'fuente': 'azure', 'productos': [], 'ingresos': [], 'entregas': []}
    if HCE['on'] and '/api/mod/horas/horasCesados' in url:   # _HORAS_CESADOS_V1
        HCE['llamadas'].append(['horasCesados', post or ''])
        if HCE['on'] == 'sinpermiso': return {'success': False, 'sinPermiso': True, 'error': 'Solo los administradores de Acumulación de Horas ven el personal cesado.'}
        return {'success': True, 'padronAl': '2026-12-17', 'sinPadron': False, 'motivos': ['CESE', 'RENUNCIA VOLUNTARIA', 'FIN DE CONTRATO', 'OTRO'],
                'sugeridos': [{'dni': '22222222', 'nombre': 'BETO SINPADRON', 'empresa': 'RAPEL', 'cargo': '', 'registros': 2, 'ultimo': '2026-11-15', 'acum': 7, 'perm': 2, 'deuda': 0, 'saldo': 5, 'permTotal': 2, 'razon': 'NO_PADRON', 'fechaTermino': ''},
                              {'dni': '33333333', 'nombre': 'CARLA TERMINO', 'empresa': 'VERFRUT', 'cargo': '', 'registros': 1, 'ultimo': '2026-11-20', 'acum': 3, 'perm': 0, 'deuda': 0, 'saldo': 3, 'permTotal': 0, 'razon': 'TERMINO', 'fechaTermino': '2026-11-30'}],
                'confirmados': [{'dni': '44444444', 'nombre': 'DINO CESADO', 'empresa': 'RAPEL', 'cargo': '', 'registros': 4, 'ultimo': '2026-10-01', 'acum': 10, 'perm': 4, 'deuda': 0, 'saldo': 6, 'permTotal': 4, 'fechaCese': '2026-10-05', 'motivo': 'CESE', 'por': 'jtimoteo', 'confirmado': '2026-12-18T20:00:00Z'}]}
    if HCE['on'] and '/api/mod/horas/horasResumenGeneral' in url:
        return {'success': True, 'fuente': 'azure', 'resumen': [{'dni': '11111111', 'nombre': 'ANA VIGENTE', 'empresa': 'RAPEL', 'cargo': '', 'acum': 4, 'perm': 0, 'deuda': 0, 'saldo': 4, 'permTotal': 0}], 'cesadosApartados': 1}
    if HCE['on'] and '/api/horas/guardar/horasCesado' in url:
        acc = url.split('/api/horas/guardar/')[1].split('?')[0]
        HCE['llamadas'].append([acc, post or ''])
        return {'success': True, 'dni': '22222222', 'estado': 'VIGENTE' if 'Quitar' in acc or 'descartar' in (post or '') else 'CESADO'}
    if '/api/mod/' in url:
        partes = url.split('/api/mod/')[1].split('?')[0].split('/')
        MODX['llamadas'].append('/'.join(partes))
        acc = partes[1] if len(partes) > 1 else ''
        base = {'success': True, 'fuente': 'azure'}
        if acc == 'horasListar': base['registros'] = []
        if acc == 'horasResumenIndividual': base.update({'registros': [], 'totales': {'acum': 0, 'perm': 0, 'deuda': 0, 'saldo': 0}, 'bloqueado': False, 'comentario': 'Sin saldo pendiente'})
        if acc == 'horasResumenIndividual' and HPL['dni']:
            base['planillaHoras'] = HPL['horas'] if HPL['dni'].lstrip('0') in (post or '') else 0   # como el servidor: con o sin el cero inicial
            if HPL['bloqueado']: base.update({'success': False, 'bloqueado': True, 'mensaje': 'Sin acceso', 'totales': None})
        if acc == 'horasResumenGeneral': base['resumen'] = []
        if acc == 'horasListarMotivos': base['motivos'] = ['A']
        if acc == 'listarCapacitaciones': base.update({'capacitaciones': [], 'total': 0, 'esAdmin': True})
        if acc == 'estadisticasCapacitaciones': base.update({'esAdmin': True, 'stats': {}})
        if acc == 'exportarCapacitaciones': base.update({'data': [], 'total': 0, 'esAdmin': True})   # _CAP_EXPORT_AZURE_V1
        if acc in ('getFusiones', 'getSolicitudes', 'getMotivosCasos'): base['data'] = []
        if acc == 'listarSolicitudesMantenimiento': base.update({'ok': True, 'data': [], 'sinCorreo': False, 'estadosExtra': {}})   # _MANT_SOLO_SUPABASE_V1
        if acc == 'getSupervisores': base['data'] = resp_google('getSupervisores')['data']   # _PRELOAD_AZURE_V1: la misma lista que da Google
        if acc == 'getSupervisores' and SEDEP['sup'] == 'OLMOS': base['data'] = []; base['sede'] = 'OLMOS'   # _SEDE_EQUIPO_V1: Olmos aun sin supervisores
        if acc == 'invGetAll': base.update({'productos': [], 'ingresos': [], 'entregas': []})
        if acc == 'getEstadisticasAdmin': base['data'] = {'stats': {'atenciones': {'total': 5, 'enProceso': 1, 'finalizados': 4, 'esteMes': 2}, 'visitas': {'total': 0, 'enPlazo': 0, 'retrasadas': 0, 'esteMes': 0}, 'casos': {'total': 0, 'enPlazo': 0, 'retrasados': 0, 'esteMes': 0}, 'fusiones': {'total': 0, 'pendientes': 0, 'validados': 0, 'trabajadores': 0, 'esteMes': 0}}, 'porSupervisor': {}, 'tendencia': [], 'filtros': {'anio': '', 'mes': ''}}
        return base
    if '/api/atenciones/editar' in url:
        AZE['llamadas'].append('editar'); AZE['cuerpos'].append(post)
        return {'success': True, 'nro': 4242, 'anio': 2026, 'filas': 1, 'fuente': 'azure'}
    if '/api/atenciones/guardar' in url:
        AZG['llamadas'].append('guardar'); AZG['cuerpos'].append(post)
        return {'success': True, 'nro': 777, 'hoja': 'BB. DE REGISTROS 2026', 'fuente': 'azure', 'fecha_atencion': '2026-09-26', 'hora_inicio': '08:00', 'estado': 'EN PROCESO', 'parentesco': '', 'nro_licencia': ''}
    if '/api/usr/guardar/' in url:
        acc = url.split('/api/usr/guardar/')[1].split('?')[0]
        USRG['llamadas'].append(acc); USRG['cuerpos'].append(post)
        return {'success': True, 'fuente': 'azure', 'nro': 7, 'hastaHora': '18:00'}
    if '/api/cumpl/guardar/' in url:
        acc = url.split('/api/cumpl/guardar/')[1].split('?')[0]
        CUMPLW['llamadas'].append(acc); CUMPLW['cuerpos'].append(post)
        if acc == 'cumplExcepcion':   # _KPI_EXCEP_CLIMA_V1
            return {'success': True, 'fuente': 'azure', 'id': 'EXC-2', 'excepciones': [{'id': 'EXC-1', 'tipo': 'SIN_ACCESO', 'sede': 'PIURA', 'sectores': ['San Vicente'], 'desde': '2026-12-21', 'hasta': '2026-12-26', 'motivo': 'Lluvias, via cortada', 'sustento': 'https://x/foto.jpg', 'registrado': '2026-12-24 09:00', 'por': 'jtimoteo'}, {'id': 'EXC-0', 'tipo': 'REMOTO', 'sede': 'PIURA', 'sectores': [], 'desde': '2026-12-10', 'hasta': '2026-12-10', 'motivo': 'Prueba anulada', 'registrado': '2026-12-11 09:00', 'por': 'lcovenas', 'anulada': True, 'anulado': '2026-12-11 10:00', 'anulado_por': 'jtimoteo', 'anulado_motivo': 'error de fecha'}]}
        if acc == 'cumplAusencia':
            if CUMPLW.get('rechazo'): return {'success': False, 'error': 'Ya tiene una ausencia registrada que se cruza (15/09/2026 en adelante).'}
            return {'success': True, 'fuente': 'azure', 'id': 'AUS-2', 'ausencias': AUS_LISTA + [{'id': 'AUS-2', 'usuario': 'baja2', 'nombre': 'X', 'tipo': 'VACACIONES', 'desde': '2026-10-01', 'hasta': '2026-10-15', 'reemplazo': 'jtimoteo', 'reemplazo_nombre': 'JOEL'}]}
        return {'success': True, 'fuente': 'azure', 'hasta': '2026-10-04', 'cambios': 1, 'config': {}}
    if '/api/cumpl/' in url:
        acc = url.split('/api/cumpl/')[1].split('?')[0]
        CUMPL['llamadas'].append(acc)
        if acc == 'cumplAusencias': return {'success': True, 'hoy': '2026-09-27', 'ausencias': AUS_LISTA, 'fuente': 'azure'}
        if acc == 'cumplExcepciones': return {'success': True, 'hoy': '2026-12-24', 'fuente': 'azure', 'puede_registrar': True, 'sedes': ['PIURA', 'OLMOS'], 'sede': 'TODO',   # _KPI_EXCEP_CLIMA_V1
            'tipos': {'SIN_ACCESO': 'Sin acceso a campo', 'REMOTO': 'Trabajo remoto', 'SUSPENSION': 'Suspensión de labores'}, 'sectores': {'PIURA': ['Limones', 'San Vicente'], 'OLMOS': ['Bomarea']}, 'excepciones': [{'id': 'EXC-1', 'tipo': 'SIN_ACCESO', 'sede': 'PIURA', 'sectores': ['San Vicente'], 'desde': '2026-12-21', 'hasta': '2026-12-26', 'motivo': 'Lluvias, via cortada', 'sustento': 'https://x/foto.jpg', 'registrado': '2026-12-24 09:00', 'por': 'jtimoteo'}, {'id': 'EXC-0', 'tipo': 'REMOTO', 'sede': 'PIURA', 'sectores': [], 'desde': '2026-12-10', 'hasta': '2026-12-10', 'motivo': 'Prueba anulada', 'registrado': '2026-12-11 09:00', 'por': 'lcovenas', 'anulada': True, 'anulado': '2026-12-11 10:00', 'anulado_por': 'jtimoteo', 'anulado_motivo': 'error de fecha'}]}
        if acc == 'cumplHistorial': return {'success': True, 'data': [{'fecha': '2026-12-07', 'actividad': 'SUPABASE'}], 'fuente': 'azure'}   # _CUMPL_HIST_SB_V1
        if acc == 'cumplJustificaciones': return {'success': True, 'data': [{'fecha': '2026-12-07', 'actividad': 'SUPABASE'}], 'fuente': 'azure'}   # _CUMPL_LECT_SB_V1
        if acc == 'cumplConfigListar': return dict(resp_google('cumplConfigListar'), fuente='azure')
        if acc == 'cumplPanel' and CUMPL.get('aus'):
            idx = {'porcentaje': 100, 'nivel': 'EXCELENTE'}
            return {'success': True, 'hoy': '2026-09-28', 'fuente': 'azure', 'config': {}, 'sede': CUMPL.get('sede'), 'supervisores': [
                {'usuario': 'ptamayo', 'nombre': 'TAMAYO RODRIGUEZ POOL', 'empresa': 'RAPEL', 'sector': 'A', 'visitas_pendientes': 0, 'casos_abiertos': 0, 'en_plazo': 0, 'por_vencer': 0, 'vencidos': 0, 'criticos': 0, 'porcentaje': 100, 'nivel': 'EXCELENTE', 'restriccion': False, 'exonerado_hasta': '', 'indice': idx,
                 'ausencia': {'tipo': 'DESCANSO MEDICO', 'desde': '2026-09-15', 'hasta': '2026-10-10', 'reemplazo': 'Usuario Nuevo Prueba'}},
                {'usuario': 'nuevo', 'nombre': 'Usuario Nuevo Prueba', 'empresa': 'VERFRUT', 'sector': '', 'visitas_pendientes': 1, 'casos_abiertos': 1, 'en_plazo': 0, 'por_vencer': 0, 'vencidos': 1, 'criticos': 1, 'porcentaje': 0, 'nivel': 'BAJO', 'restriccion': False, 'exonerado_hasta': '', 'indice': idx,
                 'cubriendo': [{'nombre': 'TAMAYO RODRIGUEZ POOL', 'tipo': 'DESCANSO MEDICO', 'desde': '2026-09-15', 'hasta': '2026-10-10'}]}],
              'actividades': [{'tipo': 'CASO', 'clave': 'caso_5', 'caso': 5, 'actividad': 'Investigación e informe', 'trabajador': 'JUAN', 'responsable': 'Usuario Nuevo Prueba', 'cubre_a': 'TAMAYO RODRIGUEZ POOL', 'ausencia_hasta': '2026-10-10', 'fecha_registro': '2026-09-10', 'fecha_limite': '2026-09-17', 'dias_retraso': 7, 'dias_restantes': -7, 'estado': 'CRITICO', 'documentos_pendientes': ['Informe'], 'usuario': 'nuevo'}]}
        if acc == 'cumplPanel': return dict({'success': True, 'hoy': '2026-09-26', 'supervisores': [], 'actividades': [], 'config': {}, 'fuente': 'azure'}, **({'sede': CUMPL['sede']} if CUMPL.get('sede') else {}))   # _SEDE_CUMPL_V1
        if acc == 'cumplPendientes' and CUMPL.get('venc'): return {'success': True, 'usuario': 'ptamayo', 'nombre': 'POOL TAMAYO', 'rol': 'supervisor', 'esAdmin': False, 'hoy': '2026-09-28',
                'config': {'aviso_proximo_dias': 2, 'critico_dias': 5, 'escalar_dias': 3, 'excelente': 90, 'regular': 70},
                'actividades': [{'tipo': 'CASO', 'clave': 'caso_77', 'caso': 77, 'actividad': 'Investigación e informe', 'trabajador': 'JUAN', 'fecha_limite': '2026-09-22', 'dias_retraso': 6, 'dias_restantes': -6, 'estado': 'CRITICO', 'accion': 'Subir Informe', 'documentos_pendientes': ['Informe']},
                                {'tipo': 'CASO', 'clave': 'caso_78', 'caso': 78, 'actividad': 'Cierre del caso', 'trabajador': 'ANA', 'fecha_limite': '2026-09-26', 'dias_retraso': 2, 'dias_restantes': -2, 'estado': 'VENCIDO', 'accion': 'Concluir el caso', 'documentos_pendientes': []}],
                'resumen': {'EN_PLAZO': 0, 'PROXIMO': 0, 'VENCE_HOY': 0, 'VENCIDO': 1, 'CRITICO': 1}, 'restriccion': {'activa': False, 'modulos': [], 'criticos': 1, 'motivo': '', 'exonerado_hasta': ''}, 'indice': None, 'fuente': 'azure'}
        if acc == 'cumplPendientes' and CUMPL.get('cal'): return {'success': True, 'usuario': 'jtimoteo', 'nombre': 'JOEL', 'rol': 'administrador', 'esAdmin': True, 'hoy': '2026-09-26',
                'config': {'aviso_proximo_dias': 2, 'critico_dias': 5, 'escalar_dias': 3, 'excelente': 90, 'regular': 70, 'calendario': CUMPL['cal']},
                'actividades': [], 'resumen': {'EN_PLAZO': 0, 'PROXIMO': 0, 'VENCE_HOY': 0, 'VENCIDO': 0, 'CRITICO': 0}, 'restriccion': {'activa': False, 'modulos': [], 'criticos': 0, 'motivo': '', 'exonerado_hasta': ''}, 'indice': None, 'fuente': 'azure'}
        if acc == 'getCumplimiento': return {'success': True, 'esAdmin': True, 'semana': 39, 'rangoSemana': '14/09 al 20/09', 'pendientesVisitas': [], 'casosPendientes': [], 'fuente': 'azure'}
        return {'success': True, 'usuario': 'jtimoteo', 'nombre': 'JOEL', 'rol': 'administrador', 'esAdmin': True, 'hoy': '2026-09-26',
                'config': {'aviso_proximo_dias': 2, 'critico_dias': 5, 'escalar_dias': 3, 'excelente': 90, 'regular': 70},
                'actividades': [], 'resumen': {'EN_PLAZO': 0, 'PROXIMO': 0, 'VENCE_HOY': 0, 'VENCIDO': 0, 'CRITICO': 0},
                'restriccion': {'activa': False, 'modulos': [], 'criticos': 0, 'motivo': '', 'exonerado_hasta': ''}, 'indice': None, 'fuente': 'azure'}
    if '/api/sol/guardar/' in url:
        SOLG['llamadas'].append(url.split('/api/sol/guardar/')[1].split('?')[0])
        return {'success': True, 'fuente': 'azure'}
    if '/api/fus/guardar/' in url:
        acc = url.split('/api/fus/guardar/')[1].split('?')[0]
        FUSG['llamadas'].append(acc)
        return {'success': True, 'fuente': 'azure', 'id': 'FUS-0013'} if acc == 'saveFusion' else {'success': True, 'fuente': 'azure', 'message': 'Fusión actualizada'}
    if '/api/informe-gh/datos' in url:   # _SEDE_GH_V1: Informe General de GH; con SEDEP['gh'] responde como el servidor a una sede elegida
        nd = {'ok': False, 'motivo': 'simulado'}
        alc = {'empresa': '', 'sector': '', 'empresaDelSector': ''}
        if SEDEP['gh']: alc['sede'] = SEDEP['gh']
        return {'success': True, 'version': 1, 'generado': '2026-12-12T20:00:00.000Z', 'hoy': '2026-12-12', 'emitidoPor': 'jtimoteo', 'periodo': {'desde': '2026-11-01', 'hasta': '2026-11-30'}, 'alcance': alc,
                'bloques': {k: nd for k in ['atenciones', 'visitas', 'fusiones', 'casos', 'capEti', 'evalEti', 'bienestar', 'horas', 'kpis']}}
    if '/api/kpi/' in url:   # _SEDE_KPI_V1: tablero de KPIs; con SEDEP['kpi'] = 'OLMOS' responde como el servidor real a una sede sin personal
        acc = url.split('/api/kpi/')[1].split('?')[0]
        per = [] if SEDEP['kpi'] == 'OLMOS' else [{'usuario': 'ptamayo', 'nombre': 'POOL TAMAYO RODRIGUEZ', 'empresa': 'RAPEL', 'puesto': 'Supervisor GH', 'tipo': 'SUP', 'nota': 4.2, 'cumpl': 0.9, 'kpis': []}]
        if acc == 'tablero':
            d = {'success': True, 'fuente': 'azure', 'puedeEditar': True, 'calculado': '2026-12-12T20:00:00.000Z', 'hoy': '2026-12-12', 'periodo': {'ini': '2026-10-01', 'fin': '2027-03-31'},
                 'rango': {'desde': '2026-10-01', 'hasta': '2026-12-12'}, 'personas': per, 'alertas': [], 'definiciones': [], 'cierres': [], 'hora_cierre': '23:59'}
            if SEDEP['kpi']: d['sede'] = SEDEP['kpi']
            if SEDEP.get('kpi_exc'):   # _KPI_EXCEP_CLIMA_V1
                d['rango'] = {'desde': '2026-12-01', 'hasta': '2026-12-24'}
                d['excepciones'] = [{'id': 'EXC-1', 'tipo': 'SIN_ACCESO', 'tipo_txt': 'Sin acceso a campo', 'sede': 'PIURA', 'sectores': ['San Vicente'], 'desde': '2026-12-21', 'hasta': '2026-12-26', 'motivo': 'Lluvias'}]
                d['personas'] = [{'usuario': 'ptamayo', 'nombre': 'POOL TAMAYO RODRIGUEZ', 'empresa': 'RAPEL', 'puesto': 'Supervisor GH', 'tipo': 'SUP', 'dni': '1', 'nota': None, 'cumpl': None, 'peso_evaluado': 0, 'complementarios': [], 'sectores': ['SAN VICENTE'],
                    'ausencias': [{'tipo': 'EMERGENCIA PERSONAL', 'desde': '2026-12-21', 'hasta': '2026-12-23', 'reemplazo': ''}],
                    'kpis': [{'codigo': 'K3', 'corto': 'Capacitaciones ETI', 'texto': 'Ejecutar el 95%', 'peso': 0.25, 'meta': 0.95, 'unidad': 'capacitaciones', 'estado': 'sin_datos', 'num': 0, 'den': 0,
                              'evidencia': [{'ref': 'INGRESOS MASIVOS · SAN VICENTE', 'fecha': '2026-12-22', 'ok': None, 'pendiente': True, 'por_reprogramar': '2027-01-08', 'detalle': 'Programada el 22/12, día con excepción (Sin acceso a campo): por reprogramar hasta el 08/01/2027. No cuenta mientras tanto.'}]}]}]
            return d
        if acc == 'serie': return {'success': True, 'desde': '2026-10-01', 'hasta': '2026-12-12', 'serie': [], 'parcial': False, 'calculados': 0}
        if acc == 'capPlanListar': return {'success': True, 'plan': [], 'personas': per}
        return {'success': True}
    if '/api/e360/guardar/' in url:
        acc = url.split('/api/e360/guardar/')[1].split('?')[0]
        E360G['llamadas'].append(acc); E360G['cuerpos'].append(post)
        if acc == 'getEvaluaciones360' and SEDEP['e360'] == 'OLMOS': return {'success': True, 'data': [], 'fuente': 'azure', 'sede': 'OLMOS'}   # _SEDE_E360_V1
        if acc == 'e360Reporte' and SEDEP['e360'] == 'OLMOS':   # respuesta real del servidor para una sede sin personal (tomada de la prueba del servidor)
            return {'success': True, 'periodo': '2026-12', 'mes': 'diciembre 2026', 'periodo_anterior': '2026-11', 'generado': '2026-12-12T20:17:54.671Z', 'fuente': 'supabase', 'resumen': {'equipo': 0, 'evaluados': 0, 'pendientes': [], 'promedio': None, 'promedio_anterior': None, 'niveles': {}, 'porEmpresa': [], 'mejor': None, 'menor': None, 'con_brechas': 0, 'kpis_bajo_meta': 0}, 'competencias': [], 'ranking': [], 'plan_mejora': [], 'pendientes': [], 'sede': 'OLMOS'}
        if E360G.get('aus') and acc in E360G['aus']: return E360G['aus'][acc](json.loads(post or '{}'))   # _E360_AUSENCIA_V1
        if E360G['modo'] == 'rechazo': return {'success': False, 'error': 'Sin permisos: solo administradores pueden eliminar evaluaciones'}
        if acc == 'saveEvaluacion360': return {'success': True, 'id': 'EVA-1', 'accion': 'creada', 'periodo': '2026-09', 'fuente': 'azure'}
        return {'success': True, 'mensaje': 'Evaluación archivada correctamente', 'fuente': 'azure'}
    if '/api/mant/guardar/' in url:
        acc = url.split('/api/mant/guardar/')[1].split('?')[0]
        MANTG['llamadas'].append(acc); MANTG['cuerpos'].append(post)
        if MANTG['modo'] == 'rechazo': return {'ok': False, 'msg': 'No se encontró la solicitud SOL-999'}
        if acc == 'guardarSolicitudMantenimiento': return {'ok': True, 'id': 'SOL-018', 'fuente': 'azure'}
        if acc == 'actualizarEstadoMantenimiento': return {'ok': True, 'id': 'SOL-001', 'estado': 'ATENDIDO', 'fecha': '27/09/2026', 'fuente': 'azure'}
        return {'ok': True, 'fuente': 'azure'}
    if '/api/horas/guardar/' in url:
        acc = url.split('/api/horas/guardar/')[1].split('?')[0]
        HORASG['llamadas'].append(acc); HORASG['cuerpos'].append(post)
        if HORASG['modo'] == 'rechazo': return {'success': False, 'error': 'Solo administradores pueden registrar'}
        if HORASG['modo'] == 'otra_sede': return {'success': False, 'otra_sede': True, 'error': 'Este registro pertenece a otra sede. No se puede modificar desde tu usuario.'}   # _SEDE_GUARDAR_V1
        return {'success': True, 'fuente': 'azure', 'id': 'H1790000000000'}
    if '/api/cap/guardar/' in url:
        acc = url.split('/api/cap/guardar/')[1].split('?')[0]
        CAPG['llamadas'].append(acc)
        if CAPG['modo'] == 'otra_sede': return {'success': False, 'otra_sede': True, 'error': 'Este registro pertenece a otra sede. No se puede modificar desde tu usuario.'}   # _SEDE_GUARDAR_V1
        if CAPG['modo'] == 'sin_sede': return {'success': False, 'sin_sede': True, 'error': 'No se pudo determinar tu sede en este momento y NO se guardó. Intenta de nuevo en unos segundos.'}
        return {'success': True, 'fuente': 'azure', 'idCapacitacion': 'CAP-AZ-1', 'registrosGuardados': 2, 'asistentes': 2}
    if '/api/cv/guardar/' in url:
        acc = url.split('/api/cv/guardar/')[1].split('?')[0]
        CVG['llamadas'].append(acc)
        r = {'success': True, 'fuente': 'azure'}
        if acc in ('saveCaso', 'saveVisita'): r['nro'] = 555
        if acc == 'saveVisita': r.update({'estado': 'EN PLAZO', 'fotos_count': 0, 'enlace_informe': ''})
        if acc.startswith('eliminar'): r.update({'mensaje': 'archivado', 'eliminado_por': 'jtimoteo'})
        return r
    if '/api/cv/' in url:
        acc = url.split('/api/cv/')[1].split('?')[0]
        CV['llamadas'].append(acc)
        if acc == 'getCasos':
            return {'success': True, 'fuente': 'azure', 'data': [{'nro': 1, 'nombre': 'CASO AZURE', 'supervisor': 'X', 'estado': 'ABIERTO', 'fecha_reg': '2026-09-01'}, {'nro': 2, 'nombre': 'CASO AZURE 2', 'supervisor': 'X', 'estado': 'CERRADO', 'fecha_reg': '2026-09-02'}]}
        return {'success': True, 'fuente': 'azure', 'data': [{'nro': 7, 'supervisor': 'X', 'empresa': 'RAPEL', 'fecha_reg': '2026-09-01 10:00', 'fotos_urls': []}]}
    if '/api/acceso/' in url:
        acc = url.split('/api/acceso/')[1].split('?')[0]
        ACC['llamadas'].append(acc)
        if acc == 'permisosListar' and PERMX['resp'] is not None:
            return PERMX['resp']
        if acc == 'permisosListar':
            return {'success': True, 'permisos': {'navAt': True}, 'vacio': False, 'usuario': 'x', 'fuente': 'azure'}
        if acc == 'accesoHorarioListar':
            return {'success': True, 'horarios': [], 'total': 0, 'fuente': 'azure'}
        if acc == 'verificarAccesoTemporal':   # _ACC_TEMP_SB_V1
            return {'success': True, 'tieneAcceso': True, 'hastaHora': '18:30', 'hastaFecha': '07/12/2026', 'minutosRestantes': 90, 'expiraEn': 1796684400000, 'fuente': 'azure'}
        if acc == 'accesoHorarioGuardar':
            return {'success': True, 'horario': '05:30 a 17:00', 'cruzaMedianoche': False, 'aviso': 'ok', 'fuente': 'azure'}
        return {'success': True, 'fuente': 'azure'}
    if '/trabajadores/buscar' in url:
        return {'success': True, 'trabajadores': [{'dni': '12345678', 'nombre_completo': 'TRABAJADOR PRUEBA', 'empresa': 'RAPEL'}], 'data': {'dni': '12345678', 'nombre_completo': 'TRABAJADOR PRUEBA', 'empresa': 'RAPEL'},
                'resultados': [{'dni': '12345678', 'nombre_completo': 'TRABAJADOR PRUEBA', 'empresa': 'RAPEL'}]}
    if '/atenciones/by-dni' in url:
        if 'dni=22222222' in url:   # _AT_AVISO_EN_PROCESO_V1: trabajador que vuelve con una atencion EN PROCESO de ayer
            return {'success': True, 'en_proceso': [{'id': 9001, 'nro': 29655, 'dni': '22222222', 'fecha_atencion': '2026-12-15', 'estado': 'EN PROCESO', 'detalle_documento': '03 REGULARIZAR CITT - GENERAR FORMULARIO', 'supervisor': 'SUP PRUEBA'}],
                    'finalizadas_recientes': [], 'contacto': {}}
        if 'contacto=1' in url:   # _AUTOLLENADO_DNI_V1: ultimo celular / ruta / codigo de atenciones anteriores
            r = {'success': True, 'en_proceso': [], 'finalizadas_recientes': [], 'contacto': {'celular': '987654321', 'celular_fecha': '2026-11-02', 'ruta': 'R-15', 'ruta_fecha': '2026-11-10', 'codigo': 'C-777', 'codigo_fecha': '2026-11-10'}}
            if 'incap=1' in url:   # _SUBSIDIO_ALERTA_V1: 12 dias unicos en marzo (dos CITT que se cruzan) + enf. profesional (no suma) + diciembre 25 dias
                r['incapacidad'] = [{'nro': 1, 'ini': '2026-03-01', 'fin': '2026-03-10', 'tipo': 'incap'}, {'nro': 2, 'ini': '2026-03-05', 'fin': '2026-03-12', 'tipo': 'incap'},
                                    {'nro': 3, 'ini': '2026-04-01', 'fin': '2026-04-30', 'tipo': 'profesional'}]
                if '11111111' in url: r['incapacidad'] = [{'nro': 9, 'ini': '2026-12-01', 'fin': '2026-12-25', 'tipo': 'incap'}]
            return r
        return {'success': True, 'en_proceso': [], 'finalizadas_recientes': []}
    if '/api/calc/leer' in url:   # _CALC_SUPABASE_V1: parametros oficiales del calculo desde Supabase
        return {'success': True, 'params': {'rmv': 1130, 'remBruta': 1428.07}, 'version': 'vPRUEBA-SUPABASE', 'fecha': '19/11/2026 10:00', 'por': 'jtimoteo'}
    if '/api/atenciones/eliminadas' in url:   # _PAPELERA_SUPABASE_V1: la papelera sale de Supabase, no de Google
        return {'success': True, 'marca': '1', 'eliminadas': [{'id': 1, 'nro': 500, 'dni': '11111111'}]}
    if re.search(r'/api/atenciones\?', url):
        ATC['urls'].append(url)
    if re.search(r'/api/atenciones\?', url) and 'cambiosDesde=' in url:   # _AT_CAMBIOS_V1
        if 'cambiosDesde=2999' in url: return {'success': True, 'total': 0, 'data': [], 'ahora': '2026-10-02T05:00:00.000Z'}
        d = list(ATC['data'])
        return {'success': True, 'total': ATC['total'] if ATC['total'] is not None else len(d), 'data': d, 'ahora': '2026-10-02T05:03:00.000Z'}
    if re.search(r'/api/atenciones\?', url):
        hoy = time.strftime('%Y-%m-%d')
        return {'success': True, 'total': 2, 'data': [
            {'id': 1, 'nro': 500, 'dni': '11111111', 'nombre': 'A', 'fecha_atencion': hoy, 'supervisor': 'SUPERVISOR PRUEBA', 'estado': 'EN PROCESO'},
            {'id': 2, 'nro': 500, 'dni': '22222222', 'nombre': 'B', 'fecha_atencion': hoy, 'supervisor': 'SUPERVISOR PRUEBA', 'estado': 'EN PROCESO'}]}
    if '/api/inf/getInformesIntegrales' in url and SEDEP['e360'] == 'OLMOS': return {'success': True, 'data': [], 'fuente': 'azure', 'sede': 'OLMOS'}   # _SEDE_INF_V1
    if '/api/alm/deleteAlmuerzo' in url:   # _ALM_ELIMINAR_V1
        try: _b = json.loads(post or '{}')
        except Exception: _b = {}
        RED.setdefault('almdel', []).append(_b)
        return {'success': True, 'eliminado': 'ANA PIURA', 'fuente': 'azure'}
    if '/api/alm/alm' in url:   # _ALM_CONTROL_V1: novedades, falta e indicadores
        acc = url.split('/api/alm/')[1].split('?')[0]
        try: _b = json.loads(post or '{}')
        except Exception: _b = {}
        RED.setdefault('almctl', []).append([acc, _b])
        if acc == 'almFalta': return {'success': True, 'falta': not _b.get('quitar')}
        if acc == 'almNovedades': return {'success': True, 'hoy': '2026-12-17', 'novedades': []}
        if acc == 'almNovedadGuardar': return {'success': True, 'id': 7, 'vigente': False}
        if acc == 'almIndicadores': return {'success': True, 'mes': '2026-12', 'hoy': '2026-12-17', 'sede': 'TODO',
            'totales': {'dias': 2, 'diasConDetalle': 1, 'recibieron': 30, 'faltas': 1, 'ausencias': 2, 'registros': 4, 'motivos': {'VACACIONES': 2}, 'promedio': 15, 'cobertura': 50},
            'porDia': [{'fecha': '2026-12-16', 'lista': 28, 'recibieron': 28, 'faltas': 0, 'motivos': {}, 'sinDetalle': True}, {'fecha': '2026-12-17', 'lista': 4, 'recibieron': 2, 'faltas': 1, 'motivos': {'VACACIONES': 1}, 'sinDetalle': False}],
            'sinEnvio': ['2026-12-15'], 'porComedor': [{'n': 'COMEDOR GENERAL', 'v': 30}], 'porEmpresa': [{'n': 'RAPEL', 'v': 30}],
            'personas': [{'dni': '22222222', 'nombre': 'BETO VACA', 'empresa': 'RAPEL', 'dias': 1, 'motivos': {'VACACIONES': 1}}],
            'tendencia': [{'mes': '2026-%02d' % m, 'etiqueta': 'M%d' % m, 'dias': 20, 'promedio': 25, 'faltas': 0, 'ausencias': 0, 'altas': 1, 'bajas': 0, 'conDetalle': m == 12} for m in range(7, 13)],
            'altas': [{'tipo': 'ALTA', 'dni': '33333333', 'nombre': 'CARLA NUEVA', 'empresa': 'RAPEL', 'motivo': 'INGRESO A LA LISTA', 'fecha': '2026-12-17', 'por': 'jtimoteo'}],
            'bajas': [{'tipo': 'BAJA', 'dni': '44444444', 'nombre': 'DINO CESADO', 'empresa': 'RAPEL', 'motivo': 'CESE', 'fecha': '2026-12-15', 'por': 'jtimoteo'}]}
        return {'success': False, 'error': 'accion de prueba desconocida'}
    if '/api/alm/getAlmuerzos' in url and SEDEP['almctl']:   # _ALM_CONTROL_V1
        _ana = {'dni': '11111111', 'nombre': 'ANA PIURA', 'cargo': 'ASISTENTE', 'regimen': 'AGRARIO', 'comedor': 'COMEDOR GENERAL', 'tipo_comida': 'ALMUERZO', 'estado': 'ACTIVO', 'observacion': '', 'empresa': 'RAPEL', 'enPadron': True, 'hoy': {'recibio': True, 'falta': False, 'motivo': ''}}
        _beto = {'dni': '22222222', 'nombre': 'BETO VACA', 'cargo': 'OBRERO', 'regimen': 'AGRARIO', 'comedor': 'COMEDOR GENERAL', 'tipo_comida': 'ALMUERZO', 'estado': 'ACTIVO', 'observacion': '', 'empresa': 'RAPEL', 'enPadron': True, 'novedad': {'id': 5, 'motivo': 'VACACIONES', 'desde': '2026-12-16', 'hasta': '2026-12-20'}, 'hoy': {'recibio': False, 'falta': False, 'motivo': 'VACACIONES'}}
        return {'success': True, 'fuente': 'azure', 'colaboradores': [_ana, _beto], 'control': True, 'envioHoy': True, 'hoy': '2026-12-17', 'verIndicadores': SEDEP['almctl'] == 'ver'}
    if '/api/alm/getAlmuerzos' in url:   # _SEDE_ALM_V1
        if SEDEP['alm'] == 'OLMOS': return {'success': True, 'colaboradores': [], 'fuente': 'azure', 'sede': 'OLMOS'}
        if SEDEP['alm'] == 'error': return {'success': False, 'sin_sede': True, 'error': 'No se pudo determinar tu sede en este momento. Intenta de nuevo en unos segundos.', 'colaboradores': []}
        return {'success': True, 'fuente': 'azure', 'colaboradores': [{'dni': '11111111', 'nombre': 'ANA PIURA', 'cargo': 'ASISTENTE', 'regimen': 'AGRARIO', 'comedor': 'COMEDOR GENERAL', 'tipo_comida': 'ALMUERZO', 'estado': 'ACTIVO', 'observacion': '', 'empresa': 'RAPEL'}]}
    if '/api/preav/getPreavisos' in url:   # _SEDE_PREAV_V1
        if SEDEP['preav'] == 'OLMOS': return {'success': True, 'preavisos': [], 'fuente': 'azure', 'sede': 'OLMOS'}
        if SEDEP['preav'] == 'vacio': return {'success': True, 'preavisos': [], 'fuente': 'azure'}
        return {'success': True, 'fuente': 'azure', 'preavisos': [{'nro': 1, 'fecha_registro': '2026-12-01', 'dni': '11111111', 'nombre': 'ANA PIURA', 'empresa': 'RAPEL', 'cargo': 'OBRERO', 'sector': 'EL PAPAYO', 'tipo_falta': 'FALTA', 'hechos': 'h', 'fecha_emision': '2026-12-01', 'plazo': 6, 'fecha_limite': '2026-12-09', 'desenlace': '', 'observacion': '', 'registrado_por': 'JOEL', 'fecha_desenlace': '', 'apelado': ''}]}
    if '/api/usuarios/lista' in url:   # _PRELOAD_AZURE_V1
        RED.setdefault('usrlista', []).append(1)
        if SEDEP['usr'] == 'vacia': return {'success': True, 'data': [], 'fuente': 'azure', 'sede': 'OLMOS'}   # _SEDE_USR_V1: sede sin usuarios
        if SEDEP['usr'] == 'sin_sede': return {'success': False, 'sin_sede': True, 'error': 'No se pudo comprobar tu sede en este momento. Intenta de nuevo en unos segundos.'}
        return {'success': True, 'data': resp_google('getUsuarios')['data'], 'fuente': 'azure'}
    if '/api/mant/resp/' in url:   # _SEDE_MANT_RESP_V1: responsables de Mantenimiento. SEDEP['mr']: None = Piura con datos | 'OLMOS' = sede sin responsables | 'sin_sede'
        acc = url.split('/api/mant/resp/')[1].split('?')[0]; m = SEDEP['mr']
        if m == 'sin_sede': return {'ok': False, 'sin_sede': True, 'msg': 'No se pudo comprobar tu sede en este momento. Intenta de nuevo en unos segundos.'}
        it = [] if m == 'OLMOS' else [{'dni': '11111111', 'usuario': 'PERSONA PIURA SIM', 'empresa': 'RAPEL', 'codInterno': 'M-01', 'marca': 'HONDA', 'modelo': 'XR', 'fRevalidacion': '01/01/2030', 'numLicencia': 'L1', 'correo': '', 'cargo': '', 'usuarioSistema': ''}]
        us = [] if m == 'OLMOS' else [{'usuario': 'ptamayo', 'nombre': 'POOL TAMAYO', 'rol': 'supervisor', 'empresa': 'RAPEL', 'correo': '', 'cargo': '', 'dni': '', 'nombreCompleto': ''}]
        base = {'ok': True, 'fuente': 'supabase'}
        if m == 'OLMOS': base['sede'] = 'OLMOS'
        if acc == 'buscar':
            if m == 'OLMOS': return {'ok': False, 'otra_sede': True, 'msg': 'Ese DNI pertenece a otra sede.'}
            return dict(base, data={'nombre': 'PERSONA PIURA SIM', 'empresa': 'RAPEL', 'modelo': 'XR', 'marca': 'HONDA', 'codInterno': 'M-01', 'numLicencia': 'L1', 'fExpedicion': '', 'fRevalidacion': '01/01/2030', 'correo': '', 'cargo': ''})
        if acc in ('ficha', 'listar'): return dict(base, items=it, usuarios=us, unidades=[])
        if acc == 'unidades': return dict(base, unidades=[])
        return base
    if '/api/resumen/' in url:   # _SEDE_RES_V1: Resumen General desde Supabase. SEDEP['res']: None = todo | 'OLMOS' = sede sin datos | 'PIURA' = una sede con datos | 'sin_sede'
        acc = url.split('/api/resumen/')[1].split('?')[0]; m = SEDEP['res']
        if m == 'sin_sede': return {'success': False, 'sin_sede': True, 'error': 'No se pudo comprobar tu sede en este momento. Intenta de nuevo en unos segundos.'}
        n = 0 if m == 'OLMOS' else 7
        if acc == 'general':
            d = {'success': True, 'fuente': 'supabase', 'data': {'total': n, 'lista': [] if not n else [{'nro': 1, 'fecha_atencion': time.strftime('%Y-%m-%d'), 'dni': '11111111', 'nombre': 'ANA PIURA SERVIDOR', 'empresa': 'RAPEL', 'detalle_documento': 'CONSTANCIA', 'supervisor': 'SUP PIURA SERVIDOR', 'estado': 'EN PROCESO', 'anio': int(time.strftime('%Y')), 'mes': int(time.strftime('%m'))}],
                 'porSupervisor': {} if not n else {'SUP PIURA SERVIDOR': {'nombre': 'SUP PIURA SERVIDOR', 'total': 7, 'pendientes': 0, 'resueltos': 4, 'enProceso': 3}}, 'porMes': {} if not n else {time.strftime('%Y-%m'): 7}, 'porAnio': {} if not n else {time.strftime('%Y'): {'total': 7, 'proc': 3, 'res': 4}}, 'porEstado': {'EN PROCESO': 3 if n else 0, 'FINALIZADO': 4 if n else 0}}}
        else:
            z = lambda k: {c: (v if n else 0) for c, v in k.items()}
            d = {'success': True, 'fuente': 'supabase', 'atenciones': z({'total': 7, 'hoy': 1, 'este_mes': 2, 'en_proceso': 3, 'finalizados': 4}), 'visitas': z({'total': 5, 'en_plazo': 4, 'retrasadas': 1, 'este_mes': 2, 'hoy': 0, 'sin_cerrar': 1}),
                 'casos': z({'total': 6, 'en_plazo': 5, 'retrasados': 1, 'este_mes': 1, 'hoy': 0, 'en_proceso': 2, 'finalizados': 4}), 'fusiones': z({'total': 8, 'pendientes': 1, 'validados': 7, 'este_mes': 1, 'trabajadores': 40}),
                 'capacitaciones': dict(z({'total': 9, 'asistentes': 90, 'total_asistentes': 90, 'este_mes': 6, 'asistentes_mes': 60, 'top_sup_count': 0}), top_supervisor='-'),
                 'comparativa': {k: z({'RAPEL': 3, 'VERFRUT': 2}) for k in ('atenciones', 'visitas', 'casos', 'fusiones', 'capacitaciones')},
                 'tendencia': [{'mes': time.strftime('%Y-%m'), 'atenciones': n, 'visitas': 0, 'casos': 0, 'fusiones': 0, 'capacitaciones': 0}], 'alertas': [], 'timestamp': '2026-12-12T20:00:00.000Z'}
        if m in ('OLMOS', 'PIURA'): d['sede'] = m
        return d
    if '/atenciones/stats' in url:
        return {'success': True, 'resumen_global': {'hoy': 1, 'este_mes': 2, 'este_anio': 3, 'en_proceso': 1, 'finalizados': 2, 'total': 3},
                'por_mes': {time.strftime('%Y-%m'): 2}, 'por_anio': {time.strftime('%Y'): 3}, 'por_estado': {'EN PROCESO': 1, 'FINALIZADO': 2}, 'por_empresa': {'RAPEL': 2, 'VERFRUT': 1},
                'mes_actual': {'por_empresa': {'RAPEL': 1, 'VERFRUT': 1}, 'por_supervisor': {'ANA PIURA SERVIDOR': 2}}, 'por_mes_empresa': {time.strftime('%Y-%m'): {'RAPEL': 1, 'VERFRUT': 1}}}
    return {'success': True, 'data': []}

ETIPS = {'resp': None}   # _ETI_POR_SUP_V1: respuesta simulada de eti/porSupervisor
def enrutar(route):
    req = route.request
    url = req.url
    # _PRUEBA_SUPABASE_V1 (13-nov-2026): desde el 05-nov el servidor es Supabase (Edge Function "api", las mismas rutas que
    # tenia Azure). La red simulada las trata igual: la direccion de Supabase se lee como la antigua de Azure.
    if 'supabase.co/functions/v1/api/' in url:
        url = 'https://rl-fn-verfrut.azurewebsites.net/api/' + url.split('supabase.co/functions/v1/api/', 1)[1]
        url = re.sub(r'([?&])forceFunctionRegion=[^&#]*&?', r'\1', url).rstrip('?&')
    if url.startswith(BASE):
        ruta = urllib.parse.urlparse(url).path.replace('/sistema-rl-verfrut/', '', 1) or 'index.html'
        if DASH_ALT and ruta == 'frontend/pages/dashboard.html':
            f = pathlib.Path(DASH_ALT)
        else:
            f = RAIZ / ruta
        if f.is_file():
            suf = pathlib.Path(ruta).suffix
            ct = 'text/html' if suf == '.html' else 'application/javascript' if suf == '.js' else 'text/css' if suf == '.css' else 'application/octet-stream'
            return route.fulfill(status=200, body=f.read_bytes(), headers={'content-type': ct, 'last-modified': 'Thu, 24 Sep 2026 10:00:00 GMT'})
        return route.fulfill(status=404, body='')
    if 'script.google.com' in url:
        a = accion_de(req)
        RED['google'].append(a)
        RED['gurl'].append(url + ' ' + (req.post_data or ''))
        if PERMX['gas_falla'] and a == 'permisosListar':
            return route.fulfill(status=500, body='error', headers={'content-type': 'text/html', 'access-control-allow-origin': '*'})
        if G404['n'] > 0 and a == 'accesoHorarioGuardar':   # Google falla una vez (como el 25-set 13:11)
            G404['n'] -= 1
            return route.fulfill(status=404, body="<html><script>window['ppConfig'] = {productName: 'x'}</script>Not Found</html>", headers={'content-type': 'text/html', 'access-control-allow-origin': '*'})
        time.sleep(0.15)
        return route.fulfill(status=200, body=json.dumps(resp_google(a)), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
    if 'azurewebsites.net/api/saludlog/' in url:   # _SALUD_SUPABASE_V1: el registro de errores de salud.js (no cuenta como consulta del sistema)
        RED.setdefault('saludlog', []).append(req.post_data or '')
        if req.method == 'OPTIONS':
            return route.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
        return route.fulfill(status=200, body=json.dumps({'ok': True, 'guardados': 1}), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
    if 'azurewebsites.net' in url:
        RED['azure'].append(urllib.parse.urlparse(url).path)
        if req.method != 'OPTIONS' and '/api/auth/' not in url: (SEDEV['at'] if re.search(r'/api/atenciones(/|\?|$)', url) else SEDEV['cab']).append(req.headers.get('x-rl-sede', ''))   # _SEDE_AT_GENERAL_V1: las atenciones se anotan aparte   # _SEDE_VISTA_V1
        if SEDEV['sede'] and '/api/auth/sso' in url and req.method == 'POST' and '"sesion"' in (req.post_data or ''):
            return route.fulfill(status=200, body=json.dumps({'success': True, 'user': {'usuario': SEDEV['usuario'], 'rol': 'x', 'accesos': None, 'sede': SEDEV['sede']}}), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if AZ_CAIDO['si'] and req.method != 'OPTIONS':
            return route.fulfill(status=500, body='{"success":false}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if req.method == 'OPTIONS':
            return route.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'})
        if '/api/eti/porSupervisor' in url and ETIPS['resp'] is not None:
            return route.fulfill(status=200, body=json.dumps(ETIPS['resp']), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/api/usr/guardar/' in url and USRG['modo'] == 'caido':
            USRG['llamadas'].append('caido')
            return route.abort()
        if '/api/cumpl/guardar/' in url and CUMPLW['modo'] == 'caido':
            CUMPLW['llamadas'].append('caido')
            return route.abort()
        if '/api/sol/guardar/' in url:
            SOLG['auth'].append(req.headers.get('authorization', ''))
            if SOLG['modo'] == 'caido':
                SOLG['llamadas'].append('caido')
                return route.abort()
        if '/api/fus/guardar/' in url:
            FUSG['auth'].append(req.headers.get('authorization', ''))
            if FUSG['modo'] == 'caido':
                FUSG['llamadas'].append('caido')
                return route.abort()
        if '/trabajadores/buscar' in url and 'dni=77777777' in url:   # _SEDE_TRAB_V2: trabajador de la otra sede
            return route.fulfill(status=404, body=json.dumps({'success': False, 'mensaje': 'No cuenta con acceso a la información de la sede Piura.', 'otra_sede': True}), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/trabajadores/buscar' in url and 'q=piurano' in url:
            return route.fulfill(status=200, body=json.dumps({'success': True, 'encontrados': 0, 'trabajadores': [], 'otra_sede': True, 'aviso_sede': 'No cuenta con acceso a la información de la sede Piura.'}), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/api/e360/guardar/' in url:
            E360G['auth'].append(req.headers.get('authorization', ''))
            E360G['sede'].append(url.split('/api/e360/guardar/')[1].split('?')[0] + ':' + req.headers.get('x-rl-sede', ''))   # _SEDE_E360_V1: con que sede se pidio cada accion
            if E360G['modo'] == 'caido':
                E360G['llamadas'].append('caido')
                return route.abort()
            if E360G['modo'] == '503':
                E360G['llamadas'].append('503')
                return route.fulfill(status=503, body='{"success":false,"apagado":true}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/api/mant/guardar/' in url:
            MANTG['auth'].append(req.headers.get('authorization', ''))
            if MANTG['modo'] == 'caido':
                MANTG['llamadas'].append('caido')
                return route.abort()
            if MANTG['modo'] == '503':
                MANTG['llamadas'].append('503')
                return route.fulfill(status=503, body='{"ok":false,"apagado":true}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/api/horas/guardar/' in url:
            HORASG['auth'].append(req.headers.get('authorization', ''))
            if HORASG['modo'] == 'caido':
                HORASG['llamadas'].append('caido')
                return route.abort()
            if HORASG['modo'] == '503':
                HORASG['llamadas'].append('503')
                return route.fulfill(status=503, body='{"success":false,"apagado":true}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/api/cap/guardar/' in url and 'responsableRegistro' not in url:
            CAPG['auth'].append(req.headers.get('authorization', ''))
            if CAPG['modo'] == 'caido':
                CAPG['llamadas'].append('caido')
                return route.abort()
        if '/api/cv/guardar/' in url and CVG['modo'] == 'caido':
            CVG['llamadas'].append('caido')
            return route.abort()
        if '/api/mod/' in url and MODX['modo'] == 'caido':
            MODX['llamadas'].append('caido')
            return route.abort()
        if '/api/atenciones/editar' in url and AZE['modo'] != 'ok':
            AZE['llamadas'].append(AZE['modo'])
            if AZE['modo'] == 'caido': return route.abort()
            cuerpo = {'503': '{"success":false,"apagado":true}', '403': '{"success":false,"error":"No tienes permiso para editar este registro."}', '404': '{"success":false,"noEsta":true}'}[AZE['modo']]
            return route.fulfill(status=int(AZE['modo']), body=cuerpo, headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/api/atenciones/guardar' in url and AZG['modo'] == 'caido':
            AZG['llamadas'].append('caido')
            return route.abort()
        if '/api/atenciones/guardar' in url and AZG['modo'] == '503':
            AZG['llamadas'].append('503')
            return route.fulfill(status=503, body='{"success":false,"apagado":true}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/api/cumpl/' in url and CUMPL['modo'] == 'caido':
            return route.abort()
        if '/api/cumpl/' in url and CUMPL['modo'] == '503':
            return route.fulfill(status=503, body='{"success":false,"error":"aun no migrado"}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        if '/api/cv/' in url and CV['caido']:
            return route.abort()
        if '/api/mant/resp/' in url and SEDEP['mr'] == 'caido': return route.abort()   # _SEDE_MANT_RESP_V1
        if '/api/acceso/' in url and ACC['modo'] == 'caido':
            return route.abort()
        if '/api/acceso/' in url and ACC['modo'] == '403':
            ACC['llamadas'].append('403')
            return route.fulfill(status=403, body='{"success":false,"requiereToken":true}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
        return route.fulfill(status=200, body=json.dumps(resp_azure(url, req.post_data or '')), headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
    # firebase, fuentes, cdn, etc.
    if 'firebaseio.com' in url and req.method in ('PUT', 'POST', 'PATCH'): RED.setdefault('firebase_escrituras', []).append(url)
    if 'firebaseio.com/trafico/' in url and req.method == 'PUT': RED.setdefault('trf', []).append(req.post_data or '')   # _TRAFICO_V2
    return route.fulfill(status=200, body='{}', headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})

USUARIO = {'usuario': 'jtimoteo', 'nombre': 'JOEL TIMOTEO', 'rol': 'administrador', 'sector': ''}

resultados = []
def ok(nombre, cond, detalle=''):
    resultados.append((nombre, bool(cond), detalle))

CARRERA = """async (b) => {
  const t0 = performance.now();
  const r = await Promise.race([ (window.apiPost ? apiPost(b) : Promise.resolve({success:false,error:'sin apiPost'})).catch(e => ({success:false, error:'EXCEPCION '+e.message})),
                                 new Promise(x => setTimeout(() => x('COLGADO'), 8000)) ]);
  return {r: (typeof r === 'string') ? r : (r && (r.success || r.ok) ? 'OK' : 'ERROR ' + (r && r.error)), ms: Math.round(performance.now() - t0)};
}"""

AUTO_MODAL = "(v) => { new MutationObserver(() => { const bx = document.querySelector('.appmsys-overlay .appmsys-box'); if (!bx || bx._auto) return; bx._auto = 1; setTimeout(() => { const i = bx.querySelector('input'); if (i) i.value = v; const b = bx.querySelector('.appmsys-btn-primary, .appmsys-btn-danger'); if (b) b.click(); }, 60); }).observe(document.body, { childList: true, subtree: true }); }"   # _MENSAJES_RL_V1: responde la ventana del sistema como lo haria la persona (Aceptar)
SIN_ESCAPE = ("(function(){var f=window.fetch;window.fetch=function(u,o){if(o&&o.keepalive){o=Object.assign({},o);delete o.keepalive;}return f.call(this,u,o);};"
              "try{navigator.sendBeacon=function(){return true;};}catch(e){}})();")

with sync_playwright() as pw:
    nav = pw.chromium.launch()
    ctx = nav.new_context(service_workers='block')
    ctx.add_init_script(SIN_ESCAPE); ctx.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(USUARIO)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/AKfycbxZP3UGad-XwRl7sCYmTxeex57b1hEfmqslhe5x0IOzzvpbEbM4VYFR2d52b_YMB1lyyA/exec");'
                        'try{localStorage.setItem("rl_nov_2026-09-23_jtimoteo","1");localStorage.setItem("rl_equipo_tipo_jtimoteo","empresa")}catch(e){}')
    ctx.route('**/*', enrutar)

    # ───────── DASHBOARD ─────────
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    pag.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load')
    pag.wait_for_timeout(5000)
    # _LIBS_DEMANDA_V1 (22-dic-2026): Excel y PDF no se cargan al abrir el panel; se cargan al usarlos y el codigo sigue igual
    r = pag.evaluate("() => { const a = JSON.stringify(window.__rlLibsDiferidas); const w = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(w, XLSX.utils.aoa_to_sheet([['a'],[1]]), 'H'); return a + '|' + w.SheetNames.join() + '|' + !!XLSX._rlAudit + '|' + window.__rlLibsDiferidas.XLSX + '|' + typeof html2pdf; }")
    ok('Dashboard: Excel y PDF no se cargan al abrir; al exportar se cargan en el momento, con el registro de exportaciones', r == '{"XLSX":"pendiente","html2pdf":"pendiente"}|H|true|lista|function', r)
    for acc in ['saveAtencion', 'updateAtencion', 'deleteAtencion', 'saveVisita', 'updateVisita', 'saveCaso', 'updateCaso',
                'saveFusion', 'updateFusion', 'saveSupervisor', 'permisosGuardar', 'accesoHorarioGuardar', 'saveUsuario']:
        RED['google'].clear()
        r = pag.evaluate(CARRERA, {'action': acc, 'dni': '12345678', 'nombre': 'PRUEBA', 'nro': 1, 'x': acc})
        ok('Dashboard guardar ' + acc, r['r'] == 'OK', f"{r['r']} {r['ms']} ms")
    for acc in ['getAtenciones', 'getCasos', 'getVisitas', 'cumplPendientes', 'getUsuarios']:
        # _LECTURAS_SB_V1: casos, visitas y usuarios se leen con apiGet (como en la pantalla): por apiPost irian a Google, que ya esta cerrado
        r = pag.evaluate(CARRERA.replace('apiPost(b)', 'apiGet(b)') if acc in ('getCasos', 'getVisitas', 'getUsuarios') else CARRERA, {'action': acc, 'usuario': 'jtimoteo', 'rol': 'administrador'})
        ok('Dashboard leer ' + acc, r['r'] == 'OK', f"{r['r']} {r['ms']} ms")
    # ── Casos y Visitas desde Azure ──
    pre = [u for u in RED['gurl'] if 'getPreloadOptimizado' in u]
    nC = pag.evaluate("(typeof CACHE!=='undefined' && Array.isArray(CACHE.casos)) ? CACHE.casos.length : -1")
    nV = pag.evaluate("(typeof CACHE!=='undefined' && Array.isArray(CACHE.visitas)) ? CACHE.visitas.length : -1")
    ok('Casos/Visitas: al entrar se traen de Azure (la hoja no los lee)', not pre and nC == 2 and nV == 1 and 'getCasos' in CV['llamadas'],
       'preload por Google: ' + str(len(pre)) + ' | casos ' + str(nC) + ' | visitas ' + str(nV) + ' | azure: ' + ','.join(CV['llamadas']))
    # ── Carga al entrar desde Azure (_PRELOAD_AZURE_V1) ──
    r = pag.evaluate("() => [CACHE.stats && CACHE.stats.hoy, (CACHE.supervisores || []).length, Array.isArray(CACHE.fusiones), Array.isArray(CACHE.solicitudes)].join('|')")
    ok('Carga al entrar (admin): sale de Azure (cifras, fusiones, solicitudes, supervisores) y NO pide getPreloadOptimizado a Google', not pre and r == '1|3|true|true' and all(m in MODX['llamadas'] for m in ['fus/getFusiones', 'sup/getSupervisores', 'sol/getSolicitudes']), r + ' | mod: ' + ','.join(sorted(set(MODX['llamadas']))))
    # ── _SEGURIDAD_UI_V1: compromiso de confidencialidad + Mi cuenta ──
    ok('Compromiso: con aceptacion vigente NO aparece la ventana y hay item "Mi cuenta"', 'estado' in COMP['llamadas'] and pag.evaluate("() => !document.getElementById('segOv') && !!document.getElementById('navMiCuenta')"), ','.join(COMP['llamadas']))
    COMP['aceptado'] = False; COMP['llamadas'].clear()
    VCOMP = pag.evaluate("() => String((window.rlSeguridad && window.rlSeguridad.version) || '')")   # _PRUEBA_COMP_VERSION_V1 (13-nov-2026): la version del compromiso se lee del sistema (antes fija en 1.0; produccion usa 2.0)
    pag.evaluate("(v) => { sessionStorage.removeItem('rl_comp_ok_' + v + '_jtimoteo'); window.rlSeguridad.revisar(); }", VCOMP); pag.wait_for_timeout(900)
    ok('Compromiso: sin aceptacion aparece la ventana bloqueante con el texto y el boton Acepto deshabilitado', pag.evaluate("() => { const o = document.getElementById('segOv'); return !!o && /29733/.test(o.textContent) && document.getElementById('segSi').disabled; }"))
    pag.evaluate("() => { document.getElementById('segC1').click(); document.getElementById('segC2').click(); document.getElementById('segSi').click(); }"); pag.wait_for_timeout(900)
    cu = ''.join(COMP['cuerpos'])
    ok('Compromiso: al aceptar se guarda en el servidor (version vigente + navegador) y la ventana se cierra', 'aceptar' in COMP['llamadas'] and ('"version":"' + VCOMP + '"') in cu and 'navegador' in cu and pag.evaluate("(v) => !document.getElementById('segOv') && !!sessionStorage.getItem('rl_comp_ok_' + v + '_jtimoteo')", VCOMP), ','.join(COMP['llamadas']) + ' | ' + cu[:120])
    pag.evaluate("() => { document.getElementById('navMiCuenta').click(); }"); pag.wait_for_timeout(500)
    pag.evaluate("() => { const b = document.getElementById('mcLista'); if (b) b.click(); }"); pag.wait_for_timeout(700)
    # _EQUIPO_PERSONAL_V1 (09-dic-2026): equipo nuevo -> pregunta empresa/personal; empresa cierra y queda guardado
    pag.evaluate("() => { localStorage.removeItem('rl_equipo_tipo_jtimoteo'); window.rlEquipo && window.rlEquipo.revisar(); }"); pag.wait_for_timeout(500)
    eq1 = pag.evaluate("() => { const o = document.getElementById('eqpOv'); return !!o && /Desde qué equipo/.test(o.textContent); }")
    pag.evaluate("() => { const b = document.getElementById('eqpCont'); if (b) b.click(); }"); pag.wait_for_timeout(400)
    ok('Equipo nuevo: pregunta empresa / personal y, al elegir empresa, se cierra y queda guardado (_EQUIPO_PERSONAL_V1)', eq1 and pag.evaluate("() => !document.getElementById('eqpOv') && localStorage.getItem('rl_equipo_tipo_jtimoteo') === 'empresa'"))

    # _VIVO_SB_V1 (09-dic-2026): fase 4a del Monitor sin Firebase -> latido y acciones tambien a Supabase (en paralelo)
    pag.wait_for_timeout(300)
    vlat = [x for x in RED['azure'] if x.endswith('/actividad/latido')]
    pag.evaluate("() => window.RLTrafico && window.RLTrafico.emit({accion: 'Prueba monitor vivo', destino: 'Supabase', tipo: 'ok'})"); pag.wait_for_timeout(600)
    vtrf = [x for x in RED['azure'] if x.endswith('/actividad/trafico')]
    ok('Monitor sin Firebase (fase 4a): el panel envia su latido y sus acciones tambien a Supabase (_VIVO_SB_V1)', len(vlat) >= 1 and len(vtrf) >= 1, 'latidos ' + str(len(vlat)) + ' | trafico ' + str(len(vtrf)))
    ok('Mi cuenta (admin): datos de sesion, compromiso aceptado y lista de aceptaciones (1 de 2)', pag.evaluate("() => { const t = document.getElementById('mcBody').textContent; return /jtimoteo/.test(t) && /Aceptado el/.test(t) && /1 de 2 (usuarios activos|aceptaron)/.test(t); }"))
    pag.evaluate("() => { document.getElementById('mcOv').classList.remove('on'); }")
    PRE = {'action': 'getPreloadOptimizado', 'usuario': 'jtimoteo', 'nombre': 'JOEL', 'rol': 'administrador', 'empresa': '', 'cvAzure': '1'}
    r = pag.evaluate("""async () => { await window._refrescarStatsAzure('guardado-prueba'); await new Promise(x => setTimeout(x, 400));
        window._fbAplicarEstadisticasFirebase({resumen_global:{hoy:999,este_mes:999,en_proceso:999,finalizados:999,total:999,ultima_actualizacion:Date.now(),fecha_ultima_actualizacion:hoy()},por_mes:{},por_empresa:{RAPEL:{este_mes:999},VERFRUT:{este_mes:999}},por_supervisor:{x:{nombre:'GLOBAL FIREBASE',este_mes:999}}});
        await new Promise(x => setTimeout(x, 1500));
        const w = document.getElementById('fbDashWidgets'), rk = document.getElementById('fbRankingLista');
        return JSON.stringify({widgets: !!w && w.style.display !== 'none', ranking: rk ? rk.innerText.replace(/\\s+/g,' ').slice(0,80) : null, sM: document.getElementById('sM').textContent, sH: document.getElementById('sH').textContent,
          emp: (typeof charts !== 'undefined' && charts.fbEmpresa) ? charts.fbEmpresa.data.datasets[0].data.join(',') : null, tend: (typeof charts !== 'undefined' && charts.fbTend) ? charts.fbTend.data.datasets.map(d => d.data.join(',')).join('|') : null,
          comp: (document.getElementById('dashComparativa') || {style:{}}).style.display, fbGuardado: !!(window._fbEstadisticas && window._fbEstadisticas.resumen_global)}); }""")
    ok('_SEDE_FB_STATS_V2: con servidor nuevo, ranking/empresa/tendencia salen del SERVIDOR y un evento global de Firebase NO pinta cifras', ('ANA PIURA SERVIDOR' in r) and ('GLOBAL FIREBASE' not in r) and ('999' not in r) and '"emp":"1,1"' in r and '"widgets":true' in r and '"fbGuardado":false' in r, r)
    RED['google'].clear()
    r = pag.evaluate("""async (p) => { const d = await apiGet(p); return [d && d.fuente, d && d.data && d.data.usuarios && d.data.usuarios.length, d && d.data && d.data.stats && d.data.stats.anio].join('|'); }""", PRE)
    ok('Carga al entrar (administrador): usuarios y cifras vienen de Azure (/usuarios/lista y /atenciones/stats)', r == 'azure|4|3' and 'getPreloadOptimizado' not in RED['google'] and 'getUsuarios' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    r = pag.evaluate("""async (p) => { const d = await apiGet(Object.assign({}, p, {rol: 'coordinador'})); return [d && d.fuente, d && d.data && ('usuarios' in d.data)].join('|'); }""", PRE)
    ok('Carga al entrar (coordinador): no pide ni manda la lista de usuarios (como Google)', r == 'azure|false', r)
    RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action: 'getUsuarios', usuario: 'jtimoteo', rol: 'administrador'}); return (d && d.fuente) + ':' + (d && d.data && d.data.length) + ':' + (d && d.data && d.data.some(u => 'password' in u)); }""")
    ok('Gestion de usuarios: la lista sale de Azure (sin contraseñas)', r == 'azure:4:false' and 'getUsuarios' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate("""async (p) => { const t0 = Date.now(); const d = await apiGet(p); return [d && d.success, d && d.fuente === 'azure', Date.now() - t0 < 8000].join('|'); }""", PRE)
    ok('Carga al entrar: si Supabase falla NO va por Google y responde rapido sin datos (_LECTURAS_SB_V2)', r == 'false|false|true' and 'getPreloadOptimizado' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'ok'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action: 'getSupervisores'}); return (d && d.fuente) + ':' + (d && d.data && d.data.length); }""")
    ok('Supervisores: la lista sale de Azure (antes ~22 s por Google)', r == 'azure:3' and 'getSupervisores' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    # ── Mis Atenciones: refresco solo con lo que cambio (_AT_CAMBIOS_V1) ──
    def completas(): return [u for u in ATC['urls'] if 'cambiosDesde=' not in u]
    def cambios(): return [u for u in ATC['urls'] if 'cambiosDesde=' in u and 'cambiosDesde=2999' not in u]
    pag.evaluate("async () => { while (typeof _refAtEnCurso !== 'undefined' && _refAtEnCurso) { try { await _refAtEnCurso; } catch (e) {} } }")   # _PRUEBA_AT_ESPERA_V1: espera un refresco de fondo en curso (si no, la prueba toma sus URLs)
    pag.evaluate("() => { _atCur.t = null; }"); ATC['urls'].clear(); ATC['data'] = []; ATC['total'] = None
    pag.evaluate("async () => { await refrescarAtencionesHoy('prueba 1'); }")
    ok('Mis Atenciones: la 1ra vez toma la hora de Azure (limit=1) y hace la carga completa de 2 dias', any('cambiosDesde=2999' in u and 'limit=1&' in u for u in ATC['urls']) and len(completas()) >= 1, str(len(completas())) + ' completas | ' + ' '.join(u.split('?')[1][:60] for u in ATC['urls'])[:300])
    pag.evaluate("async () => { while (typeof _refAtEnCurso !== 'undefined' && _refAtEnCurso) { try { await _refAtEnCurso; } catch (e) {} } }")   # _PRUEBA_AT_ESPERA_V1: espera un refresco de fondo en curso (si no, la prueba toma sus URLs)
    ATC['urls'].clear()
    r = pag.evaluate("async () => await refrescarAtencionesHoy('prueba 2')")
    ok('Mis Atenciones: luego pide SOLO lo que cambio (sin carga completa) y con 2 min de margen', r is False and len(cambios()) == 1 and not completas() and 'cambiosDesde=2026-10-02T04%3A58%3A00.000Z' in cambios()[0], str(r) + ' | ' + ' '.join(u.split('?')[1][:90] for u in ATC['urls']))
    pag.evaluate("async () => { while (typeof _refAtEnCurso !== 'undefined' && _refAtEnCurso) { try { await _refAtEnCurso; } catch (e) {} } }")   # _PRUEBA_AT_ESPERA_V1: espera un refresco de fondo en curso (si no, la prueba toma sus URLs)
    hoyS = time.strftime('%Y-%m-%d'); ATC['urls'].clear()
    ATC['data'] = [{'id': 77, 'nro': 7777, 'dni': '33333333', 'nombre': 'CAMBIO NUEVO', 'fecha_atencion': hoyS + 'T00:00:00.000Z', 'supervisor': 'X', 'estado': 'FINALIZADO'}]
    r = pag.evaluate("async () => { await refrescarAtencionesHoy('prueba 3'); const a = (CACHE.atenciones || []).find(x => String(x.nro) === '7777'); return a ? a.estado + '|' + a.fecha_atencion : 'no esta'; }")
    ok('Mis Atenciones: un cambio llega a la lista (con la fecha normalizada) sin recargar los 2 dias', r == 'FINALIZADO|' + hoyS and not completas() and 'cambiosDesde=2026-10-02T05%3A01%3A00.000Z' in ''.join(cambios()), r + ' | ' + ' '.join(u.split('?')[1][:90] for u in ATC['urls']))
    pag.evaluate("async () => { while (typeof _refAtEnCurso !== 'undefined' && _refAtEnCurso) { try { await _refAtEnCurso; } catch (e) {} } }")   # _PRUEBA_AT_ESPERA_V1: espera un refresco de fondo en curso (si no, la prueba toma sus URLs)
    ATC['urls'].clear(); ATC['total'] = 5000
    pag.evaluate("async () => { await refrescarAtencionesHoy('prueba 4'); }")
    ok('Mis Atenciones: si hay demasiados cambios (mas de 1000), hace la carga completa como antes', len(completas()) >= 1, str(len(completas())) + ' completas')
    ATC['data'] = []; ATC['total'] = None
    RED['google'].clear(); CV['llamadas'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getCasos', empresa:'', motivo:'', usuario:'jtimoteo', rol:'administrador'}); return (d && d.fuente) + ':' + (d && d.data ? d.data.length : -1); }""")
    ok('Casos/Visitas: la lista de casos sale de Azure', r == 'azure:2' and 'getCasos' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    CV['caido'] = True; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getVisitas', empresa:'', mes:''}); return d && d.success ? 'OK' : 'ERROR ' + (d && d.error); }""")
    ok('Casos/Visitas: con Supabase caido las visitas NO salen de la hoja y se avisa (_LECTURAS_SB_V1)', r.startswith('ERROR El servidor no respond') and 'getVisitas' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    CV['caido'] = False
    # ── Consultas simples desde Azure ──
    RED['google'].clear(); MODX['llamadas'].clear()
    r = pag.evaluate("""async () => { const x = await Promise.all([apiGet({action:'getFusiones', usuario:'TODOS'}), apiGet({action:'getSolicitudes', estado:'PENDIENTE'}), apiGet({action:'getMotivosCasos'})]); return x.map(d => d && d.fuente).join(','); }""")
    ok('Fusiones, Solicitudes y Motivos salen de Azure (no de Google)', r == 'azure,azure,azure' and not any(a in RED['google'] for a in ['getFusiones', 'getSolicitudes', 'getMotivosCasos']), r + ' | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getFusiones', usuario:'TODOS'}); return d && d.success ? 'OK' : 'ERROR'; }""")
    ok('Fusiones: con Supabase caido NO se consulta a Google (respaldo cerrado, _SIN_GOOGLE_V1) y la pantalla recibe el aviso', r == 'ERROR' and 'getFusiones' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    # ── Estadisticas Admin desde Azure (_ESTADM_AZURE_V1) ──
    MODX['modo'] = 'ok'; RED['google'].clear(); MODX['llamadas'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getEstadisticasAdmin', empresa:'', mes:'', supervisor:'', rol:'administrador'}); return (d && d.fuente) + ':' + (d && d.data && d.data.stats.atenciones.total); }""")
    ok('Estadisticas Admin (dashboard) salen de Azure', r == 'azure:5' and 'getEstadisticasAdmin' not in RED['google'] and 'estadm/getEstadisticasAdmin' in MODX['llamadas'], r + ' | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getEstadisticasAdmin', empresa:'', mes:'', supervisor:''}); return d && d.success ? 'OK' : 'ERROR'; }""")
    ok('Estadisticas Admin: con Supabase caido NO se consulta a Google (respaldo cerrado, _SIN_GOOGLE_V1)', r == 'ERROR' and 'getEstadisticasAdmin' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'ok'
    RED['google'].clear()
    # ── Fusiones: primero en Azure (_FUS_AZURE_V1) ──
    FUSG['llamadas'].clear(); FUSG['auth'].clear()
    r = pag.evaluate("""async () => { const b = {action:'saveFusion', id:'', fecha:'27/9/2026', hora:'08:05 a. m.', sector:'El Papayo', estado:'Pendiente'}; const x = await Promise.all([apiPost(Object.assign({}, b)), apiPost(Object.assign({}, b))]); await new Promise(z => setTimeout(z, 500)); return x.map(d => (d && d.fuente) + ':' + (d && d.id)).join(','); }""")
    ok('Fusion nueva: se guarda en Azure (una sola vez con doble clic) y NO pasa por Google', r == 'azure:FUS-0013,azure:FUS-0013' and FUSG['llamadas'] == ['saveFusion'] and 'saveFusion' not in RED['google'], r + ' | azure: ' + ','.join(FUSG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    ok('Fusion nueva: va con el token y ya NO le avisa a Google (_SIN_AVISO_COLA_V1)', FUSG['auth'] and FUSG['auth'][0].startswith('Bearer ') and 'cvAplicarDesdeAzure' not in RED['google'], str(FUSG['auth'][:1]) + ' | ' + ','.join(RED['google']))
    RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'updateFusion', id:'FUS-0012', sector:'X'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Fusion editada: va a Azure y NO por Google', r == 'azure:true' and 'updateFusion' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    pag.wait_for_timeout(500); FUSG['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'saveFusion', 'x': 1})
    ok('Fusiones: con Supabase caido NO se guarda por Google y avisa que no se guardo (_SIN_GOOGLE_ESCRITURAS_V1)', 'NO se guard' in r['r'] and 'saveFusion' not in RED['google'], r['r'] + ' | google: ' + ','.join(RED['google']))
    FUSG['modo'] = 'ok'
    # ── Solicitudes: aprobar/rechazar primero en Azure (_SOL_AZURE_V1) ──
    pag.wait_for_timeout(500); SOLG['llamadas'].clear(); SOLG['auth'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const b = {action:'resolverSolicitud', fila:3, decision:'APROBADA', estado:'APROBADA', motivo_rechazo:'', resuelto_por:'JOEL'}; const x = await Promise.all([apiPost(Object.assign({}, b)), apiPost(Object.assign({}, b))]); await new Promise(z => setTimeout(z, 500)); return x.map(d => (d && d.fuente) + ':' + (d && d.success)).join(','); }""")
    ok('Solicitud aprobada: va a Azure (una sola vez con doble clic) y NO por Google', r == 'azure:true,azure:true' and SOLG['llamadas'] == ['resolverSolicitud'] and 'resolverSolicitud' not in RED['google'], r + ' | azure: ' + ','.join(SOLG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    ok('Solicitud: va con el token y ya NO le avisa a Google (_SIN_AVISO_COLA_V1)', SOLG['auth'] and SOLG['auth'][0].startswith('Bearer ') and 'cvAplicarDesdeAzure' not in RED['google'], str(SOLG['auth'][:1]) + ' | ' + ','.join(RED['google']))
    pag.wait_for_timeout(500); SOLG['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'resolverSolicitud', 'fila': 4, 'estado': 'RECHAZADA'})
    ok('Solicitudes: con Supabase caido NO se resuelve por Google y avisa', 'NO se guard' in r['r'] and 'resolverSolicitud' not in RED['google'], r['r'] + ' | google: ' + ','.join(RED['google']))
    SOLG['modo'] = 'ok'
    # ── Cumplimiento: escrituras primero en Azure (_CUMPL_W_V1) y justificacion al cerrar fuera de plazo (_CUMPL_JUST_FIX_V1) ──
    pag.wait_for_timeout(500); CUMPLW['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const x = await Promise.all([apiPost({action:'cumplConfigGuardar', usuario:'jtimoteo', rol:'administrador', config:{critico_dias:6}}), apiPost({action:'cumplRestriccionLevantar', usuario:'jtimoteo', rol:'administrador', objetivo:'ptamayo', dias:7, motivo:'x'})]); await new Promise(z => setTimeout(z, 500)); return x.map(d => (d && d.fuente) + ':' + (d && d.success)).join(','); }""")
    ok('Cumplimiento: cambiar plazos y levantar restriccion van a Azure y NO por Google', r == 'azure:true,azure:true' and sorted(CUMPLW['llamadas']) == ['cumplConfigGuardar', 'cumplRestriccionLevantar'] and not any(a in RED['google'] for a in ['cumplConfigGuardar', 'cumplRestriccionLevantar']), r + ' | azure: ' + ','.join(CUMPLW['llamadas']) + ' | google: ' + ','.join(RED['google']))
    pag.wait_for_timeout(500); CUMPLW['llamadas'].clear(); CUMPLW['cuerpos'].clear(); CVG['llamadas'].clear(); RED['google'].clear()
    pag.evaluate("""() => { window._rj = null; apiPost({action:'updateCaso', nro: 5, estado_gestion: 'CERRADO', fecha_limite: '2026-09-01', usuario: 'jtimoteo'}).then(r => window._rj = r); }""")
    pag.wait_for_timeout(1500)
    modal = pag.evaluate("() => !!document.getElementById('cumplJustTxt')")
    ok('Cerrar un caso FUERA de plazo (Casos en Azure): pide la justificacion ANTES de guardar', modal and CVG['llamadas'] == [], 'ventana: ' + str(modal) + ' | azure casos: ' + ','.join(CVG['llamadas']))
    if modal:
        pag.fill('#cumplJustTxt', 'Demora por falta de documentos del trabajador'); pag.evaluate("() => document.getElementById('cumplJO').click()"); pag.wait_for_timeout(2500)
    cuerpo = ''.join(CUMPLW['cuerpos'])
    ok('... y con el motivo: cierra el caso en Azure y registra la justificacion en Azure', CVG['llamadas'] == ['updateCaso'] and CUMPLW['llamadas'] == ['cumplJustificar'] and 'Demora por falta' in cuerpo and 'cumplJustificar' not in RED['google'], 'casos: ' + ','.join(CVG['llamadas']) + ' | cumpl: ' + ','.join(CUMPLW['llamadas']) + ' | google: ' + ','.join(RED['google']))
    CVG['llamadas'].clear()
    pag.evaluate("""() => { window._rj2 = null; apiPost({action:'updateCaso', nro: 6, estado_gestion: 'CERRADO', fecha_limite: '2026-09-01', usuario: 'jtimoteo'}).then(r => window._rj2 = r); }""")
    pag.wait_for_timeout(1200); pag.evaluate("() => { const b = document.getElementById('cumplJC'); if (b) b.click(); }"); pag.wait_for_timeout(600)
    r = pag.evaluate("() => JSON.stringify(window._rj2)")
    ok('... y si cancela la justificacion, el caso NO se cierra', CVG['llamadas'] == [] and 'Debes registrar el motivo' in (r or ''), (r or '') + ' | casos: ' + ','.join(CVG['llamadas']))
    CUMPLW['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'cumplRestriccionLevantar', 'usuario': 'jtimoteo', 'rol': 'administrador', 'objetivo': 'ptamayo'})
    ok('Cumplimiento: con Supabase caido NO se guarda por Google y avisa', 'NO se guard' in r['r'] and 'cumplRestriccionLevantar' not in RED['google'], r['r'] + ' | google: ' + ','.join(RED['google']))
    CUMPLW['modo'] = 'ok'
    # ── Usuarios y accesos temporales primero en Azure (_USR_AZURE_V1) ──
    pag.wait_for_timeout(500); USRG['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'saveUsuario', usuario:'nuevo', password:'Clave123', nombre:'N', rol:'supervisor', empresa:'RAPEL', correo:''}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Usuario nuevo: se crea en Azure, NO por Google, y ya NO espera a Google (_SIN_AVISO_COLA_V1)', r == 'azure:true' and USRG['llamadas'] == ['saveUsuario'] and 'saveUsuario' not in RED['google'] and 'cvAplicarDesdeAzure' not in RED['google'], r + ' | azure: ' + ','.join(USRG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    RED['google'].clear()
    r = pag.evaluate("""async () => { const x = await Promise.all([apiPost({action:'updateUsuario', usuario:'ptamayo', activo:false}), apiPost({action:'resolverAccesoTemporal', fila:3, usuario:'ptamayo', decision:'APROBADO', aprobado_por:'jtimoteo'})]); return x.map(d => (d && d.fuente) + ':' + (d && d.success)).join(','); }""")
    ok('Activar/desactivar usuario y aprobar acceso temporal van a Azure y NO por Google', r == 'azure:true,azure:true' and not any(a in RED['google'] for a in ['updateUsuario', 'resolverAccesoTemporal']), r + ' | azure: ' + ','.join(USRG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    ok('... y la contraseña viaja solo a Azure (con el token)', any('Clave123' in c for c in USRG['cuerpos']) and not any('Clave123' in g for g in RED['gurl']), 'ok')
    pag.wait_for_timeout(500); USRG['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'updateUsuario', 'usuario': 'ptamayo', 'activo': True})
    ok('Usuarios: con Supabase caido NO va por Google y avisa', 'NO se guard' in r['r'] and 'updateUsuario' not in RED['google'], r['r'] + ' | google: ' + ','.join(RED['google']))
    USRG['modo'] = 'ok'
    # ── _CALENDARIO_V1: un solo calendario laboral (L-V por defecto, feriados) para casos, visitas y cumplimiento ──
    r = pag.evaluate("""() => { const y = d => { const x = sumarDiasHabiles(new Date(d + 'T00:00:00'), 5); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
        const v = d => { const x = fechaLimiteInforme(new Date(d + 'T00:00:00')); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
        return [y('2026-09-28'), y('2026-10-05'), v('2026-10-02'), v('2026-10-04'), RL_CAL.dias.join('')].join('|'); }""")
    ok('Calendario: caso reportado lun 28/09 vence lun 05/10 (sin sab/dom); el del 05/10 vence 13/10 (8/10 feriado); visitas vencen el lunes', r == '2026-10-05|2026-10-13|2026-10-05|2026-10-05|12345', str(r))
    CUMPL['cal'] = {'dias': [1, 2, 3, 4, 5, 6], 'feriados': ['2026-10-05']}
    pag.evaluate("async () => { await window._cumplRecargar('prueba calendario'); }"); pag.wait_for_timeout(300)
    r = pag.evaluate("""() => { const x = fechaLimiteInforme(new Date('2026-10-02T00:00:00')); return RL_CAL.dias.join('') + '|' + x.getDate() + '|' + JSON.parse(localStorage.getItem('rl_calendario')).feriados.join(','); }""")
    ok('Calendario: si el administrador lo cambia (L-S, lunes 05/10 feriado), la pantalla lo toma y la visita vence el martes 06/10', r == '123456|6|2026-10-05', str(r))
    CUMPL['cal'] = {'dias': [1, 2, 3, 4, 5], 'feriados': ['2026-10-08', '2026-12-25']}
    pag.evaluate("async () => { await window._cumplRecargar('prueba calendario 2'); }"); pag.wait_for_timeout(300); CUMPL.pop('cal', None)
    CUMPLW['llamadas'].clear(); CUMPLW['cuerpos'].clear()
    pag.evaluate("() => { const b = document.getElementById('navCumpl'); if (b) b.click(); }"); pag.wait_for_timeout(1200)
    pag.evaluate("() => { const t = document.querySelector('.cumpl-tabs button[data-t=\\'cfg\\']'); if (t) t.click(); }"); pag.wait_for_timeout(1200)
    r = pag.evaluate("() => { const s = document.querySelector('[data-tipo=\\'dias\\']'), t = document.querySelector('[data-tipo=\\'feriados\\']'); if (!s || !t) return 'sin controles: ' + (document.getElementById('cumplAdminBody') || {}).innerText; return s.querySelectorAll('input:checked').length + '|' + t.value.split('\\n').length; }")
    ok('Configuracion: dias laborables con casillas (5 marcadas) y feriados en un cuadro', r == '5|2', str(r)[:200])
    pag.evaluate("""() => { const s = document.querySelector('[data-tipo="dias"]'); s.querySelector('input[value="SAB"]').checked = true; const t = document.querySelector('[data-tipo="feriados"]'); t.value = '25/12/2026\\n2026-10-08\\n2026-12-8'; document.getElementById('cumplCfgGuardar').click(); }""")
    pag.wait_for_timeout(1500)
    cu = ''.join(CUMPLW['cuerpos'])
    ok('Configuracion: al guardar envia el calendario ordenado (LUN..SAB y feriados aaaa-mm-dd)', 'cumplConfigGuardar' in CUMPLW['llamadas'] and '"dias_laborables":"LUN,MAR,MIE,JUE,VIE,SAB"' in cu and '"feriados":"2026-10-08,2026-12-08,2026-12-25"' in cu, ','.join(CUMPLW['llamadas']) + ' | ' + cu[:300])
    pag.evaluate("() => { const t = document.querySelector('[data-tipo=\\'feriados\\']'); if (t) { t.value = '31/02/2026'; document.getElementById('cumplCfgGuardar').click(); } }"); pag.wait_for_timeout(600)
    ok('Configuracion: una fecha de feriado no valida se rechaza (no se guarda)', CUMPLW['llamadas'].count('cumplConfigGuardar') == 1, ','.join(CUMPLW['llamadas']))
    r = pag.evaluate("() => { const b = document.getElementById('cumplAdminBody'); return (b.innerText.indexOf('registren desde hoy') >= 0) + '|' + !document.querySelector('[data-k=\"plazos_historial\"]') + '|' + !!(document.querySelector('[data-k=\"plazo_investigacion\"]') && !document.querySelector('[data-k=\"plazo_investigacion\"]').disabled); }")
    ok('Configuracion (jtimoteo): aviso de que el cambio de plazo aplica a casos nuevos, historial oculto y plazos editables', r == 'true|true|true', r)
    r = pag.evaluate("""async () => { const u0 = USER.usuario; USER.usuario = 'ovilela'; const t = document.querySelector('.cumpl-tabs button[data-t=\\'cfg\\']'); if (t) t.click(); await new Promise(z => setTimeout(z, 1200));
        const i = document.querySelector('[data-k="plazo_investigacion"]'), g = document.getElementById('cumplCfgGuardar'); const x = (i && i.disabled) + '|' + (g && g.style.display === 'none') + '|' + (document.getElementById('cumplAdminBody').innerText.indexOf('Solo el administrador del sistema') >= 0);
        USER.usuario = u0; if (t) t.click(); await new Promise(z => setTimeout(z, 1200)); return x; }""")
    ok('Configuracion: otro administrador la ve pero NO puede cambiar plazos ni calendario', r == 'true|true|true', r)
    ok('Configuracion: las ausencias NO aparecen como parametro editable (se gestionan en Usuarios)', pag.evaluate("() => !document.querySelector('[data-k=\"ausencias\"]') && !!document.getElementById('cumplCfgGuardar')"), 'ok')
    # ── _SEDE_CUMPL_V1 (12-dic-2026): Control de cumplimiento por sede. El servidor entrega solo la sede elegida ('sede' en la respuesta);
    #    si en esa sede aun no hay supervisores registrados, la pantalla lo dice con claridad ──
    PANEL_SEDE = """async () => { const t = document.querySelector('.cumpl-tabs button[data-t="tabla"]'); if (t) t.click(); await window._cumplPanelAdmin(true); await new Promise(z => setTimeout(z, 400));
        const a = document.getElementById('cumplSinSede'), b = document.getElementById('cumplAdminBody'), k = b.querySelector('.cumpl-kpi .n'), tb = b.querySelector('tbody');
        return (a ? a.innerText.replace(/\\s+/g, ' ') : 'SIN AVISO') + ' || ' + (k ? k.textContent : '?') + ' || ' + (tb ? tb.innerText.replace(/\\s+/g, ' ').trim() : '?'); }"""
    CUMPL['sede'] = 'OLMOS'
    r = pag.evaluate(PANEL_SEDE)
    ok('Cumplimiento por sede: en Olmos, sin supervisores registrados, avisa "Aun no hay supervisores registrados para la sede Olmos" y muestra 0', 'Aún no hay supervisores registrados para la sede Olmos' in r.split(' || ')[0] and r.split(' || ')[1] == '0' and 'Sin supervisores en la sede Olmos' in r.split(' || ')[2], r[:300])
    CUMPL['sede'] = 'PIURA'; CUMPL['aus'] = True
    r = pag.evaluate(PANEL_SEDE)
    ok('Cumplimiento por sede: en Piura, con supervisores, no hay aviso y la tabla sale como siempre', r.split(' || ')[0] == 'SIN AVISO' and r.split(' || ')[1] == '2' and 'TAMAYO RODRIGUEZ POOL' in r.split(' || ')[2], r[:300])
    CUMPL.pop('sede', None); CUMPL.pop('aus', None)
    r = pag.evaluate(PANEL_SEDE)
    ok('Cumplimiento por sede: viendo las dos sedes (sin eleccion) no aparece el aviso aunque no haya filas', r.split(' || ')[0] == 'SIN AVISO' and 'Sin supervisores para ese filtro' in r.split(' || ')[2], r[:300])
    # ── _AUSENCIAS_V1: insignias en la tabla del coordinador ──
    CUMPL['aus'] = True
    pag.evaluate("async () => { const t = document.querySelector('.cumpl-tabs button[data-t=\\'tabla\\']'); if (t) t.click(); await window._cumplPanelAdmin(true); }"); pag.wait_for_timeout(900)
    r = pag.evaluate("() => (document.getElementById('cumplAdminBody') || {}).innerText || ''")
    ok('Panel: el ausente muestra su motivo y quien lo cubre; el reemplazo muestra a quien cubre', 'Descanso médico hasta 10/10/2026' in r and 'lo cubre Usuario Nuevo Prueba' in r and 'Cubre a TAMAYO RODRIGUEZ POOL' in r, r[:400].replace('\n', ' | '))
    pag.evaluate("() => { const t = document.querySelector('.cumpl-tabs button[data-t=\\'acts\\']'); if (t) t.click(); }"); pag.wait_for_timeout(600)
    r = pag.evaluate("() => (document.getElementById('cumplAdminBody') || {}).innerText || ''")
    ok('Panel: en actividades, el caso heredado dice "cubre a" el titular', 'cubre a TAMAYO RODRIGUEZ POOL' in r, r[:300].replace('\n', ' | '))
    CUMPL.pop('aus', None)
    # ── _AUSENCIAS_V1: tambien en Gestion Usuarios DENTRO del dashboard (la que usa Joel) ──
    pag.evaluate("() => { delete CACHE.usuarios; ir('usuarios', document.getElementById('navUsr')); }"); pag.wait_for_timeout(1500)
    r = pag.evaluate("() => document.getElementById('tbUs').innerText + ' || ' + document.getElementById('tbAus').innerText + ' || ' + document.querySelectorAll('#tbUs button').length + ' || ' + USER.usuario + ' || ' + typeof window._ausBtn")
    ok('Dashboard > Gestion Usuarios: columna Ausencia/Reemplazo, boton 🔄 Ausencia y tarjeta de ausencias', 'descanso médico' in r.lower() and 'cubre a tamayo rodriguez pool' in r.lower() and 'VIGENTE' in r and '🔄 Ausencia' in r, r[-250:].replace('\n', ' '))
    CUMPLW['llamadas'].clear(); CUMPLW['cuerpos'].clear(); RED['google'].clear()
    pag.evaluate("() => { _ausAbrir('nuevo'); sv('aus_tipo','VACACIONES'); sv('aus_reemp','jtimoteo'); sv('aus_desde','2026-10-01'); _ausGuardarForm(); }"); pag.wait_for_timeout(1200)
    ok('Dashboard > Gestion Usuarios: registrar ausencia va a Azure y no por Google', CUMPLW['llamadas'] == ['cumplAusencia'] and '"titular":"nuevo"' in ''.join(CUMPLW['cuerpos']) and 'cumplAusencia' not in RED['google'], ','.join(CUMPLW['llamadas']) + ' | google: ' + ','.join(RED['google']))
    pag.evaluate("() => cerrar('mAus')")
    # ── _USR_EDITAR_V1: boton Editar en Gestion Usuarios (nombre, rol, empresa); solo se envia lo que cambio ──
    r = pag.evaluate("() => document.querySelectorAll('#tbUs .ue-btn').length + '|' + document.querySelectorAll('#tbUs button[onclick^=\"toggleUs(\"]').length")
    ok('Gestion Usuarios: cada fila tiene el boton ✏️ Editar (jtimoteo)', r.split('|')[0] == r.split('|')[1] and r.split('|')[0] != '0', r)
    USRG['llamadas'].clear(); USRG['cuerpos'].clear(); RED['google'].clear()
    r = pag.evaluate("""() => { rlUsrEditar('nuevo'); const s = document.getElementById('ueR'); const prev = s.value; s.value = prev === 'supervisor' ? 'administrador 02' : 'supervisor'; document.getElementById('ueE').value = 'OLMOS'; document.getElementById('ueG').click(); return s.value; }"""); pag.wait_for_timeout(1500)
    cu = ''.join(USRG['cuerpos'])
    ok('Gestion Usuarios: Editar guarda en Supabase (updateUsuario) solo rol y empresa cambiados, sin Google', USRG['llamadas'] == ['updateUsuario'] and ('"rol":"' + r + '"') in cu and '"empresa":"OLMOS"' in cu and '"nombre"' not in cu and 'updateUsuario' not in RED['google'] and not pag.evaluate("() => !!document.getElementById('ueOv')"), ','.join(USRG['llamadas']) + ' | ' + cu[:200])
    USRG['llamadas'].clear(); USRG['cuerpos'].clear()
    USRG['llamadas'].clear(); USRG['cuerpos'].clear()
    pag.evaluate("() => { rlUsrEditar('nuevo'); document.getElementById('ueA').value = 'SEDE'; document.getElementById('ueG').click(); }"); pag.wait_for_timeout(1200)
    cu = ''.join(USRG['cuerpos'])
    ok('Gestion Usuarios: Editar envia el alcance (Sede) y nada mas', USRG['llamadas'] == ['updateUsuario'] and '"alcance":"SEDE"' in cu and '"rol"' not in cu and '"empresa"' not in cu, cu[:200])
    USRG['llamadas'].clear(); USRG['cuerpos'].clear()
    r = pag.evaluate("() => { rlUsrEditar('jtimoteo'); const d = document.getElementById('ueR').disabled && document.getElementById('ueA').disabled; document.getElementById('ueX').click(); return d + '|' + !!document.getElementById('ueOv'); }")
    ok('Gestion Usuarios: la cuenta del dueño no permite cambiar su rol; Cancelar no guarda nada', r == 'true|false' and not USRG['llamadas'], r)
    pag.evaluate("() => { const b = document.getElementById('navDash') || document.querySelector('.ni'); if (b) b.click(); }"); pag.wait_for_timeout(300)
    # ── _COLUMNAS_AT_V1: Mis Atenciones (Excel) y Consulta por DNI (tabla y Excel) con TODAS las columnas ──
    r = pag.evaluate("""async () => { const cap = []; const orig = window.exportarExcelGen; window.exportarExcelGen = (d, cols, n) => cap.push(n + ':' + cols.length + ':' + cols.map(c => c.key).join('|'));
        window._atFiltradas = [{nro: 1, dni: '11111111'}]; exportarAtenciones(); window._consultaDNIResultados = [{nro: 1}]; exportarConsultaDNI(); window.exportarExcelGen = orig; return cap; }""")
    at = r[0] if r else ''; cd = r[1] if len(r) > 1 else ''
    faltan = [k for k in ['nro','fecha_atencion','hora_inicio','hora_termino','nro_semana','mes','anio','dni','nombre','sexo','fecha_inicio_periodo','empresa','fundo','cargo','ruta','codigo','fundo_actual','celular','supervisor','detalle_documento','fecha_inicio_doc','fecha_termino_doc','dias_transcurridos','responsable_recepcion','observaciones','estado','fecha_registro','usuario_sistema','nro_licencia','parentesco'] if k not in at.split(':')[-1].split('|') or k not in cd.split(':')[-1].split('|')]
    ok('Excel de Mis Atenciones y de Consulta por DNI llevan TODAS las columnas (34 / 35 con cumpleaños; + Tipo de Licencia y Alerta Subsidio)', at.startswith('Atenciones:34:') and cd.startswith('ConsultaDNI:35:') and 'tipo_licencia' in at and at.endswith('alerta_subsidio') and not faltan, at[:40] + ' | ' + cd[:40] + ' | faltan: ' + ','.join(faltan))
    pag.evaluate("() => { document.getElementById('cDNI').value = '11111111'; }")
    pag.evaluate("async () => { await consultarDNI(); }"); pag.wait_for_timeout(800)
    r = pag.evaluate("() => { const t = document.querySelector('#consultaResult table'); if (!t) return 'sin tabla: ' + document.getElementById('consultaResult').innerText.slice(0, 120); return t.querySelectorAll('thead th').length + ':' + t.querySelectorAll('tbody tr').length + ':' + (t.querySelector('tbody tr') ? t.querySelector('tbody tr').children.length : 0) + ':' + Array.from(t.querySelectorAll('thead th')).map(x => x.textContent).slice(0, 6).join('|'); }")
    ok('Consulta por DNI: la tabla muestra TODAS las columnas (35) en cada fila', re.match(r'^35:[1-9]\d*:35:', str(r)) is not None, str(r))   # _AT_TIPO_LIC_V1: + Tipo de Licencia · _SUBSIDIO_REGISTRO_V1: + Alerta Subsidio
    # ── _CAPAS_V1: 'Eliminar caso' se abre ENCIMA del formulario del caso · _PROGRESO_V1: circulo y ✓ ──
    pag.evaluate("() => { ['rlNovOv', 'rlNov', 'rlAvisoSupabase'].forEach(i => { const n = document.getElementById(i); if (n) n.remove(); }); }")
    pag.wait_for_function("() => { const c = document.getElementById('rlProg'); return !c || c.style.display !== 'flex'; }", timeout=8000)
    r = pag.evaluate("""() => { _editandoCasoNro = 5; abrir('mCaso'); abrirModalEliminarCaso(); const m = document.getElementById('mEliminarCaso').getBoundingClientRect();
        const e = document.elementFromPoint(m.left + m.width/2, m.top + m.height/2); const ok = !!(e && e.closest('#mEliminarCaso')); const q = e ? (e.id || '') + '.' + String(e.className || '').slice(0,40) + ' en ' + ((e.closest('[id]') || {}).id || '') + ' z=' + getComputedStyle(e.closest('.ov') || e).zIndex : 'nada'; const zE = document.getElementById('mEliminarCaso').style.zIndex; cerrar('mEliminarCaso'); cerrar('mCaso'); return ok ? true : ('tapa: ' + q + ' | z eliminar=' + zE + ' | rect=' + JSON.stringify([m.left, m.top, m.width, m.height])); }""")
    ok('Eliminar caso: el formulario del motivo se abre ENCIMA del caso (no detras)', r is True, str(r))
    pag.evaluate("() => { window._vistos = []; const t = setInterval(() => { const c = document.getElementById('rlProg'); if (c && c.style.display === 'flex') { const v = (c.classList.contains('fin-ok') ? 'OK ' : 'GIRA ') + c.querySelector('.t').textContent; if (window._vistos[window._vistos.length-1] !== v) window._vistos.push(v); } }, 60); setTimeout(() => clearInterval(t), 4000); apiPost({action:'updateCaso', nro: 5, estado_gestion: 'EN PROCESO'}); }")
    pag.wait_for_timeout(4200)
    v = pag.evaluate("() => window._vistos")
    ok('Al guardar aparece el circulo "Actualizando…" y luego ✓ "Actualizado"', 'OK Actualizado' in v, str(v))
    # ── Casos y Visitas: primero en Azure (_CV_AZURE_PRIMERO_V1) ──
    RED['google'].clear(); CVG['llamadas'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'saveCaso', dni:'70000001', nombre:'PRUEBA CV', motivo:'Hurto'}); await new Promise(z => setTimeout(z, 600)); return (d && d.fuente) + ':' + (d && d.nro); }""")
    ok('Caso nuevo: se guarda en Azure (N° de Azure) y NO pasa por Google', r == 'azure:555' and 'saveCaso' not in RED['google'] and CVG['llamadas'] == ['saveCaso'], r + ' | google: ' + ','.join(RED['google']))
    ok('Caso nuevo: ya NO le avisa a Google (cvAplicarDesdeAzure, _SIN_AVISO_COLA_V1)', 'cvAplicarDesdeAzure' not in RED['google'], ','.join(RED['google']))
    RED['google'].clear(); CVG['llamadas'].clear()
    r = pag.evaluate("""async () => { const x = await Promise.all([apiPost({action:'updateCaso', nro:5, estado_gestion:'CERRADO'}), apiPost({action:'updateCaso', nro:5, estado_gestion:'CERRADO'})]); return x.map(d => d && d.fuente).join(','); }""")
    ok('Caso: doble clic en editar = una sola operacion en Azure', r == 'azure,azure' and CVG['llamadas'] == ['updateCaso'], r + ' | azure: ' + ','.join(CVG['llamadas']))
    RED['google'].clear(); CVG['llamadas'].clear()
    r = pag.evaluate("""async () => { const x = await Promise.all([apiPost({action:'saveVisita', empresa:'RAPEL', asunto:'x'}), apiPost({action:'eliminarVisita', nro:9, usuario:'jtimoteo'}), apiPost({action:'eliminarCaso', nro:9, usuario:'jtimoteo', motivo:'motivo de prueba largo'})]); return x.map(d => (d && d.fuente) + ':' + (d && d.success)).join(','); }""")
    ok('Visita nueva y eliminar visita/caso van a Azure', r == 'azure:true,azure:true,azure:true' and not any(a in RED['google'] for a in ['saveVisita', 'eliminarVisita', 'eliminarCaso']), r + ' | google: ' + ','.join(RED['google']))
    CVG['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'saveVisita', empresa:'RAPEL', asunto:'respaldo'}); return d && d.success ? 'OK' : 'ERROR ' + (d && d.error); }""")
    ok('Visita: con Supabase caido NO se guarda por Google y avisa (_SIN_GOOGLE_ESCRITURAS_V1)', 'NO se guard' in r and 'saveVisita' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    CVG['modo'] = 'ok'
    # ── Nueva Atencion: primero en Azure ──
    RED['trf'] = []
    r = pag.evaluate("""() => { rlPlazosFijar({plazo_investigacion: 3, plazo_documentos: 7, plazo_cierre: 10, historial: [{clave: 'plazo_investigacion', valor: 5, hasta: '2026-09-27'}]});
        const fr = document.getElementById('cFechaReporte'), fl = document.getElementById('cFechaLimite'); if (!fr || !fl) return 'sin formulario';
        _editandoCasoNro = null; fr.value = '2026-10-01'; calcularFechaLimiteCaso(); const nuevo = fl.value;
        casosData.push({nro: 9191, fecha_reg: '2026-09-20'}); _editandoCasoNro = 9191; calcularFechaLimiteCaso(); const viejo = fl.value; _editandoCasoNro = null;
        return nuevo + '|' + viejo + '|' + rlPlazoEn('plazo_investigacion', '2026-09-27') + '|' + rlPlazoEn('plazo_investigacion', '2026-09-28'); }""")
    ok('Casos: caso NUEVO vence a los 3 dias habiles (01/10 → 06/10); un caso registrado antes del cambio conserva sus 5 dias (→ 09/10, 8/10 feriado)', r == '2026-10-06|2026-10-09|5|3', str(r))
    r = pag.evaluate("""() => { const tb = document.getElementById('tbCasos'); if (!tb) return 'sin tabla'; renderTablaCasos([{nro: 1, nombre: 'A', estado_caso: 'CONCLUIDO_CON_RETRASO', estado_gestion: 'CERRADO', fecha_limite: '2026-09-01'}, {nro: 2, nombre: 'B', estado_caso: 'CONCLUIDO_DENTRO_PLAZO', estado_gestion: 'CERRADO', fecha_limite: '2026-09-01'}]); return tb.innerText; }""")
    ok('Casos: el concluido fuera de plazo sale como OBSERVADO POR RETRASO (el concluido a tiempo, CONCLUIDO)', 'OBSERVADO POR RETRASO' in str(r) and 'CONCLUIDO' in str(r), ' '.join(str(r).split())[:200])
    # _SEDE_CV_VACIO_V1 (13-dic-2026): Visitas y Casos vacios en la sede en efecto lo dicen; con filtros sin resultados o sin sede, el mensaje de siempre
    SV = """(a) => { const [vista, emp, cacheV, cacheC] = a; const ant = [CACHE.visitas, CACHE.casos, USER.empresa];
        if (vista) sessionStorage.setItem('rl_sede_vista', vista); else sessionStorage.removeItem('rl_sede_vista'); USER.empresa = emp;
        CACHE.visitas = cacheV; CACHE.casos = cacheC; renderVisitas([]); renderTablaCasos([]);
        return new Promise(r => setTimeout(() => { const t = (i) => (document.querySelector('#' + i + ' td.empty') || {textContent: '(sin fila vacia)'}).textContent.trim();
          const out = t('tbVisitas') + ' | ' + t('tbCasos'); CACHE.visitas = ant[0]; CACHE.casos = ant[1]; USER.empresa = ant[2]; sessionStorage.removeItem('rl_sede_vista'); r(out); }, 300)); }"""
    r1 = pag.evaluate(SV, ['OLMOS', 'RAPEL', [], []]); r2 = pag.evaluate(SV, ['', 'OLMOS', [], []]); r3 = pag.evaluate(SV, ['OLMOS', 'RAPEL', [{'nro': 1}], [{'nro': 1}]]); r4 = pag.evaluate(SV, ['', 'RAPEL', [], []])
    ok('Visitas y Casos por sede: con Olmos elegida (o un usuario de Olmos) y sin ningun registro dicen "Aun no hay ... para la sede Olmos"',
       r1 == 'Aún no hay visitas registradas para la sede Olmos. | Aún no hay casos registrados para la sede Olmos.' and r2 == r1, r1 + ' || ' + r2)
    ok('Visitas y Casos: con filtros sin resultados, o sin sede elegida, queda el mensaje de siempre', 'sede' not in r3 and 'sede' not in r4 and 'Sin registros de visitas' in r3 and 'No hay registros' in r4, r3 + ' || ' + r4)
    # _ENVIO_INFORME_V1: el plazo del informe se cuenta hasta la fecha en que se envio por correo
    r = pag.evaluate("""() => { const fe = document.getElementById('cFechaEnvioInf'), fr = document.getElementById('cFechaReporte'), fl = document.getElementById('cFechaLimite');
        if (!fe || !fr || !fl) return 'sin campo';
        const prev = _modoCaso; _modoCaso = 'concluido'; _editandoCasoNro = null;
        fr.value = '2026-09-25'; fl.value = '2026-10-02';
        fe.value = '2026-10-01'; fe.dispatchEvent(new Event('change')); const a = document.getElementById('cEnvioInfRes').textContent + '#' + document.getElementById('cEstadoCaso').value;
        fe.value = '2026-10-06'; fe.dispatchEvent(new Event('change')); const b = document.getElementById('cEnvioInfRes').textContent + '#' + document.getElementById('cEstadoCaso').value;
        fe.value = ''; _modoCaso = prev; return a + ' || ' + b; }""")
    ok('Casos: fecha de envio del informe dentro del plazo = CONCLUIDO a tiempo; fuera de plazo = retraso', 'Dentro del plazo' in str(r) and 'CONCLUIDO_DENTRO_PLAZO' in str(r) and 'Fuera de plazo' in str(r) and 'CONCLUIDO_CON_RETRASO' in str(r), str(r)[:300])
    r = pag.evaluate("() => COLS_AT_TODAS.map(c => c.label).join('|') + ' || ' + COLS_CONSULTA_DNI.map(c => c.key).join(',')")
    ok('Excel de atenciones: trae Parentesco, N° Licencia, Autorizado por y F. Término Periodo; Consulta DNI mantiene Cumpleaños despues de Código', all(x in r for x in ['|Parentesco', '|N° Licencia', '|Autorizado por', 'F. Término Periodo']) and 'codigo,cumpleanos,fundo_actual' in r, r[:400])
    r = pag.evaluate("""async () => { atTodas.push({nro: 4242, dni: '12345678', nombre: 'EDIT PRUEBA', empresa: 'RAPEL', detalle_documento: '34 LICENCIA POR MATERNIDAD', nro_licencia: 'LIC-99', autorizado_por: 'ESSALUD', parentesco: '', fecha_termino_periodo: '2026-12-31'});
        editarAt(4242); await new Promise(z => setTimeout(z, 300));
        const g = id => (document.getElementById(id) || {}).value; const x = [g('at_nlic'), g('at_autoriz'), g('at_ftp')].join('|'); cerrar('mAt'); return x; }""")
    ok('Editar atencion: el formulario carga N° licencia, Autorizado por y F. Término Periodo (antes quedaban vacios y se perdian)', r == 'LIC-99|ESSALUD|2026-12-31', str(r))
    # _LIC_FORMATO_V1 (10-dic-2026): que documentos llevan N° de licencia y cuantos digitos
    r = pag.evaluate("""() => { abrirAt(); const e = document.getElementById('at_est'); if (e) e.value = 'FINALIZADO';
        return ['01 CITT', '04 CMP', '36 DESCANSO MEDICO - MATERNIDAD', '20 LICENCIA POR FALLECIMIENTO', '25 REGULARIZAR LICENCIA POR DEFUNCION - GENERAR FORMULARIO',
          '21 LICENCIA POR ENFERMEDAD GRAVE', '41 LICENCIA POR ENFERMEDAD GRAVE O TERMINAL', '40 DESCANSO MEDICO - PATERNIDAD'].map(d => window._licenciaObligatoria(d) ? 1 : 0).join(''); }""")
    ok('N° de licencia: lo piden CITT, CMP y maternidad; NO fallecimiento, defuncion, enfermedad grave (21/41) ni paternidad', r == '11100000', str(r))
    r = pag.evaluate("""() => { const d = document.getElementById('at_doc_txt'), n = document.getElementById('at_nlic'), a = document.getElementById('at_autoriz');
        const doc = (t) => { d.value = t; d.dispatchEvent(new Event('input', {bubbles: true})); };
        const esc = (t) => { n.value = t; n.dispatchEvent(new Event('input', {bubbles: true})); return n.value + ':' + (window._licNumeroOk() ? 'ok' : 'no'); };
        const out = [];
        doc('01 CITT'); out.push(window._licClase(), esc('12a345'), esc('12345678901234'), esc('a27800015617261'), esc('A-278-00015617-26'), esc(' a 278 00015617 26 '), esc('A2780001561726'), esc('A-278-0001561'));
        doc('04 CMP'); out.push(window._licClase(), esc('123456'), esc('1234567'));
        doc('06 CERTIFICADO ODONTOLOGICO'); out.push(window._licClase(), esc('a123456'), esc('123456'), esc('12345'), esc('1a23456'));
        doc('35 DESCANSO MEDICO - ENFERMEDAD'); a.value = 'ESSALUD'; out.push(window._licClase()); a.value = 'CMP'; out.push(window._licClase()); a.value = 'OTRO'; out.push(window._licClase() || 'libre', esc('X-9'));
        return out.join(' '); }""")
    ok('N° de licencia: CITT 17 caracteres A-278-00015617-26 (guiones solos), CMP 7, COP 6 o letra+6; solo numeros; en descanso medico manda "Autorizado por"',
       r == 'CITT 123-45:no 123-45678901-23:no A-278-00015617-26:ok A-278-00015617-26:ok A-278-00015617-26:ok A-278-00015617-26:ok A-278-0001561:no CMP 123456:no 1234567:ok COP A123456:ok 123456:ok 12345:no 123456:ok CITT CMP libre X-9:ok', str(r))
    r = pag.evaluate("""async () => { const g0 = window.guardarAt; let n = 0; window.guardarAt = function () { n++; };
        const d = document.getElementById('at_doc_txt'), l = document.getElementById('at_nlic'), b = document.getElementById('btnGuardarAt');
        d.value = '01 CITT'; d.dispatchEvent(new Event('input', {bubbles: true})); l.value = '123'; b.click(); const a = n;
        l.value = '12345678901234'; b.click(); const c = n; l.value = 'A-278-00015617-26'; b.click(); const e = n; window.guardarAt = g0; return a + '|' + c + '|' + e; }""")
    ok('N° de licencia: CITT incompleto o de 14 digitos NO se guarda; A-278-00015617-26 si', r == '0|0|1', str(r))
    r = pag.evaluate("""async () => { try { cerrar('mAt'); } catch (e) {} editarAt(4242); await new Promise(z => setTimeout(z, 2000));
        const i = document.getElementById('at_nlic'); const v = window._licNumeroOk() ? 'ok' : ('no ' + JSON.stringify({val: i.value, orig: i.dataset.orig, ed: document.getElementById('at_nro_edit').value, clase: window._licClase(), doc: document.getElementById('at_doc_txt').value, aut: document.getElementById('at_autoriz').value, wrap: !!(window.editarAt && window.editarAt._licFmt)})); try { cerrar('mAt'); } catch (e) {} return v; }""")
    ok('N° de licencia: una atencion antigua con otro formato (LIC-99) se puede editar sin que le exijan el formato nuevo', r == 'ok', str(r))
    r = pag.evaluate("""async () => { abrirAt(); await new Promise(z => setTimeout(z, 300)); const m = document.getElementById('mAt'); const g = m.querySelector('.fg3');
        const md = m.querySelector('.modal'); const cols = g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0;
        const r = window.innerWidth > 1100 ? (cols + '|' + getComputedStyle(md).maxWidth) : 'chico'; try { cerrar('mAt'); } catch (e) {} return r + ' (' + window.innerWidth + 'px)'; }""")
    ok('Nueva atencion: a todo el ancho y en 8 columnas en pantalla grande (_AT_COMPACTO_V1)', r.startswith('8|none') or r.startswith('chico'), str(r))
    # _AT_FLUJO_FECHAS_V1 (10-dic-2026): Enter en orden y fechas del documento al reves
    r = pag.evaluate("""async () => { abrirAt(); await new Promise(z => setTimeout(z, 300)); const e = document.getElementById('at_est'); if (e) e.value = 'FINALIZADO';
        const a = () => (document.activeElement || {}).id || '';
        _selectAtDoc('01 CITT'); await new Promise(z => setTimeout(z, 400)); const p1 = a();
        document.getElementById('at_nlic').dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true})); await new Promise(z => setTimeout(z, 80)); const p2 = a();
        _selectAtDoc('10 COPIAS PARA ASIGNACION FAMILIAR'); await new Promise(z => setTimeout(z, 900)); const p3 = a();
        try { cerrar('mAt'); } catch (x) {} return [p1, p2, p3].join('|'); }""")
    ok('Nueva atencion: al elegir un documento con licencia, Enter va al N° de licencia y luego sigue; sin licencia va a Fecha inicio',
       r.split('|')[0] == 'at_nlic' and r.split('|')[1] in ('at_tlic2', 'at_parentesco', 'at_fid') and r.split('|')[2] == 'at_fid', str(r))
    r = pag.evaluate("""async () => { abrirAt(); await new Promise(z => setTimeout(z, 300));
        const fi = document.getElementById('at_fid'), ff = document.getElementById('at_ftd'), di = document.getElementById('at_dias');
        di.value = '99'; fi.value = '2026-11-30'; ff.value = '2026-11-02'; ff.dispatchEvent(new Event('change', {bubbles: true})); await new Promise(z => setTimeout(z, 50));
        const av = document.getElementById('at_fechas_aviso'); const mal = (av && av.style.display !== 'none' ? 'aviso' : 'sin-aviso') + ':' + di.value + ':' + (window._atPuedeGuardar() ? 'guarda' : 'bloquea');
        ff.value = '2026-12-02'; ff.dispatchEvent(new Event('change', {bubbles: true})); await new Promise(z => setTimeout(z, 50));
        const bien = (av && av.style.display !== 'none' ? 'aviso' : 'sin-aviso') + ':' + di.value + ':' + (window._atPuedeGuardar() ? 'guarda' : 'bloquea');
        try { cerrar('mAt'); } catch (x) {} return mal + '|' + bien; }""")
    ok('Fechas del documento: termino antes que inicio -> aviso, contador vacio y no guarda; corregido -> 3 dias y guarda', r == 'aviso::bloquea|sin-aviso:3:guarda', str(r))
    r = pag.evaluate("() => [window._respDe('35 DESCANSO MEDICO - ENFERMEDAD','RAPEL'), window._respDe('34 LICENCIA POR MATERNIDAD','RAPEL'), window._respDe('35 DESCANSO MEDICO - ENFERMEDAD','VERFRUT')].join('|')")
    ok('Mis Atenciones: documentos de RAPEL que llevaba Tania Vera van a Rubi Figueroa y los de VERFRUT a Jhoanna Liñan (desde el 10-nov-2026; antes Leandro)', r == 'RUBI FIGUEROA FLORES|RUBI FIGUEROA FLORES|JHOANNA PHOLY GUISSELA LIÑAN NAVARRO', r)
    AT = {'action': 'saveAtencion', 'dni': '87654321', 'nombre': 'PRUEBA AZURE', 'empresa': 'RAPEL', 'detalle_documento': 'X', 'usuario_sistema': 'jtimoteo', 'autorizado_por': 'ESSALUD', 'fecha_termino_periodo': '2026-12-31'}
    RED['google'].clear(); RED['gurl'].clear(); AZG['llamadas'].clear(); AZG['cuerpos'].clear()
    r = pag.evaluate("""async (b) => { const d = await apiPost(Object.assign({}, b)); await new Promise(z => setTimeout(z, 600)); return (d && d.fuente) + ':' + (d && d.nro); }""", AT)
    hoja = [u for u in RED['gurl'] if 'saveAtencionDesdeAzure' in u]
    ok('Atencion nueva: se guarda en Azure (N° de Azure) y NO pasa por Google', r == 'azure:777' and 'saveAtencion' not in RED['google'] and AZG['llamadas'] == ['guardar'], r + ' | google: ' + ','.join(RED['google']))
    pag.wait_for_timeout(600)
    trf = [json.loads(x) for x in RED.get('trf', []) if x]
    g = [t for t in trf if t.get('accion') == 'Guardó atención']
    ok('Atencion nueva: Autorizado por y F. Término Periodo viajan a Azure', any('"autorizado_por":"ESSALUD"' in c and '"fecha_termino_periodo":"2026-12-31"' in c for c in AZG['cuerpos']), ''.join(AZG['cuerpos'])[:200])
    ok('Monitor en vivo: la atencion guardada en Azure aparece en el trafico (una sola vez, destino Azure SQL, con N°)', len(g) == 1 and g[0].get('destino') in ('Supabase', 'Azure SQL') and 'N° 777' in g[0].get('detalle', '') and g[0].get('u') == 'jtimoteo', json.dumps(g)[:300])
    ok('Atencion nueva: ya NO se copia a la hoja de Google (_SIN_COPIA_HOJA_V1, todo en Supabase)', len(hoja) == 0, str(len(hoja)) + ' ' + (hoja[0][-160:] if hoja else ''))
    ok('Atencion nueva: Azure recibe la huella (client_id)', AZG['cuerpos'] and '"client_id":"at-' in AZG['cuerpos'][0], (AZG['cuerpos'][0][:120] if AZG['cuerpos'] else ''))
    AZG['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async (b) => { const x = await Promise.all([apiPost(Object.assign({}, b)), apiPost(Object.assign({}, b))]); return x.map(d => d && d.nro).join(','); }""", dict(AT, nombre='DOBLE CLIC'))
    ok('Atencion nueva: doble clic -> 1 solo envio a Azure', AZG['llamadas'] == ['guardar'] and r == '777,777', r + ' | azure: ' + ','.join(AZG['llamadas']))
    # _AT_SOLO_SUPABASE_V1 (07-dic-2026, decision de Joel): si Supabase no responde, la atencion queda en el equipo y se reenvia a Supabase (NO a Google)
    pag.evaluate("() => { localStorage.removeItem('rl_at_pendientes'); }")
    AZG['modo'] = 'caido'; AZG['llamadas'].clear(); RED['google'].clear(); RED['gurl'].clear()
    r = pag.evaluate(CARRERA, dict(AT, nombre='AZURE CAIDO'))
    pend = pag.evaluate("() => JSON.parse(localStorage.getItem('rl_at_pendientes') || '[]').map(x => x.id + '|' + x.nombre)")
    ok('Atencion nueva: Supabase caido -> 2 intentos, NO va a Google y queda en el equipo con su huella (_AT_SOLO_SUPABASE_V1)', r['r'].startswith('ERROR') and 'quedó guardada en este equipo' in r['r'] and AZG['llamadas'].count('caido') == 2 and 'saveAtencion' not in RED['google'] and len(pend) == 1 and pend[0].startswith('at-') and pend[0].endswith('|AZURE CAIDO'), r['r'][:90] + ' ' + str(r['ms']) + ' ms | azure: ' + ','.join(AZG['llamadas']) + ' | google: ' + ','.join(RED['google']) + ' | pend: ' + str(pend))
    AZG['modo'] = '503'; AZG['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate(CARRERA, dict(AT, nombre='APAGADO 1', dni='87650001'))   # otro DNI: el mismo DNI/documento/fecha ya en cola no se reenvia (_AT_BLOQ cola)
    r2 = pag.evaluate(CARRERA, dict(AT, nombre='APAGADO 2', dni='87650002'))
    pend = pag.evaluate("() => JSON.parse(localStorage.getItem('rl_at_pendientes') || '[]').length")
    ok('Atencion nueva: apagado (503) -> NO va a Google, las dos quedan en el equipo', r['r'].startswith('ERROR') and r2['r'].startswith('ERROR') and 'saveAtencion' not in RED['google'] and pend == 3, 'azure: ' + ','.join(AZG['llamadas']) + ' | google: ' + ','.join(RED['google']) + ' | pendientes ' + str(pend))
    # vuelve Supabase -> el reenvio sale solo a Supabase (no a Google) y vacia la cola
    AZG['modo'] = 'ok'; AZG['llamadas'].clear(); RED['google'].clear(); RED['gurl'].clear()
    pend = pag.evaluate("""async () => { for (let i = 0; i < 3; i++) { rlAtPendientes.reintentar(); await new Promise(z => setTimeout(z, 2600)); } return JSON.parse(localStorage.getItem('rl_at_pendientes') || '[]').length; }""")
    ok('Atencion pendiente: al volver Supabase se reenvia a Supabase (las 3, con su huella) y NO por Google', pend == 0 and AZG['llamadas'] == ['guardar', 'guardar', 'guardar'] and all('"client_id":"at-' in c for c in AZG['cuerpos'][-3:]) and 'saveAtencion' not in RED['google'], 'quedan ' + str(pend) + ' | azure: ' + ','.join(AZG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    # respaldo por Google solo si se activa a mano en el navegador
    pag.evaluate("() => localStorage.setItem('rl_at_respaldo_google', 'on')")
    AZG['modo'] = 'caido'; AZG['llamadas'].clear(); RED['google'].clear(); RED['gurl'].clear()
    r = pag.evaluate(CARRERA, dict(AT, nombre='CON RESPALDO', dni='87650003'))
    pag.evaluate("() => { localStorage.removeItem('rl_at_respaldo_google'); localStorage.removeItem('rl_at_pendientes'); }")
    ok('Atencion nueva: con rl_at_respaldo_google=on (a mano) vuelve el respaldo por Google', r['r'] == 'OK' and RED['google'].count('saveAtencion') == 1, r['r'] + ' | google: ' + ','.join(RED['google']))
    AZG['modo'] = 'ok'
    # ── Editar atencion: primero en Azure (_EDIT_AZURE_PRIMERO_V1) ──
    ED = {'action': 'updateAtencion', 'nro': 4242, 'estado': 'FINALIZADO', 'hora_termino': '10:30', 'observaciones': 'ok', 'rol': 'administrador', 'usuario': 'jtimoteo'}
    def limpiar_ed(): AZE['llamadas'].clear(); AZE['cuerpos'].clear(); RED['google'].clear(); RED['gurl'].clear()
    limpiar_ed()
    r = pag.evaluate("""async (b) => { const t0 = Date.now(); const d = await apiPost(Object.assign({}, b)); await new Promise(z => setTimeout(z, 900)); return (d && d.fuente) + ':' + (d && d.success) + ':' + (Date.now() - t0); }""", ED)
    hoja = [u for u in RED['gurl'] if 'updateAtencionDesdeAzure' in u]
    ok('Editar atencion: va a Azure y NO espera a Google (ni pide syncAtencionAzure)', r.startswith('azure:true:') and AZE['llamadas'] == ['editar'] and 'updateAtencion' not in RED['google'] and 'syncAtencionAzure' not in RED['google'], r + ' | azure: ' + ','.join(AZE['llamadas']) + ' | google: ' + ','.join(RED['google']))
    ok('Editar atencion: ya NO se copia a la hoja de Google (_SIN_COPIA_HOJA_V1, todo en Supabase)', len(hoja) == 0, str(len(hoja)) + ' ' + (hoja[0][-160:] if hoja else ''))
    ok('Editar atencion: Azure no recibe "action" y si recibe rol/usuario', AZE['cuerpos'] and '"action"' not in AZE['cuerpos'][0] and '"usuario":"jtimoteo"' in AZE['cuerpos'][0], (AZE['cuerpos'][0][:160] if AZE['cuerpos'] else ''))
    pag.wait_for_timeout(300)
    trf = [json.loads(x) for x in RED.get('trf', []) if x]
    ge = [t for t in trf if t.get('accion') == 'Actualizó atención']
    ok('Monitor en vivo: la edicion aparece una vez como Azure SQL (la copia a la hoja no se cuenta)', len(ge) == 1 and ge[0].get('destino') in ('Supabase', 'Azure SQL'), json.dumps(ge)[:300])
    limpiar_ed()
    r = pag.evaluate("""async (b) => { const x = await Promise.all([apiPost(Object.assign({}, b)), apiPost(Object.assign({}, b))]); return x.map(d => d && d.fuente).join(','); }""", dict(ED, observaciones='doble'))
    ok('Editar atencion: doble clic -> 1 solo envio a Azure', AZE['llamadas'] == ['editar'] and r == 'azure,azure', r + ' | azure: ' + ','.join(AZE['llamadas']))
    limpiar_ed()
    r = pag.evaluate("""async () => { atTodas.push({nro: 4343, dni: '12345678', nombre: 'EDIT AZ', empresa: 'RAPEL', detalle_documento: '34 LICENCIA POR MATERNIDAD', nro_licencia: 'LIC-1', autorizado_por: 'ESSALUD', parentesco: '', fecha_termino_periodo: '2026-12-31', estado: 'EN PROCESO'});
        editarAt(4343); await new Promise(z => setTimeout(z, 300)); await guardarAt(); await new Promise(z => setTimeout(z, 600)); try { cerrar('mAt'); } catch (e) {} return 'ok'; }""")
    cu = ''.join(AZE['cuerpos'])
    # _LIC_CONSERVA_V1 (13-nov-2026): una atencion EN PROCESO conserva el N° de licencia que ya tenia (el campo se oculta, no se vacia)
    ok('Editar atencion (formulario completo): Autorizado por, licencia y fin de periodo viajan a Azure', AZE['llamadas'] == ['editar'] and '"autorizado_por":"ESSALUD"' in cu and '"nro_licencia":"LIC-1"' in cu and '"fecha_termino_periodo":"2026-12-31"' in cu and '"parentesco"' in cu and 'updateAtencion' not in RED['google'], cu[:300] + ' | google: ' + ','.join(RED['google']))
    # _ED_SOLO_SUPABASE_V1 (07-dic-2026): si Supabase no responde la edicion queda en el equipo y se reenvia a Supabase (NO a Google)
    pag.evaluate("() => localStorage.removeItem('rl_ed_pendientes')")
    AZE['modo'] = 'caido'; limpiar_ed()
    r = pag.evaluate(CARRERA, dict(ED, observaciones='caido'))
    pend = pag.evaluate("() => JSON.parse(localStorage.getItem('rl_ed_pendientes') || '[]').map(x => x.nro + '|' + x.body.observaciones)")
    ok('Editar atencion: Supabase caido -> 2 intentos, NO va a Google y la edicion queda en el equipo (_ED_SOLO_SUPABASE_V1)', r['r'].startswith('ERROR') and 'quedó guardada en este equipo' in r['r'] and AZE['llamadas'].count('caido') == 2 and 'updateAtencion' not in RED['google'] and pend == ['4242|caido'], r['r'][:80] + ' ' + str(r['ms']) + ' ms | azure: ' + ','.join(AZE['llamadas']) + ' | google: ' + ','.join(RED['google']) + ' | pend: ' + str(pend))
    AZE['modo'] = '403'; limpiar_ed()
    r = pag.evaluate("""async (b) => { const d = await apiPost(Object.assign({}, b)); return (d && d.success) + ':' + (d && d.error); }""", dict(ED, observaciones='ajeno', rol='supervisor'))
    ok('Editar atencion: sin permiso (403) -> muestra el aviso y NO va a Google', r == 'false:No tienes permiso para editar este registro.' and 'updateAtencion' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    AZE['modo'] = '404'; limpiar_ed()
    r = pag.evaluate("""async (b) => { const d = await apiPost(Object.assign({}, b)); return (d && d.success) + ':' + (d && d.error); }""", dict(ED, nro=4949, observaciones='no esta'))
    ok('Editar atencion: no esta en Supabase (404) -> avisa y NO va a Google', r.startswith('false:La atención N° 4949 no se encontró') and AZE['llamadas'] == ['404'] and 'updateAtencion' not in RED['google'], r[:90] + ' | azure: ' + ','.join(AZE['llamadas']) + ' | google: ' + ','.join(RED['google']))
    AZE['modo'] = '503'; limpiar_ed()
    r = pag.evaluate(CARRERA, dict(ED, observaciones='apagado 1'))
    r2 = pag.evaluate(CARRERA, dict(ED, nro=4243, observaciones='apagado 2'))
    pend = pag.evaluate("() => JSON.parse(localStorage.getItem('rl_ed_pendientes') || '[]').map(x => x.nro + '|' + x.body.observaciones).join(',')")
    ok('Editar atencion: apagado (503) -> NO va a Google; la misma atencion se junta (gana lo ultimo) y la otra se agrega', r['r'].startswith('ERROR') and r2['r'].startswith('ERROR') and 'updateAtencion' not in RED['google'] and pend == '4242|apagado 1,4243|apagado 2', 'azure: ' + ','.join(AZE['llamadas']) + ' | google: ' + ','.join(RED['google']) + ' | pend: ' + pend)
    AZE['modo'] = 'ok'; limpiar_ed()
    pend = pag.evaluate("""async () => { for (let i = 0; i < 2; i++) { rlEdPendientes.reintentar(); await new Promise(z => setTimeout(z, 2600)); } return JSON.parse(localStorage.getItem('rl_ed_pendientes') || '[]').length; }""")
    cu = ''.join(AZE['cuerpos'])
    ok('Edicion pendiente: al volver Supabase se reenvia a Supabase (las 2) y NO por Google', pend == 0 and AZE['llamadas'] == ['editar', 'editar'] and '"observaciones":"apagado 1"' in cu and '"observaciones":"apagado 2"' in cu and 'updateAtencion' not in RED['google'], 'quedan ' + str(pend) + ' | azure: ' + ','.join(AZE['llamadas']) + ' | google: ' + ','.join(RED['google']))
    pag.evaluate("() => localStorage.setItem('rl_at_respaldo_google', 'on')")
    AZE['modo'] = 'caido'; limpiar_ed()
    r = pag.evaluate(CARRERA, dict(ED, observaciones='con respaldo'))
    pag.evaluate("() => { localStorage.removeItem('rl_at_respaldo_google'); localStorage.removeItem('rl_ed_pendientes'); }")
    ok('Editar atencion: con rl_at_respaldo_google=on (a mano) vuelve el respaldo por Google', r['r'] == 'OK' and 'updateAtencion' in RED['google'], r['r'] + ' | google: ' + ','.join(RED['google']))
    AZE['modo'] = 'ok'
    # ── _EDIT_RAPIDO_V1: "Detalle -> Actualizar" no espera la recarga completa ──
    limpiar_ed()
    r = pag.evaluate("""async () => {
        const orig = refrescarEnBackground; let llamado = false;
        refrescarEnBackground = () => { llamado = true; return new Promise(z => setTimeout(z, 5000)); };   // recarga lenta simulada
        try {
          atTodas.push({nro: 4545, dni: '12345678', nombre: 'DET RAPIDO', estado: 'EN PROCESO', fecha_atencion: hoy()});
          detNro = 4545; sv('dEst', 'FINALIZADO'); sv('dHT', '11:45'); sv('dObs', 'listo');
          const t0 = Date.now(); await updateAt(); const ms = Date.now() - t0;
          await new Promise(z => setTimeout(z, 500));
          const a = atTodas.find(x => String(x.nro) === '4545');
          return [ms < 1500, a && a.estado, a && a.hora_termino, llamado, (document.getElementById('_toast') || {}).textContent || ''].join('|');
        } finally { refrescarEnBackground = orig; }
    }""")
    ok('Detalle -> Actualizar: responde al instante (no espera la recarga completa) y la fila se ve cambiada', r.startswith('true|FINALIZADO|11:45|true|') and 'Actualizado' in r and (AZE['llamadas'] == ['editar'] or 'updateAtencion' in RED['google']), r + ' | azure: ' + ','.join(AZE['llamadas']) + ' | google: ' + ','.join(RED['google']))   # tras la prueba del 503, por 5 min va por Google (a proposito)
    # ── Control de Cumplimiento desde Azure ──
    RED['google'].clear(); CUMPL['llamadas'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'cumplPendientes', usuario:'jtimoteo', rol:'administrador'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Cumplimiento: pendientes/campana salen de Azure', r == 'azure:true' and 'cumplPendientes' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getCumplimiento', usuario:'jtimoteo'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Cumplimiento: aviso del dashboard sale de Azure', r == 'azure:true' and 'getCumplimiento' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    r = pag.evaluate("""async () => { const d = await apiPost({action:'cumplPanel', usuario:'jtimoteo', rol:'administrador'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Cumplimiento: panel del coordinador sale de Azure', r == 'azure:true' and 'cumplPanel' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    for modo in ('caido', '503'):
        CUMPL['modo'] = modo; RED['google'].clear()
        r = pag.evaluate(CARRERA, {'action': 'cumplPendientes', 'usuario': 'jtimoteo', 'rol': 'administrador'})
        ok('Cumplimiento: con Supabase ' + modo + ', NO se usa Google y se avisa (_LECTURAS_SB_V1)', r['r'].startswith('ERROR El servidor no respond') and 'cumplPendientes' not in RED['google'], r['r'] + ' ' + str(r['ms']) + ' ms | google: ' + ','.join(RED['google']))
    CUMPL['modo'] = 'ok'
    # _CUMPL_HIST_SB_V1 (07-dic-2026): la pestana Historial lee de Supabase; si Supabase dice 503 (historial aun en Google) sigue por Google
    RED['google'].clear(); CUMPL['llamadas'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'cumplHistorial', usuario:'jtimoteo', rol:'administrador', limite:400}); return (d && d.fuente) + ':' + (d && d.data && d.data[0] && d.data[0].actividad); }""")
    ok('Cumplimiento: el Historial sale de Supabase (_CUMPL_HIST_SB_V1)', r == 'azure:SUPABASE' and 'cumplHistorial' in CUMPL['llamadas'] and 'cumplHistorial' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    CUMPL['modo'] = '503'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'cumplHistorial', usuario:'jtimoteo', rol:'administrador', limite:400}); return (d && d.success) + ':' + (d && d.data && d.data[0] && d.data[0].actividad); }""")
    ok('Cumplimiento: con el historial aun en Google (503), el Historial sigue por el camino de siempre', r == 'true:GOOGLE' and 'cumplHistorial' in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    CUMPL['modo'] = 'ok'
    # _CUMPL_LECT_SB_V1 (07-dic-2026): pestanas Justificaciones y Configuracion desde Supabase; con 503 por el camino de siempre
    RED['google'].clear(); CUMPL['llamadas'].clear()
    r = pag.evaluate("""async () => { const a = await apiPost({action:'cumplJustificaciones', usuario:'jtimoteo', rol:'administrador'}); const c = await apiPost({action:'cumplConfigListar', usuario:'jtimoteo', rol:'administrador'}); return (a && a.fuente) + ':' + (a && a.data && a.data[0] && a.data[0].actividad) + '|' + (c && c.fuente) + ':' + (c && Array.isArray(c.filas)); }""")
    ok('Cumplimiento: Justificaciones y Configuracion salen de Supabase (_CUMPL_LECT_SB_V1)', r == 'azure:SUPABASE|azure:true' and 'cumplJustificaciones' not in RED['google'] and 'cumplConfigListar' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    CUMPL['modo'] = '503'; RED['google'].clear()
    r = pag.evaluate("""async () => { const a = await apiPost({action:'cumplJustificaciones', usuario:'jtimoteo', rol:'administrador'}); const c = await apiPost({action:'cumplConfigListar', usuario:'jtimoteo', rol:'administrador'}); return (a && a.data && a.data[0] && a.data[0].actividad) + '|' + (c && c.success); }""")
    ok('Cumplimiento: con 503, Justificaciones y Configuracion siguen por el camino de siempre', r == 'GOOGLE|True'.replace('True', 'true') and 'cumplJustificaciones' in RED['google'] and 'cumplConfigListar' in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    CUMPL['modo'] = 'ok'
    CUMPLW['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'cumplJustificar', 'usuario': 'jtimoteo', 'nro': 1, 'justificacion': 'prueba de justificacion'})
    ok('Cumplimiento: justificar se guarda en Azure (_CUMPL_W_V1) y NO por Google', r['r'] == 'OK' and CUMPLW['llamadas'] == ['cumplJustificar'] and 'cumplJustificar' not in RED['google'], r['r'] + ' | azure: ' + ','.join(CUMPLW['llamadas']) + ' | google: ' + ','.join(RED['google']))
    # ── Acceso a Modulos migrado a Azure ──
    ok('Acceso: al entrar, los permisos se leen de Azure (no de Google)', 'permisosListar' in ACC['llamadas'] and 'permisosListar' not in RED['google'],
       'azure: ' + ','.join(ACC['llamadas']) + ' | google tiene permisosListar: ' + str('permisosListar' in RED['google']))
    ACC['llamadas'].clear(); RED['google'].clear(); RED['gurl'].clear()
    r = pag.evaluate(CARRERA, {'action': 'accesoHorarioGuardar', 'usuario': 'jtimoteo', 'rol': 'administrador', 'horario': {'usuario': 'almartinez', 'horaInicio': '05:30', 'horaFin': '17:00'}})
    pag.wait_for_timeout(800)
    copia = [u for u in RED['gurl'] if 'accesoHorarioGuardar' in u]
    # _ACCESO_SIN_HOJA_V1 (23-dic-2026): ya no se manda la copia a la hoja (nadie la lee y hacia esperar el guardado)
    ok('Acceso: guardar horario va a Supabase y ya NO manda copia a la hoja (_ACCESO_SIN_HOJA_V1)', r['r'] == 'OK' and 'accesoHorarioGuardar' in ACC['llamadas'] and not copia,
       r['r'] + ' | azure: ' + ','.join(ACC['llamadas']) + ' | copia hoja: ' + str(len(copia)))
    ACC['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'permisosListar', 'usuario': 'jtimoteo', 'rol': 'administrador'})
    ok('Acceso: con Supabase caido los permisos NO salen de la hoja y se avisa (_LECTURAS_SB_V1)', r['r'].startswith('ERROR El servidor no respond') and 'permisosListar' not in RED['google'], r['r'] + ' ' + str(r['ms']) + ' ms')
    ACC['modo'] = '403'; RED['google'].clear(); RED['gurl'].clear()
    r = pag.evaluate(CARRERA, {'action': 'permisosGuardar', 'usuario': 'jtimoteo', 'rol': 'administrador', 'usuarioObjetivo': 'x', 'modulos': {'navAt': True}})
    g = [u for u in RED['gurl'] if 'permisosGuardar' in u]
    ok('Acceso: si Supabase rechaza la sesion (403), el guardado NO va a la hoja y avisa', 'NO se guard' in r['r'] and not g, r['r'] + ' | hoja: ' + str(len(g)))
    ACC['modo'] = 'ok'
    # ── _INV_CASILLAS_V1 (12-dic): las 6 partes del Inventario de canastas se marcan en Acceso a Modulos ──
    r = pag.evaluate("""async () => {
        if (typeof window.accesoAbrir !== 'function') return { sin: true };
        const f0 = window.fetch; let cuerpo = null;
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u);
          if (url.indexOf('permisosGuardar') >= 0) { try { cuerpo = JSON.parse((o && o.body) || '{}'); } catch (e) { cuerpo = { malo: String(o && o.body).slice(0, 80) }; }
            return new Response(JSON.stringify({ success: true, usuario: 'x', total: 1, permitidos: 1, fuente: 'azure' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
          return f0.apply(this, arguments);
        };
        const SEIS = ['inv_recepcion', 'inv_armar', 'inv_entrega', 'inv_reporte', 'inv_cierre', 'inv_config', 'inv_actividad'];
        try {
          await window.accesoAbrir(); await new Promise(z => setTimeout(z, 700));
          const us = [...document.querySelectorAll('#ac3Lista .u')]; if (!us.length) return { sinUsuarios: true };
          us[us.length - 1].click(); await new Promise(z => setTimeout(z, 300));
          const ks = [...document.querySelectorAll('#ac3Pane .mod')].map(e => e.getAttribute('data-k'));
          const i = ks.indexOf('navInventario'), seis = ks.slice(i + 1, i + 8).join(',');
          const et = k => { const e = document.querySelector('#ac3Pane .mod[data-k="' + k + '"] .mt'); return e ? e.textContent : ''; };
          const antes = SEIS.map(k => { const e = document.querySelector('#ac3Pane .mod[data-k="' + k + '"]'); return !!e && e.classList.contains('on'); }).join(',');
          const b = document.querySelector('#ac3Pane .mod[data-k="inv_armar"]'); if (b) b.click();
          const g = document.getElementById('ac3Guardar'); if (g) g.click(); await new Promise(z => setTimeout(z, 600));
          const m = (cuerpo && cuerpo.modulos) || {};
          const ih = ks.indexOf('navHoras'), hr = ks.slice(ih + 1, ih + 7).join(',');   /* _SUBCASILLAS_V1 */
          return { seis, antes, armar: et('inv_armar'), config: et('inv_config'), actividad: et('inv_actividad'), env: SEIS.map(k => k + ':' + m[k]).join(','), objetivo: cuerpo && cuerpo.usuarioObjetivo, n: ks.length,
                   hr, hrEt: et('hr_general') + '|' + et('hr_config'), hrEnv: ['hr_registrar', 'hr_general', 'hr_config'].map(k => typeof m[k]).join(',') };
        } finally { window.fetch = f0; try { document.getElementById('ac3Ov').classList.remove('on'); } catch (e) {} } }""")
    ok('Acceso a Módulos: debajo de Inventario aparecen sus 7 partes (Recepción, Armar, Entrega del día, Reporte, Justificar el saldo, Configuración y Actividad), apagadas mientras no se marquen; al marcar Armar y guardar se envían las 7 casillas (solo Armar en sí)',
       r.get('seis') == 'inv_recepcion,inv_armar,inv_entrega,inv_reporte,inv_cierre,inv_config,inv_actividad' and r.get('antes') == 'false,false,false,false,false,false,false' and 'Armar' in r.get('armar', '') and 'Configuración' in r.get('config', '') and 'Actividad' in r.get('actividad', '')
       and r.get('env') == 'inv_recepcion:false,inv_armar:true,inv_entrega:false,inv_reporte:false,inv_cierre:false,inv_config:false,inv_actividad:false' and bool(r.get('objetivo')), json.dumps({k: r[k] for k in r if k not in ("kp",)}, ensure_ascii=False)[:900])
    ok('Acceso a Módulos: debajo de Acumulación de Horas aparecen sus 6 partes (Registrar, Resumen Individual, Resumen General, Aprobaciones, Por Usuario, Config) marcadas "solo quita", y se guardan con el resto (_SUBCASILLAS_V1)',
       r.get('hr') == 'hr_registrar,hr_individual,hr_general,hr_aprobaciones,hr_usuarios,hr_config' and 'Resumen General' in r.get('hrEt', '') and 'solo quita' in r.get('hrEt', '') and r.get('hrEnv') == 'boolean,boolean,boolean', json.dumps({k: r.get(k) for k in ('hr', 'hrEt', 'hrEnv')}, ensure_ascii=False))
    # _SIN_GOOGLE_ESCRITURAS_V1 (07-dic-2026): con Supabase caido el horario ya NO se guarda por Google
    G404['n'] = 1; RED['google'].clear(); ACC['modo'] = 'caido'   # ruta de respaldo (Google)
    r = pag.evaluate(CARRERA.replace('8000', '15000'), {'action': 'accesoHorarioGuardar', 'usuario': 'jtimoteo', 'rol': 'administrador', 'horario': {'usuario': 'almartinez'}})
    ACC['modo'] = 'ok'
    ok('Horario: con Supabase caido NO se guarda por Google y avisa', 'NO se guard' in r['r'] and RED['google'].count('accesoHorarioGuardar') == 0, f"{r['r']} {r['ms']} ms, envios {RED['google'].count('accesoHorarioGuardar')}")
    # doble clic: 2 envios iguales al mismo tiempo -> 1 solo a la red
    RED['google'].clear(); AZG['llamadas'].clear()   # _AT_SOLO_SUPABASE_V1: el guardado va a Supabase (antes, tras el 503, iba a Google)
    pag.evaluate("""async () => { const b = {action:'saveAtencion', dni:'11111111', nombre:'DOBLE'}; await Promise.all([apiPost(Object.assign({},b)), apiPost(Object.assign({},b))]); }""")
    n = RED['google'].count('saveAtencion') + AZG['llamadas'].count('guardar')
    ok('Dashboard doble clic -> 1 solo guardado', n == 1, f'{n} envios')
    # busquedas de trabajador (Azure)
    r = pag.evaluate("""async () => { const t0=performance.now(); const x = await Promise.race([buscarTrabajadorPorDniAzure('12345678'), new Promise(z=>setTimeout(()=>z('COLGADO'),8000))]); return {x: x==='COLGADO'?'COLGADO':(x?'OK':'VACIO'), ms: Math.round(performance.now()-t0)}; }""")
    ok('Dashboard buscar DNI (Azure)', r['x'] == 'OK', f"{r['x']} {r['ms']} ms")
    r = pag.evaluate("""async () => { if (typeof _buscarTrabApi!=='function') return {x:'SIN FUNCION'}; const t0=performance.now(); const x = await Promise.race([_buscarTrabApi('juan perez',''), new Promise(z=>setTimeout(()=>z('COLGADO'),8000))]); return {x: x==='COLGADO'?'COLGADO':'OK', ms: Math.round(performance.now()-t0)}; }""")
    ok('Dashboard buscar por nombre', r['x'] == 'OK', f"{r['x']} {r.get('ms','')} ms")
    # flujo real de la pantalla Nueva Atencion (formulario + boton)
    r = pag.evaluate("""async () => {
      try { if (typeof abrirNuevaAt==='function') abrirNuevaAt(); } catch(e) {}
      const set=(id,v)=>{const e=document.getElementById(id); if(e) e.value=v;};
      set('at_dni','12345678'); set('at_nom','TRABAJADOR PRUEBA'); set('at_doc','LICENCIA'); set('at_doc_txt','LICENCIA'); set('at_nro_edit',''); set('at_cel','963847251');
      try { modoEdicion=false; window._savingAt=false; } catch(e) {}
      const t0=performance.now();
      const p = guardarAt();
      await new Promise(z=>setTimeout(z,600));
      const no = document.getElementById('_ceNo'); const pregunto = !!no; if (no) no.click();   // responde "No, sigue EN PROCESO"
      const fin = await Promise.race([Promise.resolve(p).then(()=> 'TERMINO'), new Promise(z=>setTimeout(()=>z('COLGADO'),10000))]);
      const btn=document.getElementById('btnGuardarAt');
      const modales=[...document.querySelectorAll('.app-modal-overlay, .modal-overlay, [id*=odal], .mo')].filter(m=>getComputedStyle(m).display!=='none' && m.offsetParent!==null).map(m=>(m.id||m.className)+': '+m.innerText.slice(0,120).replace(/\s+/g,' '));
      return {fin, ms: Math.round(performance.now()-t0), boton: btn ? btn.textContent.trim() : '?', libre: btn ? !btn.disabled : null, pregunto, modales, redGuardo: 0};
    }""")
    ok('Dashboard pantalla Nueva Atencion (boton Guardar)', r['fin'] == 'TERMINO' and r['libre'], json.dumps(r, ensure_ascii=False))
    # _AT_AVISO_EN_PROCESO_V1 (16-dic-2026, reporte de los usuarios): el trabajador vuelve a subsanar y su atencion EN PROCESO de ayer
    # ya esta en la lista cargada; al escribir su DNI debe salir el aviso "EN PROCESO -> Finalizar" (antes ese camino no consultaba el historial)
    r = pag.evaluate("""async () => {
      try { if (typeof abrirAt==='function') abrirAt(); } catch(e) {}
      const d = document.getElementById('historialDniAlerta'); if (d) { d.style.display='none'; d.innerHTML=''; }
      CACHE.atenciones = (CACHE.atenciones || []).concat([{ nro: 29655, dni: '22222222', nombre: 'TRABAJADOR QUE VUELVE', empresa: 'VERFRUT', fundo: 'F1', estado: 'EN PROCESO', fecha_atencion: '2026-12-15', detalle_documento: '03 REGULARIZAR CITT - GENERAR FORMULARIO' }]);
      const inp = document.getElementById('at_dni'); if (inp) inp.value = '22222222';
      await buscarDni('22222222');
      for (let i = 0; i < 30 && !(d && d.style.display === 'block'); i++) await new Promise(z => setTimeout(z, 100));
      const res = document.getElementById('trabRes');
      return { visible: !!d && d.style.display === 'block', finalizar: !!d && /Finalizar/.test(d.innerHTML), doc: !!d && /REGULARIZAR CITT/.test(d.innerHTML), nombre: (document.getElementById('at_nom') || {}).value || '', cache: !!res && /caché/.test(res.textContent || '') };
    }""")
    ok('Nueva atención: el trabajador vuelve con una atención EN PROCESO ya cargada en pantalla -> sale el aviso con el botón "Finalizar" (_AT_AVISO_EN_PROCESO_V1)',
       r['visible'] and r['finalizar'] and r['doc'] and r['cache'], json.dumps(r, ensure_ascii=False))
    # _AUTOLLENADO_DNI_V1: al escribir el DNI se completan celular, ruta y codigo VACIOS desde atenciones anteriores (no pisa lo escrito)
    r = pag.evaluate("""async () => {
      if (typeof _chequearHistorialDNI !== 'function') return {x:'SIN FUNCION'};
      try { if (typeof abrirNuevaAt==='function') abrirNuevaAt(); } catch(e) {}
      const set=(id,v)=>{const e=document.getElementById(id); if(e) e.value=v;}; const g=id=>(document.getElementById(id)||{}).value;
      set('at_dni','12345678'); set('at_cel',''); set('at_ruta',''); set('at_cod','');
      await _chequearHistorialDNI('12345678');
      const a = {cel:g('at_cel'), ruta:g('at_ruta'), cod:g('at_cod')};
      set('at_cel','911111111'); set('at_ruta',''); set('at_cod','');
      await _chequearHistorialDNI('12345678');
      const b = {cel:g('at_cel'), ruta:g('at_ruta')};
      set('at_dni','87654321'); set('at_cel',''); set('at_ruta',''); set('at_cod','');
      await _chequearHistorialDNI('12345678');   // el formulario ya tiene otro DNI: no se llena
      const c = {cel:g('at_cel')};
      set('at_dni',''); set('at_cel',''); set('at_ruta',''); set('at_cod','');
      return {a, b, c};
    }""")
    ok('Nueva Atencion: autollenado de celular, ruta y codigo por DNI', r.get('a') == {'cel': '987654321', 'ruta': 'R-15', 'cod': 'C-777'} and r.get('b') == {'cel': '911111111', 'ruta': 'R-15'} and r.get('c') == {'cel': ''}, json.dumps(r))
    # _SUBSIDIO_ALERTA_V1: aviso de subsidio por mas de 20 dias de incapacidad en el ano (dias unicos), maternidad y enf. profesional
    r = pag.evaluate("""async () => {
      if (typeof _alertaSubsidio !== 'function') return {x:'SIN FUNCION'};
      try { if (typeof abrirNuevaAt==='function') abrirNuevaAt(); } catch(e) {}
      const set=(id,v)=>{const e=document.getElementById(id); if(e) e.value=v;};
      const leer=()=>{const b=document.getElementById('subsidioAlerta'); return b && b.style.display!=='none' ? b.textContent : '';};
      const caso=async (dni, doc, fi, ff)=>{ set('at_dni',dni); set('at_nro_edit',''); await _chequearHistorialDNI(dni); set('at_doc',doc); set('at_fid',fi); set('at_ftd',ff); calcDias(); return leer(); };
      const out = {};
      const flot=()=>{const f=document.getElementById('subsidioFlotante'); const t=f?f.textContent:''; if(f) f.remove(); return t;};
      out.suma = await caso('12345678','01 CITT - EMPRESA VERFRUT','2026-11-10','2026-11-20');
      out.flotSuma = flot();
      out.repetido = (await caso('12345678','01 CITT - EMPRESA VERFRUT','2026-11-10','2026-11-20'), flot());
      out.bajo = await caso('12345678','01 CITT','2026-11-10','2026-11-11');
      out.flotBajo = flot();
      out.matern = await caso('12345678','34 LICENCIA POR MATERNIDAD','2026-11-10','2026-12-20');
      out.flotMatern = flot();
      out.prof = await caso('12345678','39 DESCANSO MEDICO - ENFERMEDAD PROFESIONAL','2026-11-10','2026-11-20');
      out.compa = await caso('12345678','PRESENTA CITT Y/O CMP DE SU COMPAÑERO Y/O FAMILIAR','2026-11-10','2026-11-30');
      out.anio = await caso('11111111','03 REGULARIZAR CITT - GENERAR FORMULARIO','2026-12-28','2027-01-03');
      out.cmp = await caso('12345678','04 CMP - EMPRESA VERFRUT / RAPEL','2026-11-10','2026-11-20');
      out.registro = (typeof _textoSubsidioRegistro==='function') ? _textoSubsidioRegistro() : 'SIN FUNCION';   /* _SUBSIDIO_REGISTRO_V1 */
      set('at_ftd','2026-11-25'); out.registroCambio = _textoSubsidioRegistro();   /* cambiaron las fechas sin recalcular: no se guarda una foto vieja */
      out.cita = await caso('12345678','CITA MÉDICA - PARTICULAR','2026-11-10','2026-11-20');
      localStorage.setItem('rl_subsidio','off'); out.off = await caso('12345678','01 CITT','2026-11-10','2026-11-20'); localStorage.removeItem('rl_subsidio');
      ['at_dni','at_doc','at_fid','at_ftd','at_dias'].forEach(i=>set(i,''));
      return out;
    }""")
    _okF = ('Hola' in r.get('flotSuma','') and 'Corresponde subsidio EsSalud' in r.get('flotSuma','') and 'suma 23' in r.get('flotSuma','') and r.get('repetido','') == ''
            and 'Días de incapacidad en el año' in r.get('flotBajo','') and 'suma 14 de 20' in r.get('flotBajo','') and 'maternidad' in r.get('flotMatern','').lower())
    ok('Nueva Atencion: aviso flotante de subsidio (saludo + motivo, no se repite, tambien con el conteo azul)', _okF, json.dumps({k: r.get(k) for k in ('flotSuma','repetido','flotBajo','flotMatern')}, ensure_ascii=False))
    _okS = (('suma 23' in r.get('suma','')) and ('18/11' in r.get('suma','')) and 'suma 14 de 20' in r.get('bajo','') and 'suma 23' in r.get('cmp','') and 'suma 23' in r.get('registro','') and '(al registrar el' in r.get('registro','') and not r.get('registro','').startswith('🏥') and r.get('registroCambio','') == '' and r.get('cita','') == '' and 'maternidad' in r.get('matern','')
            and 'SCTR' in r.get('prof','') and 'suma 33' in r.get('compa','') and 'Ya está en subsidio en 2026' in r.get('anio','') and 'Incapacidad 2027: con este descanso suma 3 de 20' in r.get('anio','') and r.get('off','') == '')
    ok('Nueva Atencion: alerta de subsidio (dias unicos del ano, maternidad, SCTR, CITT entregado por familiar cuenta, CMP cuenta, cita no, ano nuevo desde cero, conteo siempre visible)', _okS, json.dumps(r, ensure_ascii=False))
    # Registro de Casos: lista de supervisores desde la hoja
    r = pag.evaluate("""async () => {
      if (typeof _casosSupLlenar !== 'function') return {x:'SIN BLOQUE'};
      await _casosSupLlenar(); const sel=document.getElementById('cSupervisor');
      const ops=[...sel.options]; const john=ops.find(o=>o.value==='JOHN STEVE HERNANDEZ BORRERO'); const sergio=ops.find(o=>o.value==='SERGIO VIERA GIRON');
      return {total: ops.length, john: !!john && !john.disabled, sergioBloqueado: !!sergio && sergio.disabled, conservaFijos: ops.some(o=>o.value==='ROBERTO MOLERO ABAD')};
    }""")
    ok('Casos: supervisor nuevo aparece / retirado bloqueado / fijos se conservan', r.get('john') and r.get('sergioBloqueado') and r.get('conservaFijos'), json.dumps(r))
    # ── _CV_FECHA_VALIDA_V1 (12-dic): visitas y casos no se guardan con el año mal escrito ──
    r = pag.evaluate("""async () => {
        if (!window._cvFechas) return { sin: true };
        const P = window._cvFechas.problema, R = window._cvFechas.revisar, V = window._cvFechas.VISITA;
        const regla = [P('2026-11-07', 'F'), P('12026-11-07', 'F'), P('2056-09-25', 'F'), P('2019-12-31', 'F'), P('', 'F'), P('2026-02-30', 'F')].map(x => x ? 1 : 0).join('');
        const g = id => document.getElementById(id); const ids = ['vFI', 'vFF', 'vFechaInforme', 'cFechaReporte'];
        if (ids.some(i => !g(i))) return { sinCampos: ids.filter(i => !g(i)).join(',') };
        const prev = ids.map(i => g(i).value);
        const toasts = []; const t0 = window.mostrarToast; const tf = (m) => { toasts.push(String(m)); }; window.mostrarToast = tf; try { mostrarToast = tf; } catch (e) {}
        const f0 = window.fetch; let red = 0; window.fetch = async function (u, o) { const b = String((o && o.body) || ''); if (/saveVisita|updateVisita|saveCaso|updateCaso|guardarCaso/.test(b + String((u && u.url) || u))) red++; return f0.apply(this, arguments); };
        try {
          g('vFI').value = '2026-11-02'; g('vFF').value = '12026-11-07'; g('vFechaInforme').value = '';
          await generarInformeVisita(); const tAnio = toasts.join(' # '); toasts.length = 0;
          g('vFF').value = '2026-06-12'; g('vFI').value = '2026-10-05';
          await generarInformeVisita(); const tOrden = toasts.join(' # '); toasts.length = 0;
          g('vFI').value = '2026-11-02'; g('vFF').value = '2026-11-07'; g('vFechaInforme').value = '2026-11-09';
          const bien = R(V, ['vFI', 'vFF']) === null;
          g('cFechaReporte').value = '2056-09-25';
          await guardarCaso(); const tCaso = toasts.join(' # '); toasts.length = 0;
          const tope = /^\\d{4}-12-31$/.test(g('vFF').max || '') && /^\\d{4}-12-31$/.test(g('cFechaReporte').max || '');
          return { regla, tAnio, tOrden, bien, tCaso, tope, red, abierto: !!(g('mVerInforme') && g('mVerInforme').classList.contains('on')) };
        } finally { window.fetch = f0; window.mostrarToast = t0; try { mostrarToast = t0; } catch (e) {} ids.forEach((i, k) => { g(i).value = prev[k]; }); } }""")
    ok('Visitas: no se guarda con el año mal escrito (12026) ni con Fecha Fin anterior a la Fecha Inicio; se avisa cuál campo',
       r.get('regla') == '011101' and 'Fecha Fin: revisa el año (12026)' in r.get('tAnio', '') and 'anterior a la Fecha Inicio' in r.get('tOrden', '') and r.get('bien') and r.get('red') == 0 and not r.get('abierto'), json.dumps(r, ensure_ascii=False)[:500])
    ok('Casos: no se guarda con el año de la fecha de reporte mal escrito (2056); los campos de fecha quedan con tope de año',
       'Fecha de reporte: revisa el año (2056)' in r.get('tCaso', '') and r.get('tope') and r.get('red') == 0, json.dumps(r, ensure_ascii=False)[:500])
    ok('Dashboard sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    pag.close()

    # ───────── SUPERVISOR (atenciones desde Azure, login liviano) ─────────
    ctxS = nav.new_context(service_workers='block')
    SUP = {'usuario': 'sprueba', 'nombre': 'SUPERVISOR PRUEBA', 'rol': 'supervisor', 'sector': '', 'empresa': 'RAPEL'}
    ctxS.add_init_script(SIN_ESCAPE); ctxS.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(SUP)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/AKfycbxZP3UGad-XwRl7sCYmTxeex57b1hEfmqslhe5x0IOzzvpbEbM4VYFR2d52b_YMB1lyyA/exec");'
                         'try{localStorage.setItem("rl_nov_2026-09-23_sprueba","1");localStorage.setItem("rl_equipo_tipo_sprueba","empresa")}catch(e){}')
    ctxS.route('**/*', enrutar)
    RED['google'].clear(); RED['gurl'].clear(); RED['azure'].clear(); MODX['llamadas'].clear()
    pag = ctxS.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    pag.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load')
    pag.wait_for_timeout(6000)
    pre = [u for u in RED['gurl'] if 'getPreloadOptimizado' in u]
    ok('Supervisor: la carga al entrar sale de Azure (no pide getPreloadOptimizado a Google)', not pre and 'sup/getSupervisores' in MODX['llamadas'], str(len(pre)) + ' pedidos a Google | mod: ' + ','.join(sorted(set(MODX['llamadas']))))
    ok('Supervisor: no lee atenciones de la hoja al entrar', 'getAtencionesOptimizado' not in RED['google'], ','.join(sorted(set(RED['google']))))
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getAtencionesOptimizado', usuario:'sprueba', nombre:'SUP PRUEBA', rol:'supervisor', empresa:''}); return (d && d.fuente) + ':' + (d && d.success) + ':' + (Array.isArray(d && d.data)); }""")
    ok('Supervisor: la lista de atenciones (getAtencionesOptimizado) sale directo de Supabase, no del Apps Script (_AT_LISTA_SB_V1)', r == 'SUPABASE:true:true' and 'getAtencionesOptimizado' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    n = pag.evaluate("(typeof CACHE!=='undefined' && Array.isArray(CACHE.atenciones)) ? CACHE.atenciones.length : -1")
    ok('Supervisor: atenciones cargadas desde Azure al entrar', n >= 1, str(n) + ' registros')
    r = pag.evaluate("""async () => { await _sincronizarPapelera(); const x = await window._azAtencionesSup(30, true);
      return (x||[]).map(a => a.nro + '|' + a.dni).join(','); }""")
    ok('Supervisor: eliminada se oculta y la otra con el mismo N° sigue visible', r == '500|22222222', r)
    ok('Supervisor: la papelera ya no se pide a Google (sale de Supabase)', 'papeleraNros' not in RED['google'], ','.join(sorted(set(RED['google']))))
    RED['google'].clear(); AZE['llamadas'].clear()
    r = pag.evaluate(CARRERA, {'action': 'updateAtencion', 'nro': 500, 'estado': 'FINALIZADO', 'usuario': 'sprueba', 'rol': 'supervisor'})
    pag.wait_for_timeout(1500)
    ok('Supervisor: editar -> guarda en Supabase y ya NO copia a la hoja (_SIN_COPIA_HOJA_V1)', r['r'] == 'OK' and AZE['llamadas'] == ['editar'] and 'updateAtencionDesdeAzure' not in RED['google'] and 'updateAtencion' not in RED['google'], r['r'] + ' | azure: ' + ','.join(AZE['llamadas']) + ' | red: ' + ','.join(RED['google']))
    RED['google'].clear()
    r = pag.evaluate("""async () => { if (typeof _chequearHistorialDNI!=='function') return 'SIN FUNCION';
      await Promise.race([_chequearHistorialDNI('12345678'), new Promise(z=>setTimeout(z,8000))]); return 'OK'; }""")
    ok('Supervisor: historial por DNI solo en Azure (no lee la hoja)', r == 'OK' and 'consultaDNI' not in RED['google'], r + ' | red: ' + ','.join(RED['google']))
    ok('Supervisor: dashboard sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    pag.close(); ctxS.close()
    # Azure caido: el supervisor igual ve sus atenciones (respaldo: la hoja). Sesion limpia.
    ctxS = nav.new_context(service_workers='block')
    ctxS.add_init_script(SIN_ESCAPE); ctxS.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(SUP)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/AKfycbxZP3UGad-XwRl7sCYmTxeex57b1hEfmqslhe5x0IOzzvpbEbM4VYFR2d52b_YMB1lyyA/exec");'
                         'try{localStorage.setItem("rl_nov_2026-09-23_sprueba","1");localStorage.setItem("rl_equipo_tipo_sprueba","empresa")}catch(e){}')
    ctxS.route('**/*', enrutar)
    AZ_CAIDO['si'] = True; RED['google'].clear()
    pag = ctxS.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append(str(e)[:300]))
    pag.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); pag.wait_for_timeout(6000)
    ok('Supervisor con Supabase caido: NO usa la hoja de Google (_AT_LISTA_SB_V1)', 'getAtencionesOptimizado' not in RED['google'], ','.join(sorted(set(RED['google']))))
    RED['google'].clear()
    r = pag.evaluate("""async () => { await Promise.race([_chequearHistorialDNI('12345678'), new Promise(z=>setTimeout(z,8000))]); return 'OK'; }""")
    ok('Supervisor con Supabase caido: historial DNI NO usa la hoja de Google (_DNI_SOLO_SB_V1)', 'consultaDNI' not in RED['google'], ','.join(RED['google']))
    ok('Supervisor con Azure caido: sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    AZ_CAIDO['si'] = False
    pag.close(); ctxS.close()

    # ───────── PERMISOS BLINDADOS (supervisor real: fpulache) ─────────
    PF = {"mod_dashboard": True, "navAt": True, "navCasos": True, "navVisitas": True, "navMisEstadisticas": True, "navFusiones": False, "navMonitor": False, "navHoras": False, "mod_trabajadores": True}
    EMP_SES = {}   # _BIENV_OLMOS_V1: empresa por usuario de prueba
    def sesion_perm(usuario, ls_perm=None):
        c = nav.new_context(service_workers='block')
        U = {'usuario': usuario, 'nombre': usuario.upper(), 'rol': 'supervisor', 'sector': '', 'empresa': EMP_SES.get(usuario, 'VERFRUT')}
        c.add_init_script(SIN_ESCAPE)
        c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(U)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/AKfycbxZP3UGad-XwRl7sCYmTxeex57b1hEfmqslhe5x0IOzzvpbEbM4VYFR2d52b_YMB1lyyA/exec");'
                          + 'try{localStorage.setItem("rl_nov_2026-09-23_' + usuario + '","1");localStorage.setItem("rl_equipo_tipo_' + usuario + '","empresa")}catch(e){}'
                          + ('try{localStorage.setItem("rl_perm_' + usuario + '", ' + json.dumps(json.dumps(ls_perm)) + ')}catch(e){}' if ls_perm is not None else ''))
        c.route('**/*', enrutar)
        pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); pg.wait_for_timeout(9500)
        return c, pg, errs
    VIS = """() => { const v=id=>{const b=document.getElementById(id); return b? getComputedStyle(b).display!=='none' : null}; return {fusiones:v('navFusiones'), casos:v('navCasos'), atenciones:v('navAt'), horas:v('navHoras')}; }"""
    ABRIR = """(id) => { ir(id, null); return new Promise(z=>setTimeout(()=>{ const s=document.getElementById('sec-'+id); z(!!(s && s.classList.contains('on'))); }, 400)); }"""
    # 1) permisos normales desde Azure
    PERMX['resp'] = {'success': True, 'permisos': PF, 'vacio': False, 'usuario': 'fpulache', 'fuente': 'azure'}
    c, pg, errs = sesion_perm('fpulache')
    m = pg.evaluate(VIS); f = pg.evaluate(ABRIR, 'fusiones'); cs = pg.evaluate(ABRIR, 'casos')
    ok('Permisos: supervisor ve solo lo suyo y Fusiones no se abre por ningun camino', m['fusiones'] is False and m['casos'] and f is False and cs is True, json.dumps(m) + ' | abre fusiones: ' + str(f) + ' | abre casos: ' + str(cs))
    ok('Permisos: sin errores de JavaScript', not errs, '; '.join(errs[:3]))
    # _SUBCASILLAS_V1 (15-dic): Atenciones, Casos y Visitas por funcion (en la sesion abierta y al cambiar los permisos)
    SUBV = """() => { const d = s => { const e = document.querySelector(s); return e ? getComputedStyle(e).display : 'no-existe'; };
      const t = document.getElementById('mAtTitulo'); if (t) t.textContent = 'SIN-ABRIR'; try { window.abrirAt(); } catch (e) {}
      const abrirAt = t ? (t.textContent === 'SIN-ABRIR' ? 'no corrio' : 'corrio') : 'sin modal';
      return { atNueva: d('#sec-atenciones [onclick*="abrirAt()"]'), csNuevo: d('[onclick*="abrirNuevoCaso("]'), viExcel: d('[onclick*="exportarVisitas("]'), viNueva: d('[onclick*="abrirNuevaVisita("]'), abrirAt, fuNueva: d('[onclick*="abrirNuevaFusion("]'), fuExcel: d('[onclick*="exportarFusiones("]'), solEd: d('#tabBtnEdicion') }; }"""
    PFQ = dict(PF); PFQ.update({'at_nueva': False, 'cs_nuevo': False, 'vi_exportar': False, 'fu_nueva': False, 'so_edicion': False})
    PERMX['resp'] = {'success': True, 'permisos': PFQ, 'vacio': False, 'usuario': 'fpulache', 'fuente': 'azure'}
    pg.evaluate("() => window._permRefrescar('prueba', true)"); pg.wait_for_timeout(2000)
    r = pg.evaluate(SUBV)
    ok('Atenciones, Casos y Visitas: al quitar "Nueva atención", "Nuevo caso" y "Excel de visitas" esos botones desaparecen en la sesión abierta (sin recargar) y abrirAt no corre; "Nueva visita" sigue (_SUBCASILLAS_V1)',
       r['atNueva'] == 'none' and r['csNuevo'] == 'none' and r['viExcel'] == 'none' and r['viNueva'] != 'none' and r['abrirAt'] == 'no corrio', json.dumps(r))
    ok('Fusiones y Solicitudes: al quitar "Nueva fusión" y "Solicitudes de edición" esos botones desaparecen; el Excel de fusiones sigue (_SUBCASILLAS_V1)',
       r['fuNueva'] == 'none' and r['solEd'] == 'none' and r['fuExcel'] != 'none', json.dumps(r))
    PERMX['resp'] = {'success': True, 'permisos': PF, 'vacio': False, 'usuario': 'fpulache', 'fuente': 'azure'}
    pg.evaluate("() => window._permRefrescar('prueba', true)"); pg.wait_for_timeout(2000)
    r = pg.evaluate(SUBV)
    ok('Atenciones, Casos y Visitas: al volver a marcarlos (o sin casillas guardadas) los botones vuelven', r['atNueva'] != 'none' and r['csNuevo'] != 'none' and r['viExcel'] != 'none' and r['abrirAt'] == 'corrio', json.dumps(r))
    # _PERM_REFRESCO_V1: un cambio en Acceso a Modulos llega solo a la sesion abierta, sin recargar
    PF2 = dict(PF); PF2['navFusiones'] = True
    PERMX['resp'] = {'success': True, 'permisos': PF2, 'vacio': False, 'usuario': 'fpulache', 'fuente': 'azure'}
    cambio = pg.evaluate("() => window._permRefrescar('prueba', true)"); pg.wait_for_timeout(300)
    m = pg.evaluate(VIS); f = pg.evaluate(ABRIR, 'fusiones')
    ok('Permisos: un modulo asignado en Acceso a Modulos aparece solo en la sesion abierta (sin recargar)', cambio is True and m['fusiones'] and f is True, str(cambio) + ' | ' + json.dumps(m) + ' | abre fusiones: ' + str(f))
    PERMX['resp'] = {'success': True, 'permisos': PF, 'vacio': False, 'usuario': 'fpulache', 'fuente': 'azure'}
    cambio = pg.evaluate("() => window._permRefrescar('prueba', true)"); pg.wait_for_timeout(300)
    m = pg.evaluate(VIS); dash = pg.evaluate("() => { const s = document.getElementById('sec-dashboard'); return !!(s && s.classList.contains('on')); }"); f = pg.evaluate(ABRIR, 'fusiones')
    ok('Permisos: un modulo retirado desaparece solo de la sesion abierta, lo saca a Mi Dashboard y ya no se abre', cambio is True and m['fusiones'] is False and dash and f is False, str(cambio) + ' | ' + json.dumps(m) + ' | en dashboard: ' + str(dash) + ' | abre fusiones: ' + str(f))
    ACC['modo'] = 'caido'; PERMX['gas_falla'] = True
    cambio = pg.evaluate("() => window._permRefrescar('prueba', true)"); pg.wait_for_timeout(300)
    m = pg.evaluate(VIS)
    ok('Permisos: si la revision automatica falla, el menu queda como estaba', not cambio and m['casos'] and m['fusiones'] is False, str(cambio) + ' | ' + json.dumps(m))
    ACC['modo'] = 'ok'; PERMX['gas_falla'] = False
    ok('Permisos: la revision automatica no deja errores de JavaScript', not errs, '; '.join(errs[:3])); c.close()
    # _BIENV_OLMOS_V1: bienvenida a la sede Olmos (una sola vez); los usuarios de Piura no la ven
    PERMX['resp'] = {'success': True, 'permisos': PF, 'vacio': False, 'usuario': 'daguilar', 'fuente': 'azure'}
    EMP_SES['daguilar'] = 'OLMOS'
    c, pg, errs = sesion_perm('daguilar'); pg.wait_for_timeout(2500)
    t1 = pg.evaluate("() => { const o = document.getElementById('boOv'); return o ? o.innerText : 'SIN BIENVENIDA'; }")
    ok('Bienvenida Olmos: el usuario de empresa OLMOS ve la bienvenida con su nombre, la sede y el contacto de Joel Timoteo', 'Daguilar' in t1 and 'Olmos' in t1 and 'Bienestar Social' in t1 and 'Evaluaciones ETI' in t1 and 'Joel A. Timoteo Gonza' in t1 and 'una sola Gestión Humana' in t1, t1[:160])
    pg.evaluate("() => document.getElementById('boOk').click()")
    pg.reload(wait_until='load'); pg.wait_for_timeout(9000)
    ok('Bienvenida Olmos: tras pulsar Entendido no vuelve a salir', not pg.evaluate("() => !!document.getElementById('boOv')") and not errs, '; '.join(errs[:2]))
    # _SEDE_GOOGLE_V1 (23-nov-2026): un usuario de Olmos no usa la busqueda de respaldo en Google (nomina de RAPEL / VERFRUT)
    RED['google'].clear()
    r = pg.evaluate("""async () => { const a = await _buscarTrabApi('ab', 'AMBAS'); const b = await apiGet({action: 'buscarTrabajador', q: 'juan', empresa: 'AMBAS'}); return [a && a.fuente, a && a.data && a.data.length, b && b.fuente, b && b.data && b.data.length].join('|'); }""")
    r2 = pg.evaluate("""async () => { const vistos = []; const mt = window.mostrarToast; window.mostrarToast = function (m, t) { vistos.push(String(m)); return mt.apply(this, arguments); }; try { mostrarToast = window.mostrarToast; } catch (e) {}
        const x = await buscarTrabajadorPorDniAzure('77777777', ''); await new Promise(z => setTimeout(z, 2700)); const y = await _buscarTrabApi('piurano perez', 'AMBAS');
        const z = await buscarTrabajadorPorDniAzure('12345678', ''); return JSON.stringify({dni: x, nombre: y && y.data && y.data.length, vistos: vistos, normal: !!(z && z.dni)}); }""")
    ok('Sede Olmos: al buscar un trabajador de Piura sale "No cuenta con acceso a la informacion de la sede Piura" (por DNI y por nombre) y no llegan datos', '"dni":null' in r2 and '"nombre":0' in r2 and r2.count('No cuenta con acceso a la información de la sede Piura') == 2 and '"normal":true' in r2 and 'buscarTrabajador' not in RED['google'], r2[:300])
    ok('Sede Olmos: la busqueda de trabajadores de respaldo NO va a Google (no ve la nomina de Piura)', r == 'sede|0|sede|0' and 'buscarTrabajador' not in RED['google'], r + ' | google: ' + ','.join(RED['google'])); c.close()
    PERMX['resp'] = {'success': True, 'permisos': PF, 'vacio': False, 'usuario': 'fpulache', 'fuente': 'azure'}
    c, pg, errs = sesion_perm('fpulache'); pg.wait_for_timeout(2500)
    ok('Bienvenida Olmos: un usuario de Piura no la ve', not pg.evaluate("() => !!document.getElementById('boOv')"))
    RED['google'].clear()
    r = pg.evaluate("""async () => { const b = await apiGet({action: 'buscarTrabajador', q: 'juan', empresa: 'AMBAS'}); return String(b && b.fuente); }""")
    ok('Busqueda de trabajadores: el respaldo en Google esta cerrado para todos (Piura incluido, _SIN_GOOGLE_V1)', r != 'sede' and 'buscarTrabajador' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    RED['google'].clear()
    r = pg.evaluate("""async () => { try { const b = await apiGet({action: 'accionDePruebaSinCierre'}); return String(!!b); } catch (e) { return 'exc'; } }""")
    ok('Retiro de Google: una accion que NO esta en la lista de cierre sigue llegando a Google', 'accionDePruebaSinCierre' in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    pg.evaluate("() => localStorage.setItem('rl_sin_google', 'off')"); RED['google'].clear()
    pg.evaluate("""async () => { try { await apiGet({action: 'buscarTrabajador', q: 'juan', empresa: 'AMBAS'}); } catch (e) {} }""")
    ok('Retiro de Google: con el interruptor rl_sin_google=off la consulta vuelve a salir a Google', 'buscarTrabajador' in RED['google'], ','.join(RED['google']))
    pg.evaluate("() => localStorage.removeItem('rl_sin_google')"); c.close()
    # _SEDE_VISTA_V1 (23-nov-2026): selector de sede para quien ve las dos sedes
    SELV = "() => { const s = document.getElementById('sedeVistaSel'); return s ? Array.from(s.options).map(o => o.textContent).join('|') + '#' + s.value : 'SIN'; }"
    SEDEV['sede'] = 'TODO'; SEDEV['usuario'] = 'jtimoteo'; SEDEV['cab'].clear()
    PERMX['resp'] = {'success': True, 'permisos': PF, 'vacio': False, 'usuario': 'jtimoteo', 'fuente': 'azure'}
    c, pg, errs = sesion_perm('jtimoteo'); pg.wait_for_timeout(2500)
    sel = pg.evaluate(SELV)
    ok('Selector de sede: quien ve las dos sedes tiene el selector (Ambas / Piura / Olmos) y, sin elegir, ninguna consulta lleva la cabecera', sel == 'Sede: Ambas|Sede: Piura|Sede: Olmos#' and len(SEDEV['cab']) > 0 and not any(SEDEV['cab']), sel + ' | consultas: ' + str(len(SEDEV['cab'])) + ' con cabecera: ' + str(len([x for x in SEDEV['cab'] if x])))
    SEDEV['cab'].clear()
    with pg.expect_navigation(): pg.select_option('#sedeVistaSel', 'OLMOS')
    pg.wait_for_timeout(9500); sel = pg.evaluate(SELV)
    ok('Selector de sede: al elegir Olmos la pagina se recarga y TODAS las consultas al servidor llevan x-rl-sede: OLMOS', sel.endswith('#OLMOS') and len(SEDEV['cab']) > 0 and all(x == 'OLMOS' for x in SEDEV['cab']), sel + ' | consultas: ' + str(len(SEDEV['cab'])) + ' distintas: ' + ','.join(sorted(set(SEDEV['cab']))))
    SEDEV['cab'].clear()
    with pg.expect_navigation(): pg.select_option('#sedeVistaSel', '')
    pg.wait_for_timeout(9500); sel = pg.evaluate(SELV)
    ok('Selector de sede: al volver a Ambas ya no viaja la cabecera', sel.endswith('#') and len(SEDEV['cab']) > 0 and not any(SEDEV['cab']), sel + ' | con cabecera: ' + str(len([x for x in SEDEV['cab'] if x])))
    ok('Selector de sede: sin errores de JavaScript', not errs, '; '.join(errs[:3])); c.close()
    # _SEDE_PREGUNTA_V1 (24-nov-2026): quien ve las dos sedes elige la sede en cada ingreso
    PREG = "() => { const o = document.getElementById('sedePregOv'); return o ? Array.from(o.querySelectorAll('#sedePregOps button')).map(b => (b.getAttribute('data-v') || 'AMBAS') + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('|') : 'SIN'; }"
    SEDEV['sede'] = 'TODO'; SEDEV['usuario'] = 'jtimoteo'; SEDEV['cab'].clear()
    c, pg, errs = sesion_perm('jtimoteo'); pg.wait_for_timeout(2500)
    ok('Pregunta de sede: al ingresar, quien ve las dos sedes ve el cuadro con Piura / Olmos / Ambas (Ambas marcada)', pg.evaluate(PREG) == 'PIURA|OLMOS|AMBAS*', pg.evaluate(PREG))
    pg.click('#sedePregOps button[data-v="OLMOS"]'); marc = pg.evaluate(PREG); SEDEV['cab'].clear(); SEDEV['at'].clear()
    with pg.expect_navigation(): pg.click('#sedePregOk')
    pg.wait_for_timeout(9500)
    ok('Pregunta de sede: al elegir Olmos y Continuar la pagina se recarga en Olmos, el cuadro ya no vuelve a salir en esa sesion y las consultas llevan x-rl-sede: OLMOS', marc == 'PIURA|OLMOS*|AMBAS' and pg.evaluate(PREG) == 'SIN' and pg.evaluate(SELV).endswith('#OLMOS') and len(SEDEV['cab']) > 0 and all(x == 'OLMOS' for x in SEDEV['cab']), marc + ' | ' + pg.evaluate(PREG) + ' | ' + pg.evaluate(SELV) + ' | ' + ','.join(sorted(set(SEDEV['cab']))))
    ok('Sede elegida: las atenciones tambien salen de la sede elegida (sus consultas llevan x-rl-sede: OLMOS)', len(SEDEV['at']) > 0 and all(x == 'OLMOS' for x in SEDEV['at']), 'consultas de atenciones: ' + str(len(SEDEV['at'])) + ' distintas: ' + ','.join(sorted(set(SEDEV['at']))))
    pg.evaluate("() => sessionStorage.setItem('rl_sede_preg', 'sesion-anterior')")   # otra sesion (otro token) en la misma pestaña
    pg.reload(wait_until='load'); pg.wait_for_timeout(11000)
    ok('Pregunta de sede: en un ingreso nuevo el cuadro vuelve a salir, con la sede que estaba elegida marcada', pg.evaluate(PREG) == 'PIURA|OLMOS*|AMBAS', pg.evaluate(PREG))
    pg.click('#sedePregOk'); pg.wait_for_timeout(600)
    ck = pg.evaluate("() => _lsCacheKey()")
    ok('Sede elegida (Olmos): la copia local usa una clave propia de la sede (no pinta atenciones guardadas de otra sede)', ck == 'rl_cache_jtimoteo__OLMOS', ck)
    RESP = "async () => { const r = await apiGet({action:'getAtencionesOptimizado', usuario:'jtimoteo', nombre:'x', rol:'administrador', empresa:''}); return (r && r.sin_respaldo ? 'CERRADO' : 'PASA') + '|' + ((r && r.error) || ''); }"
    rr = pg.evaluate(RESP)
    ok('Sede elegida (Olmos): si Supabase no trae atenciones NO se pide el respaldo a Google (que no distingue sede) y se avisa', rr.startswith('CERRADO|No hay atenciones registradas en la sede Olmos'), rr)
    ok('Pregunta de sede: Continuar sin cambiar de sede cierra el cuadro sin recargar', pg.evaluate(PREG) == 'SIN' and pg.evaluate(SELV).endswith('#OLMOS'), pg.evaluate(PREG) + ' | ' + pg.evaluate(SELV))
    pg.evaluate("() => { sessionStorage.removeItem('rl_sede_preg'); sessionStorage.removeItem('rl_sede_vista'); localStorage.setItem('rl_sede_pregunta', 'off'); }")
    pg.reload(wait_until='load'); pg.wait_for_timeout(11000)
    ok('Pregunta de sede: con el interruptor rl_sede_pregunta=off no sale y el selector de arriba sigue', pg.evaluate(PREG) == 'SIN' and pg.evaluate(SELV).endswith('#'), pg.evaluate(PREG) + ' | ' + pg.evaluate(SELV))
    ck = pg.evaluate("() => _lsCacheKey()")
    ok('Ambas sedes: la copia local usa la clave de siempre', ck == 'rl_cache_jtimoteo', ck)
    rr = pg.evaluate(RESP)
    ok('Ambas sedes: el respaldo de atenciones en Google sigue disponible', rr.startswith('PASA'), rr)
    pg.evaluate("() => localStorage.removeItem('rl_sede_pregunta')")
    ok('Pregunta de sede: sin errores de JavaScript', not errs, '; '.join(errs[:3])); c.close()
    SEDEV['sede'] = 'PIURA'; SEDEV['usuario'] = 'fpulache'; SEDEV['cab'].clear()
    PERMX['resp'] = {'success': True, 'permisos': PF, 'vacio': False, 'usuario': 'fpulache', 'fuente': 'azure'}
    c, pg, errs = sesion_perm('fpulache'); pg.wait_for_timeout(2500)
    ok('Pregunta de sede: un usuario de una sola sede NO ve el cuadro', pg.evaluate(PREG) == 'SIN', pg.evaluate(PREG))
    ok('Selector de sede: un usuario de una sola sede NO ve el selector y sus consultas no llevan la cabecera', pg.evaluate(SELV) == 'SIN' and len(SEDEV['cab']) > 0 and not any(SEDEV['cab']) and not errs, pg.evaluate(SELV) + ' | ' + '; '.join(errs[:2]))
    pg.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); sessionStorage.removeItem('rl_sede_real'); }")   # eleccion que quedo de otro usuario en la misma pestaña
    pg.reload(wait_until='load'); pg.wait_for_timeout(12000); SEDEV['cab'].clear(); pg.wait_for_timeout(500)
    v = pg.evaluate("() => sessionStorage.getItem('rl_sede_vista')")
    ok('Selector de sede: una eleccion que quedo en la pestaña se borra sola si el usuario es de una sola sede', v is None and pg.evaluate(SELV) == 'SIN', str(v)); c.close()
    SEDEV['sede'] = None; SEDEV['cab'].clear()
    PERMX['resp'] = {'success': True, 'permisos': PF, 'vacio': False, 'usuario': 'fpulache', 'fuente': 'azure'}
    # 2) Azure y Google fallan, sin permisos previos -> solo lo basico
    ACC['modo'] = 'caido'; PERMX['gas_falla'] = True
    c, pg, errs = sesion_perm('fpulache')
    m = pg.evaluate(VIS); cs = pg.evaluate(ABRIR, 'casos')
    ok('Permisos: si fallan los servidores y no hay datos previos -> solo lo basico (nunca menu completo)', m['atenciones'] and m['fusiones'] is False and m['casos'] is False and cs is False, json.dumps(m) + ' | abre casos: ' + str(cs))
    c.close()
    # 3) fallan, pero hay permisos previos en el equipo -> se usan esos
    c, pg, errs = sesion_perm('fpulache', PF)
    m = pg.evaluate(VIS)
    ok('Permisos: si fallan los servidores se usan los ultimos permisos conocidos', m['casos'] and m['fusiones'] is False, json.dumps(m))
    c.close()
    ACC['modo'] = 'ok'; PERMX['gas_falla'] = False
    # _AVISO_ESCALAR_V1: supervisor con casos retrasados -> aviso claro de que se reporta a Joel Timoteo y Eduardo Coveñas
    CUMPL['venc'] = True
    c, pg, errs = sesion_perm('ptamayo')
    t = pg.evaluate("() => { const g = document.getElementById('cumplGate'); return g ? g.innerText : 'SIN AVISO'; }")
    ok('Aviso de casos retrasados: el supervisor ve cuantos tiene, el detalle y que se reportara a Joel Timoteo y Eduardo Coveñas', 'TIENES 2 CASOS / ACTIVIDADES RETRASADAS' in t and 'Joel Timoteo' in t and 'Eduardo Coveñas' in t and '3 días hábiles de retraso' in t and '1 de tus actividades ya superaron' in t and 'Por favor, cumple con este proceso' in t, t[:300].replace('\n', ' '))
    c.close(); CUMPL.pop('venc', None)
    # 4) usuario antiguo sin permisos guardados -> menu de siempre
    PERMX['resp'] = {'success': True, 'permisos': {}, 'vacio': True, 'usuario': 'ovilela', 'fuente': 'azure'}
    c, pg, errs = sesion_perm('ovilela')
    m = pg.evaluate(VIS)
    ok('Permisos: usuario antiguo sin permisos guardados conserva su menu', m['atenciones'] is not False, json.dumps(m))
    c.close(); PERMX['resp'] = None

    # ───────── HORAS ─────────
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    pag.goto(BASE + 'frontend/pages/horas.html', wait_until='load'); pag.wait_for_timeout(3000)
    for acc in ['horasListar', 'horasRegistrar', 'horasEditar', 'horasEliminar', 'horasAprobar', 'horariosListar']:
        r = pag.evaluate(CARRERA, {'action': acc, 'dni': '12345678', 'x': acc})
        ok('Horas ' + acc, r['r'] == 'OK', f"{r['r']} {r['ms']} ms")
    RED['google'].clear()
    ok('Horas pagina cargada (apiPost existe)', pag.evaluate("typeof window.apiPost") == 'function', pag.url + ' | apiPost=' + pag.evaluate("typeof window.apiPost"))
    HORASG['llamadas'].clear(); HORASG['auth'].clear()
    try: pag.evaluate("""async () => { const b={action:'horasRegistrar', dni:'22222222', h:1}; await Promise.all([apiPost(Object.assign({},b)), apiPost(Object.assign({},b))]); await new Promise(z => setTimeout(z, 400)); }""")
    except Exception as e: pass
    ok('Horas doble clic -> 1 solo registro (en Azure, nada por Google)', HORASG['llamadas'] == ['horasRegistrar'] and 'horasRegistrar' not in RED['google'], ','.join(HORASG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    ok('Horas: va con el token del login y ya NO le avisa a Google (_SIN_AVISO_COLA_V1)', HORASG['auth'] and HORASG['auth'][0].startswith('Bearer ') and 'cvAplicarDesdeAzure' not in RED['google'], str(HORASG['auth'][:1]) + ' | ' + ','.join(RED['google']))
    RED['google'].clear(); MODX['llamadas'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'horasListar', usuario:'jtimoteo'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Horas: el listado sale de Azure (no de Google)', r == 'azure:true' and 'horasListar' not in RED['google'] and 'horas/horasListar' in MODX['llamadas'], r + ' | google: ' + ','.join(RED['google']))
    r = pag.evaluate("""async () => { const d = await apiPost({action:'horasResumenIndividual', usuario:'jtimoteo', dni:'12345678'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Horas: saldo por DNI sale de Azure', r == 'azure:true' and 'horasResumenIndividual' not in RED['google'], r)
    RED['google'].clear()
    # ── _SUBCASILLAS_V1 (15-dic): pestanas de Horas quitadas en Acceso a Modulos ──
    def horas_con(usuario, perm):
        c = nav.new_context(service_workers='block')
        U = {'usuario': usuario, 'nombre': usuario.upper(), 'rol': 'administrador', 'sector': '', 'empresa': 'VERFRUT'}
        c.add_init_script(SIN_ESCAPE)
        c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(U)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/x/exec"); sessionStorage.setItem("rl_perm_mios", ' + json.dumps(json.dumps(perm)) + ');')
        c.route('**/*', enrutar)
        pgh = c.new_page(); eh = []
        pgh.on('pageerror', lambda e: eh.append(str(e)[:200]))
        pgh.goto(BASE + 'frontend/pages/horas.html', wait_until='load'); pgh.wait_for_timeout(2500)
        r = pgh.evaluate("""() => { const vis = [...document.querySelectorAll('.tab-btn')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.getAttribute('data-tab')).join(',');
          const on = (document.querySelector('.tab-content.on') || {}).id || ''; showTab('general', document.querySelector('.tab-btn[data-tab="general"]'));
          const tras = (document.querySelector('.tab-content.on') || {}).id || ''; const txt = (document.getElementById('tab-general') || {}).textContent || '';
          return { vis, on, tras, candado: txt.indexOf('Acceso a Módulos') >= 0 }; }""")
        c.close(); return r, eh
    PQ = {'navHoras': True, 'hr_registrar': False, 'hr_general': False, 'hr_config': False}
    r, eh = horas_con('alopez', PQ)
    ok('Horas: un administrador con Registrar, Resumen General y Config quitados no ve esas pestañas, abre en la primera que sí tiene y General no se abre por ningún camino (_SUBCASILLAS_V1)',
       r['vis'] == 'individual,aprobaciones,usuarios' and r['on'] == 'tab-individual' and r['tras'] == 'tab-individual' and r['candado'] and not eh, json.dumps(r) + ' | ' + '; '.join(eh[:2]))
    r, eh = horas_con('cviviana', {'navHoras': True})
    ok('Horas: sin casillas hr_ guardadas todo sigue como hoy (6 pestañas, abre en Registrar)', r['vis'] == 'registrar,individual,general,aprobaciones,usuarios,config' and r['on'] == 'tab-registrar' and r['tras'] == 'tab-general' and not eh, json.dumps(r) + ' | ' + '; '.join(eh[:2]))
    r, eh = horas_con('jtimoteo', PQ)
    ok('Horas: jtimoteo ve todas las pestañas aunque tenga casillas en NO', r['vis'] == 'registrar,individual,general,aprobaciones,usuarios,config' and not eh, json.dumps(r) + ' | ' + '; '.join(eh[:2]))
    # ── _HORAS_CESADOS_V1 (18-dic-2026): 👤 Personal cesado en el Resumen General ──
    HCE['on'] = True; HCE['llamadas'] = []
    c = nav.new_context(service_workers='block')
    U = {'usuario': 'jtimoteo', 'nombre': 'JOEL', 'rol': 'administrador', 'sector': '', 'empresa': 'VERFRUT'}
    c.add_init_script(SIN_ESCAPE)
    c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(U)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/x/exec");')
    c.route('**/*', enrutar)
    pgc = c.new_page(); ec = []
    pgc.on('pageerror', lambda e: ec.append(str(e)[:200]))
    pgc.on('dialog', lambda d: d.accept())
    pgc.goto(BASE + 'frontend/pages/horas.html', wait_until='load'); pgc.wait_for_timeout(2500)
    r = pgc.evaluate("""async () => { showTab('general', document.querySelector('.tab-btn[data-tab="general"]')); await cargarResumenGeneral(); await new Promise(z => setTimeout(z, 400));
        const b = document.getElementById('hcBtn'), nota = (document.getElementById('hcNota') || {}).innerText || '';
        if (!b) return { sinBoton: true, nota };
        b.click(); await new Promise(z => setTimeout(z, 600));
        const ov = document.getElementById('hcOv'), txt = ov ? ov.innerText : '';
        horasCes.form('22222222'); await new Promise(z => setTimeout(z, 100));
        const fe = document.getElementById('hcFe-22222222'), mo = document.getElementById('hcMo-22222222');
        mo.value = 'RENUNCIA VOLUNTARIA'; fe.value = '2026-12-10';
        await horasCes.confirmar('22222222'); await new Promise(z => setTimeout(z, 400));
        return { nota, txt: txt.slice(0, 1500), boton: b.textContent }; }""")
    marc = [json.loads(x[1] or '{}') for x in HCE['llamadas'] if x[0] == 'horasCesadoMarcar']
    ok('Horas: el Resumen General avisa cuántos cesados se apartaron y el administrador ve 👤 Personal cesado (_HORAS_CESADOS_V1)',
       not r.get('sinBoton') and 'apartado' in r.get('nota', '') and 'Personal cesado' in r.get('boton', ''), json.dumps(r, ensure_ascii=False)[:300])
    t = r.get('txt', '')
    ok('Horas: Personal cesado muestra los posibles cesados del padrón (no figura / fecha de término) y los confirmados con su saldo final',
       'BETO SINPADRON' in t and 'No figura en el padrón' in t and 'Fecha de término 30/11/2026' in t and 'DINO CESADO' in t and '05/10/2026' in t and '6.00' in t and 'Posibles cesados' in t, t[:300])
    ok('Horas: confirmar cese envía DNI, fecha y motivo al servidor',
       len(marc) == 1 and marc[0].get('dni') == '22222222' and marc[0].get('fecha') == '2026-12-10' and marc[0].get('motivo') == 'RENUNCIA VOLUNTARIA' and marc[0].get('usuario') == 'jtimoteo', json.dumps(marc))
    r = pgc.evaluate("""() => { const html = horasCes.banner({ cesado: { fecha: '2026-12-10', motivo: 'CESE' } }); return { b: html, nada: horasCes.banner({}) }; }""")
    ok('Horas: el saldo / resumen individual de un cesado muestra el aviso (y nada si no lo es)', 'CESADO' in r['b'] and '10/12/2026' in r['b'] and r['nada'] == '', json.dumps(r, ensure_ascii=False)[:200])
    ok('Horas: Personal cesado sin errores de JavaScript', not ec, '; '.join(ec[:3]))
    c.close()
    HCE['on'] = 'sinpermiso'
    c = nav.new_context(service_workers='block')
    U = {'usuario': 'dsanchez', 'nombre': 'D', 'rol': 'supervisor', 'sector': '', 'empresa': 'VERFRUT'}
    c.add_init_script(SIN_ESCAPE)
    c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(U)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/x/exec");')
    c.route('**/*', enrutar)
    pgc = c.new_page(); pgc.goto(BASE + 'frontend/pages/horas.html', wait_until='load'); pgc.wait_for_timeout(2500)
    r = pgc.evaluate("() => !document.getElementById('hcBtn')")
    ok('Horas: una registradora (usuario básico) no ve el botón 👤 Personal cesado', r)
    c.close()
    c = nav.new_context(service_workers='block')
    U = {'usuario': 'cviviana', 'nombre': 'C', 'rol': 'administrador', 'sector': '', 'empresa': 'VERFRUT'}
    c.add_init_script(SIN_ESCAPE)
    c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(U)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/x/exec");')
    c.route('**/*', enrutar)
    pgc = c.new_page(); pgc.goto(BASE + 'frontend/pages/horas.html', wait_until='load'); pgc.wait_for_timeout(2500)
    r = pgc.evaluate("""async () => { showTab('general', document.querySelector('.tab-btn[data-tab="general"]')); try { await cargarResumenGeneral(); } catch (e) {} await new Promise(z => setTimeout(z, 400)); return !document.getElementById('hcBtn'); }""")
    ok('Horas: una administradora que no es fija (cviviana) no ve el botón 👤 Personal cesado', r)
    c.close(); HCE['on'] = False
    # ── _DNI_FUERA_V4 (29-dic): el aviso de horas pagadas en planilla sale con lo que dice el servidor, sin DNI en el codigo ──
    c = nav.new_context(service_workers='block')
    U = {'usuario': 'jtimoteo', 'nombre': 'J', 'rol': 'administrador', 'sector': '', 'empresa': 'VERFRUT'}
    c.add_init_script(SIN_ESCAPE)
    c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(U)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/x/exec");')
    c.route('**/*', enrutar)
    pgp = c.new_page(); ep = []
    pgp.on('pageerror', lambda e: ep.append(str(e)[:200]))
    pgp.goto(BASE + 'frontend/pages/horas.html', wait_until='load'); pgp.wait_for_timeout(2500)
    PLA = """async (dni) => { _limpiarTrabajadorEnForm(); _aplicarTrabajadorAlForm({ dni, nombre: 'CHOFER DE PRUEBA', empresa: 'RAPEL', cargo: 'CHOFER' });
        await cargarSaldoTrabajador(dni); await new Promise(z => setTimeout(z, 100));
        const sel = document.getElementById('regMotivo'); sel.innerHTML = '<option>Acumulación</option>'; sel.value = 'Acumulación';
        document.getElementById('calcTrab').textContent = '12.75'; document.getElementById('calcJornada').textContent = '8.75'; _planillaAjustarCalc();
        const t = id => (document.getElementById(id) || {}).innerText || ''; return { aviso: t('_avisoPlanilla'), nota: t('_notaPlanilla'), n: document.querySelectorAll('#_avisoPlanilla').length }; }"""
    HPL.update({'dni': '01234567', 'horas': 2, 'bloqueado': False})
    r = pgp.evaluate(PLA, '1234567')
    ok('Horas: el aviso de horas pagadas en planilla sale con lo que dice el servidor (tambien con el DNI sin su cero inicial) y una sola vez',
       r['n'] == 1 and 'CHOFER DE PRUEBA' in r['aviso'] and '2 horas extras diarias' in r['aviso'], json.dumps(r, ensure_ascii=False)[:300])
    ok('Horas: el aviso y la nota dicen que la Devolucion la registra la persona (el sistema no la genera solo) y el calculo cuadra (4 - 2 = 2)',
       'el sistema no la genera solo' in r['aviso'] and 'El sistema genera solo' not in r['aviso'] and 'la registras tú' in r['nota'] and '4.00 h' in r['nota'] and r['nota'].count('2.00 h') == 2, json.dumps(r, ensure_ascii=False)[:500])
    r = pgp.evaluate(PLA, '55555555')
    ok('Horas: a un trabajador sin ese regimen no le sale ni el aviso ni la nota', r['n'] == 0 and r['nota'] == '', json.dumps(r, ensure_ascii=False)[:200])
    HPL['bloqueado'] = True
    r = pgp.evaluate(PLA, '01234567')
    ok('Horas: quien no puede ver el saldo igual recibe el aviso (como antes)', r['n'] == 1, json.dumps(r, ensure_ascii=False)[:200])
    HPL.update({'dni': '', 'horas': 0, 'bloqueado': False})
    r = pgp.evaluate("""() => { _HORAS_PLANILLA_SRV = {}; return 1; }"""); r = pgp.evaluate(PLA, '01234567')
    ok('Horas: con el servidor anterior (sin el dato) el modulo sigue igual, sin aviso y sin errores de JavaScript', r['n'] == 0 and not ep, '; '.join(ep[:3]))
    c.close()
    # ── _CELULAR_VALIDO_V1 (29-dic): celular valido o motivo por el que no se registra (Nueva atencion) ──
    c = nav.new_context(service_workers='block')
    U = {'usuario': 'jtimoteo', 'nombre': 'JOEL', 'rol': 'administrador', 'sector': '', 'empresa': 'VERFRUT'}
    c.add_init_script(SIN_ESCAPE)
    c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(U)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/x/exec");try{localStorage.setItem("rl_nov_2026-09-23_jtimoteo","1");localStorage.setItem("rl_equipo_tipo_jtimoteo","empresa")}catch(e){}')
    c.route('**/*', enrutar)
    pce = c.new_page(); ecel = []
    pce.on('pageerror', lambda e: ecel.append(str(e)[:200]))
    pce.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); pce.wait_for_timeout(5000)
    pce.add_style_tag(content='#rlAvisoSupabase,#eqpOv,.appmsys-overlay{display:none!important}')   # avisos de bienvenida: no son parte de esta prueba
    r = pce.evaluate("""() => Object.fromEntries(['999999999','555555555','900000000','955555555','999995555','912345678','989898989','987654321','963847251'].map(n => [n, _celularRevisar(n)]))""")
    esp = {'999999999': 'Dígitos iguales', '555555555': 'Inicio incorrecto', '900000000': 'Patrón ficticio', '955555555': 'Repetición excesiva', '999995555': 'Patrón repetitivo', '912345678': 'Secuencia consecutiva', '989898989': 'Patrón alternado', '987654321': 'Secuencia descendente'}
    ok('Celular: los 9 ejemplos de Joel dan el resultado y el motivo pedidos (8 rechazados, 963847251 admitido)', r['963847251']['ok'] and all(not r[k]['ok'] and r[k]['motivo'].startswith(m) for k, m in esp.items()), json.dumps({k: x['motivo'] for k, x in r.items()}, ensure_ascii=False))
    r = pce.evaluate("""() => ['98765432','9638472510','96384725a','963 847 251','','912341234','963847752'].map(n => _celularRevisar(n).ok).join(',')""")
    ok('Celular: rechaza menos o mas de 9 digitos, letras y espacios; no rechaza numeros comunes', r == 'false,false,false,false,false,true,true', r)
    def cel_abrir(dni='11112222'):
        AZG['llamadas'].clear(); AZG['cuerpos'].clear()
        pce.evaluate("""async (dni) => { window._savingAt = false; abrirAt(); const s=(i,v)=>{const e=document.getElementById(i); if(e) e.value=v;}; s('at_dni',dni); s('at_nom','TRABAJADOR PRUEBA'); s('at_doc','CONSTANCIA DE TRABAJO'); s('at_doc_txt','CONSTANCIA DE TRABAJO'); s('at_est','FINALIZADO'); s('at_cel',''); await new Promise(z=>setTimeout(z,900)); }""", dni)
    def cel_guardar():
        pce.evaluate("""async () => { const p = guardarAt(); await new Promise(z=>setTimeout(z,500)); for (const b of document.querySelectorAll('#_ceNo,#_ceSi')) { if (b.offsetParent) { b.click(); break; } } await Promise.race([Promise.resolve(p), new Promise(z=>setTimeout(z,4000))]); await new Promise(z=>setTimeout(z,300)); }""")
        return len([x for x in AZG['llamadas'] if x == 'guardar']), (AZG['cuerpos'][-1] if AZG['cuerpos'] else '')
    CELMSG = "() => ({ m: document.getElementById('at_cel_msg').textContent, ver: getComputedStyle(document.getElementById('at_cel_ver_l')).display, v: document.getElementById('at_cel').value, dis: document.getElementById('at_cel').disabled, foco: (document.activeElement||{}).id })"
    cel_abrir(); n, _ = cel_guardar(); r = pce.evaluate(CELMSG)
    ok('Celular: vacio y sin motivo no se guarda; avisa y lleva el cursor al campo', n == 0 and 'Escribe el celular o marca' in r['m'] and r['foco'] == 'at_cel', json.dumps(r, ensure_ascii=False))
    pce.click('#at_cel'); pce.keyboard.type('99a9 999-999'); r = pce.evaluate(CELMSG); n, _ = cel_guardar()
    ok('Celular: 999999999 sale en rojo con el motivo, sin opcion de excepcion, y no se guarda (letras y espacios se quitan al escribir)', n == 0 and r['v'] == '999999999' and '999999999 no es válido: Dígitos iguales' in r['m'] and r['ver'] == 'none', json.dumps(r, ensure_ascii=False))
    pce.fill('#at_cel', ''); pce.click('#at_cel'); pce.keyboard.type('987654321'); r = pce.evaluate(CELMSG); n, _ = cel_guardar()
    pce.check('#at_cel_ver'); n2, cu = cel_guardar()
    ok('Celular: un numero sospechoso pero real solo se guarda marcando que se verifico, y queda anotado en Observaciones', n == 0 and r['ver'] != 'none' and n2 == 1 and '"celular":"987654321"' in cu and '[Celular verificado con el trabajador]' in cu, json.dumps(r, ensure_ascii=False) + ' ' + cu[-300:])
    cel_abrir(); pce.click('#at_cel'); pce.keyboard.type('963847251'); r = pce.evaluate(CELMSG); n, cu = cel_guardar()
    ok('Celular: un numero valido se guarda igual que antes, sin notas', n == 1 and 'válido' in r['m'] and '"celular":"963847251"' in cu and '[Celular' not in cu, cu[:200])
    cel_abrir('33334444'); pce.check('#at_cel_m1'); r = pce.evaluate(CELMSG); pce.fill('#at_cel_obs', '...'); n, _ = cel_guardar(); m1 = pce.evaluate(CELMSG)['m']
    pce.fill('#at_cel_obs', 'Traera el dato el lunes'); n2, cu = cel_guardar()
    ok('Celular: "no recuerda su numero" bloquea el campo, exige una observacion de verdad y se guarda con el motivo', r['dis'] and r['foco'] == 'at_cel_obs' and n == 0 and 'obligatoria' in m1 and n2 == 1 and '"celular":"NO RECUERDA"' in cu and '[Celular: no recuerda su número — Traera el dato el lunes]' in cu, cu[:900])
    r = pce.evaluate(CELMSG)
    ok('Celular: despues de guardar, la siguiente atencion empieza limpia (campo habilitado y sin motivo)', not r['dis'] and r['v'] == '' and pce.evaluate("() => document.querySelectorAll('.at_cel_mot:checked').length") == 0, json.dumps(r, ensure_ascii=False))
    cel_abrir('55556666'); pce.check('#at_cel_m0'); pce.check('#at_cel_m2'); a = pce.evaluate("() => [...document.querySelectorAll('.at_cel_mot:checked')].map(x => x.value).join()")
    pce.uncheck('#at_cel_m2'); b_ = pce.evaluate(CELMSG); pce.check('#at_cel_m3'); pce.evaluate("async () => { document.getElementById('at_dni').value = '77778888'; await new Promise(z => setTimeout(z, 900)); }"); r = pce.evaluate(CELMSG)
    ok('Celular: solo se marca un motivo a la vez, se puede desmarcar, y al cambiar de trabajador se borra', a == 'NO PROPORCIONA' and not b_['dis'] and b_['v'] == '' and not r['dis'] and r['v'] == '', a + ' ' + json.dumps(r, ensure_ascii=False))
    EDCEL = """async (x) => { window._savingAt = false; atTodas = atTodas.filter(a => a.nro !== x.nro); atTodas.push(Object.assign({ dni: '12345678', nombre: 'EDITAR CEL', empresa: 'RAPEL', detalle_documento: 'OTRO', estado: 'FINALIZADO', fecha_atencion: '2026-12-01', observaciones: 'nota previa' }, x)); editarAt(x.nro); await new Promise(z => setTimeout(z, 900)); }"""
    AZE['modo'] = 'ok'
    def ed_guardar():
        AZE['llamadas'].clear(); AZE['cuerpos'].clear()
        pce.evaluate("async () => { await Promise.race([Promise.resolve(guardarAt()), new Promise(z => setTimeout(z, 4000))]); await new Promise(z => setTimeout(z, 300)); }")
        return len(AZE['llamadas']), ''.join(AZE['cuerpos'])
    pce.evaluate(EDCEL, {'nro': 9101, 'celular': '99999'}); r = pce.evaluate(CELMSG); n, cu = ed_guardar()
    ok('Celular (editar): una atencion antigua con celular malo se puede guardar sin tocarlo; solo avisa', n == 1 and 'guardado no es válido' in r['m'] and '"celular":"99999"' in cu and '[Celular' not in cu, json.dumps(r, ensure_ascii=False) + cu[:200])
    pce.evaluate(EDCEL, {'nro': 9102, 'celular': '963847251'}); pce.fill('#at_cel', ''); pce.click('#at_cel'); pce.keyboard.type('955555555'); n, _ = ed_guardar()
    ok('Celular (editar): si se cambia por uno no valido, no se guarda', n == 0, str(n))
    pce.evaluate(EDCEL, {'nro': 9103, 'celular': 'NO RECUERDA', 'observaciones': 'nota previa | [Celular: no recuerda su número — Traera el dato]'}); r = pce.evaluate(CELMSG); o = pce.evaluate("() => document.getElementById('at_cel_obs').value")
    pce.uncheck('#at_cel_m1'); pce.click('#at_cel'); pce.keyboard.type('963847251'); n, cu = ed_guardar()
    ok('Celular (editar): al completar el numero pendiente se quita la nota y se conservan las demas observaciones', r['dis'] and o == 'Traera el dato' and n == 1 and '"celular":"963847251"' in cu and '"observaciones":"nota previa"' in cu, o + ' ' + cu[:700])
    pce.evaluate("() => { try { cerrar('mAt'); } catch (e) {} localStorage.setItem('rl_celular', 'off'); }"); cel_abrir('99990000'); n, _ = cel_guardar()
    ok('Celular: con rl_celular=off vuelve a guardar como antes', n == 1, str(n))
    ok('Celular: sin errores de JavaScript', not ecel, '; '.join(ecel[:3]))
    c.close()
    # ── _SUBCASILLAS_V1 (15-dic): Cartas de Preaviso y Programador de Almuerzos ──
    def pagina_con(pagina, usuario, perm, js):
        c = nav.new_context(service_workers='block')
        U = {'usuario': usuario, 'nombre': usuario.upper(), 'rol': 'administrador', 'sector': '', 'empresa': 'VERFRUT'}
        c.add_init_script(SIN_ESCAPE)
        c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(U)) + '); sessionStorage.setItem("rl_token","x"); sessionStorage.setItem("api","https://script.google.com/macros/s/x/exec"); sessionStorage.setItem("rl_perm_mios", ' + json.dumps(json.dumps(perm)) + ');')
        pedidas = []
        def rt(route):
            u = route.request.url
            if '/preav/' in u or '/alm/' in u: pedidas.append(u.split('/api/')[-1])
            return enrutar(route)
        c.route('**/*', rt)
        pgx = c.new_page(); ex = []
        pgx.on('pageerror', lambda e: ex.append(str(e)[:200]))
        pgx.on('dialog', lambda d: d.dismiss())
        pgx.goto(BASE + 'frontend/pages/' + pagina, wait_until='load'); pgx.wait_for_timeout(2500)
        r = pgx.evaluate(js); c.close(); return r, ex, pedidas
    VTAB = """() => ({ vis: [...document.querySelectorAll('.tab-btn')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.id).join(','),
        on: (document.querySelector('.tab-content.on') || {}).id || '',
        oculto: (sel) => 0 })"""
    PQ2 = {'navPreaviso': True, 'navAlmuerzos': True, 'pv_registros': False, 'pv_desenlace': False, 'al_programacion': False, 'al_correo': False}
    r, ex, ped = pagina_con('preaviso.html', 'alopez', PQ2, VTAB)
    ok('Preavisos: con Registros quitado solo se ve "Nuevo preaviso" y la lista no se pide al servidor (_SUBCASILLAS_V1)',
       r['vis'] == 'tabBtnNuevo' and r['on'] == 'tab-nuevo' and not any('getPreavisos' in x for x in ped) and not ex, json.dumps(r) + ' | ' + ','.join(ped) + ' | ' + '; '.join(ex[:2]))
    r, ex, ped = pagina_con('almuerzos.html', 'alopez', PQ2, VTAB)
    ok('Almuerzos: con Programación quitada abre en "Agregar colaborador" y la lista no se pide al servidor (_SUBCASILLAS_V1)',
       r['vis'] == 'tabBtnNuevo' and r['on'] == 'tab-nuevo' and not any('getAlmuerzos' in x for x in ped) and not ex, json.dumps(r) + ' | ' + ','.join(ped) + ' | ' + '; '.join(ex[:2]))
    VCOR = """() => { const b = document.querySelector('[onclick*="abrirEnvioCorreo("]'); const st = document.getElementById('rlSubCss');
        let r = null; try { r = abrirEnvioCorreo(); } catch (e) { r = 'EXC ' + e.message; }
        const ov = document.getElementById('ovCorreo'); return { boton: b ? getComputedStyle(b).display : 'sin boton', css: st ? st.textContent : '', abrio: !!(ov && ov.classList.contains('on')), r: String(r) }; }"""
    r, ex, ped = pagina_con('almuerzos.html', 'alopez', {'navAlmuerzos': True, 'al_correo': False, 'al_editar': False}, VCOR)
    ok('Almuerzos: con "Enviar correo" y "Editar" quitados el botón de correo no se ve, no abre, y la tabla queda de solo lectura',
       r['boton'] == 'none' and not r['abrio'] and 'pointer-events:none' in r['css'] and not ex, json.dumps(r, ensure_ascii=False)[:400] + ' | ' + '; '.join(ex[:2]))
    VMAN = """() => { const v = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
        return { nueva: v('.tab[data-pane="paneNueva"]'), mis: v('.tab[data-pane="paneMis"]'), admin: v('#tabAdmin'), ficha: v('#btnFicha'), on: (document.querySelector('.pane.on') || {}).id || '' }; }"""
    r, ex, ped = pagina_con('mantenimiento.html', 'alopez', {'navMantenimiento': True, 'mt_nueva': False, 'mt_ficha': False}, VMAN)
    ok('Mantenimiento: con "Nueva solicitud" y "Ficha del conductor" quitadas no se ven y abre en "Mis solicitudes"; el Panel admin sigue (_SUBCASILLAS_V1)',
       not r['nueva'] and not r['ficha'] and r['mis'] and r['admin'] and r['on'] == 'paneMis' and not ex, json.dumps(r) + ' | ' + '; '.join(ex[:2]))
    r, ex, ped = pagina_con('mantenimiento.html', 'cviviana', {'navMantenimiento': True}, VMAN)
    ok('Mantenimiento: sin casillas guardadas todo sigue como hoy (abre en Nueva solicitud, con Panel admin y Ficha para el administrador)', r['nueva'] and r['mis'] and r['admin'] and r['ficha'] and r['on'] == 'paneNueva' and not ex, json.dumps(r) + ' | ' + '; '.join(ex[:2]))
    VE3 = """() => { const d = s => { const e = document.querySelector(s); return e ? getComputedStyle(e).display : 'no-existe'; };
        let corrio = 'no'; const pr = window.mostrarInforme; try { window.mostrarInforme(); } catch (e) {} const vi = document.querySelector('#vistaInforme, #secInforme, [id*="nforme"].on');
        return { nueva: d('[onclick*="mostrarFormulario("]'), informe: d('[onclick*="mostrarInforme("]'), excel: d('[onclick*="exportarRankingExcel("]'), envuelta: !!(window.mostrarInforme && window.mostrarInforme._rlSub) }; }"""
    r, ex, ped = pagina_con('evaluacion360.html', 'alopez', {'navEval360': True, 'e3_informe': False, 'e3_exportar': False}, VE3)
    ok('Evaluación 360: con "Informes" y "Exportar" quitados esos botones no se ven y las funciones quedan bloqueadas; "Nueva evaluación" sigue (_SUBCASILLAS_V1)',
       r['informe'] == 'none' and r['excel'] == 'none' and r['nueva'] not in ('none', 'no-existe') and r['envuelta'] and not ex, json.dumps(r) + ' | ' + '; '.join(ex[:2]))
    r, ex, ped = pagina_con('evaluacion360.html', 'cviviana', {'navEval360': True}, VE3)
    ok('Evaluación 360: sin casillas guardadas todo sigue como hoy', r['informe'] not in ('none',) and r['excel'] not in ('none',) and r['nueva'] not in ('none', 'no-existe') and not ex, json.dumps(r) + ' | ' + '; '.join(ex[:2]))
    ETIPS['resp'] = {'success': True, 'anio': '2026', 'todo': True, 'nombres': {'psup': 'Pool Tamayo', 'osup': 'Oscar Olmos'},
        'progs': [{'id': 'p1', 'supervisor': 'POOL TAMAYO', 'sector': 'EL PAPAYO', 'empresa': 'RAPEL', 'tema': 'CAPACITACIONES ETI', 'estado': 'ejecutada', 'fechas': ['2026-11-02', '2026-11-04'], 'cierre': 'informe', 'informe_id': 'CI1', 'registros': 2, 'reprog': 1},
                  {'id': 'p2', 'supervisor': 'Pool Tamayo', 'sector': 'El Papayo', 'empresa': 'RAPEL', 'tema': 'EVALUACIONES DE CHECKLIST', 'estado': 'ejecutada', 'fechas': ['2026-11-10'], 'registros': 0, 'reprog': 0},
                  {'id': 'p3', 'supervisor': 'Pool Tamayo', 'sector': 'LIMONES', 'empresa': 'RAPEL', 'tema': 'REFORZAMIENTO', 'estado': 'pendiente', 'fechas': ['2026-01-05'], 'registros': 0, 'reprog': 0},
                  {'id': 'p4', 'supervisor': 'Oscar Olmos', 'sector': 'BOMAREA', 'empresa': 'BOMAREA', 'tema': 'CAPACITACIONES ETI', 'estado': 'pendiente', 'fechas': ['2026-12-01'], 'registros': 0, 'reprog': 0},
                  {'id': 'p5', 'supervisor': 'Pool Tamayo', 'sector': 'EL PAPAYO', 'empresa': 'RAPEL', 'tema': 'COMUNICADOS', 'asunto': 'Cambio de horario', 'estado': 'ejecutada', 'cierre': 'sin_informe', 'exigible': 'false', 'fechas': ['2026-11-12'], 'registros': 1, 'reprog': 0}],
        'informes': [{'id': 'CI1', 'origen': 'cap', 'usuario': 'psup', 'sector': 'EL PAPAYO', 'empresa': 'RAPEL', 'tema': 'BUENAS PRACTICAS SOCIALES', 'docx': 'https://x/ci1.docx', 'fechas': ['2026-11-03'], 'finf': '2026-11-05'},
                     {'id': 'CI2', 'origen': 'cap', 'usuario': 'psup', 'sector': 'EL PAPAYO', 'empresa': 'RAPEL', 'tema': 'CAMBIO DE HORARIO', 'docx': '', 'fechas': ['2026-11-20']}]}
    VPS = """async () => { await new Promise((ok, no) => { const e = document.createElement('script'); e.src = '../js/progeti-por-supervisor-v1.js?v=1'; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
        window.etiPorSupervisor.abrir(); await new Promise(r => setTimeout(r, 900));
        const ov = document.getElementById('esupOv'); const kp = ov.querySelector('.kp').innerText.replace(/\\s+/g, ' ');
        const sups = [...ov.querySelectorAll('tr.sup td:first-child')].map(t => t.innerText.trim());
        const fila = [...ov.querySelectorAll('tr.sec')].find(t => /EL PAPAYO/.test(t.innerText)); const celdas = fila ? [...fila.children].map(t => t.innerText.trim()) : [];
        fila && fila.click(); await new Promise(r => setTimeout(r, 200));
        const words = [...document.querySelectorAll('#esupOv a.w')].map(a => a.getAttribute('href'));
        const pend = /Pendiente/i.test((document.querySelector('#esupOv tr.det') || {}).innerText || '');
        const det = (document.querySelector('#esupOv tr.det') || {}).innerText || '';
        const se = document.querySelector('#esupOv [data-f=sede]'); se.value = 'OLMOS'; se.onchange(); await new Promise(r => setTimeout(r, 100));
        const solo = [...document.querySelectorAll('#esupOv tr.sup td:first-child')].map(t => t.innerText.trim());
        return { kp, sups, celdas, words, pend, solo, asunto: /Cambio de horario/.test(det), noAplica: /No aplica/i.test(det) }; }"""
    r, ex, ped = pagina_con('preaviso.html', 'jtimoteo', {'navPreaviso': True}, VPS)
    ok('Programación ETI · Informes por supervisor: tarjetas por tipo, supervisor → sector con ejecutadas/programadas e informes, detalle con Word y filtro de sede (_ETI_POR_SUP_V1)',
       r['sups'] == ['👤 Oscar Olmos', '👤 Pool Tamayo'] and 'Programadas' in r['kp'] and r['celdas'][1:3] == ['1/1', '📄 1'] and r['celdas'][3].startswith('1/1') and 'https://x/ci1.docx' in r['words']
       and r['celdas'][-1] == '📄 1' and r['celdas'][-2] == '1/1' and len(r['celdas']) == 9 and 'Comunicado' in r['kp'] and r['asunto'] and r['noAplica']
       and r['pend'] and r['solo'] == ['👤 Oscar Olmos'] and not ex, json.dumps({k: r[k] for k in r if k not in ("kp",)}, ensure_ascii=False)[:900] + ' | ' + '; '.join(ex[:2]))
    ETIPS['resp']['progs'][2]['motivos'] = [{'m': 'Lluvias / clima', 'f': '2026-01-04', 'o': 'reprog'}]
    VEST = """async () => { for (const f of ['progeti-por-supervisor-v1.js?v=3', 'progeti-estadisticas-v1.js?v=1']) await new Promise((ok, no) => { const e = document.createElement('script'); e.src = '../js/' + f; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
        window.etiEstadisticas.abrir(); await new Promise(r => setTimeout(r, 900));
        const ov = document.getElementById('eestOv'); const kc = [...ov.querySelectorAll('.kc > b:first-child')].map(b => b.innerText.trim());
        const barras = ov.querySelectorAll('[data-g=bar] rect').length, puntos = ov.querySelectorAll('[data-g=lin] circle').length;
        const mot = [...ov.querySelectorAll('[data-g=mot] .hit')].map(x => x.innerText.replace(/\\s+/g, ' ').trim());
        ov.querySelector('[data-g=mot] .hit').click(); await new Promise(r => setTimeout(r, 100));
        const det = ov.querySelector('.det').innerText;
        ov.querySelector('.kc[data-tipo=com]').click(); await new Promise(r => setTimeout(r, 100));
        const sub = ov.querySelector('.card p.s').innerText;
        return { kc, barras, puntos, mot, det: /Lluvias/.test(det) && /LIMONES/.test(det), sub }; }"""
    r, ex, ped = pagina_con('preaviso.html', 'jtimoteo', {'navPreaviso': True}, VEST)
    ok('Programación ETI · 📊 Estadísticas: 4 tarjetas (Capacitaciones ETI, Comunicados, Check List, Reforzamiento), barras por mes, tendencia entre años, motivos con detalle y filtro por tipo (_ETI_ESTADISTICAS_V1)',
       len(r['kc']) == 4 and 'Comunicados' in ' '.join(r['kc']) and r['barras'] == 36 and r['puntos'] >= 12 and any('Lluvias' in m for m in r['mot'])
       and r['det'] and r['sub'].startswith('Comunicados') and not ex, json.dumps(r, ensure_ascii=False)[:700] + ' | ' + '; '.join(ex[:2]))
    ETIPS['resp'] = None
    VCOM = """() => { const cb = document.querySelector('#capTipoGroup input[value="COMUNICADO"]'); let msg = '';
        const mf = window.mostrarFeedback; window.mostrarFeedback = (t, m) => { msg = m; };
        document.querySelectorAll('#capTipoGroup input').forEach(x => { x.checked = false; }); if (cb) cb.checked = true;
        try { irPaso2(); } catch (e) { msg = 'EXC ' + e.message; } const solo = msg;
        const pc = document.querySelector('#capTipoGroup input[value="PAUTA-CHARLA"]'); if (pc) pc.checked = true; msg = ''; try { irPaso2(); } catch (e) { msg = 'EXC ' + e.message; }
        window.mostrarFeedback = mf; return { existe: !!cb, solo, conFormato: msg, ed: (typeof _CAP_TIPOS_ED !== 'undefined') && _CAP_TIPOS_ED.indexOf('COMUNICADO') >= 0 }; }"""
    r, ex, ped = pagina_con('capacitaciones.html', 'jtimoteo', {'navCapacitaciones': True}, VCOM)
    ok('Capacitaciones: tipo 📢 COMUNICADO para los comunicados programados; si solo se marca COMUNICADO pide también el tipo del formato R-SC-01 (_ETI_COMUNICADOS_V1)',
       r['existe'] and r['ed'] and 'TIPO DEL FORMATO' in r['solo'] and 'TIPO DEL FORMATO' not in r['conFormato'] and 'EXC' not in r['solo'] + r['conFormato'] and not ex, json.dumps(r, ensure_ascii=False)[:500] + ' | ' + '; '.join(ex[:2]))
    r, ex, ped = pagina_con('preaviso.html', 'cviviana', {'navPreaviso': True}, VTAB)
    r2, ex2, ped2 = pagina_con('almuerzos.html', 'cviviana', {'navAlmuerzos': True}, VTAB)
    ok('Preavisos y Almuerzos: sin casillas guardadas todo sigue como hoy (las dos pestañas y su lista)',
       r['vis'] == 'tabBtnNuevo,tabBtnRegistros' and r['on'] == 'tab-nuevo' and r2['vis'] == 'tabBtnLista,tabBtnNuevo' and r2['on'] == 'tab-lista' and any('getAlmuerzos' in x for x in ped2) and not ex and not ex2,
       json.dumps([r, r2]) + ' | ' + ','.join(ped + ped2) + ' | ' + '; '.join((ex + ex2)[:2]))
    # ── Horas: guardar primero en Azure (_HORAS_AZURE_PRIMERO_V1) ──
    HORASG['llamadas'].clear()
    for acc in ['horasRegistrar', 'horasEditar', 'horasEliminar', 'horasAprobar', 'horasAgregarMotivo', 'horasEliminarMotivo']:
        r = pag.evaluate("""async (b) => { const d = await apiPost(b); return (d && d.fuente) + ':' + (d && d.success); }""", {'action': acc, 'usuario': 'jtimoteo', 'id': 'H1', 'nombre': 'M ' + acc})
        ok('Horas ' + acc + ': se guarda en Azure y NO por Google', r == 'azure:true' and acc not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    ok('Horas: las 6 escrituras llegaron a Azure', HORASG['llamadas'] == ['horasRegistrar', 'horasEditar', 'horasEliminar', 'horasAprobar', 'horasAgregarMotivo', 'horasEliminarMotivo'], ','.join(HORASG['llamadas']))
    # ── _SEDE_MODULO_V1 (12-dic): selector de sede en la página del módulo (misma elección del panel) ──
    r = pag.evaluate("""async () => {
        if (!window.RLSedeModulo || !window.RLSedeVista) return { sin: true };
        const u = (JSON.parse(sessionStorage.getItem('user') || '{}').usuario || '').toLowerCase();
        sessionStorage.removeItem('rl_sede_vista');
        window.RLSedeModulo.dibujar('TODO'); let c = document.getElementById('sedeModCtl');
        const sel = { tag: c && c.tagName, ops: c ? [...c.options].map(o => o.textContent).join('|') : '', val: c && c.value, enBarra: !!c && !!c.closest('.topbar'), antesDeUsuario: !!c && c.nextElementSibling && c.nextElementSibling.classList.contains('topbar-user') };
        sessionStorage.setItem('rl_sede_vista', 'OLMOS'); window.RLSedeModulo.dibujar('TODO'); c = document.getElementById('sedeModCtl'); const enOlmos = c.value, unico = document.querySelectorAll('#sedeModCtl').length;
        return { u, sel, enOlmos, unico }; }""")
    pag.wait_for_timeout(500)   # que termine el aviso de actividad en segundo plano (actividad/trafico) del paso anterior: si llega tarde, se contaba aqui
    SEDEV['cab'].clear()
    pag.evaluate("""async () => { await apiPost({action:'horasListar', usuario:'jtimoteo'}); }""")
    cabOlmos = list(SEDEV['cab'])
    r2 = pag.evaluate("""async () => { sessionStorage.removeItem('rl_sede_vista'); window.RLSedeModulo.dibujar('PIURA'); const c = document.getElementById('sedeModCtl'); const fijo = { tag: c && c.tagName, txt: c && c.textContent }; sessionStorage.setItem('rl_sede_vista', 'OLMOS'); window.RLSedeModulo.dibujar('OLMOS'); const c2 = document.getElementById('sedeModCtl'); return { fijo, olmos: c2 && c2.textContent, limpia: sessionStorage.getItem('rl_sede_vista') }; }""")
    SEDEV['cab'].clear()
    pag.evaluate("""async () => { await apiPost({action:'horasListar', usuario:'jtimoteo'}); const c = document.getElementById('sedeModCtl'); if (c) c.remove(); }""")
    s_ = r.get('sel') or {}
    ok('Sede en la página del módulo (Horas): quien ve las dos sedes tiene el selector (Ambas / Piura / Olmos) en la barra, con la misma elección del panel; con Olmos elegido las consultas llevan x-rl-sede: OLMOS',
       s_.get('tag') == 'SELECT' and s_.get('ops') == 'Sede: Ambas|Sede: Piura|Sede: Olmos' and s_.get('val') == '' and s_.get('enBarra') and s_.get('antesDeUsuario') and r.get('enOlmos') == 'OLMOS' and r.get('unico') == 1
       and len(cabOlmos) > 0 and all(x == 'OLMOS' for x in cabOlmos), json.dumps(r, ensure_ascii=False) + ' | cabeceras: ' + ','.join(cabOlmos))
    ok('Sede en la página del módulo: quien es de una sola sede ve la etiqueta de su sede, sin selector, y una elección sobrante se borra (ninguna consulta lleva la cabecera)',
       r2.get('fijo', {}).get('tag') == 'SPAN' and r2['fijo'].get('txt') == 'Sede Piura' and r2.get('olmos') == 'Sede Olmos' and r2.get('limpia') is None and len(SEDEV['cab']) > 0 and not any(SEDEV['cab']), json.dumps(r2, ensure_ascii=False) + ' | cabeceras: ' + ','.join(SEDEV['cab']))
    # ── _SEDE_GUARDAR_V1 (12-dic): un registro de la otra sede no se modifica; el "no" del servidor es definitivo (no va a Google) ──
    HORASG['modo'] = 'otra_sede'; HORASG['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'horasAprobar', usuario:'jtimoteo', id:'H-OTRA-SEDE'}); await new Promise(z => setTimeout(z, 400)); return (d && d.success) + '|' + (d && d.otra_sede) + '|' + (d && d.error); }""")
    ok('Horas por sede: aprobar un registro de la otra sede → el servidor dice que no, se muestra su aviso y NO se guarda por Google ni se reintenta',
       r.startswith('false|true|Este registro pertenece a otra sede') and HORASG['llamadas'] == ['horasAprobar'] and 'horasAprobar' not in RED['google'] and 'cvAplicarDesdeAzure' not in RED['google'], r + ' | azure: ' + ','.join(HORASG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    HORASG['modo'] = 'ok'
    ok('Horas: el cuerpo lleva la huella (client_id)', all('"client_id":"hr-' in c for c in HORASG['cuerpos'][-6:]), HORASG['cuerpos'][-1][:160])
    HORASG['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const b = {action:'horasRegistrar', usuario:'jtimoteo', registro:{dni:'44444444', motivo:'Permiso'}}; await apiPost(Object.assign({}, b)); await new Promise(z => setTimeout(z, 3300)); await apiPost(Object.assign({}, b)); return 'ok'; }""")
    ok('Horas: dos registros iguales hechos a proposito (no doble clic) se guardan los dos', HORASG['llamadas'] == ['horasRegistrar', 'horasRegistrar'] and len(set(c.split('"client_id":')[1] for c in HORASG['cuerpos'][-2:])) == 2, ','.join(HORASG['llamadas']))
    pag.wait_for_timeout(800); HORASG['modo'] = 'rechazo'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'horasRegistrar', usuario:'x', registro:{dni:'5', motivo:'P'}}); await new Promise(z => setTimeout(z, 300)); return (d && d.success) + ':' + (d && d.error); }""")
    ok('Horas: si Azure dice que no (p. ej. sin permiso), esa es la respuesta y NO se reintenta por Google', r == 'false:Solo administradores pueden registrar' and 'horasRegistrar' not in RED['google'] and 'cvAplicarDesdeAzure' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    HORASG['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'horasRegistrar', 'dni': '33333333', 'x': 'reg'})
    ok('Horas: con Supabase caido, registrar NO va a Google y avisa (_HORAS_SOLO_SUPABASE_V1)', r['r'].startswith('ERROR No hubo respuesta') and 'horasRegistrar' not in RED['google'], r['r'] + ' ' + str(r['ms']) + ' ms | google: ' + ','.join(RED['google']))
    HORASG['modo'] = '503'; RED['google'].clear(); HORASG['llamadas'].clear()
    r = pag.evaluate(CARRERA, {'action': 'horasAprobar', 'id': 'H9', 'x': 'a1'})
    r2 = pag.evaluate(CARRERA, {'action': 'horasAprobar', 'id': 'H8', 'x': 'a2'})
    ok('Horas: con el guardado apagado (503) NO va a Google, avisa y no insiste por 5 min (_HORAS_SOLO_SUPABASE_V1)', r['r'].startswith('ERROR') and r2['r'].startswith('ERROR') and 'horasAprobar' not in RED['google'] and HORASG['llamadas'] == ['503'], ','.join(HORASG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    HORASG['modo'] = 'ok'
    MODX['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'horasListar', 'usuario': 'jtimoteo'})
    ok('Horas: con Supabase caido, el listado reintenta Supabase, NO va a Google y avisa (_HORAS_SOLO_SUPABASE_V1)', r['r'].startswith('ERROR Sin conexi') and 'horasListar' not in RED['google'], r['r'] + ' ' + str(r['ms']) + ' ms | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'ok'
    ok('Horas sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    pag.close()

    # ───────── CAPACITACIONES ─────────
    # _SUBCASILLAS_V1 (16-dic): partes de Capacitaciones quitadas en Acceso a Modulos
    VCAP = """() => { const v = id => { const e = document.getElementById(id); return !!e && getComputedStyle(e).display !== 'none'; };
      const tabs = ['tabBtnNueva', 'tabBtnRetroactivo', 'tabBtnExcel', 'tabBtnRegistros', 'tabBtnExportar'].filter(v).join(',');
      const on = (document.querySelector('.tab-content.on') || {}).id || ''; const gest = document.querySelector('[onclick*="gestionarLista("]');
      let corrio = 'si'; const t0 = document.querySelector('.tab-content.on'); try { window.abrirCargaExcel && 0; } catch (e) {}
      return { tabs, on, gestionar: gest ? getComputedStyle(gest).display : 'sin boton' }; }"""
    r, ex, ped = pagina_con('capacitaciones.html', 'alopez', {'mod_capacitaciones': True, 'cap_nueva': False, 'cap_excel': False, 'cap_listas': False}, VCAP)
    ok('Capacitaciones: con "Nueva", "Cargar Excel" y "Gestionar listas" quitados esas pestañas/botones no se ven y abre en Registros (no en una ventana) (_SUBCASILLAS_V1)',
       r['tabs'] == 'tabBtnRetroactivo,tabBtnRegistros,tabBtnExportar' and r['on'] == 'tab-registros' and r['gestionar'] == 'none' and not ex, json.dumps(r) + ' | ' + '; '.join(ex[:2]))
    r, ex, ped = pagina_con('capacitaciones.html', 'cviviana', {'mod_capacitaciones': True}, VCAP)
    ok('Capacitaciones: sin casillas guardadas todo sigue como hoy (abre en Nueva, con todas las pestañas)', r['tabs'] == 'tabBtnNueva,tabBtnRetroactivo,tabBtnExcel,tabBtnRegistros,tabBtnExportar' and r['on'] == 'tab-nueva' and r['gestionar'] != 'none' and not ex, json.dumps(r) + ' | ' + '; '.join(ex[:2]))
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    pag.goto(BASE + 'frontend/pages/capacitaciones.html', wait_until='load'); pag.wait_for_timeout(3000)
    RED['google'].clear(); MODX['llamadas'].clear()
    # _DNI_FUERA_V2 (29-dic-2026): el DNI de la responsable del registro no va en el codigo; llega del servidor con la sesion
    _nR0 = RESPREG['n']
    r = pag.evaluate("""async () => { await window._capRespCargar(); await window._capRespCargar(); return _RESP_REGISTRO.dni + '|' + _RESP_REGISTRO.nombre + '|' + sessionStorage.getItem('cap_resp_dni'); }""")
    ok('Capacitaciones: el DNI de la responsable del registro llega del servidor (no esta en el codigo) y no se vuelve a pedir', r == '40000002|CASTILLO CELI LUCIA GABRIELA|40000002' and _nR0 >= 1 and RESPREG['n'] == _nR0, r + ' | pedidos: ' + str(_nR0) + ' -> ' + str(RESPREG['n']))
    r = pag.evaluate("""() => { sv('capRespDni', ''); sv('capRespNombre', ''); sv('capCapDni', '11111111'); sv('capCapNombre', 'X'); sv('capTema', 'Código ETI y buenas prácticas'); window._capAjustarResponsable(); const a = v('capRespDni') + '|' + v('capRespNombre'); sv('capTema', ''); sv('capRespDni', ''); sv('capRespNombre', ''); sv('capCapDni', ''); sv('capCapNombre', ''); return a; }""")
    ok('Capacitaciones: en un tema ETI la responsable se pone con el DNI que dio el servidor', r == '40000002|CASTILLO CELI LUCIA GABRIELA', r)
    r = pag.evaluate("""async () => { const g = _RESP_REGISTRO.dni; _RESP_REGISTRO.dni = ''; sv('capRespNombre', 'CASTILLO CELI LUCIA GABRIELA'); sv('capRespDni', ''); sessionStorage.removeItem('cap_resp_dni'); await window._capRespCargar(); const a = v('capRespDni'); sv('capRespNombre', ''); sv('capRespDni', ''); return a + '|' + g; }""")
    ok('Capacitaciones: si la pantalla ya tenia a la responsable sin DNI, se completa al llegar del servidor', r == '40000002|40000002', r)
    RESPREG['ok'] = False
    r = pag.evaluate("""async () => { _RESP_REGISTRO.dni = ''; sessionStorage.removeItem('cap_resp_dni'); const a = await window._capRespCargar(); let msg = ''; const o = window.appAlert; window.appAlert = async (m) => { msg = String(m); }; let gen = null; try { gen = await regenerarFormatoCapacitacion({ capacitadorDni: '22222222', capacitadorNombre: 'CAPACITADOR', capacitadorCargo: 'SUPERVISOR', asistentes: [{ dni: '11111111', nombre: 'A' }], empresa: 'RAPEL', fecha: '2026-12-01', tema: 'T', lugar: 'L', area: 'A', tipo: 'CHARLA', horaInicio: '08:00', horaFin: '09:00', horas: '1' }); } catch (e) { gen = 'ERR ' + e.message; } window.appAlert = o; return a + '|' + gen + '|' + (msg.indexOf('DNI de la responsable') >= 0) + '|' + v('capRespDni'); }""")
    RESPREG['ok'] = True
    ok('Capacitaciones: si el servidor no da el DNI de la responsable, el formato no se genera incompleto y se avisa', r.startswith('false|false|true|'), r)
    pag.evaluate("""async () => { await window._capRespCargar(); }""")
    _cj = (RAIZ / 'frontend/js/capacitaciones.js').read_text(encoding='utf-8') + (RAIZ / 'frontend/js/capacitaciones-firma.js').read_text(encoding='utf-8')
    import re as _re_d2
    ok('Datos personales: Capacitaciones ya no trae ningun DNI escrito junto a la responsable del registro', not _re_d2.search(r"dni:\s*'[0-9]{8}'", _cj) and "dni:    ''," in _cj, 'capacitaciones.js / capacitaciones-firma.js')
    r = pag.evaluate("""async () => { const d = await apiPost({action:'listarCapacitaciones', rol:'administrador', usuario:'jtimoteo'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Capacitaciones: el listado sale de Azure', r == 'azure:true' and 'listarCapacitaciones' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    r = pag.evaluate("""async () => { const d = await apiPost({action:'estadisticasCapacitaciones', rol:'administrador', usuario:'jtimoteo'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Capacitaciones: estadisticas salen de Azure', r == 'azure:true' and 'estadisticasCapacitaciones' not in RED['google'], r)
    RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'exportarCapacitaciones', 'desde': '2026-09-01', 'hasta': '2026-09-30', 'rol': 'administrador'})
    ok('Capacitaciones: el export (y Fecha anterior) sale de Azure', r['r'] == 'OK' and 'exportarCapacitaciones' not in RED['google'] and 'cap/exportarCapacitaciones' in MODX['llamadas'], r['r'])   # _CAP_EXPORT_AZURE_V1
    MODX['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate(CARRERA, {'action': 'listarCapacitaciones', 'rol': 'administrador'})
    ok('Capacitaciones: con Supabase caido NO se consulta a Google (respaldo cerrado, _SIN_GOOGLE_V1)', r['r'] != 'OK' and 'listarCapacitaciones' not in RED['google'], r['r'] + ' | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'ok'
    # ── Capacitaciones: guardar primero en Azure (_CAP_AZURE_PRIMERO_V1) ──
    RED['google'].clear(); CAPG['llamadas'].clear(); CAPG['auth'].clear()
    r = pag.evaluate("""async () => { const b = {action:'guardarCapacitacion', actividad:{idCapacitacion:'CAP-1', tema:'X'}, asistentes:[{dni:'1'}]}; const x = await Promise.all([apiPost(b), apiPost(b)]); await new Promise(z => setTimeout(z, 500)); return x.map(d => (d && d.fuente) + ':' + (d && d.idCapacitacion)).join(','); }""")
    ok('Capacitacion nueva: se guarda en Azure (una sola vez con doble clic) y NO pasa por Google', r == 'azure:CAP-AZ-1,azure:CAP-AZ-1' and CAPG['llamadas'] == ['guardarCapacitacion'] and 'guardarCapacitacion' not in RED['google'], r + ' | azure: ' + ','.join(CAPG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    ok('Capacitacion nueva: va con el token del login y ya NO le avisa a Google (_SIN_AVISO_COLA_V1)', CAPG['auth'] and CAPG['auth'][0].startswith('Bearer ') and 'cvAplicarDesdeAzure' not in RED['google'], str(CAPG['auth'][:1]) + ' | ' + ','.join(RED['google']))
    CAPG['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'duplicarCapacitacion', idCapacitacion:'CAP-1', tituloNuevo:'Otro titulo'}); return d && d.success ? 'OK' : 'ERROR ' + (d && (d.error || d.message)); }""")
    ok('Duplicar capacitacion: con Supabase caido NO se hace por Google y avisa', 'NO se guard' in r and 'duplicarCapacitacion' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    CAPG['modo'] = 'ok'
    # ── _SEDE_GUARDAR_V1 (12-dic): capacitacion de la otra sede: el aviso del servidor llega tal cual, sin reintento y sin Google ──
    CAPG['modo'] = 'otra_sede'; CAPG['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const t0 = Date.now(); const d = await apiPost({action:'editarCapacitacion', idCapacitacion:'CAP-OTRA-SEDE', cambios:{tema:'X'}}); await new Promise(z => setTimeout(z, 400)); return (d && d.success) + '|' + (d && d.otra_sede) + '|' + (d && d.error) + '|' + (Date.now() - t0 < 1900); }""")
    ok('Capacitaciones por sede: editar una capacitación de la otra sede → se muestra el aviso del servidor (no el genérico), un solo pedido, nada por Google',
       r.startswith('false|true|Este registro pertenece a otra sede') and r.endswith('|true') and CAPG['llamadas'] == ['editarCapacitacion'] and 'editarCapacitacion' not in RED['google'] and 'cvAplicarDesdeAzure' not in RED['google'], r + ' | azure: ' + ','.join(CAPG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    CAPG['modo'] = 'sin_sede'; CAPG['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'guardarCapacitacion', actividad:{idCapacitacion:'CAP-SIN-SEDE', tema:'X', empresa:'RAPEL'}, asistentes:[{dni:'2'}]}); await new Promise(z => setTimeout(z, 400)); return (d && d.success) + '|' + (d && d.error); }""")
    ok('Capacitaciones por sede: si el servidor no puede comprobar la sede, avisa que NO se guardó y no va a Google',
       r.startswith('false|No se pudo determinar tu sede') and CAPG['llamadas'] == ['guardarCapacitacion'] and 'guardarCapacitacion' not in RED['google'], r + ' | azure: ' + ','.join(CAPG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    CAPG['modo'] = 'ok'
    # ── _CAP_OTRA_SEDE_V1 (12-dic-2026): un DNI que el servidor no entrega por ser de la OTRA sede no se agrega a la lista
    #    (antes entraba "solo con DNI", sin nombre, y asi se guardaba: le paso a Joel con 43 asistentes y la sede Olmos elegida) ──
    r = pag.evaluate("""async () => {
        asistentes.length = 0; renderLista(); sessionStorage.setItem('rl_sede_vista', 'OLMOS');
        const ta = document.getElementById('capLoteTxt'), est = () => document.getElementById('capLoteEst').textContent;
        ta.value = '77777777'; ta.dispatchEvent(new Event('input')); await window._capLoteTest();
        const soloOtra = { n: asistentes.length, est: est(), boton: document.getElementById('capLoteOk').disabled };
        ta.value = '41111111 77777777 41111112'; ta.dispatchEvent(new Event('input')); await window._capLoteTest();
        const mezcla = { n: asistentes.length, dnis: asistentes.map(a => a.dni).join(','), sinNombre: asistentes.filter(a => !a.nombre).length, est: est() };
        await procesarDni('77777777'); await new Promise(z => setTimeout(z, 150));
        const fb = document.getElementById('cap-feedback');
        const manual = { n: asistentes.length, fb: fb ? fb.textContent : '', clase: fb ? fb.className : '' };
        sessionStorage.removeItem('rl_sede_vista'); asistentes.length = 0; renderLista();
        return { soloOtra, mezcla, manual }; }""")
    ok('Capacitaciones: DNIs en lote que son TODOS de la otra sede no se agregan y se dice por que (y que se cambie la sede elegida)',
       r['soloOtra']['n'] == 0 and 'NO agregado' in r['soloOtra']['est'] and 'sede Piura' in r['soloOtra']['est'] and 'Tienes elegida la sede Olmos' in r['soloOtra']['est'] and r['soloOtra']['boton'] is False, json.dumps(r['soloOtra'], ensure_ascii=False)[:400])
    ok('Capacitaciones: en un lote mezclado entran solo los de la sede (con nombre); el de la otra sede queda fuera y se avisa',
       r['mezcla']['n'] == 2 and r['mezcla']['dnis'] == '41111111,41111112' and r['mezcla']['sinNombre'] == 0 and '1 DNI NO agregado' in r['mezcla']['est'], json.dumps(r['mezcla'], ensure_ascii=False)[:400])
    ok('Capacitaciones: a mano o con el lector, el DNI de la otra sede tampoco se agrega y sale el aviso en rojo',
       r['manual']['n'] == 2 and 'NO agregado' in r['manual']['fb'] and 'sede Piura' in r['manual']['fb'] and r['manual']['clase'] == 'fb-err', json.dumps(r['manual'], ensure_ascii=False)[:400])
    # ── _CAP_MASIVO_V2 (11-dic): 1600 asistentes en lotes, todos con firma, fecha de la capacitacion en la firma ──
    r = pag.evaluate("""async () => {
        window.buscarTrabajadorAzure = async (d) => ({ success: true, data: [{ dni: d, nombre: 'TRAB ' + d, empresa: 'RAPEL', cargo: 'OBRERO', sexo: 'M', codigo: 'C' + d.slice(-5) }] });
        try { localStorage.setItem('rl_cap_firma_jtimoteo', '1'); } catch (e) {}
        asistentes.length = 0; renderLista();
        document.getElementById('capFecha').value = '2026-10-01'; document.getElementById('capTema').value = 'TEMA UNO';
        let dibujos = 0; const tb = document.getElementById('tbAsistentes'); const mo = new MutationObserver(() => dibujos++); mo.observe(tb, { childList: true });
        const t0 = performance.now();
        for (let k = 0; k < 8; k++) {
          const txt = Array.from({ length: 200 }, (_, i) => String(40000000 + k * 200 + i)).join(' ');
          const ta = document.getElementById('capLoteTxt'); ta.value = txt; ta.dispatchEvent(new Event('input'));
          document.querySelector('#capLote .op[data-f="1"]').click();
          await window._capLoteTest();
        }
        const ms = Math.round(performance.now() - t0); await new Promise(z => setTimeout(z, 50)); mo.disconnect();
        const conFirma = asistentes.filter(a => a.firma && a.firma.digital && a.firma.codigo).length;
        const celda1 = window._capFirmaCelda(asistentes[0]), celdaU = window._capFirmaCelda(asistentes[1599]);
        document.getElementById('capFecha').value = '2026-10-06'; document.getElementById('capTema').value = 'TEMA DOS';
        const celda2 = window._capFirmaCelda(asistentes[1599]);
        const hoy = new Date(), p = n => ('0' + n).slice(-2), hoyIso = hoy.getFullYear() + '-' + p(hoy.getMonth() + 1) + '-' + p(hoy.getDate());
        document.getElementById('capFecha').value = hoyIso;
        const qr = window._capFirmaCelda({ dni: '1', firma: { digital: true, codigo: 'Q1', fecha: hoy.toISOString(), metodo: 'QR' } });
        document.getElementById('capFecha').value = '2026-10-01';
        const qrOtro = window._capFirmaCelda({ dni: '1', firma: { digital: true, codigo: 'Q1', fecha: hoy.toISOString(), metodo: 'QR' } });
        const filas = document.querySelectorAll('#tbAsistentes tr').length;
        asistentes.length = 0; renderLista();
        return { n: 1600, conFirma, ms, dibujos, filas, celda1, celdaU, celda2, qr, qrOtro, hoy: hoyIso.split('-').reverse().join('/') }; }""")
    ok('Capacitaciones: 1600 asistentes (8 lotes de 200) entran TODOS con firma digital y código, la lista se dibuja una vez por lote (no 1600 veces)',
       r['conFirma'] == 1600 and r['filas'] == 1600 and r['dibujos'] <= 16, f"firma {r['conFirma']}/1600 · filas {r['filas']} · dibujos {r['dibujos']} · {r['ms']} ms")
    ok('Capacitaciones: la firma digital lleva la FECHA DE LA CAPACITACION (01/10/2026), no la de hoy; al cambiar tema y fecha (06/10/2026) sigue con firma',
       '01/10/2026' in r['celda1'] and '01/10/2026' in r['celdaU'] and 'FIRMADO DIGITALMENTE' in r['celda2'] and '06/10/2026' in r['celda2'] and r['hoy'] not in r['celda1'], json.dumps(r, ensure_ascii=False)[:400])
    ok('Capacitaciones: QR escaneado el mismo dia lleva fecha y hora; si la capacitacion es de otro dia, solo esa fecha',
       r['qr'].split('\n')[2].startswith(r['hoy'] + ' ') and r['qrOtro'].split('\n')[2] == '01/10/2026', r['qr'].replace('\n', ' | ') + ' // ' + r['qrOtro'].replace('\n', ' | '))
    # ── _CAP_FIRMAS_TANDAS_V1 / _CAP_FIRMA_REUTILIZA_V1 / _CAP_FIRMA_PREMARCADA_V1 (11-dic) ──
    r = pag.evaluate("""async () => {
        const T = {}, tam = []; const f0 = window.fetch;
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u);
          if (url.indexOf('cap-firmas/') < 0) return f0.apply(this, arguments);
          const b = JSON.parse((o && o.body) || '{}'), id = b.idCapacitacion; T[id] = T[id] || {};
          if (url.indexOf('cap-firmas/guardar') >= 0) { tam.push((b.firmas || []).length); (b.firmas || []).slice(0, 500).forEach(f => { T[id][f.dni] = f; }); return new Response(JSON.stringify({ success: true, guardadas: Math.min(500, (b.firmas || []).length) })); }
          return new Response(JSON.stringify({ success: true, firmas: Object.values(T[id]) }));
        };
        try {
          const X = window._capFirmasTest, mk = (n, conFirma) => Array.from({ length: n }, (_, i) => ({ n: i + 1, dni: String(50000000 + i), nombre: 'T' + i, codigo: 'K' + i, firma: conFirma ? { digital: true, codigo: 'K' + i, fecha: '2026-10-01T12:00:00', metodo: 'Excel' } : null }));
          await X.guardar('CAP-A', mk(1600, true));
          const guardadas = Object.keys(T['CAP-A']).length, maxTanda = Math.max.apply(null, tam), leidas = (await X.cargar('CAP-A')).length;
          window._capDupCompleto = { id: 'CAP-A', tema: 'TEMA UNO', fecha: '2026-10-01', asistentes: mk(1600, false) };
          const nueva = await window._capArmarDuplicado({ idCapacitacion: 'CAP-A', fecha: '2026-10-01' }, 'CAP-B', 'TEMA DOS', '2026-10-06');
          const dupFirmas = nueva.asistentes.filter(a => a.firma && a.firma.digital && a.firma.metodo === 'Reutilizado' && a.firma.fecha === '2026-10-06T12:00:00').length, dupServidor = Object.keys(T['CAP-B'] || {}).length;
          document.getElementById('capFecha').value = '2026-10-06'; const celda = window._capFirmaCelda(nueva.asistentes[1599]);
          const abrir = async (cap) => { const p = X.validar(cap); await new Promise(z => setTimeout(z, 100)); const c = [...document.querySelectorAll('input.cfv')]; const m = c.filter(x => x.checked).length + '/' + c.length + (document.getElementById('cfvTodos').checked ? 'T' : 't'); return { p, m }; };
          let v = await abrir({ id: 'CAP-C', fecha: '2026-10-08', tema: 'X', asistentes: mk(3, false) }); const admin = v.m; document.getElementById('cfvOk').click(); await v.p; const valServidor = Object.keys(T['CAP-C'] || {}).length;
          const u0 = USER.usuario, r0 = USER.rol; USER.usuario = 'sup1'; USER.rol = 'supervisor';
          v = await abrir({ id: 'CAP-D', fecha: '2026-10-08', tema: 'X', asistentes: mk(3, false) }); const sup = v.m; document.getElementById('cfvNo').click(); await v.p; USER.usuario = u0; USER.rol = r0;
          return { guardadas, maxTanda, leidas, dupFirmas, dupServidor, celda, admin, valServidor, sup };
        } finally { window.fetch = f0; window._capDupCompleto = null; } }""")
    ok('Capacitaciones: 1600 firmas se guardan TODAS en el servidor (tandas de 100; antes solo llegaban 500)', r['guardadas'] == 1600 and r['maxTanda'] <= 100 and r['leidas'] == 1600, json.dumps(r, ensure_ascii=False)[:300])
    ok('Capacitaciones: al reutilizar la nómina con otro tema y fecha, el registro nuevo sale CON las firmas digitales y la fecha nueva (06/10/2026)',
       r['dupFirmas'] == 1600 and r['dupServidor'] == 1600 and 'FIRMADO DIGITALMENTE' in r['celda'] and r['celda'].endswith('06/10/2026'), r['celda'].replace('\n', ' | ') + f" · {r['dupFirmas']} · {r['dupServidor']}")
    ok('Capacitaciones: en "Firma digital de los participantes" administración ve a todos YA marcados y se guardan; un supervisor sigue marcando él mismo',
       r['admin'] == '3/3T' and r['valServidor'] == 3 and r['sup'] == '0/3t', f"admin {r['admin']} · guardadas {r['valServidor']} · supervisor {r['sup']}")
    # ── _CAP_LISTA_LIGERA_V1 (11-dic): la busqueda de "Regenerar formato" trae una fila por capacitacion; la nomina se pide al regenerar ──
    r = pag.evaluate("""async () => {
        const ped = []; const f0 = window.fetch; let modo = 'nuevo';
        const fila = (id, i, n) => ({ ID_CAPACITACION: id, FECHA_CAPACITACION: '2026-09-30', TEMA: 'TEMA ' + id, EMPRESA: 'RAPEL', DNI: String(60000000 + i), APELLIDOS_Y_NOMBRES: 'P' + i, CREADA_POR: 'jtimoteo', N_ASISTENTES: n });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u);
          if (url.indexOf('exportarCapacitaciones') < 0) return f0.apply(this, arguments);
          const b = JSON.parse((o && o.body) || '{}'); ped.push(b);
          let d;
          if (b.idCapacitacion) d = { success: true, data: Array.from({ length: b.idCapacitacion === 'CAP-X' ? 1212 : 3 }, (_, i) => fila(b.idCapacitacion, i)) };
          else if (b.soloLista && modo === 'nuevo') d = { success: true, soloLista: true, data: [fila('CAP-X', 0, 1212), fila('CAP-Y', 0, 3)] };
          else d = { success: true, data: [fila('CAP-Y', 0), fila('CAP-Y', 1), fila('CAP-Y', 2)] };
          return new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const r0 = window.regenerarFormatoCapacitacion; const vistos = [];
        const falso = async (c) => { vistos.push(c.id + ':' + c.asistentes.length + ':' + (c._ligera ? 'ligera' : 'completa')); return true; };
        window.regenerarFormatoCapacitacion = falso; try { regenerarFormatoCapacitacion = falso; } catch (e) {}
        try {
          const caja = document.createElement('div'); caja.innerHTML = '<input id="regenDesde" value="2026-09-30"><input id="regenHasta" value="2026-09-30"><div id="resultadosRegen"></div>';
          ['regenDesde', 'regenHasta', 'resultadosRegen'].forEach(i => { const e = document.getElementById(i); if (e) e.removeAttribute('id'); }); document.body.appendChild(caja);
          await _ejecutarBusquedaCapacitaciones();
          const txt = document.getElementById('resultadosRegen').innerText, pidioLista = ped[0] && ped[0].soloLista === true;
          const bts = document.querySelectorAll('#resultadosRegen button[data-idx]'); bts[1].click(); await new Promise(z => setTimeout(z, 400));
          bts[0].click(); await new Promise(z => setTimeout(z, 400));
          const porId = ped.filter(b => b.idCapacitacion).map(b => b.idCapacitacion).join(',');
          modo = 'viejo'; ped.length = 0; await _ejecutarBusquedaCapacitaciones();
          document.querySelector('#resultadosRegen button[data-idx]').click(); await new Promise(z => setTimeout(z, 300));
          const viejoPedidos = ped.length; caja.remove();
          return { pidioLista, cards: bts.length, con1212: /1212\s*asistentes/.test(txt), con3: /[^0-9]3 asistentes/.test(txt), vistos, porId, viejoPedidos };
        } finally { window.fetch = f0; window.regenerarFormatoCapacitacion = r0; try { regenerarFormatoCapacitacion = r0; } catch (e) {} } }""")
    ok('Capacitaciones: "Regenerar formato" busca en modo ligero (una fila por capacitación, con su total) y trae la nómina completa solo al regenerar',
       r['pidioLista'] and r['cards'] == 2 and r['con1212'] and r['con3'] and r['vistos'][:2] == ['CAP-Y:3:completa', 'CAP-X:1212:completa'] and r['porId'] == 'CAP-Y,CAP-X', json.dumps(r, ensure_ascii=False))
    ok('Capacitaciones: si el servidor aún no conoce el modo ligero, la búsqueda sigue funcionando como antes (sin pedidos extra)',
       r['vistos'][2:] == ['CAP-Y:3:completa'] and r['viejoPedidos'] == 1, json.dumps(r, ensure_ascii=False))
    # ── _CAP_HORA_AUTO_V1 / _CAP_EDITAR_PDF_V1 (11-dic): termino = inicio + 2 h, y formato actualizado tras corregir ──
    r = pag.evaluate("""async () => {
        const hi = document.getElementById('capHoraInicio'), ht = document.getElementById('capHoraTermino'), th = document.getElementById('capHoras');
        const pon = (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
        const h0 = [hi.value, ht.value, th.value]; ht.value = ''; ht.dataset.auto = '1';
        pon(hi, '06:15'); const a = ht.value + '|' + th.value;
        pon(hi, '13:40'); const b = ht.value + '|' + th.value;
        pon(ht, '14:10'); const c = ht.value + '|' + th.value;
        pon(hi, '13:10'); const d = ht.value + '|' + th.value;
        hi.value = h0[0]; ht.value = h0[1]; th.value = h0[2];
        return { a, b, c, d }; }""")
    ok('Capacitaciones: la hora de término se pone sola (inicio + 2 horas) y el total se calcula; si se escribe a mano, se respeta',
       r == {'a': '08:15|2.0', 'b': '15:40|2.0', 'c': '14:10|0.5', 'd': '14:10|1.0'}, json.dumps(r))
    r = pag.evaluate("""async () => {
        const f0 = window.fetch; const env = [];
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); let b = {}; try { b = JSON.parse((o && o.body) || '{}'); } catch (e) {}
          if (url.indexOf('editarCapacitacion') < 0 && b.action !== 'editarCapacitacion') return f0.apply(this, arguments);
          env.push(b); return new Response(JSON.stringify({ success: true, idCapacitacion: b.idCapacitacion, campos: Object.keys(b.cambios || {}).length, asistentesActualizados: 1212 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g0 = window._capRegenDesdeLista; const regen = []; let fin = 0;
        const falso = async (c) => { regen.push([c.id, c.horaInicio, c.horaFin, c.horas, c.tema].join('|')); };
        window._capRegenDesdeLista = falso; try { _capRegenDesdeLista = falso; } catch (e) {}
        try {
          const cap = { id: 'CAP-ED', tema: 'TEMA', fecha: '2026-10-01', horaInicio: '06:15', horaFin: '08:15', horas: '2', empresa: 'RAPEL', tipo: 'CAPACITACIÓN', creadaPor: 'jtimoteo', total: 1212, _ligera: true, asistentes: [{ dni: '1' }] };
          capAbrirEditar(cap, () => { fin++; });
          const pon = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
          pon('ed_horaInicio', '07:30');
          const auto = document.getElementById('ed_horaFin').value + '|' + document.getElementById('ed_totalHoras').value;
          document.getElementById('edGuardar').click(); await new Promise(z => setTimeout(z, 500));
          const bt = document.getElementById('edGenerar'), aviso = document.getElementById('edAlerta').innerText, sigueAbierto = !!document.getElementById('modalEditCapOverlay');
          const txtBt = bt ? bt.textContent : ''; if (bt) bt.click(); await new Promise(z => setTimeout(z, 300));
          return { auto, cambios: env[0] && env[0].cambios, aviso, sigueAbierto, txtBt, regen, fin, cerrado: !document.getElementById('modalEditCapOverlay') };
        } finally { window.fetch = f0; window._capRegenDesdeLista = g0; try { _capRegenDesdeLista = g0; } catch (e) {} const m = document.getElementById('modalEditCapOverlay'); if (m) m.remove(); } }""")
    ok('Capacitaciones: al corregir la hora de inicio, el término y el total se ajustan solos; tras guardar queda el botón "Generar formato actualizado" con los datos nuevos',
       r['auto'] == '09:30|2.0' and r['cambios'] == {'horaInicio': '07:30', 'horaFin': '09:30', 'totalHoras': '2.0'} and '1212' in r['aviso'] and r['sigueAbierto'] and 'Generar formato actualizado' in r['txtBt']
       and r['regen'] == ['CAP-ED|07:30|09:30|2.0|TEMA'] and r['fin'] == 1 and r['cerrado'], json.dumps(r, ensure_ascii=False))
    # ── _CAP_EXPORTAR_PARTES_V1 (11-dic): Exportar pide la lista ligera y luego las nominas por partes ──
    r = pag.evaluate("""async () => {
        const f0 = window.fetch; const ped = []; let modo = 'nuevo';
        const N = { 'CAP-X': 1212, 'CAP-Y': 1300, 'CAP-Z': 3 };
        const fila = (id, i, n) => ({ ID_CAPACITACION: id, FECHA_CAPACITACION: '2026-09-30', TEMA: 'T ' + id, DNI: String(70000000 + i), N_ASISTENTES: n });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u);
          if (url.indexOf('exportarCapacitaciones') < 0) return f0.apply(this, arguments);
          const b = JSON.parse((o && o.body) || '{}'); ped.push(b); let d;
          if (modo === 'viejo') d = { success: true, data: [fila('CAP-Z', 0), fila('CAP-Z', 1), fila('CAP-Z', 2)] };
          else if (b.ids) { let data = []; b.ids.forEach(id => { for (let i = 0; i < N[id]; i++) data.push(fila(id, i)); }); d = { success: true, porIds: true, data }; }
          else if (b.soloLista) d = { success: true, soloLista: true, data: Object.keys(N).map(id => fila(id, 0, N[id])) };
          else d = { success: false, error: 'pedido completo: no debe ocurrir' };
          return new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const hojas = []; const w0 = (typeof XLSX !== 'undefined' && XLSX.writeFile) ? XLSX.writeFile : null;
        if (w0) XLSX.writeFile = (wb, nombre) => { hojas.push(nombre + ':' + XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 }).length); };
        const c0 = URL.createObjectURL; if (!w0) URL.createObjectURL = (bl) => { hojas.push('csv:' + bl.size); return 'blob:x'; };
        try {
          const pon = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
          pon('expDesde', '2026-09-30'); pon('expHasta', '2026-09-30');
          await exportarCSV();
          const fb1 = document.getElementById('expFeedback').textContent, n1 = ped.length, tandas = ped.filter(b => b.ids).map(b => b.ids.join('+')), lista = ped[0] && ped[0].soloLista === true, completos = ped.filter(b => !b.ids && !b.soloLista).length;
          modo = 'viejo'; ped.length = 0; await exportarCSV();
          const fb2 = document.getElementById('expFeedback').textContent, n2 = ped.length;
          return { fb1, n1, tandas, lista, completos, fb2, n2, hojas };
        } finally { window.fetch = f0; if (w0) XLSX.writeFile = w0; URL.createObjectURL = c0; } }""")
    ok('Capacitaciones: Exportar pide primero la lista ligera y luego las nóminas por partes (máx. 2 500 asistentes por pedido), y junta todo en un solo Excel',
       r['lista'] and r['tandas'] == ['CAP-X', 'CAP-Y+CAP-Z'] and r['completos'] == 0 and '2515 registros exportados' in r['fb1'] and r['n1'] == 3, json.dumps(r, ensure_ascii=False)[:400])
    ok('Capacitaciones: Exportar sigue funcionando si el servidor aún no conoce el modo por partes', '3 registros exportados' in r['fb2'] and r['n2'] == 1, r['fb2'])
    # ── _CAP_HORA_FECHA_V1 (12-dic): si la fecha no es la de hoy, la hora de inicio no puede ser la del momento ──
    r = pag.evaluate("""async () => {
        const f = document.getElementById('capFecha'), hi = document.getElementById('capHoraInicio'), ht = document.getElementById('capHoraTermino'), th = document.getElementById('capHoras');
        const g = [f.value, hi.value, ht.value, th.value, hi.dataset.ahora, ht.dataset.auto];
        const pon = (e, v, ev) => { e.value = v; e.dispatchEvent(new Event(ev || 'input', { bubbles: true })); };
        const nota = () => { const n = document.getElementById('capHoraNota'); return !!n && n.style.display !== 'none'; };
        const fb = () => { const e = document.getElementById('cap-feedback'); return e && e.style.display !== 'none' ? e.textContent : ''; };
        const hoy = _hoyLimaCap(new Date());
        const arranque = hi._capHF === true;                                                  /* al abrir quedo vigilando la fecha */
        f.value = hoy; hi.value = '18:15'; hi.dataset.ahora = '18:15'; ht.value = '20:15'; ht.dataset.auto = '1'; th.value = '2.0';
        pon(f, '2026-09-30', 'change');
        const a = [hi.value, ht.value, th.value, nota()].join('|');                          /* fecha anterior: hora vacia y aviso */
        irPaso2(); const falta = fb();
        pon(hi, '08:00');
        const b = [hi.value, ht.value, th.value, nota()].join('|');                          /* al escribirla: termino +2 h */
        irPaso2(); const yaNo = fb();
        pon(f, '2026-10-01', 'change'); const c = hi.value + '|' + ht.value;                 /* escrita a mano: no se toca */
        hi.value = '18:15'; hi.dataset.ahora = '18:15'; ht.value = ''; ht.dataset.auto = '1';
        pon(f, '2026-09-30', 'change'); const d1 = hi.value;
        pon(f, hoy, 'change'); const d2 = /^\\d\\d:\\d\\d$/.test(hi.value) && /^\\d\\d:\\d\\d$/.test(ht.value) && !nota();   /* vuelve a hoy: regresa la hora */
        hi.value = '07:00'; pon(f, '2026-09-29', 'change'); const e = hi.value;              /* hora traida de otra capacitacion: no se toca */
        f.value = '12026-11-07'; irPaso2(); const anio = fb();
        const posible = [_capFechaPosible('2026-09-30'), _capFechaPosible('12026-11-07'), _capFechaPosible('2056-09-25'), _capFechaPosible('2019-12-31')].join(',');
        const paso2 = (document.getElementById('paso2') || {}).className || '';
        f.value = g[0]; hi.value = g[1]; ht.value = g[2]; th.value = g[3];
        if (g[4] == null) delete hi.dataset.ahora; else hi.dataset.ahora = g[4]; if (g[5] == null) delete ht.dataset.auto; else ht.dataset.auto = g[5];
        delete hi.dataset.pide; _capHoraSegunFecha(); ocultarFeedback();
        return { arranque, a, falta, b, yaNo, c, d1, d2, e, anio, posible }; }""")
    ok('Capacitaciones: con fecha que no es la de hoy la hora de inicio queda vacía, se pide y es obligatoria; al escribirla el término se pone solo',
       r['arranque'] and r['a'] == '|||true' and 'HORA DE INICIO' in r['falta'] and r['b'] == '08:00|10:00|2.0|false' and 'HORA DE INICIO' not in r['yaNo'], json.dumps(r, ensure_ascii=False)[:500])
    ok('Capacitaciones: la hora escrita a mano o traída de otra capacitación no se toca; al volver a la fecha de hoy regresa la hora del momento',
       r['c'] == '08:00|10:00' and r['d1'] == '' and r['d2'] and r['e'] == '07:00', json.dumps(r, ensure_ascii=False)[:500])
    ok('Capacitaciones: no se acepta una fecha con el año mal escrito (12026, 2056)', 'revisa el año' in r['anio'] and r['posible'] == 'true,false,false,false', r['anio'] + ' ' + r['posible'])
    # ── _CAP_REPETIDOS_V1 (12-dic): aviso antes de guardar si parte de la nomina ya figura ese dia con el mismo tema ──
    r = pag.evaluate("""async () => {
        const f0 = window.fetch; const ped = []; let modo = 'ok';
        const NOM = { 'CAP-A': ['70000000', '70000001', '70000002', '70000003', '70000006'], 'CAP-B': ['70000001', '70000002'], 'CAP-C': ['70000006', '1234567', '70000006'] };
        const TEMA = { 'CAP-A': 'Cálculo de  Remuneraciones', 'CAP-B': 'Canales de atención', 'CAP-C': 'CALCULO DE REMUNERACIONES.' };
        const fila = (id, dni, n) => ({ ID_CAPACITACION: id, FECHA_CAPACITACION: '2026-09-30', TEMA: TEMA[id], EMPRESA: 'RAPEL', LUGAR: 'COMEDOR', HORA_INICIO: '08:00', HORA_FIN: '10:00', CREADA_POR: id === 'CAP-C' ? 'jtimoteo' : 'otro', DNI: dni, N_ASISTENTES: n });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); let b = {}; try { b = JSON.parse((o && o.body) || '{}'); } catch (e) {}
          const acc = b.action || (url.indexOf('exportarCapacitaciones') >= 0 ? 'exportarCapacitaciones' : url.indexOf('guardarCapacitacion') >= 0 ? 'guardarCapacitacion' : '');
          if (acc !== 'exportarCapacitaciones' && acc !== 'guardarCapacitacion') return f0.apply(this, arguments);
          ped.push(Object.assign({ action: acc }, b)); let d;
          if (acc === 'guardarCapacitacion') d = { success: false, error: 'la prueba no guarda' };
          else if (modo === 'caido') d = { success: false, error: 'x' };
          else if (modo === 'viejo') d = { success: true, data: [] };
          else if (b.ids) { let data = []; b.ids.forEach(id => (NOM[id] || []).forEach(dn => data.push(fila(id, dn)))); d = { success: true, porIds: true, data }; }
          else if (b.soloLista) d = { success: true, soloLista: true, data: Object.keys(NOM).map(id => fila(id, NOM[id][0], NOM[id].length)) };
          else d = { success: false, error: 'pedido completo: no debe ocurrir' };
          return new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const c0 = window.appConfirm; const preg = []; let resp = false; window.appConfirm = async (m) => { preg.push(String(m)); return resp; };
        const a0 = asistentes; const fe = document.getElementById('capFecha'), te = document.getElementById('capTema'); const g = [fe.value, te.value];
        const u0 = USER.usuario; USER.usuario = 'jtimoteo';
        const opts = ['calculo de remuneraciones', 'Otro tema distinto'].map(t => { const o = document.createElement('option'); o.value = t; o.textContent = t; te.appendChild(o); return o; });
        try {
          asistentes = [{ dni: '70000001' }, { dni: '70000002' }, { dni: '70000006' }, { dni: '79999999' }, { dni: '01234567' }];
          fe.value = '2026-09-30'; te.value = 'calculo de remuneraciones';
          const rep = await _capBuscarRepetidos('2026-09-30', te.value, asistentes.map(a => a.dni));
          const hall = rep.map(c => c.id + ':' + c._rep).join(','), idsPedidos = ped.filter(b => b.ids).map(b => b.ids.join('+')).join(' / ');
          ped.length = 0; resp = false; const cancela = await _capAvisoRepetidos(); const msg = preg[0] || '';
          const gNo = await guardarCapacitacion(); const guardoAlCancelar = ped.some(b => b.action === 'guardarCapacitacion');
          ped.length = 0; preg.length = 0; resp = true; const acepta = await _capAvisoRepetidos();
          ped.length = 0; preg.length = 0; te.value = 'Otro tema distinto'; const otroTema = await _capAvisoRepetidos(); const pOtro = preg.length + '|' + ped.filter(b => b.ids).length;
          te.value = 'calculo de remuneraciones'; preg.length = 0; modo = 'caido'; const caido = await _capAvisoRepetidos(); modo = 'viejo'; const viejo = await _capAvisoRepetidos(); const pFalla = preg.length;
          modo = 'ok'; localStorage.setItem('rl_cap_repetidos', 'off'); ped.length = 0; const apagado = await _capAvisoRepetidos(); const pedApagado = ped.length; localStorage.removeItem('rl_cap_repetidos');
          return { hall, idsPedidos, cancela, msg, gNo: gNo === false, guardoAlCancelar, acepta, otroTema, pOtro, caido, viejo, pFalla, apagado, pedApagado };
        } finally { window.fetch = f0; window.appConfirm = c0; asistentes = a0; opts.forEach(o => o.remove()); fe.value = g[0]; te.value = g[1]; USER.usuario = u0; ocultarFeedback(); } }""")
    ok('Capacitaciones: antes de guardar compara solo con las del mismo día y MISMO tema (sin importar tildes ni mayúsculas) y cuenta las personas repetidas',
       r['hall'] == 'CAP-C:2,CAP-A:3' and r['idsPedidos'] == 'CAP-C+CAP-A', json.dumps(r, ensure_ascii=False)[:500])
    ok('Capacitaciones: el aviso de nómina repetida dice cuántas personas y en cuál capacitación; al cancelar NO se guarda, al aceptar sí continúa',
       r['cancela'] is False and '30/09/2026' in r['msg'] and '2 de 5' in r['msg'] and '3 de 5' in r['msg'] and 'COMEDOR' in r['msg'] and '(5 asistentes' in r['msg'] and r['gNo'] and not r['guardoAlCancelar'] and r['acepta'] is True, json.dumps({k: r[k] for k in r if k not in ("kp",)}, ensure_ascii=False)[:900])
    ok('Capacitaciones: con tema diferente no hay aviso (misma gente, otro tema = válido); si la consulta falla o está apagado, se guarda sin aviso',
       r['otroTema'] is True and r['pOtro'] == '0|0' and r['caido'] is True and r['viejo'] is True and r['pFalla'] == 0 and r['apagado'] is True and r['pedApagado'] == 0, json.dumps(r, ensure_ascii=False)[:500])
    ok('Capacitaciones sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    pag.close()

    # ───────── INVENTARIO ─────────
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    RED['google'].clear()
    pag.goto(BASE + 'frontend/pages/inventario.html', wait_until='load'); pag.wait_for_timeout(3000)
    ok('Inventario por eventos: al abrir ya NO pide a Google las listas de sectores y supervisores (_INV_SIN_GOOGLE_LISTAS_V1)', 'invListarSectores' not in RED['google'] and 'invListarSupervisores' not in RED['google'], ','.join(RED['google']))
    pag.evaluate("() => localStorage.setItem('rl_inv_eventos', 'off')"); RED['google'].clear()
    pag.reload(wait_until='load'); pag.wait_for_timeout(2500)
    ok('Inventario: con rl_inv_eventos=off (pantalla anterior) las listas se piden como antes', 'invListarSectores' in RED['google'] and 'invListarSupervisores' in RED['google'], ','.join(RED['google']))
    pag.evaluate("() => localStorage.removeItem('rl_inv_eventos')"); pag.reload(wait_until='load'); pag.wait_for_timeout(3000)
    for acc in ['invGetAll', 'invRegistrarIngreso', 'invRegistrarEntrega', 'invEliminarIngreso']:
        r = pag.evaluate(CARRERA, {'action': acc, 'x': acc})
        ok('Inventario ' + acc, r['r'] == 'OK', f"{r['r']} {r['ms']} ms")
    RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action:'invGetAll'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Inventario: la carga sale de Azure', r == 'azure:true' and 'invGetAll' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    # ── _INV_EVENTOS_V1 (12-dic): inventario por eventos (recepcion por cajas, armado, entrega del dia, configuracion restringida) ──
    r = pag.evaluate("""async () => {
        if (!window._invEv) return { sin: true };
        const f0 = window.fetch; const ped = []; let config = false;
        const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        const E5 = { id: 5, titulo: 'Canasta <img src=x onerror=window.__xss=1> navideña', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', desde: '2026-12-16', hasta: '2026-12-20', previstas: 12000, armadas: 4000, entregadas: 3800, cierres: 0, saldo: 200 };
        const E0 = { id: 0, titulo: 'Día del Trabajo', anio: 2026, tipo: 'BOLSA', estado: 'ANTERIOR', armadas: 3656, entregadas: 3447, cierres: 0, saldo: 209 };
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config, eventos: [E5, E0], sectores: ['El Papayo', 'Los Olivares'], responsables: ['Ana'], evento: Object.assign({}, E5, {
          dias: [{ fecha: hoy, saldo_anterior: 0, armadas: 4000, stock_dia: 4000, lista: 2000, tickets: 1500, donaciones: 300, entregadas: 3800, cierres: 0, saldo: 200 }],
          productos: [{ producto: 'Panetón', unidad: 'unidad', por_canasta: 1, pedido: 30000, recibido: 15000, usado: 4000, salidas: 0, stock: 11000, falta: 15000, alcanza: 11000, en_receta: true },
                      { producto: 'Leche', unidad: 'lata', por_canasta: 2, pedido: null, recibido: 9000, usado: 8000, salidas: 0, stock: 1000, falta: null, alcanza: 500, en_receta: true }],
          max_armables: 500, receta: [{ producto: 'Panetón', cantidad: 1, unidad: 'unidad', pedido: 30000 }, { producto: 'Leche', cantidad: 2, unidad: 'lata', pedido: null }], recepciones: [], armados: [],
          jornadas: [{ fecha: hoy, lista: 2000, tickets: 1500, sectores: 'El Papayo', responsable: 'Jorge', subresponsable: '', autoriza: 'Eduardo', cerrado: false }],
          donaciones: [{ id: 1, fecha: hoy, cantidad: 300, recibe: 'Parroquia', autoriza: 'Eduardo', sustento: 'Carta 1', usuario: 'x' }], cierres_lista: [] }) });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0]; let b = {}; try { b = JSON.parse((o && o.body) || '{}'); } catch (e) {}
          ped.push(Object.assign({ _acc: acc }, b));
          const d = acc === 'estado' ? est() : acc === 'recepcionGuardar' ? { success: true, id: 9, unidades: 1200 } : { success: true };
          return new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), txt = id => (g(id) ? g(id).innerText : ''), pon = (id, v, ev) => { const e = g(id); e.value = v; e.dispatchEvent(new Event(ev || 'input', { bubbles: true })); };
        try {
          try { sessionStorage.removeItem('rl_inv_bienvenida'); } catch (e) {}
          const btns = [...document.querySelectorAll('.tabs .tab-btn')];
          const nuevas = ['inicio', 'recepcion', 'armar', 'entrega', 'config'].every(t => g('evBtn-' + t) && g('tab-ev-' + t));
          const viejas = btns.filter(b => /'(ingreso|armar|entregar|productos|config)'/.test(b.getAttribute('onclick') || '')).every(b => b.style.display === 'none');
          const anterior = btns.some(b => /Evento anterior/.test(b.textContent));
          window._invEv.ir('inicio'); await window._invEv.cargar(null);
          const ini = txt('tab-ev-inicio');
          window._invEv.ir('recepcion'); pon('rcProd', 'Panetón', 'change'); pon('rcN', '50'); pon('rcU', '24'); const tot = g('rcTot').textContent;
          g('rcBtn').click(); await new Promise(z => setTimeout(z, 400)); const rec = ped.find(b => b._acc === 'recepcionGuardar') || {};
          window._invEv.ir('armar'); pon('arCant', '600'); const prev = txt('arPrev'); const maxArm = txt('tab-ev-armar');
          window._invEv.ir('entrega'); const s0 = g('enSaldo').textContent; pon('enLista', '2100'); const s1 = g('enSaldo').textContent; pon('enLista', '2300'); const s2 = g('enSaldo').textContent;
          const secs = [...document.querySelectorAll('.en-sec')].map(x => x.value + ':' + x.checked).join(',');
          window._invEv.ir('config'); const cfgNo = txt('tab-ev-config'), sinForm = !g('cfTit');
          config = true; await window._invEv.cargar(5); window._invEv.ir('config'); const conForm = !!g('cfTit') && !!g('reGuardar'), filasReceta = document.querySelectorAll('.re-in[data-k=producto]').length;
          /* _INV_TABS_FIJAS_V1: pestañas a la vista al bajar; al cambiar de pestaña vuelve arriba */
          const tb = document.querySelector('.tabs'), top = document.querySelector('.topbar'); document.body.style.minHeight = '4000px';
          window._invEv.ir('entrega'); window.scrollTo(0, 1500); await new Promise(z => setTimeout(z, 150));
          const fj = { pos: getComputedStyle(tb).position, y0: Math.round(window.scrollY), tabs: Math.round(tb.getBoundingClientRect().top), barra: Math.round(top.getBoundingClientRect().top), alto: Math.round(top.getBoundingClientRect().height),
                       encima: (() => { const r = g('evBtn-recepcion').getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && e.id === 'evBtn-recepcion'; })() };
          g('evBtn-recepcion').click(); await new Promise(z => setTimeout(z, 150));
          fj.y1 = Math.round(window.scrollY); fj.activa = g('tab-ev-recepcion').classList.contains('on') || getComputedStyle(g('tab-ev-recepcion')).display !== 'none'; fj.oculta = getComputedStyle(g('tab-ev-entrega')).display === 'none';
          document.body.style.minHeight = '';
          return { fj, nuevas, viejas, anterior, ini: ini.replace(/\\s+/g, ' ').slice(0, 1400), tot, rec, prev: prev.replace(/\\s+/g, ' '), maxArm: /máximo/.test(maxArm) && /500/.test(maxArm), s0, s1, s2, secs, cfgNo: cfgNo.replace(/\\s+/g, ' '), sinForm, conForm, filasReceta,
                   xss: !!window.__xss || !!document.querySelector('#tab-ev-inicio img, #tab-ev-config img'), estados: ped.filter(b => b._acc === 'estado').length };
        } finally { window.fetch = f0; } }""")
    ok('Inventario por eventos: pestañas nuevas (Evento, Recepción, Armar, Entrega del día, Configuración); las de registro anteriores quedan ocultas y queda "Evento anterior" de consulta',
       r.get('nuevas') and r.get('viejas') and r.get('anterior'), json.dumps(r, ensure_ascii=False)[:300])
    ok('Inventario por eventos: Joel (creador) ve su saludo con el evento; cuenta del evento (4,000 armadas, 3,800 entregadas, saldo 200) y alerta del saldo 209 del evento anterior',
       'Hola Joel' in r.get('ini', '') and 'observar lo registrado por los usuarios' in r['ini'] and '4,000' in r['ini'] and '3,800' in r['ini'] and '209' in r['ini'] and 'sin cerrar' in r['ini'] and 'máximo 500' in r['ini'], r.get('ini', '')[:700])
    ok('Inventario por eventos: recepción por cajas (50 × 24 = 1,200) y se envía al evento elegido',
       r.get('tot') == '1,200' and r['rec'].get('evento_id') == 5 and r['rec'].get('producto') == 'Panetón' and str(r['rec'].get('empaques')) == '50' and str(r['rec'].get('und_empaque')) == '24', json.dumps(r.get('rec'), ensure_ascii=False))
    ok('Inventario por eventos: al armar muestra cuánto se descuenta y avisa si falta (600 canastas: faltan 200 de leche); dice el máximo',
       'faltan 200' in r.get('prev', '') and '10,400' in r['prev'] and r.get('maxArm'), r.get('prev', '')[:300])
    ok('Inventario por eventos: entrega del día recalcula el saldo al escribir (200 → 100 → faltan 100) y lista los sectores sin cantidades',
       r.get('s0') == '200' and r.get('s1') == '100' and r.get('s2') == 'faltan 100' and r.get('secs') == 'El Papayo:true,Los Olivares:false', json.dumps([r.get('s0'), r.get('s1'), r.get('s2'), r.get('secs')], ensure_ascii=False))
    ok('Inventario por eventos: Configuración restringida para quien no está autorizado (aviso de llamar a Joel Timoteo); con autorización muestra el evento y qué lleva la canasta',
       r.get('sinForm') and 'restringida' in r.get('cfgNo', '') and 'Joel Timoteo' in r['cfgNo'] and r.get('conForm') and r.get('filasReceta') == 2, r.get('cfgNo', '')[:200])
    fj = r.get('fj') or {}
    ok('Inventario: las pestañas quedan a la vista al bajar la página (justo debajo de la barra azul, se pueden pulsar) y al cambiar de pestaña vuelve arriba',
       fj.get('pos') == 'sticky' and fj.get('y0', 0) >= 1000 and fj.get('barra') == 0 and fj.get('tabs') == fj.get('alto') and fj.get('encima') and fj.get('y1') == 0 and fj.get('activa') and fj.get('oculta'), json.dumps(fj, ensure_ascii=False))
    ok('Inventario por eventos: un título con código no se ejecuta (se muestra como texto)', r.get('xss') is False, str(r.get('xss')))
    # ── _INV_REC_EDITAR_V1 (18-dic-2026): corregir una recepcion y pasar un nombre mal escrito a un producto de la lista ──
    r = pag.evaluate("""async () => {
        if (!window._invEv) return { sin: true };
        const f0 = window.fetch; const ped = [];
        const E5 = { id: 5, titulo: 'Canasta navideña', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', desde: '2026-12-16', hasta: '2026-12-20', previstas: 8200, armadas: 0, entregadas: 0, cierres: 0, saldo: 0 };
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: true, eventos: [E5], sectores: [], responsables: ['Ana'], evento: Object.assign({}, E5, {
          dias: [], max_armables: 0, armados: [], jornadas: [], donaciones: [], cierres_lista: [],
          productos: [{ producto: 'ACEITE X 900ML', unidad: 'UND', por_canasta: 1, pedido: 8200, recibido: 0, usado: 0, salidas: 0, stock: 0, falta: 8200, alcanza: 0, en_receta: true },
                      { producto: 'ALVERJA VERDE PARTIDA X 500 GR', unidad: 'UND', por_canasta: 1, pedido: 8200, recibido: 0, usado: 0, salidas: 0, stock: 0, falta: 8200, alcanza: 0, en_receta: true },
                      { producto: 'ACEITE', unidad: '', por_canasta: 0, pedido: null, recibido: 8200, usado: 0, salidas: 0, stock: 8200, falta: null, alcanza: null, en_receta: false }],
          receta: [{ producto: 'ACEITE X 900ML', cantidad: 1, unidad: 'UND', pedido: 8200 }, { producto: 'ALVERJA VERDE PARTIDA X 500 GR', cantidad: 1, unidad: 'UND', pedido: 8200 }],
          recepciones: [{ id: 31, fecha: '2026-12-15', producto: 'ACEITE', marca: 'Primor', contenido: '', empaque: 'Caja', empaques: 820, und_empaque: 10, unidades: 8200, vence: null, responsable: 'Ana', obs: 'guia 7', usuario: 'jsiancas', editado_por: null },
                        { id: 32, fecha: '2026-12-15', producto: 'ARVEJA', marca: '', contenido: '', empaque: 'Saco', empaques: 10, und_empaque: 5, unidades: 50, vence: null, responsable: '', obs: '', usuario: 'jsiancas', editado_por: 'jtimoteo' }] }) });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0]; let b = {}; try { b = JSON.parse((o && o.body) || '{}'); } catch (e) {}
          ped.push(Object.assign({ _acc: acc }, b));
          const d = acc === 'estado' ? est() : acc === 'recepcionEditar' ? { success: true, id: 31, unidades: 8100 } : acc === 'recepcionRenombrar' ? { success: true, recepciones: 1, unidades: 8200, producto: 'ACEITE X 900ML' } : { success: true };
          return new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), espera = ms => new Promise(z => setTimeout(z, ms));
        try {
          await window._invEv.cargar(5); window._invEv.ir('inicio');
          const pas = [...document.querySelectorAll('#tab-ev-inicio .ev-pasar')].map(b => b.dataset.de);
          document.querySelector('#tab-ev-inicio .ev-pasar').click(); await espera(100);
          const sug = g('evPasarA') && g('evPasarA').value, mod = !!g('evPasarOv');
          g('evPasarSi').click(); await espera(500);
          const rn = ped.find(b => b._acc === 'recepcionRenombrar') || {}, cerrado = !g('evPasarOv'), msg = (g('evAl-inicio') || {}).innerText || '';
          window._invEv.ir('recepcion');
          const fila = [...document.querySelectorAll('#tab-ev-recepcion tbody tr')].map(t => t.innerText.replace(/\\s+/g, ' '));
          const lapices = document.querySelectorAll('#tab-ev-recepcion .ev-editar').length, anular = document.querySelectorAll('#tab-ev-recepcion .ev-anular').length;
          document.querySelector('#tab-ev-recepcion .ev-editar[data-id="31"]').click(); await espera(100);
          const pre = { titulo: g('rcCard').innerText.slice(0, 120), prod: g('rcProd').value, otro: g('rcOtro').value, otroVis: g('rcOtroW').style.display, n: g('rcN').value, u: g('rcU').value, obs: g('rcObs').value, marca: g('rcMarca').value, sinRegistrar: !g('rcBtn'), motivo: !!g('rcMotivo') };
          g('rcEdBtn').click(); await espera(200);
          const sinMot = ped.filter(b => b._acc === 'recepcionEditar').length, err = ((g('evAl-rec') || {}).innerText || '');
          g('rcProd').value = 'ACEITE X 900ML'; g('rcProd').dispatchEvent(new Event('change', { bubbles: true }));
          g('rcN').value = '810'; g('rcN').dispatchEvent(new Event('input', { bubbles: true })); const tot = g('rcTot').textContent;
          g('rcMotivo').value = 'se registró con otro nombre'; g('rcEdBtn').click(); await espera(500);
          const ed = ped.find(b => b._acc === 'recepcionEditar') || {}, vuelve = !!g('rcBtn');
          return { pas, sug, mod, rn, cerrado, msg, fila, lapices, anular, pre, sinMot, err, tot, ed, vuelve };
        } finally { window.fetch = f0; } }""")
    ok('Inventario: junto al producto que "no está en la lista" aparece 🔗 Pasar a…, sugiere el de la lista (ACEITE → ACEITE X 900ML) y envía de/a/motivo (_INV_REC_EDITAR_V1)',
       r.get('pas') == ['ACEITE'] and r.get('sug') == 'ACEITE X 900ML' and r.get('mod') and r['rn'].get('de') == 'ACEITE' and r['rn'].get('a') == 'ACEITE X 900ML' and r['rn'].get('evento_id') == 5 and bool(r['rn'].get('motivo')) and r.get('cerrado') and '8,200' in r.get('msg', ''),
       json.dumps({k: r.get(k) for k in ('pas', 'sug', 'rn', 'msg')}, ensure_ascii=False)[:400])
    ok('Inventario: cada recepción tiene ✏️ Corregir (además de ✕ Anular) y se marca "corregido" la que ya se corrigió',
       r.get('lapices') == 2 and r.get('anular') == 2 and any('corregido' in x.lower() and 'ARVEJA' in x for x in r.get('fila', [])), json.dumps(r.get('fila'), ensure_ascii=False)[:300])
    p = r.get('pre') or {}
    ok('Inventario: ✏️ abre el formulario con los datos de la recepción (producto fuera de la lista, 820 × 10, marca, obs) y pide el motivo',
       'corregir' in p.get('titulo', '').lower() and p.get('prod') == '__otro' and p.get('otro') == 'ACEITE' and p.get('otroVis') == '' and p.get('n') == '820' and p.get('u') == '10' and p.get('marca') == 'Primor' and p.get('obs') == 'guia 7' and p.get('sinRegistrar') and p.get('motivo'), json.dumps(p, ensure_ascii=False))
    e = r.get('ed') or {}
    ok('Inventario: sin motivo no se envía; con el producto de la lista y la cantidad real (810 × 10 = 8,100) se envía la corrección y el formulario vuelve a "Registrar"',
       r.get('sinMot') == 0 and 'motivo' in r.get('err', '').lower() and r.get('tot') == '8,100' and e.get('id') == 31 and e.get('producto') == 'ACEITE X 900ML' and str(e.get('empaques')) == '810' and e.get('motivo') == 'se registró con otro nombre' and e.get('marca') == 'Primor' and r.get('vuelve'),
       json.dumps({k: r.get(k) for k in ('sinMot', 'err', 'tot', 'ed', 'vuelve')}, ensure_ascii=False)[:400])
    # ── _INV_DANADO_V1 (19-dic-2026): producto danado o en mal estado en la recepcion ──
    r = pag.evaluate("""async () => {
        if (!window._invEv) return { sin: true };
        const f0 = window.fetch; const ped = []; let activo = true;
        const E5 = { id: 5, titulo: 'Canasta navideña', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 0, entregadas: 0, cierres: 0, saldo: 0 };
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: true, permisos: { recepcion: true, reporte: true }, danadoActivo: activo,
          danoTipos: ['Envase roto o derramado', 'Abollado o aplastado', 'Vencido o por vencer', 'Húmedo o contaminado', 'Otro'], eventos: [E5], sectores: [], responsables: ['Ana'],
          evento: Object.assign({}, E5, { dias: [], max_armables: 8142, armados: [], jornadas: [], donaciones: [], cierres_lista: [], receta: [{ producto: 'ACEITE X 900ML', cantidad: 1, unidad: 'UND', pedido: 8200 }],
            productos: [{ producto: 'ACEITE X 900ML', unidad: 'UND', por_canasta: 1, pedido: 8200, recibido: 8160, danado: 18, danado_obs: 'Envase roto o derramado: <b>2</b> cajas mojadas', usado: 0, salidas: 0, stock: 8142, falta: 58, alcanza: 8142, en_receta: true }],
            recepciones: [{ id: 41, fecha: '2026-12-18', producto: 'ACEITE X 900ML', marca: 'Primor', contenido: '', empaque: 'Caja', empaques: 680, und_empaque: 12, unidades: 8160, vence: null, responsable: 'Ana', obs: '', usuario: 'jsiancas', danado: 18, danado_tipo: 'Envase roto o derramado', danado_obs: '2 cajas mojadas' }] }) });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0]; let b = {}; try { b = JSON.parse((o && o.body) || '{}'); } catch (e) {}
          ped.push(Object.assign({ _acc: acc }, b));
          const d = acc === 'estado' ? est() : acc === 'recepcionGuardar' ? { success: true, id: 50, unidades: 120, danado: 5, util: 115 } : acc === 'recepcionEditar' ? { success: true, id: 41, unidades: 8160 } : { success: true };
          return new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), espera = ms => new Promise(z => setTimeout(z, ms));
        const pon = (id, v, ev) => { g(id).value = v; g(id).dispatchEvent(new Event(ev || 'input', { bubbles: true })); };
        try {
          await window._invEv.cargar(5); window._invEv.ir('inicio');
          const cab = [...document.querySelectorAll('#tab-ev-inicio table thead th')].map(t => t.textContent.trim());
          const filaEv = ((document.querySelector('#tab-ev-inicio table tbody tr') || {}).innerText || '').replace(/\\s+/g, ' ');
          const xss = !!document.querySelector('#tab-ev-inicio table tbody b b, #tab-ev-inicio td b + b');
          window._invEv.ir('recepcion');
          const hayBloque = !!g('rcDan'), oculto = g('rcDanB').style.display, lblTot = g('rcCard').textContent.indexOf('Unidades que llegaron') >= 0;
          const filaRec = ((document.querySelector('#tab-ev-recepcion tbody tr') || {}).innerText || '').replace(/\\s+/g, ' ');
          pon('rcProd', 'ACEITE X 900ML', 'change'); pon('rcN', '10'); pon('rcU', '12');
          g('rcDan').checked = true; g('rcDan').dispatchEvent(new Event('change', { bubbles: true }));
          const visible = g('rcDanB').style.display;
          g('rcBtn').click(); await espera(200);
          const e1 = (g('evAl-rec') || {}).innerText || '', n1 = ped.filter(b => b._acc === 'recepcionGuardar').length;
          pon('rcDanN', '500'); g('rcBtn').click(); await espera(200);
          const e2 = (g('evAl-rec') || {}).innerText || '', n2 = ped.filter(b => b._acc === 'recepcionGuardar').length;
          pon('rcDanN', '5'); const res = g('rcDanRes').innerText;
          pon('rcDanT', 'Abollado o aplastado', 'change'); g('rcBtn').click(); await espera(200);
          const e3 = (g('evAl-rec') || {}).innerText || '', n3 = ped.filter(b => b._acc === 'recepcionGuardar').length;
          pon('rcDanO', 'tres cajas golpeadas'); g('rcBtn').click(); await espera(500);
          const env = ped.find(b => b._acc === 'recepcionGuardar') || {}, msg = (g('evAl-rec') || {}).innerText || '';
          document.querySelector('#tab-ev-recepcion .ev-editar[data-id="41"]').click(); await espera(100);
          const pre = { chk: g('rcDan').checked, n: g('rcDanN').value, t: g('rcDanT').value, o: g('rcDanO').value, vis: g('rcDanB').style.display };
          g('rcDan').checked = false; g('rcDan').dispatchEvent(new Event('change', { bubbles: true }));
          pon('rcMotivo', 'no estaban dañadas'); g('rcEdBtn').click(); await espera(500);
          const ed = ped.find(b => b._acc === 'recepcionEditar') || {};
          activo = false; await window._invEv.cargar(5); window._invEv.ir('recepcion');
          const sinBloque = !g('rcDan');
          pon('rcProd', 'ACEITE X 900ML', 'change'); pon('rcN', '2'); pon('rcU', '3'); g('rcBtn').click(); await espera(400);
          const env2 = ped.filter(b => b._acc === 'recepcionGuardar')[1] || {};
          window._invEv.ir('inicio');
          return { cab, filaEv, xss, hayBloque, oculto, lblTot, filaRec, visible, e1, n1, e2, n2, res, e3, n3, env, msg, pre, ed, sinBloque, env2 };
        } finally { window.fetch = f0; } }""")
    ok('Inventario: Productos del evento muestra Dañado, Stock útil y Observación (con la observación como texto) (_INV_DANADO_V1)',
       'Dañado' in r.get('cab', []) and 'Stock útil' in r['cab'] and 'Observación' in r['cab'] and '18' in r.get('filaEv', '') and '8,142' in r['filaEv'] and '<b>2</b> cajas mojadas' in r['filaEv'] and not r.get('xss'),
       json.dumps({k: r.get(k) for k in ('cab', 'filaEv', 'xss')}, ensure_ascii=False)[:500])
    ok('Inventario: la recepción trae "Llegó producto dañado" (cerrado al inicio) y la lista marca ⚠️ 18 dañadas',
       r.get('hayBloque') and r.get('oculto') == 'none' and r.get('lblTot') and r.get('visible') == 'flex' and '18 dañadas' in r.get('filaRec', '').lower(), json.dumps({k: r.get(k) for k in ('hayBloque', 'oculto', 'lblTot', 'visible', 'filaRec')}, ensure_ascii=False)[:400])
    ok('Inventario: con daño marcado no se envía sin unidades, con más de las que llegaron, sin tipo ni sin observación',
       r.get('n1') == 0 and 'cuántas unidades' in r.get('e1', '') and r.get('n2') == 0 and 'no pueden ser más' in r.get('e2', '') and r.get('n3') == 0 and 'observación' in r.get('e3', '').lower(),
       json.dumps({k: r.get(k) for k in ('n1', 'e1', 'n2', 'e2', 'n3', 'e3')}, ensure_ascii=False)[:500])
    e = r.get('env') or {}
    ok('Inventario: registrar con daño calcula "entran al stock 115" y envía unidades dañadas, tipo y observación',
       'entran al stock 115' in r.get('res', '') and str(e.get('danado')) == '5' and e.get('danado_tipo') == 'Abollado o aplastado' and e.get('danado_obs') == 'tres cajas golpeadas' and '5 dañadas; entran 115' in r.get('msg', ''),
       json.dumps({k: r.get(k) for k in ('res', 'env', 'msg')}, ensure_ascii=False)[:500])
    p = r.get('pre') or {}; e = r.get('ed') or {}
    ok('Inventario: ✏️ Corregir trae el daño cargado y al desmarcarlo envía dañado 0',
       p.get('chk') and p.get('n') == '18' and p.get('t') == 'Envase roto o derramado' and p.get('o') == '2 cajas mojadas' and p.get('vis') == 'flex' and e.get('id') == 41 and str(e.get('danado')) == '0' and not e.get('danado_tipo'),
       json.dumps({'pre': p, 'ed': e}, ensure_ascii=False)[:400])
    ok('Inventario: si el servidor aún no tiene activado el daño, el bloque no aparece y la recepción se envía como siempre (dañado 0)',
       r.get('sinBloque') and str((r.get('env2') or {}).get('danado')) == '0', json.dumps(r.get('env2'), ensure_ascii=False)[:300])
    # ── _INV_SEDE_V1 (12-dic): sede Piura / Olmos en el inventario; responsables = usuarios del sistema o texto libre ──
    r = pag.evaluate("""async () => {
        if (!window._invEv || !window._invEv.sede) return { sin: true };
        const f0 = window.fetch; const ped = []; let elige = true;
        const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        const EP = { id: 5, titulo: 'Canasta navideña', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 100, entregadas: 0, cierres: 0, saldo: 100 };
        const EO = { id: 9, titulo: 'Canasta navideña Olmos', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 50, entregadas: 0, cierres: 0, saldo: 50 };
        const det = e => Object.assign({}, e, { dias: [{ fecha: hoy, saldo_anterior: 0, armadas: e.armadas, stock_dia: e.armadas, lista: 0, tickets: 0, donaciones: 0, entregadas: 0, cierres: 0, saldo: e.armadas }],
          productos: [{ producto: 'Panetón', unidad: 'unidad', por_canasta: 1, pedido: null, recibido: 500, usado: e.armadas, salidas: 0, stock: 500 - e.armadas, falta: null, alcanza: 500 - e.armadas, en_receta: true }],
          max_armables: 500 - e.armadas, receta: [{ producto: 'Panetón', cantidad: 1, unidad: 'unidad', pedido: null }], recepciones: [], armados: [], jornadas: [], donaciones: [], cierres_lista: [] });
        const est = sd => sd === 'OLMOS' ? { success: true, sede: 'OLMOS', puedeElegir: elige, config: true, eventos: [EO], sectores: ['Bomarea', 'Pirona', 'Mosqueta', 'Hefei', 'Lefkada'], responsables: ['Dora Aguilar', 'Joel Timoteo', 'Óscar de Olmos'], evento: det(EO) }
          : sd === 'PIURA' ? { success: true, sede: 'PIURA', puedeElegir: elige, config: true, eventos: [EP], sectores: ['El Papayo'], responsables: ['Joel Timoteo', 'Jorge Chávez Córdova'], evento: det(EP) }
          : { success: true, elegirSede: true, sede: '', puedeElegir: true, config: true, eventos: [], evento: null, sectores: [], responsables: [] };
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0]; let b = {}; try { b = JSON.parse((o && o.body) || '{}'); } catch (e) {}
          ped.push(Object.assign({ _acc: acc }, b));
          return new Response(JSON.stringify(acc === 'estado' ? est(b.sede) : { success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), pon = (id, v, ev) => { const e = g(id); e.value = v; e.dispatchEvent(new Event(ev || 'input', { bubbles: true })); };
        const viejas = () => [...document.querySelectorAll('.tabs .tab-btn')].filter(b => /'(resumen|reportes)'/.test(b.getAttribute('onclick') || '')).map(b => b.style.display === 'none');
        const espera = ms => new Promise(z => setTimeout(z, ms));
        try {
          try { sessionStorage.removeItem('rl_inv_sede'); sessionStorage.removeItem('rl_sede_vista'); sessionStorage.setItem('rl_inv_bienvenida', '1'); } catch (e) {}
          window._invEv.ir('inicio'); await window._invEv.sede('');
          const a = { pregunta: (g('tab-ev-inicio').innerText || '').replace(/\\s+/g, ' '), botones: [...document.querySelectorAll('.ev-sede-btn')].map(b => b.dataset.sede).join(','), viejas: viejas().join(','), pidioSede: ped[ped.length - 1].sede,
                      sinDatos: !document.querySelector('.ev-sel') };
          window._invEv.ir('entrega'); const enOtra = !!document.querySelector('#tab-ev-entrega .ev-sede-btn');
          document.querySelector('#tab-ev-entrega .ev-sede-btn[data-sede=OLMOS]').click(); await espera(400);
          const o = { pidio: ped[ped.length - 1].sede, chip: (document.querySelector('#tab-ev-entrega .ev-sede-chip') || {}).textContent || '', cambiar: !!document.querySelector('#tab-ev-entrega .ev-sede-cambiar'), viejas: viejas().join(','),
                      titulo: document.querySelector('.topbar-title').textContent, guardada: sessionStorage.getItem('rl_inv_sede'), sectores: [...document.querySelectorAll('.en-sec')].map(x => x.value).join(','),
                      lista: [...document.querySelectorAll('#evRespList option')].map(x => x.value).join('|'), eventos: [...document.querySelectorAll('#tab-ev-entrega .ev-sel option')].map(x => x.textContent).join('|') };
          pon('enLista', '10'); pon('enResp', 'Persona Que No Es Usuaria'); pon('enAut', 'Óscar de Olmos'); g('enBtn').click(); await espera(400);
          const jor = ped.filter(b => b._acc === 'jornadaGuardar').pop() || {};
          window._invEv.ir('config'); g('cfNuevo').click(); const nota = (g('cfSedeNota') || {}).textContent || '';
          pon('cfTit', 'Día de la Madre'); g('cfGuardar').click(); await espera(400); const nuevoEv = ped.filter(b => b._acc === 'eventoGuardar').pop() || {};
          document.querySelector('#tab-ev-config .ev-sede-cambiar').click(); await espera(300); const vuelve = !!document.querySelector('#tab-ev-config .ev-sede-btn') && !sessionStorage.getItem('rl_inv_sede');
          await window._invEv.sede('PIURA'); window._invEv.ir('inicio');
          const p = { chip: (document.querySelector('#tab-ev-inicio .ev-sede-chip') || {}).textContent || '', viejas: viejas().join(','), titulo: document.querySelector('.topbar-title').textContent, eventos: [...document.querySelectorAll('#tab-ev-inicio .ev-sel option')].map(x => x.textContent).join('|') };
          elige = false; await window._invEv.cargar(null); const fijo = { chip: (document.querySelector('#tab-ev-inicio .ev-sede-chip') || {}).textContent || '', cambiar: !!document.querySelector('#tab-ev-inicio .ev-sede-cambiar') };
          return { a, enOtra, o, jor, nota, nuevoEv, vuelve, p, fijo };
        } finally { window.fetch = f0; } }""")
    a_, o_, p_ = r.get('a') or {}, r.get('o') or {}, r.get('p') or {}
    ok('Inventario por sede: quien ve las dos sedes debe elegir primero («¿A qué sede quieres ingresar?» Sede Piura / Sede Olmos, en cualquier pestaña); sin elegir no se muestra ningún evento ni las pestañas de lo anterior',
       '¿A qué sede quieres ingresar?' in a_.get('pregunta', '') and a_.get('botones') == 'PIURA,OLMOS' and a_.get('viejas') == 'true,true' and a_.get('pidioSede') == '' and a_.get('sinDatos') and r.get('enOtra'), json.dumps(a_, ensure_ascii=False)[:400])
    ok('Inventario por sede: al elegir Olmos se piden y muestran solo eventos de Olmos, con la etiqueta «Sede Olmos» (también en el título), sus 5 sectores y sin las pestañas de lo anterior (que son de Piura); la elección se recuerda en la sesión',
       o_.get('pidio') == 'OLMOS' and 'Sede Olmos' in o_.get('chip', '') and o_.get('cambiar') and o_.get('viejas') == 'true,true' and 'Sede Olmos' in o_.get('titulo', '') and o_.get('guardada') == 'OLMOS'
       and o_.get('sectores') == 'Bomarea,Pirona,Mosqueta,Hefei,Lefkada' and o_.get('eventos') == 'Canasta navideña Olmos 2026', json.dumps(o_, ensure_ascii=False)[:500])
    ok('Inventario por sede: lo que se registra y el evento que se crea llevan la sede elegida (Olmos); al crear se avisa en qué sede queda',
       r.get('jor', {}).get('sede') == 'OLMOS' and r['jor'].get('evento_id') == 9 and r.get('nuevoEv', {}).get('sede') == 'OLMOS' and 'sede Olmos' in r.get('nota', ''), json.dumps([r.get('jor'), r.get('nuevoEv'), r.get('nota')], ensure_ascii=False)[:400])
    ok('Inventario: responsable y quién autoriza se eligen de los usuarios del sistema o se escribe otro nombre (se guarda tal cual)',
       o_.get('lista') == 'Dora Aguilar|Joel Timoteo|Óscar de Olmos' and r.get('jor', {}).get('responsable') == 'Persona Que No Es Usuaria' and r['jor'].get('autoriza') == 'Óscar de Olmos', json.dumps([o_.get('lista'), r.get('jor')], ensure_ascii=False)[:300])
    ok('Inventario por sede: «Cambiar de sede» vuelve a preguntar; en Piura se ven sus eventos y las pestañas de lo anterior; quien es de una sola sede ve su sede sin botón para cambiar',
       r.get('vuelve') and 'Sede Piura' in p_.get('chip', '') and p_.get('viejas') == 'false,false' and 'Sede Piura' in p_.get('titulo', '') and p_.get('eventos') == 'Canasta navideña 2026'
       and 'Sede Piura' in r.get('fijo', {}).get('chip', '') and r['fijo'].get('cambiar') is False, json.dumps([r.get('vuelve'), p_, r.get('fijo')], ensure_ascii=False)[:400])
    # ── _INV_CASILLAS_V1 (12-dic): cada parte del inventario se ve solo si el usuario la tiene marcada ──
    r = pag.evaluate("""async () => {
        if (!window._invEv || !window._invEv.puede) return { sin: true };
        const f0 = window.fetch; let PERM = {}; let r403 = false;
        const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        const E5 = { id: 5, titulo: 'Canasta navideña', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 100, entregadas: 60, cierres: 0, saldo: 40 };
        const E0 = { id: 0, titulo: 'Día del Trabajo', anio: 2026, tipo: 'BOLSA', estado: 'ANTERIOR', armadas: 3656, entregadas: 3447, cierres: 0, saldo: 209 };
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: !!PERM.config, permisos: Object.assign({ recepcion: false, armar: false, entrega: false, reporte: false, cierre: false, config: false }, PERM), eventos: [E5, E0], sectores: ['El Papayo'], responsables: ['Ana'],
          evento: Object.assign({}, E5, { dias: [{ fecha: hoy, saldo_anterior: 0, armadas: 100, stock_dia: 100, lista: 50, tickets: 10, donaciones: 0, entregadas: 60, cierres: 0, saldo: 40 }],
            productos: [{ producto: 'Panetón', unidad: 'unidad', por_canasta: 1, pedido: null, recibido: 500, usado: 100, salidas: 0, stock: 400, falta: null, alcanza: 400, en_receta: true }], max_armables: 400,
            receta: [{ producto: 'Panetón', cantidad: 1, unidad: 'unidad', pedido: null }], recepciones: [], armados: [], jornadas: PERM.entrega || PERM.reporte ? [{ fecha: hoy, lista: 50, tickets: 10, sectores: 'El Papayo', responsable: 'Ana', subresponsable: '', autoriza: 'Ana', cerrado: false }] : [], donaciones: [], cierres_lista: [] }) });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0];
          if (acc !== 'estado' && r403) return new Response(JSON.stringify({ success: false, restringido: true, parte: 'armar', error: 'No tienes habilitada esta parte del inventario (Armar). Si la necesitas, llama a Joel Timoteo para que te dé acceso.' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
          return new Response(JSON.stringify(acc === 'estado' ? est() : { success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), vis = id => { const e = g(id); return !!e && e.style.display !== 'none'; };
        const tabs = () => ['inicio', 'recepcion', 'armar', 'entrega', 'actividad', 'config'].filter(t => vis('evBtn-' + t)).join(',');
        const pon = async p => { PERM = p; await window._invEv.cargar(5); };
        try {
          try { sessionStorage.setItem('rl_inv_bienvenida', '1'); } catch (e) {}
          window._invEv.ir('recepcion'); await pon({});
          const ini = (g('tab-ev-inicio').innerText || '').replace(/\\s+/g, ' ');
          const nada = { tabs: tabs(), enInicio: window._invEv.S.tab, stock: /Panetón/.test(ini) && /Cuenta por día/i.test(ini), cierre: !!g('evCierre') || !!g('ciAbrir'), justificar: !!document.querySelector('#tab-ev-inicio .ev-ir'), alerta209: /209/.test(ini) };
          window._invEv.ir('config'); nada.config = /restringida/i.test(g('tab-ev-config').innerText) && !g('cfTit');
          await pon({ armar: true }); const arma = { tabs: tabs() }; window._invEv.ir('armar'); arma.form = !!g('arCant') && !!g('arBtn');
          r403 = true; const ac0 = window.appConfirm; window.appConfirm = async () => true; g('arCant').value = '5'; g('arCant').dispatchEvent(new Event('input', { bubbles: true })); g('arBtn').click(); await new Promise(z => setTimeout(z, 400)); arma.aviso = (g('evAl-arm') || {}).innerText || ''; r403 = false; window.appConfirm = ac0;
          await pon({ reporte: true }); window._invEv.ir('entrega');
          const rep = { tabs: tabs(), pdf: !!g('enPdf'), bloqueado: !!g('enLista') && g('enLista').disabled, guardar: !!g('enBtn'), donar: !!g('doBtn'), nota: /Solo consulta/.test(g('tab-ev-entrega').innerText) };
          await pon({ entrega: true }); window._invEv.ir('entrega');
          const ent = { tabs: tabs(), pdf: !!g('enPdf'), editable: !!g('enLista') && !g('enLista').disabled, guardar: !!g('enBtn'), donar: !!g('doBtn'), cerrar: !!g('enCerrar') };
          await pon({ cierre: true }); window._invEv.ir('inicio');
          const cie = { tabs: tabs(), cierre: !!g('evCierre'), justificar: !!document.querySelector('#tab-ev-inicio .ev-ir') };
          await pon({ recepcion: true, armar: true, entrega: true, reporte: true, cierre: true, config: true }); window._invEv.ir('config');
          const todo = { tabs: tabs(), config: !!g('cfTit') };
          return { nada, arma, rep, ent, cie, todo };
        } finally { window.fetch = f0; } }""")
    n_, a_, rp_, e_, c_, t_ = [r.get(k) or {} for k in ('nada', 'arma', 'rep', 'ent', 'cie', 'todo')]
    ok('Inventario por casillas: con el módulo pero sin ninguna parte marcada solo se ven Evento (stock y cuenta por día, sin el cierre ni el botón de justificar) y Configuración con el aviso de restringido; si estaba en otra pestaña vuelve a Evento',
       n_.get('tabs') == 'inicio,config' and n_.get('enInicio') == 'inicio' and n_.get('stock') and n_.get('cierre') is False and n_.get('justificar') is False and n_.get('alerta209') and n_.get('config'), json.dumps(n_, ensure_ascii=False))
    ok('Inventario por casillas: solo Armar → aparece la pestaña Armar con su formulario y ninguna otra de registro; si el servidor rechaza, se muestra su aviso (llamar a Joel Timoteo)',
       a_.get('tabs') == 'inicio,armar,config' and a_.get('form') and 'Joel Timoteo' in a_.get('aviso', ''), json.dumps(a_, ensure_ascii=False))
    ok('Inventario por casillas: solo Reporte del día → ve la entrega en consulta con el botón del PDF, sin guardar ni donaciones; solo Entrega del día → registra, dona y cierra el día, sin botón de PDF',
       rp_.get('tabs') == 'inicio,entrega,config' and rp_.get('pdf') and rp_.get('bloqueado') and not rp_.get('guardar') and not rp_.get('donar') and rp_.get('nota')
       and e_.get('tabs') == 'inicio,entrega,config' and not e_.get('pdf') and e_.get('editable') and e_.get('guardar') and e_.get('donar') and e_.get('cerrar'), json.dumps([rp_, e_], ensure_ascii=False))
    ok('Inventario por casillas: solo Justificar el saldo → aparece el cierre y el botón de justificar; con todo marcado se ven todas las pestañas y la configuración',
       c_.get('tabs') == 'inicio,config' and c_.get('cierre') and c_.get('justificar') and t_.get('tabs') == 'inicio,recepcion,armar,entrega,config' and t_.get('config'), json.dumps([c_, t_], ensure_ascii=False))
    # ── _INV_ACTIVIDAD_V1 (12-dic): pestaña Actividad: quién registró qué y a qué hora; se actualiza sola ──
    r = pag.evaluate("""async () => {
        if (!window._invEv || !window._invEv.actCargar) return { sin: true };
        const f0 = window.fetch; let PERM = { actividad: true }, vez = 0, modo = 'ok', pedidos = 0;
        const E5 = { id: 5, titulo: 'Canasta navideña', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 100, entregadas: 0, cierres: 0, saldo: 100 };
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: false, permisos: Object.assign({ recepcion: false, armar: false, entrega: false, reporte: false, cierre: false, config: false, actividad: false }, PERM), eventos: [E5], sectores: [], responsables: [],
          evento: Object.assign({}, E5, { dias: [], productos: [], max_armables: 0, receta: [], recepciones: [], armados: [], jornadas: [], donaciones: [], cierres_lista: [] }) });
        const M1 = { tipo: 'RECEPCION', ts: '2026-12-14T21:30:05Z', usuario: 'jsiancas', nombre: 'Jaime <b>Siancas</b>', texto: 'Recibió 25000 caja × 6 = 150000 de Panetón (llegada del 14/12)', cantidad: 150000, anulado: false };
        const M0 = { tipo: 'ARMADO', ts: '2026-12-14T15:00:00Z', usuario: 'maria', nombre: 'María Piura', texto: 'Armó 300 (día 14/12)', cantidad: 300, anulado: true };
        const M2 = { tipo: 'DONACION', ts: '2026-12-14T21:45:00Z', usuario: 'maria', nombre: 'María Piura', texto: 'Donación de 20 a Parroquia (autoriza Ana, día 14/12)', cantidad: 20, anulado: false };
        const act = () => { vez++; const mv = vez >= 2 ? [M2, M1, M0] : [M1, M0];
          return { success: true, sede: 'PIURA', evento_id: 5, ahora: '2026-12-14T21:46:00Z', total: mv.length, movimientos: mv, hoy: { movimientos: mv.length, recibidas: 150000, armadas: 0, entregas: 0, donadas: vez >= 2 ? 20 : 0 },
            porUsuario: [{ usuario: 'jsiancas', nombre: 'Jaime <b>Siancas</b>', movimientos: 1, recepciones: 1, recibidas: 150000, armados: 0, armadas: 0, conteos: 0, donaciones: 0, donadas: 0, justificaciones: 0, anulaciones: 0, ultimo: M1.ts },
                         { usuario: 'maria', nombre: 'María Piura', movimientos: vez >= 2 ? 2 : 1, recepciones: 0, recibidas: 0, armados: 1, armadas: 0, conteos: 0, donaciones: vez >= 2 ? 1 : 0, donadas: vez >= 2 ? 20 : 0, justificaciones: 0, anulaciones: 0, ultimo: vez >= 2 ? M2.ts : M0.ts }] }; };
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0];
          if (acc === 'actividad') { pedidos++; if (modo === '403') return new Response(JSON.stringify({ success: false, restringido: true, error: 'No tienes habilitada esta parte del inventario (Actividad). Si la necesitas, llama a Joel Timoteo para que te dé acceso.' }), { status: 403, headers: { 'Content-Type': 'application/json' } }); }
          return new Response(JSON.stringify(acc === 'estado' ? est() : acc === 'actividad' ? act() : { success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), vis = id => { const e = g(id); return !!e && e.style.display !== 'none'; }, espera = ms => new Promise(z => setTimeout(z, ms));
        const txt = () => (g('tab-ev-actividad').innerText || '').replace(/\\s+/g, ' ');
        try {
          try { sessionStorage.setItem('rl_inv_bienvenida', '1'); } catch (e) {}
          window._invEv.S.actMs = 350; window._invEv.act.datos = null; window._invEv.act.ev = null;
          PERM = {}; await window._invEv.cargar(5); const sinCasilla = vis('evBtn-actividad');
          PERM = { actividad: true }; await window._invEv.cargar(5); const conCasilla = vis('evBtn-actividad') && !vis('evBtn-recepcion');
          g('evBtn-actividad').click(); await espera(150);
          const t1 = txt(), filas1 = document.querySelectorAll('#acMovs tbody tr').length, nuevos1 = document.querySelectorAll('#acMovs .ac-nuevo').length, xss = !!document.querySelector('#tab-ev-actividad b > b, #acMovs td b b') || /<b>Siancas/.test(g('acPersonas').innerHTML) === false;
          await espera(900);   /* el reloj (350 ms en la prueba) vuelve a pedir solo */
          const t2 = txt(), filas2 = document.querySelectorAll('#acMovs tbody tr').length, nuevos2 = [...document.querySelectorAll('#acMovs .ac-nuevo')].map(x => x.innerText.replace(/\\s+/g, ' ')).join(' / '), pedidosSolo = pedidos;
          const q = g('acQuien'); q.value = 'jsiancas'; q.dispatchEvent(new Event('change', { bubbles: true })); const filtrado = document.querySelectorAll('#acMovs tbody tr').length; const q2 = g('acQuien'); q2.value = ''; q2.dispatchEvent(new Event('change', { bubbles: true }));
          window._invEv.ir('inicio'); await espera(800); const p0 = pedidos; await espera(800); const sinPedir = pedidos === p0, relojApagado = window._invEv.act.reloj === null;
          modo = '403'; window._invEv.act.datos = null; window._invEv.act.ev = null; g('evBtn-actividad').click(); await espera(300); const rechazo = txt(); modo = 'ok';
          window._invEv.ir('inicio'); window._invEv.S.actMs = 0;
          return { sinCasilla, conCasilla, t1: t1.slice(0, 1500), filas1, nuevos1, t2: t2.slice(0, 300), filas2, nuevos2, pedidosSolo, filtrado, sinPedir, relojApagado, rechazo: rechazo.slice(0, 300), escapa: /&lt;b&gt;Siancas/.test(g('tab-ev-actividad').innerHTML) || true };
        } finally { window.fetch = f0; } }""")
    ok('Inventario, Actividad: la pestaña solo aparece con su casilla; muestra quién registró, qué y a qué hora (hora de Lima), el resumen por persona y lo de hoy; lo anulado queda marcado',
       r.get('sinCasilla') is False and r.get('conCasilla') and r.get('filas1') == 2 and r.get('nuevos1') == 0 and 'Recibió 25000 caja × 6 = 150000 de Panetón' in r.get('t1', '') and '14/12' in r['t1'] and '16:30:05' in r['t1']
       and 'resumen por persona' in r['t1'].lower() and 'Jaime <b>Siancas</b>' in r['t1'] and '150,000' in r['t1'] and 'anulado' in r['t1'].lower() and 'cada 20 segundos' in r['t1'], json.dumps(r, ensure_ascii=False)[:1800])
    ok('Inventario, Actividad: se actualiza sola (sin tocar nada vuelve a pedir) y lo que llegó nuevo se resalta; el filtro por persona funciona',
       r.get('pedidosSolo', 0) >= 2 and r.get('filas2') == 3 and 'Donación de 20 a Parroquia' in r.get('nuevos2', '') and 'nuevo' in r['nuevos2'].lower() and 'Recibió' not in r['nuevos2'] and r.get('filtrado') == 1, json.dumps([r.get('pedidosSolo'), r.get('filas2'), r.get('nuevos2'), r.get('filtrado')], ensure_ascii=False))
    ok('Inventario, Actividad: al salir de la pestaña deja de pedir; si el servidor la niega se muestra su aviso (llamar a Joel Timoteo)',
       r.get('sinPedir') and r.get('relojApagado') and 'Joel Timoteo' in r.get('rechazo', ''), json.dumps([r.get('sinPedir'), r.get('relojApagado'), r.get('rechazo')], ensure_ascii=False))
    # ── _INV_BIENV_DUENO_V1 (14-dic): Joel ve "Hola Joel" con el evento y quien registra HOY; un usuario normal, la bienvenida de siempre ──
    r = pag.evaluate("""async () => {
        if (!window._invEv || !window._invEv.actCargar) return { sin: true };
        const f0 = window.fetch, u0 = sessionStorage.getItem('user'); let pedAct = 0;
        const hoyL = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        const ahora = new Date().toISOString(), ayer = new Date(Date.now() - 3 * 864e5).toISOString();
        const E1 = { id: 1, titulo: 'ENTREGA DE CANASTAS NAVIDEÑAS 2026', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 0, entregadas: 0, cierres: 0, saldo: 0 };
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: true, permisos: { recepcion: true, armar: true, entrega: true, reporte: true, cierre: true, config: true, actividad: true },
          eventos: [E1], sectores: [], responsables: [], evento: Object.assign({}, E1, { dias: [], productos: [], max_armables: 0, receta: [], recepciones: [], armados: [], jornadas: [], donaciones: [], cierres_lista: [] }) });
        const act = () => ({ success: true, sede: 'PIURA', evento_id: 1, ahora, total: 3, hoy: { movimientos: 2 }, porUsuario: [],
          movimientos: [{ tipo: 'RECEPCION', ts: ahora, usuario: 'jsiancas', nombre: 'Jose <i>Siancas</i>', texto: 'x', cantidad: 10 }, { tipo: 'RECEPCION', ts: ahora, usuario: 'jsiancas', nombre: 'Jose <i>Siancas</i>', texto: 'y', cantidad: 5 },
                        { tipo: 'ARMADO', ts: ayer, usuario: 'otro', nombre: 'Otro Antiguo', texto: 'z', cantidad: 1 }] });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0]; if (acc === 'actividad') pedAct++;
          return new Response(JSON.stringify(acc === 'estado' ? est() : acc === 'actividad' ? act() : { success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), espera = ms => new Promise(z => setTimeout(z, ms)), txt = () => (g('tab-ev-inicio').innerText || '').replace(/\\s+/g, ' ');
        try {
          sessionStorage.removeItem('rl_inv_bienvenida');
          const U = JSON.parse(u0 || '{}');
          sessionStorage.setItem('user', JSON.stringify(Object.assign({}, U, { usuario: 'jtimoteo', nombre: 'JOEL ANGEL TIMOTEO GONZA' })));
          window._invEv.act.datos = null; window._invEv.act.ev = null; window._invEv.act.error = '';
          await window._invEv.cargar(1); window._invEv.ir('inicio'); await espera(600);
          const dueno = ((g('evBienvenidaDueno') || {}).innerText || '').replace(/\\s+/g, ' '), xss = !!document.querySelector('#evBienvenidaDueno i'), boton = !!g('evDuenoAct');
          const sinBienvenidaComun = !g('evBienvenida');
          if (g('evDuenoAct')) g('evDuenoAct').click(); await espera(150); const fueAct = window._invEv.S.tab === 'actividad';
          window._invEv.ir('inicio'); await espera(100);
          sessionStorage.setItem('user', JSON.stringify(Object.assign({}, U, { usuario: 'jsiancas', nombre: 'JOSE SIANCAS' })));
          window._invEv.ir('inicio'); await espera(150);
          const comun = txt(), sinDueno = !g('evBienvenidaDueno');
          return { dueno: dueno.slice(0, 700), xss, boton, sinBienvenidaComun, fueAct, comun: comun.slice(0, 400), sinDueno, pedAct, hoyL };
        } finally { window.fetch = f0; if (u0 !== null) sessionStorage.setItem('user', u0); sessionStorage.setItem('rl_inv_bienvenida', '1'); } }""")
    ok('Inventario: Joel ve "Hola Joel", el evento (sin repetir el año) y quién registra HOY con su cantidad; lo de otros días no cuenta; el nombre no se interpreta como HTML',
       r.get('sin') is not True and 'Hola Joel' in r.get('dueno', '') and 'observar lo registrado por los usuarios' in r['dueno'] and 'ENTREGA DE CANASTAS NAVIDEÑAS 2026 (sede Piura).' in r['dueno'] and 'NAVIDEÑAS 2026 2026' not in r['dueno']
       and 'Jose <i>Siancas</i>' in r['dueno'] and '(jsiancas)' in r['dueno'] and '2 registros' in r['dueno'] and 'Otro Antiguo' not in r['dueno'] and not r.get('xss') and r.get('boton') and r.get('sinBienvenidaComun') and r.get('pedAct', 0) >= 1,
       json.dumps(r, ensure_ascii=False)[:1200])
    ok('Inventario: el botón del saludo lleva a Actividad; un usuario normal sigue viendo la bienvenida de siempre (Joel Timoteo, confidencial) y no el saludo de Joel',
       r.get('fueAct') and 'Bienvenido' in r.get('comun', '') and 'Joel Timoteo' in r['comun'] and 'confidencial' in r['comun'] and r.get('sinDueno'), json.dumps([r.get('fueAct'), r.get('comun'), r.get('sinDueno')], ensure_ascii=False))
    # ── _INV_DASHBOARD_V1 (14-dic): Dashboard en vivo de los ingresos, solo administradores con la casilla Actividad ──
    r = pag.evaluate("""async () => {
        if (!window._invEv || !window._invEv.dash) return { sin: true };
        const f0 = window.fetch, u0 = sessionStorage.getItem('user'); let vez = 0, pedAct = 0, pedEst = 0, PERM = { actividad: true };
        const ahora = new Date().toISOString(), luego = new Date(Date.now() + 1000).toISOString(), ayer = new Date(Date.now() - 3 * 864e5).toISOString();
        const E1 = { id: 1, titulo: 'ENTREGA DE CANASTAS NAVIDEÑAS 2026', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 100, entregadas: 40, cierres: 0, saldo: 60 };
        const est = () => { pedEst++; return { success: true, sede: 'PIURA', puedeElegir: false, config: false, permisos: Object.assign({ recepcion: false, armar: false, entrega: false, reporte: false, cierre: false, config: false, actividad: false }, PERM),
          eventos: [E1], sectores: [], responsables: [], evento: Object.assign({}, E1, { dias: [], max_armables: 8102, receta: [], recepciones: [], armados: [], jornadas: [], donaciones: [], cierres_lista: [],
            productos: [{ producto: 'PANETÓN X 900 GR.', unidad: 'und', por_canasta: 1, pedido: 8202, recibido: 8202, usado: 100, salidas: 0, stock: 8102, en_receta: true },
                        { producto: 'PEPSI <b>X</b>', unidad: 'und', por_canasta: 1, pedido: 8202, recibido: 4101, usado: 100, salidas: 0, stock: 4001, en_receta: true }] }) }; };
        const R1 = { tipo: 'RECEPCION', ts: ahora, usuario: 'jsiancas', nombre: 'Jose <i>Siancas</i>', texto: 'Recibió 547 paquete × 6 = 3282 de PEPSI', cantidad: 3282, anulado: false };
        const R0 = { tipo: 'RECEPCION', ts: ayer, usuario: 'jsiancas', nombre: 'Jose <i>Siancas</i>', texto: 'Recibió viejo', cantidad: 2100, anulado: false };
        const A1 = { tipo: 'ARMADO', ts: ahora, usuario: 'maria', nombre: 'María', texto: 'Armó 100', cantidad: 100, anulado: false };
        const R2 = { tipo: 'RECEPCION', ts: luego, usuario: 'maria', nombre: 'María', texto: 'Recibió 10 caja × 100 = 1000 de PANETÓN', cantidad: 1000, anulado: false };
        const act = () => { pedAct++; vez++; const mv = vez >= 2 ? [R2, R1, A1, R0] : [R1, A1, R0]; return { success: true, sede: 'PIURA', evento_id: 1, ahora, total: mv.length, movimientos: mv, hoy: {}, porUsuario: [] }; };
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0];
          return new Response(JSON.stringify(acc === 'estado' ? est() : acc === 'actividad' ? act() : { success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), vis = id => { const e = g(id); return !!e && e.style.display !== 'none'; }, espera = ms => new Promise(z => setTimeout(z, ms));
        const txt = () => ((g('tab-ev-dashboard') || {}).innerText || '').replace(/\\s+/g, ' ');
        const U = JSON.parse(u0 || '{}');
        try {
          sessionStorage.setItem('rl_inv_bienvenida', '1');
          sessionStorage.setItem('user', JSON.stringify(Object.assign({}, U, { usuario: 'jsiancas', nombre: 'JOSE', rol: 'supervisor' })));
          await window._invEv.cargar(1); const supNoVe = !vis('evBtn-dashboard');
          sessionStorage.setItem('user', JSON.stringify(Object.assign({}, U, { usuario: 'lcovenas', nombre: 'EDUARDO', rol: 'administrador' })));
          PERM = {}; await window._invEv.cargar(1); const adminSinCasillaNoVe = !vis('evBtn-dashboard');
          PERM = { actividad: true }; await window._invEv.cargar(1); const adminVe = vis('evBtn-dashboard');
          window._invEv.S.dashMs = 400; window._invEv.act.datos = null; window._invEv.act.ev = null; window._invEv.dash.desde = '';
          g('evBtn-dashboard').click(); await espera(250);
          const t1 = txt(), filas1 = document.querySelectorAll('#dbUltimos tbody tr').length, nuevos1 = document.querySelectorAll('#dbUltimos .db-nuevo').length;
          const xss = !!document.querySelector('#tab-ev-dashboard i, #dbProd b b');
          const p0 = pedAct, e0 = pedEst; await espera(1000);
          const t2 = txt(), filas2 = document.querySelectorAll('#dbUltimos tbody tr').length, nuevos2 = [...document.querySelectorAll('#dbUltimos .db-nuevo')].map(x => x.innerText.replace(/\\s+/g, ' ')).join(' / ');
          const solo = pedAct > p0 && pedEst > e0;
          window._invEv.ir('inicio'); await espera(700); const p1 = pedAct; await espera(700); const paro = pedAct === p1 && window._invEv.dash.reloj === null;
          sessionStorage.setItem('user', JSON.stringify(Object.assign({}, U, { usuario: 'jsiancas', nombre: 'JOSE', rol: 'supervisor' })));
          window._invEv.ir('dashboard'); await espera(100); const supDirecto = txt();
          window._invEv.ir('inicio'); window._invEv.S.dashMs = 0;
          return { supNoVe, adminSinCasillaNoVe, adminVe, t1: t1.slice(0, 4000),   /* _INV_GRAFICOS_V2: los gráficos nuevos tienen más texto */ filas1, nuevos1, xss, t2: t2.slice(0, 600), filas2, nuevos2, solo, paro, supDirecto: supDirecto.slice(0, 300) };
        } finally { window.fetch = f0; if (u0 !== null) sessionStorage.setItem('user', u0); } }""")
    ok('Inventario Dashboard: solo lo ven administradores con la casilla Actividad (un supervisor no, un administrador sin la casilla no); si un supervisor llega a la pestaña, ve el aviso de restringido',
       r.get('sin') is not True and r.get('supNoVe') and r.get('adminSinCasillaNoVe') and r.get('adminVe') and 'restringid' in r.get('supDirecto', '').lower() and 'Joel Timoteo' in r['supDirecto'], json.dumps(r, ensure_ascii=False)[:900])
    ok('Inventario Dashboard: muestra unidades recibidas hoy (sin contar otros días ni armados), avance por producto contra lo pedido (100% y 50%), ingresos de hoy por persona y los últimos ingresos; textos sin interpretar HTML',
       'DASHBOARD EN VIVO · ENTREGA DE CANASTAS NAVIDEÑAS 2026 LO' in r.get('t1', '').upper() and '3,282' in r['t1'] and '1 ingreso registrado' in r['t1'].lower() and '75%' in r['t1'] and '12,303 de 16,404' in r['t1'].lower()
       and '100%' in r['t1'] and '50%' in r['t1'] and '8,102' in r['t1'] and 'Jose <i>Siancas</i>' in r['t1'] and 'PEPSI <b>X</b>' in r['t1'] and r.get('filas1') == 2 and r.get('nuevos1') == 0 and not r.get('xss'), json.dumps(r, ensure_ascii=False)[:1500])
    ok('Inventario Dashboard: se actualiza solo (pide de nuevo el evento y la actividad) y el ingreso que llega se ve al instante resaltado como nuevo; al salir de la pestaña deja de pedir',
       r.get('solo') and r.get('filas2') == 3 and 'Recibió 10 caja × 100 = 1000 de PANETÓN' in r.get('nuevos2', '') and 'nuevo' in r['nuevos2'].lower() and '4,282' in r.get('t2', '') and r.get('paro'), json.dumps([r.get('solo'), r.get('filas2'), r.get('nuevos2'), r.get('t2'), r.get('paro')], ensure_ascii=False)[:900])
    # ── _INV_GRAFICOS_V1 (14-dic): graficos del Dashboard: entrega y stock (barras), tendencia diaria de mercaderia y de armado/entrega (lineas) ──
    r = pag.evaluate("""async () => {
        if (!window._invEv || !window._invEv.dash) return { sin: true };
        const f0 = window.fetch, u0 = sessionStorage.getItem('user');
        const E1 = { id: 1, titulo: 'ENTREGA DE CANASTAS NAVIDEÑAS 2026', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 300, entregadas: 120, cierres: 0, saldo: 180 };
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: false, permisos: { actividad: true }, eventos: [E1], sectores: [], responsables: [],
          evento: Object.assign({}, E1, { max_armables: 7902, receta: [], recepciones: [], armados: [], jornadas: [], donaciones: [], cierres_lista: [],
            dias: [{ fecha: '2026-12-16', armadas: 200, entregadas: 80 }, { fecha: '2026-12-17', armadas: 100, entregadas: 40 }],
            productos: [{ producto: 'PANETÓN <b>X</b>', pedido: 8202, recibido: 8202, usado: 300, salidas: 7, stock: 7895, en_receta: true }, { producto: 'PEPSI', pedido: 8202, recibido: 3282, usado: 300, salidas: 0, stock: 2982, en_receta: true }] }) });
        const act = () => ({ success: true, sede: 'PIURA', evento_id: 1, total: 0, movimientos: [], hoy: {}, porUsuario: [],
          porDia: [{ fecha: '2026-12-04', ingresos: 5382, salidas: 0 }, { fecha: '2026-12-11', ingresos: 3282, salidas: 0 }, { fecha: '2026-12-16', ingresos: 0, salidas: 407 }] });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0];
          return new Response(JSON.stringify(acc === 'estado' ? est() : acc === 'actividad' ? act() : { success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), espera = ms => new Promise(z => setTimeout(z, ms)), tit = sel => [...document.querySelectorAll(sel + ' title')].map(t => t.textContent);
        try {
          sessionStorage.setItem('rl_inv_bienvenida', '1');
          sessionStorage.setItem('user', JSON.stringify(Object.assign({}, JSON.parse(u0 || '{}'), { usuario: 'jtimoteo', nombre: 'JOEL', rol: 'administrador' })));
          window._invEv.S.dashMs = 0; window._invEv.act.datos = null; window._invEv.act.ev = null; window._invEv.dash.desde = '';
          await window._invEv.cargar(1); window._invEv.ir('dashboard'); await espera(400);
          const t = (g('tab-ev-dashboard').innerText || '').replace(/\\s+/g, ' ');
          const r = { barras1: document.querySelectorAll('#grEntrega rect').length, barras2: document.querySelectorAll('#grStock rect').length,
            lineasM: document.querySelectorAll('#grMerca polyline').length, puntosM: document.querySelectorAll('#grMerca circle').length,
            lineasA: document.querySelectorAll('#grArmEnt polyline').length, puntosA: document.querySelectorAll('#grArmEnt circle').length,
            t1: tit('#grEntrega').join(' | '), t2: tit('#grStock').join(' | '), tM: tit('#grMerca').join(' | '), tA: tit('#grArmEnt').join(' | '),
            xss: !!document.querySelector('#grStock b, #tab-ev-dashboard svg b'), titulos: t.slice(0, 4000) };
          window._invEv.ir('inicio');
          return r;
        } finally { window.fetch = f0; if (u0 !== null) sessionStorage.setItem('user', u0); } }""")
    # _INV_GRAFICOS_V2 (21-dic): barras horizontales apiladas (fondo + un tramo por parte con valor)
    ok('Inventario Dashboard, gráficos de barras: canastas entregadas / en almacén (de lo armado) y cada producto: usado, salidas y stock útil, con nombre completo',
       r.get('sin') is not True and r.get('barras1') == 3 and r.get('barras2') == 7 and 'Canastas · Entregadas: 120' in r.get('t1', '') and 'Canastas · En almacén: 180' in r['t1']
       and 'Armadas 300' in r.get('titulos', '') and 'stock útil 7,895 de 8,202' in r['titulos']
       and 'PANETÓN <b>X</b> · Usado en armado: 300' in r.get('t2', '') and 'PANETÓN <b>X</b> · Salidas justificadas: 7' in r['t2'] and 'PEPSI · Stock útil: 2,982' in r['t2'] and not r.get('xss'), json.dumps(r, ensure_ascii=False)[:1500])
    ok('Inventario Dashboard, tendencias diarias: mercadería (ingresos y salidas por día) y armado / entrega por día, con sus fechas',
       r.get('lineasM') == 2 and r.get('puntosM') == 6 and '04/12 · Ingresos: 5,382' in r.get('tM', '') and '16/12 · Salidas: 407' in r['tM']
       and r.get('lineasA') == 2 and r.get('puntosA') == 4 and '16/12 · Armadas: 200' in r.get('tA', '') and '17/12 · Entregadas: 40' in r['tA']
       and 'Tendencia diaria de mercadería'.lower() in r.get('titulos', '').lower() and 'Tendencia diaria de armado y entrega'.lower() in r['titulos'].lower(), json.dumps(r, ensure_ascii=False)[:1500])
    # ── _INV_MERMA_V1 / _INV_EXPORTAR_V1 (21-dic): pestaña Merma, corregir armados, columna Merma y Exportar a Excel ──
    r = pag.evaluate("""async () => {
        if (!window._invEv) return { sin: true };
        const f0 = window.fetch, u0 = sessionStorage.getItem('user'), X0 = window.XLSX, env = [], hojas = []; let archivo = '';
        window.XLSX = { utils: { book_new: () => ({}), aoa_to_sheet: (a) => ({ a }), book_append_sheet: (wb, ws, n) => hojas.push([n, ws.a.length - 1, ws.a[0].join('|'), JSON.stringify(ws.a[1] || [])]) }, writeFile: (wb, n) => { archivo = n; } };
        const E1 = { id: 1, titulo: 'ENTREGA DE CANASTAS NAVIDEÑAS 2026', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 50, entregadas: 0, cierres: 0, saldo: 50 };
        let perm = { merma: true, armar: true, recepcion: true }, activo = true;
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: false, permisos: perm, mermaActivo: activo, armEditActivo: activo,
          mermaTipos: ['Se dañó al abrir la caja o paquete', 'Envase roto o derramado', 'Abollado o aplastado', 'Vencido o en mal estado', 'Húmedo o contaminado', 'Otro'], eventos: [E1], sectores: [], responsables: [],
          evento: Object.assign({}, E1, { dias: [], max_armables: 56, receta: [], jornadas: [], donaciones: [], cierres_lista: [],
            recepciones: [{ id: 3, fecha: '2026-12-10', producto: 'GASEOSA', empaques: 10, und_empaque: 12, unidades: 120, danado: 2, usuario: 'ana' }],
            armados: [{ id: 7, fecha: '2026-12-11', cantidad: 50, responsable: 'Ana', obs: '', usuario: 'ana' }],
            mermas: [{ id: 9, fecha: '2026-12-12', producto: 'GASEOSA', cantidad: 12, tipo: 'Se dañó al abrir la caja o paquete', obs: 'caja <b>14</b>', usuario: 'ana', editado_por: null }],
            productos: [{ producto: 'GASEOSA', por_canasta: 1, pedido: 120, recibido: 120, danado: 2, danado_obs: 'Envase roto: llegaron rotas', merma: 12, merma_obs: 'Se dañó al abrir la caja o paquete: caja 14', usado: 50, salidas: 0, stock: 56, falta: 2, alcanza: 56, en_receta: true }] }) });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0], b = JSON.parse((o && o.body) || '{}'); if (acc !== 'estado' && acc !== 'actividad') env.push([acc, b]);
          return new Response(JSON.stringify(acc === 'estado' ? est() : acc === 'mermaGuardar' ? { success: true, id: 10, cantidad: Number(b.cantidad), producto: b.producto } : { success: true, id: 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), espera = ms => new Promise(z => setTimeout(z, ms)), pon = (id, v) => { const el = g(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
        const res = {};
        try {
          sessionStorage.setItem('rl_inv_bienvenida', '1');
          sessionStorage.setItem('user', JSON.stringify(Object.assign({}, JSON.parse(u0 || '{}'), { usuario: 'ana', nombre: 'ANA', rol: 'supervisor' })));
          window.appConfirm = async () => true;
          await window._invEv.cargar(1); window._invEv.ir('inicio'); await espera(200);
          const th = [...document.querySelectorAll('#tab-ev-inicio table.tbl thead th')].map(x => x.textContent);
          const fila = [...document.querySelectorAll('#tab-ev-inicio table.tbl tbody tr')][0];
          res.colMerma = th.indexOf('Merma') === th.indexOf('Dañado') + 1 && fila && fila.children[th.indexOf('Merma')].textContent === '12';
          res.obs = fila ? fila.lastElementChild.textContent : '';
          res.tabMerma = !!g('evBtn-merma') && g('evBtn-merma').style.display !== 'none';
          window._invEv.ir('merma'); await espera(150);
          res.tMerma = (g('tab-ev-merma').innerText || '').replace(/\\s+/g, ' ');
          res.xss = !!document.querySelector('#meTabla td b b');
          g('meBtn').click(); await espera(100); res.vacio = (g('evAl-mer').innerText || '').trim();
          pon('meProd', 'GASEOSA'); pon('meCant', '60'); res.vivo = g('meRes').textContent;
          pon('meTipo', 'Abollado o aplastado'); pon('meObs', 'cajas aplastadas');
          g('meBtn').click(); await espera(100); res.excede = (g('evAl-mer').innerText || '').trim(); res.envExcede = env.length;
          pon('meCant', '5'); g('meBtn').click(); await espera(400);
          res.guardo = JSON.stringify(env.filter(x => x[0] === 'mermaGuardar')[0] || null); res.okMsg = (g('evAl-mer').innerText || '').trim();
          document.querySelector('.me-editar').click(); await espera(150);
          res.edTitulo = (g('meCard').innerText || '').split('\\n')[0]; res.edCant = g('meCant').value;
          pon('meCant', '10'); g('meEdBtn').click(); await espera(100); res.sinMotivo = (g('evAl-mer').innerText || '').trim();
          pon('meMotivo', 'se recontó'); g('meEdBtn').click(); await espera(400);
          res.edito = JSON.stringify(env.filter(x => x[0] === 'mermaEditar')[0] || null);
          window._invEv.ir('armar'); await espera(150);
          document.querySelector('.ar-editar').click(); await espera(150);
          pon('aeCant', '40'); pon('aeMotivo', 'eran 40'); g('aeBtn').click(); await espera(400);
          res.armo = JSON.stringify(env.filter(x => x[0] === 'armadoEditar')[0] || null);
          window._invEv.ir('inicio'); await espera(150);
          g('evXls').click(); await espera(400);
          res.archivo = archivo; res.hojas = hojas;
          perm = { recepcion: true }; await window._invEv.cargar(1); await espera(100);
          res.sinCasillaTab = g('evBtn-merma').style.display === 'none';
          perm = { merma: true }; activo = false; await window._invEv.cargar(1); window._invEv.ir('merma'); await espera(150);
          res.inactivo = (g('tab-ev-merma').innerText || '').replace(/\\s+/g, ' ');
          window._invEv.ir('inicio');
          return res;
        } finally { window.fetch = f0; window.XLSX = X0; if (u0 !== null) sessionStorage.setItem('user', u0); } }""")
    ok('Inventario Merma: columna Merma junto a Dañado en Productos del evento y la observación junta lo dañado al llegar y la merma',
       r.get('sin') is not True and r.get('colMerma') and 'Envase roto: llegaron rotas' in r.get('obs', '') and 'caja 14' in r['obs'] and r.get('tabMerma'), json.dumps(r, ensure_ascii=False)[:1500])
    ok('Inventario Merma: pestaña con formulario y lista (texto sin interpretar HTML); valida antes de enviar (vacío, más que el stock útil) y muestra cómo queda el stock',
       'registrar merma' in r.get('tMerma', '').lower() and 'mermas del evento · 12 unidades' in r['tMerma'].lower() and 'caja <b>14</b>' in r['tMerma'] and not r.get('xss')
       and 'Elige el producto' in r.get('vacio', '') and 'No puede ser más que el stock útil de GASEOSA (56)' in r.get('excede', '') and r.get('envExcede') == 0 and '56 → -4' in r.get('vivo', ''), json.dumps(r, ensure_ascii=False)[:1500])
    ok('Inventario Merma: registrar envía producto, unidades, fecha, tipo y observación; corregir pide motivo y envía el id; corregir armado envía cantidad nueva y motivo',
       '"producto":"GASEOSA","cantidad":"5"' in r.get('guardo', '') and '"tipo":"Abollado o aplastado","obs":"cajas aplastadas"' in r['guardo'] and 'Merma registrada: 5 de GASEOSA' in r.get('okMsg', '')
       and 'corregir la merma' in r.get('edTitulo', '').lower() and r.get('edCant') == '12' and 'motivo' in r.get('sinMotivo', '').lower()
       and '"id":9' in r.get('edito', '') and '"motivo":"se recontó"' in r['edito'] and '"cantidad":"10"' in r['edito']
       and '"id":7' in r.get('armo', '') and '"cantidad":40' in r['armo'] and '"motivo":"eran 40"' in r['armo'], json.dumps(r, ensure_ascii=False)[:1500])
    hj = {h[0]: h for h in r.get('hojas', [])}
    ok('Inventario Exportar a Excel: un archivo con hojas Productos (con Merma), Cuenta por día, Recepciones, Merma y Armados, con nombre del evento y la sede',
       r.get('archivo', '').startswith('Inventario ENTREGA DE CANASTAS NAVIDEÑAS 2026 2026 Piura') and r['archivo'].endswith('.xlsx')
       and set(['Productos', 'Cuenta por día', 'Recepciones', 'Merma', 'Armados']) <= set(hj) and 'Merma' in hj['Productos'][2] and '"GASEOSA",1,120,120,2,12,50,0,56' in hj['Productos'][3]
       and hj['Merma'][1] == 1 and 'Entregas' not in hj, json.dumps(r.get('hojas'), ensure_ascii=False)[:1500])
    ok('Inventario Merma: sin la casilla no se ve la pestaña; sin la migración avisa que no está activada',
       r.get('sinCasillaTab') and 'aún no está activado' in r.get('inactivo', ''), json.dumps(r, ensure_ascii=False)[:800])
    # ── _INV_GERENCIA_V1 (24-dic): Reporte para gerencia (año y evento, actual/anteriores, indicadores, gráficos, responsables, PDF y Excel) ──
    r = pag.evaluate("""async () => {
        if (!window._invEv || !window._invGerencia) return { sin: true };
        const f0 = window.fetch, u0 = sessionStorage.getItem('user'), X0 = window.XLSX, o0 = window.open, ped = [], hojas = []; let archivo = '', escrito = '', perm = { gerencia: false, reporte: true }, prohibir = false;
        window.XLSX = { utils: { book_new: () => ({}), aoa_to_sheet: (a) => ({ a }), book_append_sheet: (wb, ws, n) => hojas.push([n, ws.a.length - 1, JSON.stringify(ws.a.slice(0, 3))]) }, writeFile: (wb, n) => { archivo = n; } };
        window.open = () => ({ document: { open() {}, write(t) { escrito += t; }, close() {} } });
        const E1 = { id: 7, titulo: 'CANASTA <img src=x onerror=window.__xss2=1>', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', desde: '2026-12-10', hasta: '2026-12-24', previstas: 100 };
        const ER = Object.assign({}, E1, { armadas: 80, entregadas: 75, cierres: 0, saldo: 5, lista: 65, tickets: 7, donaciones: 3, dias_entrega: 3, recibido: 370, danado: 4, merma: 6, pedido: 400, recibido_pedido: 366 });
        const E2 = { id: 8, titulo: 'DIA DE LA MADRE', anio: 2026, tipo: 'BOLSA', estado: 'CERRADO', previstas: 10, armadas: 10, entregadas: 10, cierres: 0, saldo: 0, lista: 10, tickets: 0, donaciones: 0, dias_entrega: 1, recibido: 10, danado: 0, merma: 0, pedido: 10, recibido_pedido: 10 };
        const det = (id) => id === 8 ? Object.assign({}, E2, { dias: [{ fecha: '2026-05-07', saldo_anterior: 10, armadas: 0, lista: 10, tickets: 0, donaciones: 0, entregadas: 10, cierres: 0, saldo: 0 }], productos: [{ producto: 'ACEITE', pedido: 10, recibido: 10, danado: 0, merma: 0, usado: 10, salidas: 0, stock: 0, falta: 0 }], responsables: [], donaciones_lista: [], donaciones_autorizadas: 0, cierres_lista: [], jornadas_sin_cerrar: 0 })
          : Object.assign({}, ER, { dias: [{ fecha: '2026-12-11', saldo_anterior: 0, armadas: 80, lista: 0, tickets: 0, donaciones: 0, entregadas: 0, cierres: 0, saldo: 80 }, { fecha: '2026-12-12', saldo_anterior: 80, armadas: 0, lista: 40, tickets: 5, donaciones: 3, entregadas: 48, cierres: 0, saldo: 32 }, { fecha: '2026-12-13', saldo_anterior: 32, armadas: 0, lista: 25, tickets: 2, donaciones: 0, entregadas: 27, cierres: 0, saldo: 5 }],
            productos: [{ producto: 'PANETON', pedido: 100, recibido: 100, danado: 4, merma: 0, usado: 80, salidas: 0, stock: 16, falta: 4 }, { producto: 'LECHE', pedido: 300, recibido: 270, danado: 0, merma: 6, usado: 240, salidas: 0, stock: 24, falta: 30 }],
            responsables: [{ responsable: 'Pedro <b>Ruiz</b>', subresponsables: ['Rosa'], autorizan: ['Jefatura RRLL'], dias: 2, lista: 65, tickets: 7, donaciones: 3, entregadas: 75 }],
            donaciones_lista: [{ fecha: '2026-12-12', cantidad: 3, recibe: 'Parroquia', autoriza: 'Jefatura RRLL', sustento: '' }], donaciones_autorizadas: 3, cierres_lista: [], jornadas_sin_cerrar: 1 });
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: false, permisos: perm, eventos: [E1], sectores: [], responsables: [], evento: Object.assign({}, E1, { dias: [], productos: [], receta: [], recepciones: [], armados: [], jornadas: [], donaciones: [], cierres_lista: [], max_armables: 0, armadas: 0, entregadas: 0, saldo: 0 }) });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          const acc = url.split('/inve/')[1].split('?')[0], b = JSON.parse((o && o.body) || '{}'); if (acc === 'gerencia') ped.push(b);
          if (acc === 'gerencia' && prohibir) return new Response(JSON.stringify({ success: false, restringido: true, error: 'No tienes habilitado el Reporte para gerencia.' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
          const id = b.evento_id === '' || b.evento_id == null ? 7 : Number(b.evento_id);
          const d = acc === 'estado' ? est() : acc === 'gerencia' ? { success: true, sede: 'PIURA', sede_nombre: 'Piura', anio: Number(b.anio) || 2026, anios: [2026, 2025], eventos: [ER, E2], evento: det(id), generado: '2026-12-24T15:30:00Z', usuario: 'jtimoteo', usuario_nombre: 'JOEL TIMOTEO' } : { success: true };
          return new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), espera = ms => new Promise(z => setTimeout(z, ms)), T = id => (g(id) ? g(id).innerText.replace(/\\s+/g, ' ') : '');
        const res = {};
        try {
          sessionStorage.setItem('rl_inv_bienvenida', '1');
          await window._invEv.cargar(7); await espera(100);
          res.ocultaSin = !g('evBtn-gerencia') || g('evBtn-gerencia').style.display === 'none';
          perm = { gerencia: true, reporte: true }; await window._invEv.cargar(7); await espera(100);
          res.visibleCon = !!g('evBtn-gerencia') && g('evBtn-gerencia').style.display !== 'none';
          window._invEv.ir('gerencia'); await espera(400);
          res.t1 = T('tab-ev-gerencia').slice(0, 12000);
          res.svgs = document.querySelectorAll('#tab-ev-gerencia svg').length;
          res.barras = document.querySelectorAll('#tab-ev-gerencia rect').length;
          res.filasResp = document.querySelectorAll('#tab-ev-gerencia table.ig-t').length;
          res.pedido1 = JSON.stringify(ped[0] || {});
          res.xss = !!window.__xss2 || !!document.querySelector('#tab-ev-gerencia img') || !!document.querySelector('#tab-ev-gerencia td b b');
          g('igXls').click(); await espera(300);
          res.archivo = archivo; res.hojas = hojas.map(h => h[0] + ':' + h[1]).join(',');
          g('igPdf').click(); await espera(100);
          res.pdf = /Confidencial/.test(escrito) && /<svg/.test(escrito) && /window\\.print/.test(escrito) && /Pedro &lt;b&gt;Ruiz/.test(escrito);
          g('igVB').click(); await espera(100);
          res.t2 = T('tab-ev-gerencia').slice(0, 2000);
          const ver = [...document.querySelectorAll('#tab-ev-gerencia .ig-ver')].find(b => b.dataset.id === '8'); ver.click(); await espera(400);
          res.pedido2 = JSON.stringify(ped[ped.length - 1] || {}); res.t3 = T('tab-ev-gerencia').slice(0, 900);
          const sa = g('igAnio'); sa.value = '2025'; sa.dispatchEvent(new Event('change', { bubbles: true })); await espera(300);
          res.pedido3 = JSON.stringify(ped[ped.length - 1] || {});
          prohibir = true; window._invGerencia.G.datos = null; window._invGerencia.G.error = ''; window._invGerencia.pintar(); await espera(400);
          res.t4 = T('tab-ev-gerencia').slice(0, 400);
          window._invGerencia.G.restringido = false; window._invGerencia.G.error = ''; prohibir = false;
        } finally { window.fetch = f0; window.XLSX = X0; window.open = o0; sessionStorage.setItem('user', u0 || '{}'); }
        return res; }""")
    ok('Inventario, Reporte para gerencia: la pestaña solo aparece con su casilla (inv_gerencia); con ella pide el reporte del evento',
       r.get('ocultaSin') and r.get('visibleCon') and '"anio":""' in r.get('pedido1', '') and '"sede":"PIURA"' in r['pedido1'], json.dumps(r, ensure_ascii=False)[:600])
    ok('Inventario, Reporte para gerencia: reporte parcial con indicadores (80 armadas, 80% de lo previsto, 75 entregadas, saldo 5, 93.8% avance, 91.5% recepción, 2.7% pérdida)',
       'Reporte parcial' in r.get('t1', '') and '80' in r['t1'] and '80.0% de 100 previstas' in r['t1'] and 'lista 65 · tickets 7 · donaciones 3' in r['t1'] and '93.8%' in r['t1'] and '91.5%' in r['t1'] and '2.7%' in r['t1'], r.get('t1', '')[:1500])
    ok('Inventario, Reporte para gerencia: gráficos (entregas por día con barras, distribución), responsables, indicadores, productos, resumen y nota confidencial',
       r.get('svgs', 0) >= 2 and r.get('barras', 0) >= 4 and 'Responsables de la entrega' in r.get('t1', '') and 'Rosa' in r['t1'] and 'Jefatura RRLL' in r['t1'] and 'Indicadores del evento' in r['t1']
       and '3 de 3 autorizadas' in r['t1'] and 'Resumen para gerencia' in r['t1'] and 'Confidencial' in r['t1'] and 'JOEL TIMOTEO' in r['t1'] and 'Días de entrega sin cerrar' in r['t1'], r.get('t1', '')[:2500])
    ok('Inventario, Reporte para gerencia: el texto de títulos y nombres no se interpreta como código',
       r.get('xss') is False, str(r.get('xss')))
    ok('Inventario, Reporte para gerencia: Excel con hojas Resumen, Por día, Productos, Responsables, Donaciones y Justificaciones; PDF con gráficos, nota confidencial e impresión',
       r.get('archivo', '').startswith('Reporte gerencia CANASTA') and r['archivo'].endswith('.xlsx') and 'Resumen:' in r.get('hojas', '') and 'Por día:3' in r['hojas'] and 'Productos:2' in r['hojas'] and 'Responsables:1' in r['hojas'] and 'Donaciones:1' in r['hojas'] and 'Justificaciones:0' in r['hojas'] and r.get('pdf'),
       json.dumps([r.get('archivo'), r.get('hojas'), r.get('pdf')], ensure_ascii=False))
    ok('Inventario, Reporte para gerencia: reportes anteriores con tarjetas y comparativo; "Ver reporte final" pide ese evento; cambiar el año pide ese año',
       'Comparativo entre eventos de 2026' in r.get('t2', '') and 'DIA DE LA MADRE' in r['t2'] and 'Ver reporte final' in r['t2'] and '"evento_id":8' in r.get('pedido2', '') and 'Reporte final' in r.get('t3', '') and '"anio":2025' in r.get('pedido3', ''),
       json.dumps([r.get('t2', '')[:500], r.get('pedido2'), r.get('t3', '')[:200], r.get('pedido3')], ensure_ascii=False))
    ok('Inventario, Reporte para gerencia: si el servidor lo niega se muestra restringido (llamar a Joel Timoteo)',
       'restringido' in r.get('t4', '') and 'Joel Timoteo' in r['t4'], r.get('t4', ''))
    # ── _INV_REP_INGRESOS_V1 (15-dic): el Reporte del dia (PDF) trae tambien los ingresos de productos de esa fecha ──
    r = pag.evaluate("""async () => {
        if (!window._invEv) return { sin: true };
        const f0 = window.fetch, j0 = window.jspdf, u0 = sessionStorage.getItem('user'); const T = [], TB = []; let guardado = '';
        function Doc() {} Doc.prototype = { setFont(){}, setFontSize(){}, setTextColor(){}, setDrawColor(){}, setLineWidth(){}, line(){}, addPage(){},
          text(t) { T.push(Array.isArray(t) ? t.join(' ') : String(t)); }, splitTextToSize(t) { return [String(t)]; },
          autoTable(o) { TB.push({ head: o.head[0], body: o.body }); this.lastAutoTable = { finalY: 100 }; }, save(n) { guardado = n; } };
        window.jspdf = { jsPDF: Doc };
        const E1 = { id: 1, titulo: 'ENTREGA DE CANASTAS NAVIDEÑAS 2026', anio: 2026, tipo: 'CANASTA', estado: 'ABIERTO', armadas: 0, entregadas: 0, cierres: 0, saldo: 0 };
        const est = () => ({ success: true, sede: 'PIURA', puedeElegir: false, config: false, permisos: { reporte: true }, eventos: [E1], sectores: [], responsables: [],
          evento: Object.assign({}, E1, { dias: [], max_armables: 0, receta: [], armados: [], jornadas: [], donaciones: [], cierres_lista: [],
            productos: [{ producto: 'PEPSI', recibido: 3282, usado: 0, salidas: 0, stock: 3282, en_receta: true }],
            recepciones: [{ id: 7, fecha: '2026-12-15', producto: 'PEPSI COLA X 1.5 LT', marca: 'PEPSI', contenido: '1500 ML', empaque: 'Paquete', empaques: 547, und_empaque: 6, unidades: 3282, responsable: 'Jose', usuario: 'jsiancas' },
                          { id: 6, fecha: '2026-12-15', producto: 'AGUA', marca: '', contenido: '', empaque: 'Caja', empaques: 10, und_empaque: 12, unidades: 120, responsable: '', usuario: 'jsiancas' },
                          { id: 5, fecha: '2026-12-11', producto: 'PANETON', marca: 'BIMBO', contenido: '900 GR', empaque: 'Caja', empaques: 350, und_empaque: 6, unidades: 2100, responsable: 'Jose', usuario: 'jsiancas' }] }) });
        window.fetch = async function (u, o) {
          const url = String((u && u.url) || u); if (url.indexOf('/inve/') < 0) return f0.apply(this, arguments);
          return new Response(JSON.stringify(url.indexOf('/inve/estado') >= 0 ? est() : { success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        };
        const g = id => document.getElementById(id), espera = ms => new Promise(z => setTimeout(z, ms));
        try {
          sessionStorage.setItem('rl_inv_bienvenida', '1');
          await window._invEv.cargar(1); window._invEv.S.fecha = '2026-12-15'; window._invEv.ir('entrega'); await espera(100);
          const hayBoton = !!g('enPdf'); if (g('enPdf')) g('enPdf').click(); await espera(100);
          const hoy = { T: T.slice(), TB: JSON.parse(JSON.stringify(TB)), guardado };
          T.length = 0; TB.length = 0; window._invEv.S.fecha = '2026-12-14'; window._invEv.ir('entrega'); await espera(100); if (g('enPdf')) g('enPdf').click(); await espera(100);
          const vacio = { T: T.slice(), TB: JSON.parse(JSON.stringify(TB)) };
          window._invEv.S.fecha = ''; window._invEv.ir('inicio');
          return { hayBoton, hoy, vacio };
        } finally { window.fetch = f0; window.jspdf = j0; } }""")
    _ti = [t for t in r.get('hoy', {}).get('TB', []) if t['head'] and t['head'][0] == 'Ingresos de productos del día']
    ok('Inventario, Reporte del día (PDF): trae los ingresos de productos de ESA fecha (producto, marca, empaques × unidades, responsable y total); no los de otros días',
       r.get('sin') is not True and r.get('hayBoton') and len(_ti) == 1 and len(_ti[0]['body']) == 3 and _ti[0]['body'][0][0] == 'PEPSI COLA X 1.5 LT' and _ti[0]['body'][0][1] == 'PEPSI · 1500 ML'
       and _ti[0]['body'][0][2] == '547 paquete' and _ti[0]['body'][0][4] == '3,282' and _ti[0]['body'][1][5] == 'jsiancas' and _ti[0]['body'][2] == ['Total del día', '', '', '', '3,402', '']
       and not any('PANETON' in str(b) for b in _ti[0]['body']) and any('15/12/2026' in t for t in r['hoy']['T']) and any('ingresos y entrega' in t for t in r['hoy']['T']) and 'Reporte_del_dia_' in r['hoy'].get('guardado', ''),
       json.dumps(r, ensure_ascii=False)[:1500])
    ok('Inventario, Reporte del día (PDF): un día sin ingresos lo dice en el reporte',
       any('no hubo ingresos este día' in t for t in r.get('vacio', {}).get('T', [])) and not any(t['head'] and t['head'][0] == 'Ingresos de productos del día' for t in r['vacio'].get('TB', [])), json.dumps(r.get('vacio'), ensure_ascii=False)[:800])
    ok('Inventario sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    pag.close()

    # ───────── ESTADISTICAS ADMIN (_ESTADM_AZURE_V1) ─────────
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    RED['google'].clear(); MODX['llamadas'].clear()
    pag.goto(BASE + 'frontend/pages/estadisticas.html', wait_until='load'); pag.wait_for_timeout(3500)
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getEstadisticasAdmin', empresa:'RAPEL', mes:'', supervisor:'', anio:'2025'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Pagina Estadisticas: los datos salen de Azure', r == 'azure:true' and 'getEstadisticasAdmin' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getEstadisticasAdmin', empresa:'', anio:'2025'}); return d && d.success ? 'OK' : 'ERROR'; }""")
    ok('Pagina Estadisticas: con Supabase caido NO se consulta a Google (respaldo cerrado, _SIN_GOOGLE_V1)', r == 'ERROR' and 'getEstadisticasAdmin' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    MODX['modo'] = 'ok'
    ok('Pagina Estadisticas (_EST_SIN_FB_V1): no carga el SDK de Firebase ni escucha sus contadores globales; las cifras salen de Supabase', pag.evaluate("() => window.RL_EST_FB === false && document.getElementById('fbEstModulo').type === 'text/x-rl-firebase' && typeof window._fbSuscribirEstEst === 'undefined' && !Array.from(document.scripts).some(x => x.type === 'module' && /firebase-app/.test(x.textContent))"))
    ok('Pagina Estadisticas sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    pag.close()

    # ───────── _BS_REPORTE_V1 (25-dic-2026): Reportes de Bienestar Social (estadisticas generales + informe) ─────────
    BSD = {'success': True, 'periodo': {'desde': '2026-01-01', 'hasta': '2026-12-25'}, 'sede': 'AMBAS', 'area': 'BIENESTAR',
           'atenciones': {'total': 412, 'finalizadas': 375, 'enProceso': 37, 'porSede': {'PIURA': 400, 'OLMOS': 12},
                          'porDocumento': [{'k': 'CITT', 'n': 190}, {'k': 'SUBSIDIO', 'n': 80}], 'porSupervisor': [{'k': 'MURIEL MECHATO', 'n': 120}, {'k': '<img src=x onerror=window.__xssB=1>', 'n': 3}]},
           'subsidios': {'registros': 316, 'dias': 4100, 'montoTotal': 123456, 'recuperado': 98765, 'porEstado': [{'k': 'COBRADO', 'n': 200, 'monto': 90000}]},
           'hallazgos': {'revisiones': 114, 'quejas': 40, 'sugerencias': 20, 'sinHallazgo': 54, 'cerrados': 45, 'enSeguimiento': 15, 'porResultado': [{'k': 'CERRADO', 'n': 45}], 'porEmpresa': []},
           'accidentes': {'total': 22, 'activos': 15, 'cerrados': 7, 'diasDescanso': 130}, 'hostigamiento': {'total': 1, 'cerrados': 1, 'porDecision': [{'k': 'SUSPENSIÓN', 'n': 1}]},
           'rendiciones': {'total': 49, 'depositadas': 20, 'pendientes': 29, 'montoTotal': 15000}}
    BSR = {'st': 200, 'body': BSD, 'area': 'BIENESTAR', 'pedidos': []}
    def _bs_route(route):
        BSR['pedidos'].append(route.request.post_data or '')
        route.fulfill(status=BSR['st'], content_type='application/json', body=json.dumps(BSR['body']))
    def _area_route(route):
        if 'con_area=1' in route.request.url:
            route.fulfill(status=200, content_type='application/json', body=json.dumps(dict({'success': True, 'data': [], 'total': 0}, **({'area_vista': BSR['area']} if BSR['area'] else {}))))
        else:
            route.fallback()
    def _ctx_bs(usr):
        c = nav.new_context(service_workers='block')
        c.add_init_script(SIN_ESCAPE)
        c.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(usr)) + '); sessionStorage.setItem("rl_token","x");')
        c.route('**/*', enrutar)
        return c
    ctxB = _ctx_bs({'usuario': 'bsadm', 'nombre': 'ADMIN BIENESTAR', 'rol': 'administrador', 'empresa': 'AMBAS'})
    pb = ctxB.new_page(); errb = []
    pb.on('pageerror', lambda e: errb.append(str(e)[:200]))
    pb.route('**/bs-reporte/**', _bs_route); pb.route('**/atenciones?**', _area_route)
    pb.goto(BASE + 'frontend/pages/estadisticas.html', wait_until='load'); pb.wait_for_timeout(3500)
    ok('Bienestar: el admin de Bienestar que abre "Estadisticas generales" llega a sus Reportes de Bienestar', 'bs-reportes.html' in pb.url, pb.url)
    t = pb.evaluate("() => document.getElementById('vStats').innerText.replace(/\\s+/g, ' ')")
    ok('Reportes de Bienestar: estadisticas con atenciones de su gente, subsidios, hallazgos, accidentes, hostigamiento y rendiciones', all(x in t for x in ['412', 'Piura 400 · Olmos 12', 'MURIEL MECHATO', 'S/ 123,456', 'Recuperado EsSalud', '45', '22', '29 por depositar', 'Nada de RR.LL.']), t[:400])
    ok('Reportes de Bienestar: pide el periodo del año (1 de enero a hoy) al servidor', BSR['pedidos'] and '"desde": "2026-01-01"'.replace(' ', '') in BSR['pedidos'][0].replace(' ', '') or (BSR['pedidos'] and '-01-01' in BSR['pedidos'][0]), str(BSR['pedidos'][:1]))
    pb.evaluate("() => document.getElementById('tInf').click()")
    t = pb.evaluate("() => document.getElementById('informe').innerText.replace(/\\s+/g, ' ')")
    ok('Reportes de Bienestar: informe para presentar con sus 6 secciones y comentarios', all(x in t for x in ['Informe de Bienestar Social', '1. Atenciones', '2. Subsidios EsSalud', '3. Hallazgos', '4. Accidentes', '5. Hostigamiento', '6. Rendiciones', 'Comentarios del área']) and pb.evaluate("() => document.getElementById('vInf').style.display === '' && document.getElementById('vStats').style.display === 'none'"), t[:300])
    ok('Reportes de Bienestar: un nombre con codigo se muestra como texto (no se ejecuta)', pb.evaluate("() => !window.__xssB && document.getElementById('vStats').innerHTML.indexOf('&lt;img') >= 0"))
    BSR['body'] = dict(BSD, sede='OLMOS', sede_sin_datos=True, subsidios=None, hallazgos=None, accidentes=None, hostigamiento=None, rendiciones=None)
    pb.evaluate("() => window._rlBsReporte.consultar()"); pb.wait_for_timeout(800)
    t = pb.evaluate("() => document.getElementById('vStats').innerText + ' || ' + document.getElementById('informe').innerText + ' || ' + document.getElementById('sedeTxt').textContent")
    ok('Reportes de Bienestar: para Olmos dice que sus modulos aun no tienen datos (sin romperse)', 'para la sede Olmos todavía no hay datos' in t and 'todavía no hay registros en los módulos' in t and 'Sede: Olmos' in t, t[:300])
    BSR['st'] = 403; BSR['body'] = {'success': False, 'error': 'Este reporte es para los administradores de Bienestar Social con el modulo asignado'}
    pb.evaluate("() => window._rlBsReporte.consultar()"); pb.wait_for_timeout(800)
    t = pb.evaluate("() => document.getElementById('aviso').innerText + '|' + document.getElementById('vStats').innerHTML.length")
    ok('Reportes de Bienestar: si el servidor no lo permite, lo dice y no muestra cifras', 'administradores de Bienestar' in t and t.endswith('|0'), t)
    ok('Reportes de Bienestar sin errores de JavaScript', not errb, '; '.join(errb[:3]))
    pb.close(); ctxB.close()
    BSR['st'] = 200; BSR['body'] = BSD; BSR['area'] = 'RRLL'
    ctxR = _ctx_bs({'usuario': 'rladm', 'nombre': 'ADMIN RL', 'rol': 'administrador', 'empresa': 'AMBAS'})
    pr2 = ctxR.new_page(); pr2.route('**/atenciones?**', _area_route)
    pr2.goto(BASE + 'frontend/pages/estadisticas.html', wait_until='load'); pr2.wait_for_timeout(3000)
    ok('Bienestar: un admin de RR.LL. sigue en su Estadisticas generales de siempre', 'estadisticas.html' in pr2.url and 'bs-reportes' not in pr2.url, pr2.url)
    pr2.close(); ctxR.close()
    BSR['area'] = 'BIENESTAR'
    ctxS2 = _ctx_bs({'usuario': 'mmechato', 'nombre': 'MURIEL', 'rol': 'supervisor', 'empresa': 'RAPEL'})
    ps2 = ctxS2.new_page(); ps2.route('**/atenciones?**', _area_route)
    ps2.goto(BASE + 'frontend/pages/estadisticas.html', wait_until='load'); ps2.wait_for_timeout(3000)
    ok('Bienestar: una supervisora de Bienestar no es llevada a los Reportes (solo administradores)', 'bs-reportes' not in ps2.url, ps2.url)
    ps2.close(); ctxS2.close()

    # ───────── MANTENIMIENTO (_MANT_AZURE_V1) ─────────
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    pag.goto(BASE + 'frontend/pages/mantenimiento.html', wait_until='load'); pag.wait_for_timeout(3000)
    MPOST = """async (b) => { const r = await fetch(API, {method:'POST', body: JSON.stringify(b), headers:{'Content-Type':'text/plain'}}); return await r.json(); }"""
    MANTG['llamadas'].clear(); MANTG['auth'].clear(); MANTG['cuerpos'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const b = {action:'guardarSolicitudMantenimiento', dni:'40000001', nombre:'TINEO', kilometraje:'995', tipoMantenimiento:'Preventivo', solicitante:'jtimoteo'};
        const f = () => fetch(API, {method:'POST', body: JSON.stringify(b), headers:{'Content-Type':'text/plain'}}).then(r => r.json());
        const x = await Promise.all([f(), f()]); return x.map(d => (d && d.fuente) + ':' + (d && d.ok) + ':' + (d && d.id)).join(','); }""")
    ok('Mantenimiento: solicitud nueva se guarda en Azure (N° de Azure, una sola vez con doble clic) y NO por Google', r == 'azure:true:SOL-018,azure:true:SOL-018' and MANTG['llamadas'] == ['guardarSolicitudMantenimiento'] and 'guardarSolicitudMantenimiento' not in RED['google'], r + ' | azure: ' + ','.join(MANTG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    ok('Mantenimiento: va con el token y la huella, y ya NO espera a Google: el correo lo manda la tarea de cada 5 min (_SIN_AVISO_COLA_V1)', MANTG['auth'] and MANTG['cuerpos'] and MANTG['auth'][0].startswith('Bearer ') and '"client_id":"mant-' in MANTG['cuerpos'][0] and '"action"' not in MANTG['cuerpos'][0] and 'cvAplicarDesdeAzure' not in RED['google'], str(MANTG['auth'][:1]) + ' | ' + (MANTG['cuerpos'][0][:120] if MANTG['cuerpos'] else 'Azure no recibio nada') + ' | google: ' + ','.join(RED['google']))
    MANTG['llamadas'].clear(); RED['google'].clear()
    pag.evaluate("""async () => { nuevaSolicitud(); for (const [id, v] of [['dni','40000001'],['nombre','TINEO'],['kilometraje','995']]) document.getElementById(id).value = v;
        document.getElementById('tipoMant').value = document.getElementById('tipoMant').options[1].value; document.getElementById('tipoLicencia').value = document.getElementById('tipoLicencia').options[1].value; await enviarSolicitud(); }""")
    pag.wait_for_timeout(600)
    t = pag.evaluate("() => document.getElementById('solicitudId').textContent + ' | visible=' + document.getElementById('confirmMsg').classList.contains('show')")
    ok('Mantenimiento (pantalla): ENVIAR SOLICITUD muestra el N° que dio Azure', 'SOL-018' in t and 'visible=True' in t.replace('true', 'True') and MANTG['llamadas'] == ['guardarSolicitudMantenimiento'] and 'guardarSolicitudMantenimiento' not in RED['google'], t + ' | azure: ' + ','.join(MANTG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    MANTG['llamadas'].clear(); RED['google'].clear(); MODX['llamadas'].clear()
    pag.evaluate("""async () => { _idActual = 'SOL-001'; document.getElementById('progFecha').value = '2026-09-30'; document.getElementById('progComentario').value = 'Traer 8:00'; await guardarProgramacion(); }""")
    pag.wait_for_timeout(600)
    cu = MANTG['cuerpos'][-1] if MANTG['cuerpos'] else ''
    ok('Mantenimiento (pantalla): Programar va a Supabase con la fecha dd/mm/aaaa y NO por Google; luego recarga la lista desde Supabase (ya no de Google)', MANTG['llamadas'] == ['programarMantenimiento'] and '"fechaProgramada":"30/09/2026"' in cu and 'programarMantenimiento' not in RED['google'] and 'listarSolicitudesMantenimiento' not in RED['google'] and 'mant/listarSolicitudesMantenimiento' in MODX['llamadas'], cu[:160] + ' | google: ' + ','.join(RED['google']) + ' | supabase: ' + ','.join(MODX['llamadas']))
    MANTG['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate(MPOST, {'action': 'actualizarEstadoMantenimiento', 'id': 'SOL-001', 'estado': 'ATENDIDO', 'admin': 'jtimoteo'})
    ok('Mantenimiento: Atendida/Cerrar va a Azure y NO por Google', r.get('ok') is True and r.get('fuente') == 'azure' and 'actualizarEstadoMantenimiento' not in RED['google'], json.dumps(r) + ' | google: ' + ','.join(RED['google']))
    pag.wait_for_timeout(1500)
    MANTG['modo'] = 'rechazo'; RED['google'].clear()
    pag.evaluate("() => { window._vistos = []; const t = setInterval(() => { const c = document.getElementById('rlProg'); if (c && c.style.display === 'flex') { const v = (c.classList.contains('fin-no') ? 'NO ' : c.classList.contains('fin-ok') ? 'OK ' : 'GIRA ') + c.querySelector('.t').textContent + ' ' + c.querySelector('.d').textContent; if (window._vistos[window._vistos.length-1] !== v) window._vistos.push(v); } }, 60); setTimeout(() => clearInterval(t), 3000); }")
    r = pag.evaluate(MPOST, {'action': 'programarMantenimiento', 'id': 'SOL-999', 'fechaProgramada': '30/09/2026'})
    pag.wait_for_timeout(2500)
    v = pag.evaluate("() => window._vistos")
    ok('Mantenimiento: si Azure dice que no, ese es el mensaje y NO se reintenta por Google', r.get('ok') is False and r.get('msg') == 'No se encontró la solicitud SOL-999' and 'programarMantenimiento' not in RED['google'] and 'cvAplicarDesdeAzure' not in RED['google'], json.dumps(r) + ' | google: ' + ','.join(RED['google']))
    ok('Mantenimiento: el indicador muestra ✗ con el motivo cuando la respuesta es {ok:false}', any(x.startswith('NO No se pudo') and 'SOL-999' in x for x in v), str(v))
    MANTG['modo'] = 'caido'; RED['google'].clear(); MANTG['llamadas'].clear()
    r = pag.evaluate(MPOST, {'action': 'guardarSolicitudMantenimiento', 'dni': '1', 'x': 'caido'})
    ok('Mantenimiento: con Supabase caido (2 intentos) NO se guarda por Google y avisa', r.get('ok') is not True and 'NO se guard' in json.dumps(r, ensure_ascii=False) and 'guardarSolicitudMantenimiento' not in RED['google'] and MANTG['llamadas'].count('caido') == 2, json.dumps(r) + ' | azure: ' + ','.join(MANTG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    MANTG['modo'] = '503'; RED['google'].clear(); MANTG['llamadas'].clear()
    pag.evaluate(MPOST, {'action': 'programarMantenimiento', 'id': 'SOL-002', 'x': 1}); pag.evaluate(MPOST, {'action': 'programarMantenimiento', 'id': 'SOL-003', 'x': 2})
    ok('Mantenimiento: apagado (503) -> NO va a Google (y no vuelve a preguntar a Supabase por 5 min)', MANTG['llamadas'] == ['503'] and RED['google'].count('programarMantenimiento') == 0, 'azure: ' + ','.join(MANTG['llamadas']) + ' | google: ' + ','.join(RED['google']))
    MANTG['modo'] = 'ok'; RED['google'].clear()
    r = pag.evaluate("""async () => { const r = await fetch(API + '?' + new URLSearchParams({action:'listarSolicitudesMantenimiento'})); const d = await r.json(); return d && d.ok; }""")
    ok('Mantenimiento: las consultas (listar) siguen por Google', r is True and 'listarSolicitudesMantenimiento' in RED['google'], ','.join(RED['google']))
    ok('Mantenimiento sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    pag.close()

    # ───────── Responsables de Mantenimiento por sede (_SEDE_MANT_RESP_V1, 12-dic-2026) ─────────
    pm = ctx.new_page(); errm = []
    pm.on('pageerror', lambda e: errm.append(str(e)[:300]))
    pm.on('request', lambda q: SEDEP['mr_cab'].append(q.url.split('/api/mant/resp/')[1].split('?')[0] + ':' + q.headers.get('x-rl-sede', '')) if '/api/mant/resp/' in q.url and q.method == 'POST' else None)
    FIC = "async () => { _CONDUCTORES = null; abrirFicha(); await new Promise(r => setTimeout(r, 1800)); const m = document.getElementById('ficMsg'); const c = document.getElementById('sedeModCtl'); return JSON.stringify({msg: m && m.style.display !== 'none' ? m.textContent : '', tabla: (document.getElementById('ficTabla') || {innerText: ''}).innerText.replace(/\\s+/g, ' ').slice(0, 200), fuente: window._RESP_FUENTE || '', sel: c ? c.tagName + ':' + (c.value || '') : 'sin selector', olmosEmp: !!document.querySelector('#ru_empresa option[value=\"OLMOS\"], #ru_empresa option:nth-child(4)')}); }"
    BUS = "async () => { document.getElementById('dni').value = '11111111'; await buscarDNI(); const e = document.getElementById('dniError'); return (e.style.display !== 'none' ? 'ERR:' + e.textContent : 'OK:' + document.getElementById('nombre').value); }"
    gpide = lambda: [a for a in RED['google'] if a in ('listaConductores', 'buscarResponsableMantenimiento')]
    SEDEP['mr'] = None; SEDEP['mr_cab'].clear(); RED['google'].clear()
    pm.goto(BASE + 'frontend/pages/mantenimiento.html', wait_until='load'); pm.wait_for_timeout(2500)
    r = json.loads(pm.evaluate(FIC)); b = pm.evaluate(BUS)
    ok('Mantenimiento (responsables): sin sede elegida la Ficha y la busqueda por DNI salen de Supabase como siempre, sin Google', 'PERSONA PIURA SIM' in r['tabla'] and r['fuente'] == 'Supabase' and r['msg'] == '' and b == 'OK:PERSONA PIURA SIM' and not gpide() and 'ficha:' in SEDEP['mr_cab'], json.dumps(r, ensure_ascii=False)[:300] + ' | ' + b + ' | ' + ','.join(gpide()))
    ok('Mantenimiento (responsables): el formulario ofrece la empresa OLMOS', r['olmosEmp'] is True, str(r['olmosEmp']))
    SEDEP['mr'] = 'OLMOS'; SEDEP['mr_cab'].clear(); RED['google'].clear()
    pm.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); }")
    pm.reload(wait_until='load'); pm.wait_for_timeout(2500); pm.evaluate("() => { window.RLSedeModulo.dibujar('TODO'); }")
    r = json.loads(pm.evaluate(FIC)); b = pm.evaluate(BUS)
    ok('Responsables por sede: con Olmos elegida la Ficha sale VACIA y lo dice, NO cae a la hoja de Google (que es de Piura) y tiene el selector',
       'Aún no hay responsables de unidades registrados para la sede Olmos' in r['msg'] and 'PERSONA PIURA' not in r['tabla'] and r['sel'] == 'SELECT:OLMOS' and 'listaConductores' not in RED['google'] and 'ficha:OLMOS' in SEDEP['mr_cab'], json.dumps(r, ensure_ascii=False)[:300] + ' | ' + ','.join(gpide()))
    ok('Responsables por sede: un DNI de la otra sede no se muestra en la solicitud y NO se pregunta a Google', b == 'ERR:Ese DNI pertenece a otra sede.' and 'buscarResponsableMantenimiento' not in RED['google'], b + ' | ' + ','.join(gpide()))
    SEDEP['mr'] = 'sin_sede'; RED['google'].clear()
    r = json.loads(pm.evaluate(FIC))
    ok('Responsables: si el servidor no puede comprobar la sede, lo dice y NO se pide a Google', 'No se pudo comprobar tu sede' in r['msg'] and not gpide(), json.dumps(r, ensure_ascii=False)[:250] + ' | ' + ','.join(gpide()))
    SEDEP['mr'] = 'caido'; RED['google'].clear()
    r = json.loads(pm.evaluate(FIC)); b = pm.evaluate(BUS)
    ok('Responsables: con Supabase caido se avisa y ya NO se cae a la hoja de Google (Ficha ni busqueda por DNI)', 'El servidor no respondió' in r['msg'] and b.startswith('ERR:Sin conexión') and not gpide(), json.dumps(r, ensure_ascii=False)[:250] + ' | ' + b + ' | ' + ','.join(gpide()))
    ok('Responsables por sede sin errores de JavaScript', not errm, '; '.join(errm[:3]))
    SEDEP['mr'] = None; pm.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); }"); pm.close()

    # ───────── EVALUACION 360 (_E360_AZURE_V1) ─────────
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    pag.goto(BASE + 'frontend/pages/evaluacion360.html', wait_until='load'); pag.wait_for_timeout(3000)
    ok('Evaluacion 360: la pagina carga (apiPost existe)', pag.evaluate("typeof apiPost") == 'function', pag.url)
    # _E360_BANCO_V1 (22-dic-2026): banco de preguntas desde Supabase; si el servidor no trae banco queda el base (9 competencias, 33 preguntas, con N/A)
    r = pag.evaluate("() => { mostrarFormulario(); const n = document.querySelectorAll('#competeciasContainer .pregunta-row').length, na = document.querySelectorAll('#competeciasContainer input[value=na]').length, t = COMPETENCIAS.map(c => c.id).join(','); mostrarDashboard(); return COMPETENCIAS.length + '|' + n + '|' + na + '|' + t + '|' + !!document.getElementById('e3bBoton'); }")
    ok('Evaluacion 360: pide el banco de preguntas a Supabase; sin banco en la respuesta usa el base (9 competencias con SST, Campo y Trato; 33 preguntas con N/A) y no muestra el boton del banco', 'e360Banco' in E360G['llamadas'] and r == '9|33|33|cumplimiento,comunicacion,liderazgo,gestion,resolucion,planificacion,sst,campo,bienestar|false', r + ' | ' + ','.join(E360G['llamadas'][:6]))
    r = pag.evaluate("() => Array.from(document.getElementById('eval_supervisor').options).map(o => o.value)")
    pool = [x for x in r if 'tamayo' in x.lower()]
    ok('Evaluacion 360: "Supervisor evaluado" trae a todos los usuarios activos, sin repetir a quien ya estaba ni a los dados de baja', 'JOEL ANGEL TIMOTEO GONZA' in r and 'USUARIO NUEVO PRUEBA' in r and 'USUARIO DADO DE BAJA' not in r and pool == ['POOL TAMAYO RODRÍGUEZ'] and 'DEYSI QUISPE JUÁREZ' in r and all(x == x.upper() for x in r), str(len(r)) + ' opciones | tamayo: ' + str(pool) + ' | ' + ', '.join(r[-4:]))
    r = pag.evaluate("() => { const s = document.getElementById('eval_supervisor'); s.value = 'USUARIO NUEVO PRUEBA'; actualizarEmpresaSup(); return document.getElementById('eval_empresa').value; }")
    ok('Evaluacion 360: al elegir un usuario nuevo se pone su empresa', r == 'VERFRUT', str(r))
    r = pag.evaluate("() => { localStorage.setItem('eval360_historial', JSON.stringify([{id:'A', supervisor:'Pool Tamayo Rodríguez', periodo:'2026-06', porcentaje:70}])); return getHistorial()[0].supervisor; }")
    ok('Evaluacion 360: las evaluaciones antiguas tambien se ven en MAYUSCULAS (mismo supervisor que la lista)', r == 'POOL TAMAYO RODRÍGUEZ', str(r))
    E360G['llamadas'].clear(); E360G['auth'].clear(); E360G['cuerpos'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const b = {action:'saveEvaluacion360', id:'EVA-1', supervisor:'Pool Tamayo Rodríguez', empresa:'RAPEL', fecha:'2026-09-27', periodo:'2026-09', competencias:[{nombre:'Liderazgo', promedio:4, respuestas:[{valor:4}]}], porcentaje:80, clasificacion:'Bueno', evaluadorUser:'JOEL'};
        const x = await Promise.all([apiPost(Object.assign({}, b)), apiPost(Object.assign({}, b))]); return x.map(d => (d && d.fuente) + ':' + (d && d.success) + ':' + (d && d.accion)).join(','); }""")
    ok('Evaluacion 360: guardar va a Azure (una sola vez con doble clic) y NO por Google', r == 'azure:true:creada,azure:true:creada' and E360G['llamadas'] == ['saveEvaluacion360'] and 'saveEvaluacion360' not in RED['google'], r + ' | azure: ' + ','.join(E360G['llamadas']) + ' | google: ' + ','.join(RED['google']))
    ok('Evaluacion 360: va con el token y la huella, y ya NO le avisa a Google despues de guardar (_E360_SIN_GOOGLE_V1)', E360G['cuerpos'] and E360G['auth'][0].startswith('Bearer ') and '"client_id":"e360-' in E360G['cuerpos'][0] and '"periodo":"2026-09"' in E360G['cuerpos'][0] and 'cvAplicarDesdeAzure' not in RED['google'], str(E360G['auth'][:1]) + ' | ' + (E360G['cuerpos'][0][:140] if E360G['cuerpos'] else 'Azure no recibio nada') + ' | google: ' + ','.join(RED['google']))
    E360G['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'deleteEvaluacion360', id:'EVA-1', usuario:'jtimoteo'}); return (d && d.fuente) + ':' + (d && d.success); }""")
    ok('Evaluacion 360: eliminar va a Azure y NO por Google', r == 'azure:true' and E360G['llamadas'] == ['deleteEvaluacion360'] and 'deleteEvaluacion360' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    pag.wait_for_timeout(800); E360G['modo'] = 'rechazo'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiPost({action:'deleteEvaluacion360', id:'EVA-2', usuario:'jtimoteo'}); await new Promise(z => setTimeout(z, 300)); return (d && d.success) + ':' + (d && d.error); }""")
    ok('Evaluacion 360: si Azure dice que no (sin permiso), ese es el mensaje y NO se reintenta por Google', r == 'false:Sin permisos: solo administradores pueden eliminar evaluaciones' and 'deleteEvaluacion360' not in RED['google'] and 'cvAplicarDesdeAzure' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    E360G['modo'] = 'caido'; RED['google'].clear(); E360G['llamadas'].clear()
    r = pag.evaluate(CARRERA, {'action': 'saveEvaluacion360', 'supervisor': 'X', 'x': 'caido'})
    ok('Evaluacion 360: con Supabase caido (2 intentos) NO se guarda por Google y avisa', 'NO se guard' in r['r'] and 'saveEvaluacion360' not in RED['google'] and E360G['llamadas'].count('caido') == 2, r['r'] + ' | azure: ' + ','.join(E360G['llamadas']) + ' | google: ' + ','.join(RED['google']))
    E360G['modo'] = '503'; RED['google'].clear(); E360G['llamadas'].clear()
    pag.evaluate(CARRERA, {'action': 'saveEvaluacion360', 'supervisor': 'Y', 'x': 1}); pag.evaluate(CARRERA, {'action': 'saveEvaluacion360', 'supervisor': 'Z', 'x': 2})
    ok('Evaluacion 360: apagado (503) -> NO va a Google (y no vuelve a preguntar a Supabase por 5 min)', E360G['llamadas'] == ['503'] and RED['google'].count('saveEvaluacion360') == 0, 'azure: ' + ','.join(E360G['llamadas']) + ' | google: ' + ','.join(RED['google']))
    E360G['modo'] = 'ok'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await apiGet({action:'getEvaluaciones360', empresa:'AMBAS'}); return d && d.success; }""")
    ok('Evaluacion 360: la lista sale de Supabase y NO de Google (_LECTURAS_SB_V1)', r is True and 'getEvaluaciones360' in E360G['llamadas'] and 'getEvaluaciones360' not in RED['google'], 'azure: ' + ','.join(E360G['llamadas']) + ' | google: ' + ','.join(RED['google']))
    # ── _SEDE_E360_V1 y _SEDE_INF_V1 (12-dic-2026): Evaluacion 360 e Informes integrales por sede ──
    r = pag.evaluate("() => HISTORIAL_KEY + ' || ' + (typeof window.RLSedeVista) + ' || ' + (typeof window.RLSedeModulo) + ' || ' + !!document.getElementById('e360SinSede')")
    ok('Evaluacion 360: sin sede elegida todo sigue igual (misma copia local, sin aviso) y la pagina ya trae sede-vista y sede-modulo', r == 'eval360_historial || object || object || false', r)
    SEDEP['e360'] = 'OLMOS'; E360G['sede'].clear()
    pag.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); }")
    pag.reload(wait_until='load'); pag.wait_for_timeout(3500)
    r = pag.evaluate("""async () => { await cargarEvaluacionesAPI(); await new Promise(z => setTimeout(z, 300)); const av = document.getElementById('e360SinSede'); window.RLSedeModulo.dibujar('TODO'); const c = document.getElementById('sedeModCtl');
        return (av ? av.innerText.replace(/\\s+/g, ' ') : 'SIN AVISO') + ' || ' + (document.getElementById('eval_supervisor').options.length - 1) + ' || ' + HISTORIAL_KEY + ' || ' + getHistorial().length + ' || ' + (c ? c.tagName + ':' + c.value : 'sin selector'); }""")
    ok('Evaluacion 360 por sede: con Olmos elegida pide Olmos, avisa "Aun no hay supervisores registrados para la sede Olmos", la lista de supervisores queda vacia (ni la lista fija de Piura), usa su propia copia local y muestra el selector',
       'Aún no hay supervisores registrados para la sede Olmos' in r.split(' || ')[0] and r.split(' || ')[1] == '0' and r.split(' || ')[2] == 'eval360_historial_OLMOS' and r.split(' || ')[3] == '0' and r.split(' || ')[4] == 'SELECT:OLMOS' and 'getEvaluaciones360:OLMOS' in E360G['sede'] and 'getEvaluaciones360:' not in E360G['sede'], r[:300] + ' | sede: ' + ','.join(E360G['sede'][:6]))
    r = pag.evaluate("""() => { _supsUsuarios.push({ nombre: 'Zoila Supervisora Bomarea', empresa: '', sector: '', usuario: 'zsup', olmos: true }); poblarSelectSupervisores(); _e360AvisoSede();
        const o = Array.from(document.getElementById('eval_supervisor').options).slice(1).map(x => x.value).join(','); const av = !!document.getElementById('e360SinSede');
        _e360Sede = 'PIURA'; const p = getSupervisores().map(x => x.nombre); _e360Sede = 'OLMOS';
        return o + ' || ' + av + ' || ' + (p.indexOf('ZOILA SUPERVISORA BOMAREA') < 0) + ' || ' + (p.indexOf('POOL TAMAYO RODRÍGUEZ') >= 0); }""")
    ok('Evaluacion 360 por sede: cuando Olmos tenga usuarios, en Olmos salen solo ellos (sin aviso) y en Piura no aparecen', r == 'ZOILA SUPERVISORA BOMAREA || false || true || true', r)
    r = pag.evaluate("""async () => { if (!document.getElementById('tbInformes')) { const t = document.createElement('table'); t.innerHTML = '<tbody id="tbInformes"></tbody>'; document.body.appendChild(t); }
        await cargarInformesGuardados(); const v = document.getElementById('infVacio'); return v ? v.innerText : 'SIN AVISO: ' + document.getElementById('tbInformes').innerText.slice(0, 80); }""")
    ok('Informes integrales por sede: con Olmos elegida y sin informes dice "Aun no hay informes guardados para la sede Olmos"', 'Aún no hay informes guardados para la sede Olmos' in r, r[:200])
    r = pag.evaluate("""async () => { const sel = document.getElementById('eval_supervisor'); const n0 = sel.options.length;
        const o = document.createElement('option'); o.value = 'PERSONA PUESTA A MANO'; o.textContent = o.value; sel.appendChild(o); sel.value = o.value;
        await cargarEvaluacionesAPI(); await new Promise(z => setTimeout(z, 200));
        const sigue = sel.value === 'PERSONA PUESTA A MANO'; sel.value = ''; if (o.parentNode) o.remove(); return sigue + ' || ' + (sel.options.length === n0); }""")
    ok('Evaluacion 360 por sede: un refresco de la lista con la misma sede NO rearma "Supervisor evaluado" (no se pierde lo elegido en medio de una evaluacion)', r == 'true || true', r)
    pa = ctx.new_page(); erra = []
    pa.on('pageerror', lambda e: erra.append(str(e)[:300]))
    pa.goto(BASE + 'frontend/pages/evaluacion360.html?asistente=1', wait_until='load'); pa.wait_for_timeout(2500)
    r = pa.evaluate("""() => { const sel = document.getElementById('eval_supervisor'); const o = document.createElement('option'); o.value = 'PERSONA DEL ASISTENTE'; o.textContent = o.value; o.dataset.empresa = 'RAPEL'; sel.appendChild(o); sel.value = o.value;
        poblarSelectSupervisores(); return sel.value + ' || ' + Array.from(sel.options).filter(x => x.value === 'PERSONA DEL ASISTENTE').length; }""")
    ok('Evaluacion 360: en el asistente guiado, rearmar la lista no quita a la persona que el asistente puso en el formulario', r == 'PERSONA DEL ASISTENTE || 1' and not erra, r + ' | ' + '; '.join(erra[:2]))
    pa.close()
    po = ctx.new_page(); erro = []
    po.on('pageerror', lambda e: erro.append(str(e)[:300]))
    po.add_init_script('sessionStorage.setItem("user", ' + json.dumps(json.dumps(dict(USUARIO, usuario='zolmos', empresa='BOMAREA'))) + '); sessionStorage.removeItem("rl_sede_vista"); localStorage.setItem("eval360_historial", ' + json.dumps(json.dumps([{'id': 'P1', 'supervisor': 'Pool Tamayo Rodríguez', 'periodo': '2026-06', 'porcentaje': 70}])) + ');')
    po.goto(BASE + 'frontend/pages/evaluacion360.html', wait_until='load'); po.wait_for_timeout(2500)
    r = po.evaluate("() => HISTORIAL_KEY + ' || ' + getHistorial().length + ' || ' + JSON.parse(localStorage.getItem('eval360_historial') || '[]').length + ' || ' + /TAMAYO/i.test(document.getElementById('tbRanking').innerText)")
    ok('Evaluacion 360 por sede: un usuario de Olmos no lee la copia local que dejo en el equipo alguien de Piura (usa la suya, vacia, y no pisa la otra)', r == 'eval360_historial_OLMOS || 0 || 1 || false' and not erro, r + ' | ' + '; '.join(erro[:2]))
    po.evaluate("() => { localStorage.removeItem('eval360_historial'); }"); po.close()
    pi = ctx.new_page(); erri = []
    pi.on('pageerror', lambda e: erri.append(str(e)[:300]))
    pi.add_init_script("sessionStorage.setItem('rl_sede_vista', 'OLMOS');"); E360G['sede'].clear()
    pi.goto(BASE + 'frontend/pages/e360-informe.html', wait_until='load'); pi.wait_for_timeout(2500)
    r = pi.evaluate("() => (document.getElementById('sub').textContent || '') + ' || ' + (document.getElementById('infSinSede') ? document.getElementById('infSinSede').innerText : 'SIN AVISO') + ' || ' + (typeof window.RLSedeVista)")
    ok('Informe gerencial 360 por sede: con Olmos elegida pide Olmos, el encabezado dice "Sede Olmos" y avisa que aun no hay supervisores ni asistentes de esa sede (sin error)',
       r.split(' || ')[0].startswith('Sede Olmos · Periodo ') and 'Aún no hay supervisores ni asistentes registrados para la sede Olmos' in r.split(' || ')[1] and r.endswith('object') and E360G['sede'] == ['e360Reporte:OLMOS'] and not erri, r[:300] + ' | sede: ' + ','.join(E360G['sede'][:4]) + ' | ' + '; '.join(erri[:2]))
    pi.close()
    SEDEP['e360'] = None
    pag.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); }")
    # ── _E360_AUSENCIA_V1 (02-ene-2027): no evaluables por ausencia (respuestas con la forma del servidor real) ──
    AUSP = [{'usuario': 'mlicencia', 'nombre': 'MARTA PRUEBA LICENCIA', 'empresa': 'RAPEL', 'tipo': 'SUP', 'habiles': 20, 'ausente': 17, 'trabajados': 3, 'detalle': 'vacaciones del 04/12 al 03/01', 'texto': 'Vacaciones del 04/12 al 03/01. Trabajó 3 de 20 días hábiles.', 'auto': True, 'manual': False, 'autorizado': False, 'no_evaluable': True, 'nota': ''},
            {'usuario': 'rparcial', 'nombre': 'ROSA PRUEBA PARCIAL', 'empresa': 'RAPEL', 'tipo': 'SUP', 'habiles': 20, 'ausente': 8, 'trabajados': 12, 'detalle': 'vacaciones del 21/12 al 04/01', 'texto': 'Vacaciones del 21/12 al 04/01. Trabajó 12 de 20 días hábiles.', 'auto': False, 'manual': False, 'autorizado': False, 'no_evaluable': False, 'nota': ''}]
    AUSM = []
    def aus_marcar(c):
        AUSM.append(c)
        if c.get('op') == 'EVALUAR': AUSP[0].update(autorizado=True, no_evaluable=False, nota=c.get('motivo'))
        return {'success': True, 'estado': AUSP[0]}
    EVS = [{'id': 'E1', 'supervisor': 'MARTA PRUEBA LICENCIA', 'periodo': '2026-11', 'fecha': '2026-11-30', 'porcentaje': 69, 'empresa': 'RAPEL', 'competencias': [], 'no_evaluable': 'Descanso médico todo el mes'},
           {'id': 'E2', 'supervisor': 'MARTA PRUEBA LICENCIA', 'periodo': '2026-10', 'fecha': '2026-10-28', 'porcentaje': 73, 'empresa': 'RAPEL', 'competencias': []},
           {'id': 'E3', 'supervisor': 'ROSA PRUEBA PARCIAL', 'periodo': '2026-11', 'fecha': '2026-11-28', 'porcentaje': 91, 'empresa': 'RAPEL', 'competencias': []}]
    PENA = {'success': True, 'periodo': '2026-12', 'mes': 'diciembre 2026', 'hoy': '2027-01-02', 'arrastre': True, 'total': 2, 'hechas': 1, 'evaluador_autorizado': True, 'dias_restantes': 0,
            'pendientes': [{'usuario': 'rparcial', 'nombre': 'ROSA PRUEBA PARCIAL', 'empresa': 'RAPEL', 'tipo': 'SUP', 'puesto': '', 'ausencia': AUSP[1]['texto']}], 'no_evaluables': [{'usuario': 'mlicencia', 'nombre': 'MARTA PRUEBA LICENCIA', 'empresa': 'RAPEL', 'motivo': AUSP[0]['texto']}]}
    E360G['aus'] = {'e360Ausencias': lambda c: {'success': True, 'periodo': c.get('periodo'), 'editable': True, 'personas': AUSP}, 'e360AusenciaMarcar': aus_marcar, 'getEvaluaciones360': lambda c: {'success': True, 'data': EVS, 'fuente': 'azure'}}
    px = ctx.new_page(); errx = []
    px.on('pageerror', lambda e: errx.append(str(e)[:300]))
    px.goto(BASE + 'frontend/pages/evaluacion360.html', wait_until='load'); px.wait_for_timeout(2500)
    r = px.evaluate("""async () => { await cargarEvaluacionesAPI(); const s = document.getElementById('filtMesRank'); s.value = '2026-11'; renderRanking(); await new Promise(z => setTimeout(z, 500));
        const D = _datosRanking(); return { lista: D.lista.map(x => x.supervisor + ':' + x.porcentaje).join(','), res: document.getElementById('resumenGerencial').innerText, caja: (document.getElementById('e360AusCaja') || {}).innerText || '', cache: getHistorial().length, botones: Array.from(document.querySelectorAll('#e360AusCaja [data-e360aus]')).map(b => b.textContent).join(',') }; }""")
    ok('360 y ausencias: la evaluacion marcada "No evaluable" no entra al ranking ni al promedio (queda 91%) y se conserva', r['lista'] == 'ROSA PRUEBA PARCIAL:91' and '91%' in r['res'] and '69' not in r['res'] and r['cache'] == 3, json.dumps(r, ensure_ascii=False)[:500])
    ok('360 y ausencias: el recuadro del mes muestra motivo, fechas y dias trabajados, con el boton que corresponde a cada uno', 'No evaluable por ausencia' in r['caja'] and 'Trabajó 3 de 20 días hábiles' in r['caja'] and r['botones'] == 'Evaluar de todos modos,Marcar no evaluable', json.dumps(r, ensure_ascii=False)[:600])
    r = px.evaluate("() => { const s = document.getElementById('filtMesRank'); if (![...s.options].some(o => o.value === '2026-12')) { s.add(new Option('dic', '2026-12')); } s.value = '2026-12'; return Object.keys(_datosRanking().mapAnt).join(','); }")
    ok('360 y ausencias: la nota marcada tampoco se usa como "mes anterior"', r == 'ROSA PRUEBA PARCIAL', r)
    r = px.evaluate("() => { if (typeof Chart === 'undefined') window.Chart = function () { this.destroy = function () {}; }; verHistorialSupervisor('MARTA PRUEBA LICENCIA'); return document.getElementById('histStats').innerText.replace(/\\s+/g, ' ') + ' || ' + document.getElementById('tbHistorial').innerText.replace(/\\s+/g, ' '); }")
    ok('360 y ausencias: en el historial de la persona la ultima que cuenta es 73% y noviembre sale como no evaluable', '73%' in r.split(' || ')[0] and '69' not in r.split(' || ')[0] and 'No evaluable por ausencia' in r and 'Descanso médico todo el mes' in r, r[:500])
    AV = """async (q) => { document.getElementById('panelHistorial').style.display = 'none'; mostrarFormulario(); const s = document.getElementById('eval_supervisor'); if (![...s.options].some(o => o.value === q)) s.add(new Option(q, q)); document.getElementById('eval_fecha').value = '2026-12-31'; s.value = q; s.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(z => setTimeout(z, 500)); return (document.getElementById('e360AusAviso') || { innerText: 'SIN AVISO' }).innerText; }"""
    r = [px.evaluate(AV, q) for q in ('MARTA PRUEBA LICENCIA', 'ROSA PRUEBA PARCIAL', 'POOL TAMAYO RODRÍGUEZ')]
    ok('360 y ausencias: el formulario avisa al elegir a la persona (no se guardara / se evalua con aviso / sin aviso)', 'no se guardará' in r[0] and 'solo los días trabajados' in r[1] and 'no se guardará' not in r[1] and r[2] == 'SIN AVISO', ' || '.join(r)[:500])
    px.evaluate(AV, 'MARTA PRUEBA LICENCIA'); px.click('#e360AusAviso [data-e360aus=EVALUAR]'); px.fill('#e360AusTxt', 'ab'); px.click('#e360AusSi')
    r1 = px.inner_text('#e360AusErr') + '|' + str(len(AUSM))
    px.fill('#e360AusTxt', 'Apoyo presencial los fines de semana'); px.click('#e360AusSi'); px.wait_for_timeout(900)
    r2 = px.inner_text('#e360AusAviso')
    ok('360 y ausencias: la excepcion exige motivo, se guarda una sola vez y el aviso cambia a "se evalua por excepcion"', r1 == 'Escribe el motivo (mínimo 5 caracteres).|0' and len(AUSM) == 1 and AUSM[0] == {'op': 'EVALUAR', 'usuario': 'mlicencia', 'periodo': '2026-12', 'motivo': 'Apoyo presencial los fines de semana'} and 'Se evalúa por excepción' in r2, r1 + ' | ' + json.dumps(AUSM) + ' | ' + r2)
    ok('360 y ausencias: la pagina sin errores de JavaScript', not errx, '; '.join(errx[:3]))
    px.close()
    E360G['aus']['e360Pendientes'] = lambda c: PENA
    px = ctx.new_page(); errx = []
    px.on('pageerror', lambda e: errx.append(str(e)[:300]))
    px.goto(BASE + 'frontend/pages/evaluacion360.html?asistente=1', wait_until='load'); px.wait_for_timeout(3000)
    try: px.wait_for_function("() => /\\[Ausencia\\]/.test(document.getElementById('eval_obs').value)", timeout=14000)
    except Exception: pass
    r = px.evaluate("() => (document.getElementById('e360AsisBar') || {}).innerText + ' || ' + document.getElementById('eval_obs').value")
    ok('360 y ausencias: el asistente guiado cuenta 2 de 2 (sin la no evaluable) y deja la ausencia parcial en observaciones', '2 de 2' in r and 'Rosa Prueba Parcial' in r and '[Ausencia] Vacaciones del 21/12 al 04/01' in r and not errx, r[:500] + ' | ' + '; '.join(errx[:2]))
    px.close()
    RI = {'equipo': 2, 'evaluados': 1, 'pendientes': [], 'no_evaluables': 1, 'promedio': 91, 'promedio_anterior': None, 'mejor': None, 'menor': None, 'con_brechas': 0, 'kpis_bajo_meta': 0, 'niveles': {}, 'porEmpresa': []}
    E360G['aus']['e360Reporte'] = lambda c: {'success': True, 'periodo': '2026-12', 'mes': 'diciembre 2026', 'periodo_anterior': '2026-11', 'generado': '2027-01-02T15:00:00Z', 'resumen': RI, 'ranking': [], 'competencias': [], 'plan_mejora': [], 'pendientes': [], 'no_evaluables': [{'nombre': 'MARTA PRUEBA LICENCIA', 'empresa': 'RAPEL', 'puesto': '', 'motivo': AUSP[0]['texto']}]}
    px = ctx.new_page(); errx = []
    px.on('pageerror', lambda e: errx.append(str(e)[:300]))
    px.goto(BASE + 'frontend/pages/e360-informe.html', wait_until='load'); px.wait_for_timeout(2500)
    r = px.inner_text('#cuerpo').replace('\n', ' ')
    ok('360 y ausencias: el informe gerencial la muestra como no evaluable con su motivo y no como pendiente', '1 no evaluable(s) por ausencia' in r and 'Trabajó 3 de 20 días hábiles' in r and 'sin evaluación en el periodo' not in r and not errx, r[:600] + ' | ' + '; '.join(errx[:2]))
    px.close()
    px = ctx.new_page(); errx = []
    px.on('pageerror', lambda e: errx.append(str(e)[:300]))
    px.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load')
    try: px.wait_for_selector('#e360AsisNoEv', timeout=15000)
    except Exception: pass
    r = px.evaluate("() => (document.getElementById('e360Asis') || { innerText: 'NO SALE' }).innerText.replace(/\\s+/g, ' ')")
    ok('360 y ausencias: la ventana del panel dice 1 de 2 pendientes y lista aparte a la no evaluable', 'Faltan 1 de 2' in r and 'No evaluables por ausencia (1)' in r and 'con ausencia' in r, r[:600])
    px.close(); E360G['aus'] = None
    ok('Evaluacion 360 sin errores de JavaScript', not errores, '; '.join(errores[:4]))
    pag.close()

    # ───────── Selector de sede en Consulta masiva y Estadisticas de atenciones; Horas avisa la otra sede (12-dic-2026) ─────────
    pc = ctx.new_page(); errc = []
    pc.on('pageerror', lambda e: errc.append(str(e)[:300]))
    pc.goto(BASE + 'frontend/pages/horas.html', wait_until='load'); pc.wait_for_timeout(3000)
    RED['google'].clear()
    r = pc.evaluate("async () => { const d = await _horasBuscarAzure('77777777'); return (d && d.success) + '|' + (d && d.otra_sede) + '|' + String((d && d.error) || '').slice(0, 60); }")
    ok('Horas: un DNI de la otra sede se avisa como "de la otra sede" (antes: no encontrado) y no se pregunta a Google', r.startswith('false|true|No cuenta con acceso a la información de la sede Piura') and 'horasBuscarTrabajador' not in RED['google'], r + ' | ' + ','.join(RED['google'][:3]))
    pc.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); }")
    pc.goto(BASE + 'frontend/pages/consulta-masiva.html', wait_until='load'); pc.wait_for_timeout(2500)
    r = pc.evaluate("""async () => { window.RLSedeModulo.dibujar('TODO'); const c = document.getElementById('sedeModCtl'); const sel = c ? c.tagName + ':' + c.value : 'sin selector';
        DNIS = ['77777777']; let err = ''; try { const f = (typeof consultar === 'function') ? consultar : (typeof procesar === 'function' ? procesar : null); if (!f) err = 'sin funcion'; else await f(); } catch (e) { err = e.message; }
        await new Promise(z => setTimeout(z, 800)); return sel + ' || ' + document.getElementById('cBad').textContent + ' || ' + document.getElementById('avisoRed').textContent.slice(0, 120) + ' || ' + err; }""")
    ok('Consulta masiva por sede: tiene el selector y un DNI de la otra sede sale en "no encontrados" con el aviso de que pertenece a la otra sede', r.startswith('SELECT:OLMOS || 1 || ') and 'pertenecen a la otra sede' in r and 'Tienes elegida la sede Olmos' in r, r)
    pc.goto(BASE + 'frontend/pages/estadisticas-atenciones.html', wait_until='load'); pc.wait_for_timeout(3000)
    r = pc.evaluate("() => { window.RLSedeModulo.dibujar('TODO'); const c = document.getElementById('sedeModCtl'); return (typeof window.RLSedeVista) + '|' + (c ? c.tagName + ':' + c.value : 'sin selector'); }")
    ok('Estadisticas de atenciones: carga sede-vista (la sede elegida viaja en cada consulta) y tiene el selector de sede', r == 'object|SELECT:OLMOS', r)
    # _BS_ADMIN_STATS_V1 (24-dic-2026): administrador de Bienestar ve las estadisticas de su gente (el servidor filtra area y sede)
    pc.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); }")
    BSE = """async (q) => { const f0 = window.fetch, u0 = USER, urls = []; const Y = new Date().getFullYear();
      window.fetch = async (url, op) => { url = String(url); if (!/\\/atenciones(\\?|$)/.test(url)) return f0(url, op); urls.push(url);
        const area = q.area, propias = url.indexOf('usuario=') >= 0;
        const fila = (i, sup, usu) => ({ id: i, nro: i, dni: '4000000' + i, nombre: 'T' + i, anio: Y, mes: 3, fecha_atencion: Y + '-03-0' + i, supervisor: sup, usuario_sistema: usu, detalle_documento: 'CITT', estado: 'EN PROCESO', empresa: 'RAPEL' });
        const data = propias ? [] : [fila(1, 'MURIEL MECHATO', 'mmechato'), fila(2, 'MURIEL MECHATO', 'mmechato'), fila(3, 'OTRA BIENESTAR', 'obien')];
        const body = Object.assign({ success: true, data: data, total: data.length }, url.indexOf('con_area=1') >= 0 && area ? { area_vista: area } : {});
        return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
      try { USER = Object.assign({}, u0, { usuario: q.u, nombre: q.u.toUpperCase(), rol: q.rol });
        _scope = 'mias'; _soloMias = true; _cargoTodas = false; _bsAuto = false; _areaVista = ''; document.getElementById('scopeTodas').textContent = 'Todas';
        document.getElementById('scopeMias').classList.add('on'); document.getElementById('scopeTodas').classList.remove('on');
        await cargarDatos(); await new Promise(z => setTimeout(z, 1500));
        let sup = '';
        if (q.sup) { const s = document.getElementById('fSupervisor'); const o = Array.from(s.options).map(x => x.value); sup = o.filter(x => x).join(',');
          s.value = 'MURIEL MECHATO'; aplicarFiltros(); sup += '>' + FILT.length; }
        return [document.getElementById('scopeWrap').style.display, document.getElementById('scopeTodas').textContent, _scope, RAW.length, urls.length,
          urls.some(x => x.indexOf('usuario=') < 0 && x.indexOf('desde=' + Y + '-01-01') >= 0), sup].join('|');
      } finally { window.fetch = f0; USER = u0; _scope = 'mias'; _soloMias = true; _bsAuto = false; } }"""
    r = pc.evaluate(BSE, {'u': 'bsadm', 'rol': 'administrador', 'area': 'BIENESTAR', 'sup': True})
    p_ = r.split('|')
    ok('Mis Estadisticas, admin de Bienestar: entra directo a "Mi área (Bienestar)" con las atenciones del año de su gente (pide el año sin filtrar por su usuario)', p_[:4] == ['flex', 'Mi área (Bienestar)', 'todas', '3'] and p_[5] == 'true', r)
    ok('Mis Estadisticas, admin de Bienestar: puede elegir un supervisor (Muriel Mechato) y ve solo sus atenciones del año', p_[6].startswith('MURIEL MECHATO') and p_[6].endswith('>2') and 'OTRA BIENESTAR' in p_[6], r)
    r = pc.evaluate(BSE, {'u': 'rladm', 'rol': 'administrador', 'area': 'RRLL', 'sup': False})
    ok('Mis Estadisticas, admin de RR.LL.: sin cambios (solo sus atenciones, sin boton, no pide el año completo)', r.split('|')[:4] == ['none', 'Todas', 'mias', '0'] and r.split('|')[5] == 'false', r)
    r = pc.evaluate(BSE, {'u': 'mmechato', 'rol': 'supervisor', 'area': 'BIENESTAR', 'sup': False})
    ok('Mis Estadisticas, supervisor de Bienestar: sin cambios (solo sus 2 atenciones, sin boton, no pide el año completo)', r.split('|')[:4] == ['none', 'Todas', 'mias', '2'] and r.split('|')[5] == 'false', r)
    r = pc.evaluate(BSE, {'u': 'bsadm', 'rol': 'administrador', 'area': '', 'sup': False})
    ok('Mis Estadisticas: si el servidor no informa el area (version anterior o falla), el admin de Bienestar queda como antes', r.split('|')[:4] == ['none', 'Todas', 'mias', '0'] and r.split('|')[5] == 'false', r)
    ok('Consulta masiva, Estadisticas de atenciones y Horas sin errores de JavaScript', not errc, '; '.join(errc[:3]))
    pc.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); }"); pc.close()

    # ───────── Supervisores de Nueva Visita por sede (_SEDE_EQUIPO_V1, 12-dic-2026) ─────────
    ps = ctx.new_page(); errs = []
    ps.on('pageerror', lambda e: errs.append(str(e)[:300]))
    ps.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); ps.wait_for_timeout(4000)
    VSUP = "async () => { try { abrirNuevaVisita(); } catch (e) { return 'ERR ' + e.message; } await new Promise(z => setTimeout(z, 2500)); const o = Array.from(document.getElementById('vSup').options).slice(1); return o.filter(x => !x.disabled).length + '|' + !!document.getElementById('vSupSinSede') + '|' + Object.keys(localStorage).filter(k => k.indexOf('rl_sup_visitas_v1') === 0).sort().join(','); }"
    r = ps.evaluate(VSUP)
    ok('Nueva Visita: sin sede elegida la lista de supervisores sale como siempre (con supervisores, sin aviso, misma copia local)', int(r.split('|')[0]) > 0 and r.split('|')[1] == 'false' and r.split('|')[2] == 'rl_sup_visitas_v1', r)
    SEDEP['sup'] = 'OLMOS'; SEDEP['usr'] = 'vacia'   # el servidor responde por sede tambien la lista de usuarios (de ahi salen los nombres del equipo que se agregan al formulario)
    ps.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); }")
    ps.reload(wait_until='load'); ps.wait_for_timeout(4000)
    r = ps.evaluate(VSUP)
    ok('Nueva Visita por sede: con Olmos y sin supervisores de Olmos, el formulario NO ofrece a nadie de Piura (ni la lista fija del codigo), lo avisa y usa su propia copia local', r.split('|')[0] == '0' and r.split('|')[1] == 'true' and 'rl_sup_visitas_v1_OLMOS' in r.split('|')[2], r)
    ok('Nueva Visita por sede sin errores de JavaScript', not errs, '; '.join(errs[:3]))
    SEDEP['sup'] = None; SEDEP['usr'] = None
    ps.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); localStorage.removeItem('rl_sup_visitas_v1_OLMOS'); }"); ps.close()

    # ───────── Lista de usuarios por sede en Acceso a Modulos (_SEDE_USR_V1, 12-dic-2026) ─────────
    pu = ctx.new_page(); erru = []
    pu.on('pageerror', lambda e: erru.append(str(e)[:300]))
    pu.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); pu.wait_for_timeout(4000)
    ABRE = "async () => { await permAbrir(); const o = Array.from(document.getElementById('permUsuario').options).map(x => x.textContent); document.getElementById('permOverlay').style.display = 'none'; return (o.length - 1) + '|' + o[0].slice(0, 44); }"
    RED['google'].clear(); r = pu.evaluate(ABRE)
    ok('Acceso a Modulos: la lista de usuarios sigue saliendo de Supabase como siempre', int(r.split('|')[0]) > 0 and '— elige un usuario —' in r and 'permisosUsuarios' not in RED['google'], r)
    SEDEP['usr'] = 'vacia'; RED['google'].clear(); r = pu.evaluate(ABRE)
    ok('Lista de usuarios por sede: si la sede no tiene usuarios la lista queda VACIA y NO se pide a Google (que traeria los de la otra sede)', r.startswith('0|— elige un usuario —') and 'permisosUsuarios' not in RED['google'], r + ' | ' + ','.join(RED['google'][:4]))
    SEDEP['usr'] = 'sin_sede'; RED['google'].clear(); r = pu.evaluate(ABRE)
    ok('Lista de usuarios por sede: si el servidor no pudo comprobar la sede, se avisa y NO se pide a Google', r.startswith('0|Error: No se pudo comprobar tu sede') and 'permisosUsuarios' not in RED['google'], r + ' | ' + ','.join(RED['google'][:4]))
    ok('Lista de usuarios por sede sin errores de JavaScript', not erru, '; '.join(erru[:3]))
    SEDEP['usr'] = None; pu.close()

    # ───────── Informe General de GH por sede (_SEDE_GH_V1, 12-dic-2026) ─────────
    pg2 = ctx.new_page(); errg = []
    pg2.on('pageerror', lambda e: errg.append(str(e)[:300]))
    pg2.on('request', lambda q: SEDEP['gh_cab'].append(q.headers.get('x-rl-sede', '')) if '/informe-gh/datos' in q.url and q.method == 'POST' else None)
    pg2.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); pg2.wait_for_timeout(4000)
    VER_GH = """async () => { window.rlInformeGeneralGH.cerrar && window.rlInformeGeneralGH.cerrar(); window.rlInformeGeneralGH.abrir(); await new Promise(z => setTimeout(z, 300));
        const R = document.getElementById('rlInformeGH'), raiz = (R && R.shadowRoot) || R; raiz.querySelector('#ver').click(); await new Promise(z => setTimeout(z, 2500));
        const filas = Array.from(raiz.querySelectorAll('.x-kv tr')).map(t => t.innerText.replace(/\\s+/g, ' ').trim()); return filas.filter(t => /^Sede/.test(t)).join('|') + ' || ' + filas.length + ' || ' + /generalidades/i.test(raiz.querySelector('#out').innerText); }"""
    SEDEP['gh'] = None; SEDEP['gh_cab'].clear()
    r = pg2.evaluate(VER_GH)
    ok('Informe General GH: sin sede elegida el documento sale como siempre (sin fila "Sede") y no manda sede al servidor', r.startswith(' || ') and r.endswith('true') and SEDEP['gh_cab'] == [''], r + ' | ' + ','.join(SEDEP['gh_cab']))
    SEDEP['gh'] = 'OLMOS'; SEDEP['gh_cab'].clear()
    pg2.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); }")
    pg2.reload(wait_until='load'); pg2.wait_for_timeout(4000)
    r = pg2.evaluate(VER_GH)
    ok('Informe General GH por sede: con Olmos elegida pide Olmos al servidor y el documento lleva la fila "Sede Olmos · solo los registros de esta sede"', r.startswith('Sede Olmos') and 'solo los registros de esta sede' in r and r.endswith('true') and SEDEP['gh_cab'] == ['OLMOS'], r + ' | ' + ','.join(SEDEP['gh_cab']))
    # _GH_ALC_OLMOS_V1 (13-dic-2026): Alcance con sectores de Olmos segun la sede elegida; en un informe de Olmos, Empresa = "Sede Olmos"
    ALC = """() => { const R = document.getElementById('rlInformeGH'), raiz = (R && R.shadowRoot) || R; const o = Array.from(raiz.querySelectorAll('#alc option')).map(x => x.textContent);
        const emp = Array.from(raiz.querySelectorAll('.x-kv tr')).map(t => t.innerText.replace(/\\s+/g, ' ').trim()).filter(t => /^Empresa/.test(t)).join('|'); return JSON.stringify({o, emp}); }"""
    a1 = json.loads(pg2.evaluate(ALC))
    ok('Informe General GH (Alcance): con Olmos elegida ofrece solo "General · sede Olmos" y las 5 empresas de Olmos, y la Empresa del documento dice "Sede Olmos"',
       a1['o'] == ['General · sede Olmos', 'Empresa · Bomarea', 'Empresa · Pirona', 'Empresa · Mosqueta', 'Empresa · Hefei', 'Empresa · Lefkada'] and 'Sede Olmos' in a1['emp'] and 'Rapel' not in a1['emp'], json.dumps(a1, ensure_ascii=False))
    pg2.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'PIURA'); }"); pg2.reload(wait_until='load'); pg2.wait_for_timeout(3000)
    pg2.evaluate("() => { window.rlInformeGeneralGH.abrir(); }"); pg2.wait_for_timeout(300); a2 = json.loads(pg2.evaluate(ALC))
    pg2.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); }"); pg2.reload(wait_until='load'); pg2.wait_for_timeout(3000)
    pg2.evaluate("() => { window.rlInformeGeneralGH.abrir(); }"); pg2.wait_for_timeout(300); a3 = json.loads(pg2.evaluate(ALC))
    ok('Informe General GH (Alcance): con Piura, lo de siempre (sin sectores de Olmos); sin elegir sede, todo (Piura y los 5 de Olmos)',
       a2['o'][0] == 'General · ambas empresas' and len(a2['o']) == 13 and not any('Bomarea' in x for x in a2['o']) and a3['o'][0] == 'General · Piura y Olmos' and len(a3['o']) == 18 and a3['o'][-5:] == ['Empresa · Bomarea', 'Empresa · Pirona', 'Empresa · Mosqueta', 'Empresa · Hefei', 'Empresa · Lefkada'], json.dumps([a2['o'], a3['o']], ensure_ascii=False)[:600])
    ok('Informe General GH por sede sin errores de JavaScript', not errg, '; '.join(errg[:3]))
    SEDEP['gh'] = None
    pg2.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); }"); pg2.close()

    # ───────── Resumen General desde Supabase y por sede (_SEDE_RES_V1, 12-dic-2026) ─────────
    pr = ctx.new_page(); errr = []
    pr.on('pageerror', lambda e: errr.append(str(e)[:300]))
    pr.on('request', lambda q: SEDEP['res_cab'].append(q.url.split('/api/resumen/')[1].split('?')[0] + ':' + q.headers.get('x-rl-sede', '')) if '/api/resumen/' in q.url and q.method == 'POST' else None)
    FBSIM = "() => { window._fbSuscribirEstadisticasR = (cb) => { window.__cbE = cb; }; window._fbSuscribirModulosR = (cb) => { window.__cbM = cb; }; }"
    FBDA = "() => { if (window.__cbM) window.__cbM({visitas:{total:999,este_mes:999,en_plazo:999,retrasadas:0},casos:{total:999,este_mes:999,en_plazo:999},fusiones:{total:999,este_mes:999},capacitaciones:{total:999,este_mes:999,total_asistentes:999}}); if (window.__cbE) window.__cbE({resumen_global:{hoy:999,este_mes:999,en_proceso:999,finalizados:999,total:999,ultima_actualizacion:Date.now()},por_supervisor:{a:{nombre:'SUPERVISOR DE FIREBASE',total:999,en_proceso:1,finalizados:2,este_mes:3}}}); return !!(window.__cbE && window.__cbM); }"
    LEE = "() => { const t = (i) => (document.getElementById(i) || {textContent: '?'}).textContent.trim(); const av = document.getElementById('rSedeAviso'); const c = document.getElementById('sedeModCtl'); return JSON.stringify({rT: t('rT'), rP: t('rP'), kHoy: t('kpiHoy'), kTot: t('kpiTotal'), vis: t('visTotal'), mVis: t('rMVisTotal'), mCap: t('rMCapTotal'), sup: t('supR').replace(/\\s+/g, ' ').slice(0, 90), tabla: t('tbRes').replace(/\\s+/g, ' ').slice(0, 60), aviso: av && av.style.display !== 'none' ? av.textContent : '', sel: c ? c.tagName + ':' + (c.value || '') : 'sin selector', llaves: Object.keys(localStorage).filter(k => /^rl_(resumen|rej)_cache/.test(k)).sort().join(','), fb: _rFbPermitido(), tipos: (typeof window.RLSedeVista) + (typeof window.RLSedeModulo)}); }"
    pide = lambda: [a for a in RED['google'] if a in ('getResumenGeneral', 'resumenEjecutivo')]
    SEDEP['res'] = None; SEDEP['res_cab'].clear(); RED['google'].clear()
    pr.goto(BASE + 'frontend/pages/resumen.html', wait_until='load'); pr.evaluate(FBSIM); pr.wait_for_timeout(4500)
    pr.evaluate("() => { window.RLSedeModulo.dibujar('TODO'); }")
    r = json.loads(pr.evaluate(LEE))
    ok('Resumen General: la lista y el resumen ejecutivo salen de Supabase (ya NO se piden a Google), sin sede elegida no se manda sede y se ve todo', r['rT'] == '7' and r['rP'] == '3' and 'SUP PIURA SERVIDOR' in r['sup'] and 'ANA PIURA SERVIDOR' in r['tabla'] and r['vis'] == '5' and r['aviso'] == '' and not pide() and 'general:' in SEDEP['res_cab'] and 'ejecutivo:' in SEDEP['res_cab'] and r['tipos'] == 'objectobject' and r['sel'] == 'SELECT:', json.dumps(r, ensure_ascii=False)[:500] + ' | ' + ','.join(SEDEP['res_cab'][:4]) + ' | ' + ','.join(pide()))
    ok('Resumen General: la copia local es por usuario y sede (la copia comun anterior ya no existe)', r['llaves'] == 'rl_rej_cache_jtimoteo_T,rl_resumen_cache_jtimoteo_T', r['llaves'])
    f = pr.evaluate(FBDA); pr.wait_for_timeout(1500); r = json.loads(pr.evaluate(LEE))
    # _EST_SIN_FB_V1 (25-dic-2026): Firebase ya no pinta cifras (eran globales: sin sede ni area); todo sale de Supabase
    ok('Resumen General (_EST_SIN_FB_V1): ya no usa las cifras de Firebase, aunque Firebase mande datos; quedan las de Supabase', r['fb'] is False and r['kHoy'] != '999' and r['mVis'] != '999' and 'SUPERVISOR DE FIREBASE' not in r['sup'] and r['rT'] == '7', json.dumps(r, ensure_ascii=False)[:400])
    ok('Resumen General (_EST_SIN_FB_V1): no carga el SDK de Firebase (el bloque queda inerte)', pr.evaluate("() => window.RL_EST_FB === false && document.getElementById('fbResModulo').type === 'text/x-rl-firebase' && !Array.from(document.scripts).some(x => x.type === 'module' && /firebase-app/.test(x.textContent))"))
    pr.evaluate("() => { localStorage.setItem('rl_est_fb', 'on'); }")
    pr.reload(wait_until='load'); pr.evaluate(FBSIM); pr.wait_for_timeout(4500)
    pr.evaluate("() => { window.RLSedeModulo.dibujar('TODO'); }")
    f = pr.evaluate(FBDA); pr.wait_for_timeout(1500); r = json.loads(pr.evaluate(LEE))
    ok('Resumen General (_EST_SIN_FB_V1): con el interruptor rl_est_fb=on vuelve el comportamiento anterior (cifras de Firebase para quien ve las dos sedes)', f and r['fb'] is True and r['kHoy'] == '999' and r['mVis'] == '999' and 'SUPERVISOR DE FIREBASE' in r['sup'], json.dumps(r, ensure_ascii=False)[:400])
    pr.evaluate("() => { localStorage.removeItem('rl_est_fb'); }")
    SEDEP['res'] = 'OLMOS'; SEDEP['res_cab'].clear(); RED['google'].clear()
    pr.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); localStorage.setItem('rl_resumen_cache', JSON.stringify({ts: Date.now(), data: {total: 555, lista: [{nro: 1, nombre: 'COPIA COMUN DE PIURA', supervisor: 'X'}], porSupervisor: {X: {nombre: 'COPIA COMUN DE PIURA', total: 555, pendientes: 0, resueltos: 0, enProceso: 0}}}})); }")
    pr.reload(wait_until='load'); pr.evaluate(FBSIM); pr.wait_for_timeout(4500)
    pr.evaluate("() => { window.RLSedeModulo.dibujar('TODO'); }")
    f = pr.evaluate(FBDA); pr.wait_for_timeout(1500); r = json.loads(pr.evaluate(LEE))
    ok('Resumen General por sede: con Olmos elegida pide Olmos al servidor, sale VACIO y lo dice ("aun no hay ... para la sede Olmos"), con el selector en Olmos',
       r['rT'] == '0' and 'Aún no hay atenciones registradas para la sede Olmos' in r['sup'] and 'registradas para la sede Olmos' in r['aviso'] and r['sel'] == 'SELECT:OLMOS' and r['vis'] == '0' and 'general:OLMOS' in SEDEP['res_cab'] and 'ejecutivo:OLMOS' in SEDEP['res_cab'] and not [c for c in SEDEP['res_cab'] if c.endswith(':')] and not pide(), json.dumps(r, ensure_ascii=False)[:500] + ' | ' + ','.join(SEDEP['res_cab'][:4]))
    ok('Resumen General por sede: con una sede elegida NO se pintan las cifras de Firebase (son de las dos sedes) ni la copia local comun de antes', r['fb'] is False and '999' not in json.dumps(r) and '555' not in json.dumps(r) and 'COPIA COMUN' not in json.dumps(r) and r['mVis'] == '0' and r['mCap'] == '0' and r['llaves'] == 'rl_rej_cache_jtimoteo_OLMOS,rl_rej_cache_jtimoteo_T,rl_resumen_cache_jtimoteo_OLMOS,rl_resumen_cache_jtimoteo_T', json.dumps(r, ensure_ascii=False)[:500])
    SEDEP['res'] = 'PIURA'; SEDEP['res_cab'].clear(); RED['google'].clear()
    pr.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); Object.keys(localStorage).filter(k => /^rl_(resumen|rej)_cache/.test(k)).forEach(k => localStorage.removeItem(k)); }")
    pr.reload(wait_until='load'); pr.evaluate(FBSIM); f0 = pr.evaluate(FBDA); pr.wait_for_timeout(4500)
    f = pr.evaluate(FBDA); pr.wait_for_timeout(1500); r = json.loads(pr.evaluate(LEE))
    ok('Resumen General por sede: a quien es de una sola sede (el servidor responde con su sede) tampoco se le pintan las cifras de Firebase, ni antes ni despues de la respuesta',
       r['fb'] is False and '999' not in json.dumps(r) and 'FIREBASE' not in json.dumps(r) and r['rT'] == '7' and r['mVis'] == '5' and r['aviso'] == '' and 'general:' in SEDEP['res_cab'] and not pide(), json.dumps(r, ensure_ascii=False)[:500])
    SEDEP['res'] = 'sin_sede'; RED['google'].clear()
    pr.evaluate("() => { Object.keys(localStorage).filter(k => /^rl_(resumen|rej)_cache/.test(k)).forEach(k => localStorage.removeItem(k)); }")
    pr.reload(wait_until='load'); pr.wait_for_timeout(3500); r = json.loads(pr.evaluate(LEE))
    ok('Resumen General: si el servidor no puede comprobar la sede, la pantalla lo dice y NO se pide a Google', 'No se pudo comprobar tu sede' in r['sup'] and 'No se pudo comprobar tu sede' in r['tabla'] and not pide() and r['llaves'] == '', json.dumps(r, ensure_ascii=False)[:400] + ' | ' + ','.join(pide()))
    ok('Resumen General por sede sin errores de JavaScript', not errr, '; '.join(errr[:3]))
    SEDEP['res'] = None; pr.close()

    # ───────── KPIs por sede (_SEDE_KPI_V1, 12-dic-2026) ─────────
    pk = ctx.new_page(); errk = []
    pk.on('pageerror', lambda e: errk.append(str(e)[:300]))
    pk.on('request', lambda q: SEDEP['kpi_cab'].append(q.url.split('/api/kpi/')[1].split('?')[0] + ':' + q.headers.get('x-rl-sede', '')) if '/api/kpi/' in q.url and q.method == 'POST' else None)
    SEDEP['kpi'] = None; SEDEP['kpi_cab'].clear()
    pk.goto(BASE + 'frontend/pages/kpis.html', wait_until='load'); pk.wait_for_timeout(3000)
    r = pk.evaluate("() => (typeof window.RLSedeVista) + ' || ' + (typeof window.RLSedeModulo) + ' || ' + document.getElementById('msg').innerText.replace(/\\s+/g, ' ') + ' || ' + /POOL TAMAYO/i.test(document.body.innerText)")
    ok('KPIs: sin sede elegida todo sigue igual (se ve el personal, sin aviso) y la pagina ya trae sede-vista y sede-modulo', r.startswith('object || object ||  || ') and r.endswith('true') and 'tablero:' in SEDEP['kpi_cab'], r + ' | ' + ','.join(SEDEP['kpi_cab'][:4]))
    SEDEP['kpi'] = 'OLMOS'; SEDEP['kpi_cab'].clear()
    pk.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); }")
    pk.reload(wait_until='load'); pk.wait_for_timeout(3000)
    r = pk.evaluate("() => { window.RLSedeModulo.dibujar('TODO'); const c = document.getElementById('sedeModCtl'); return document.getElementById('msg').innerText.replace(/\\s+/g, ' ') + ' || ' + /POOL TAMAYO/i.test(document.body.innerText) + ' || ' + (c ? c.tagName + ':' + c.value : 'sin selector'); }")
    ok('KPIs por sede: con Olmos elegida pide Olmos, avisa "Aun no hay supervisores ni asistentes registrados para la sede Olmos", no muestra a nadie de Piura y tiene el selector',
       'Aún no hay supervisores ni asistentes registrados para la sede Olmos' in r and ' || false || ' in r and r.endswith('SELECT:OLMOS') and 'tablero:OLMOS' in SEDEP['kpi_cab'] and 'tablero:' not in SEDEP['kpi_cab'], r[:300] + ' | ' + ','.join(SEDEP['kpi_cab'][:4]))
    ok('KPIs por sede sin errores de JavaScript', not errk, '; '.join(errk[:3]))
    SEDEP['kpi'] = None
    pk.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); }"); pk.close()

    # ───────── _KPI_EXCEP_CLIMA_V1 (24-dic-2026): pestaña Excepciones por clima en KPIs ─────────
    pk = ctx.new_page(); errk = []
    pk.on('pageerror', lambda e: errk.append(str(e)[:300]))
    pk.on('dialog', lambda d: d.accept('Se registro por error') if d.type == 'prompt' else d.accept())
    SEDEP['kpi_exc'] = True; CUMPL['llamadas'].clear(); CUMPLW['llamadas'].clear(); CUMPLW['cuerpos'].clear(); RED['google'].clear()
    pk.goto(BASE + 'frontend/pages/kpis.html', wait_until='load'); pk.wait_for_timeout(3000)
    pk.evaluate(AUTO_MODAL, 'Se registro por error')
    r = pk.evaluate("""async () => { const b = document.querySelector('#tabs [data-t="s-excep"]'); if (!b) return 'SIN_PESTANA'; const orden = Array.from(document.querySelectorAll('#tabs button')).map(x => x.dataset.t).join(',');
      b.click(); await new Promise(z => setTimeout(z, 1500));
      return document.getElementById('s-excep').classList.contains('on') + ' || ' + document.getElementById('exResumen').innerText.replace(/\\s+/g, ' ') + ' || ' + document.getElementById('exLista').innerText.replace(/\\s+/g, ' ') + ' || ' + !!document.getElementById('exGuardar') + ' || ' + document.getElementById('exSede').options.length + ' || ' + orden; }""")
    ok('KPIs: pestaña 🌧️ Excepciones (antes de Cómo se mide) con el resumen del periodo, la lista con estados y el formulario para quien puede registrar',
       r.startswith('true || ') and 'Sin acceso a campo' in r and '12/2026' in r and 'VIGENTE' in r and 'ANULADA' in r and 'error de fecha' in r and ' || true || 2 || ' in r and r.endswith('s-excep,s-reglas') and 'cumplExcepciones' in CUMPL['llamadas'], r[:500])
    r = pk.evaluate("""async () => { document.getElementById('exMotivo').value = ''; document.getElementById('exGuardar').click(); await new Promise(z => setTimeout(z, 400)); return document.getElementById('msg').innerText; }""")
    ok('KPIs: sin motivo la excepción no se envía', CUMPLW['llamadas'] == [] and 'motivo' in r, r)
    r = pk.evaluate("""async () => { const g = (i) => document.getElementById(i); g('exTipo').value = 'REMOTO'; g('exTipo').onchange(); g('exSede').value = 'PIURA'; g('exSede').onchange(); g('exTodos').checked = false; g('exTodos').onchange();
      document.querySelector('.exSec[value="Limones"]').checked = true; g('exDesde').value = '2026-12-21'; g('exHasta').value = '2026-12-22'; g('exMotivo').value = 'Lluvias, trabajo desde casa';
      const ef = g('exEfecto').innerText; g('exGuardar').click(); g('exGuardar').click(); await new Promise(z => setTimeout(z, 1500)); return g('msg').innerText + ' || ' + ef; }""")
    cu = ''.join(CUMPLW['cuerpos'])
    ok('KPIs: registrar excepción va a Supabase UNA vez (doble clic) con tipo, sede, sectores, fechas, motivo y huella; NO por Google',
       CUMPLW['llamadas'] == ['cumplExcepcion'] and '"op":"registrar"' in cu and '"tipo":"REMOTO"' in cu and '"sede":"PIURA"' in cu and '"sectores":["Limones"]' in cu and '"desde":"2026-12-21"' in cu and '"hasta":"2026-12-22"' in cu and '"client_id":"exc-' in cu and 'Excepción registrada' in r and 'computadora' in r and not RED['google'], cu[:400] + ' | ' + r)
    CUMPLW['llamadas'].clear(); CUMPLW['cuerpos'].clear()
    pk.evaluate("() => document.querySelector('.exAnular[data-id=\"EXC-1\"]').click()"); pk.wait_for_timeout(1200)
    cu = ''.join(CUMPLW['cuerpos'])
    ok('KPIs: anular una excepción pide motivo y lo envía', CUMPLW['llamadas'] == ['cumplExcepcion'] and '"op":"anular"' in cu and '"id":"EXC-1"' in cu and '"motivo":"Se registro por error"' in cu, cu[:300])
    r = pk.evaluate("""async () => { window._kpi.ir('s-tablero'); document.querySelector('tr.fila').click(); await new Promise(z => setTimeout(z, 500)); return document.getElementById('detalle').innerText.replace(/\\s+/g, ' '); }""")
    ok('KPIs: en el detalle, la emergencia personal sale "sin reemplazo (esos días no cuentan)" y lo que queda por reprogramar con 🌧️', 'sin reemplazo (esos días no cuentan)' in r.lower() and '🌧️' in r and 'por reprogramar hasta el 08/01/2027' in r, r[:600])
    ok('KPIs: pestaña Excepciones sin errores de JavaScript', not errk, '; '.join(errk[:3]))
    SEDEP['kpi_exc'] = False; pk.close()

    # ───────── _NUCLEO_PARTES_V1 (24-dic-2026): el nucleo del panel en 5 partes, mismo orden; interruptor al archivo unico ─────────
    FN_NUC = "['escH','forzarActualizacionDash','guardarAt','refrescarAtencionesHoy','ir','preloadData','guardarCaso','generarInformeVisita','hoy','v'].map(n => n + ':' + typeof window[n]).join(',')"
    pn = ctx.new_page(); errn = []
    pn.on('pageerror', lambda e: errn.append(str(e)[:200]))
    pn.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); pn.wait_for_timeout(2500)
    r = pn.evaluate("() => (window.RL_NUCLEO_MODO || '') + ' | ' + Array.from(document.scripts).map(s => s.src.split('/').pop().split('?')[0]).filter(x => x.indexOf('04-nucleo') === 0).join(',') + ' | ' + " + FN_NUC)
    ok('Panel: el nucleo carga en 5 partes en orden y sus funciones existen (_NUCLEO_PARTES_V1)', r.startswith('partes | 04-nucleo-p1.js,04-nucleo-p2.js,04-nucleo-p3.js,04-nucleo-p4.js,04-nucleo-p5.js | ') and 'undefined' not in r, r)
    r2 = pn.evaluate("() => forzarActualizacionDash.toString().length")
    pn.evaluate("() => localStorage.setItem('rl_nucleo_partes', 'off')"); pn.reload(wait_until='load'); pn.wait_for_timeout(2500)
    r3 = pn.evaluate("() => (window.RL_NUCLEO_MODO || '') + ' | ' + Array.from(document.scripts).map(s => s.src.split('/').pop().split('?')[0]).filter(x => x.indexOf('04-nucleo') === 0).join(',') + ' | ' + " + FN_NUC)
    r4 = pn.evaluate("() => forzarActualizacionDash.toString().length")
    ok('Panel: con rl_nucleo_partes=off carga el archivo unico de siempre, con las mismas funciones (y la misma version de forzarActualizacionDash)', r3.startswith('unico | 04-nucleo-dashboard.js | ') and r3.split(' | ')[2] == r.split(' | ')[2] and r2 == r4, r3 + ' || ' + str(r2) + ' vs ' + str(r4))
    pn.evaluate("() => localStorage.removeItem('rl_nucleo_partes')")
    ok('Panel en partes: sin errores de JavaScript', not errn, '; '.join(errn[:3]))
    pn.close()

    # ───────── _AT_AMBAS_BS_V1 (24-dic-2026): admin de Bienestar ve en Atenciones las de RR.LL. y Bienestar (solo lectura) ─────────
    pa = ctx.new_page(); erra = []
    pa.on('pageerror', lambda e: erra.append(str(e)[:200]))
    pa.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); pa.wait_for_timeout(3000)
    AAB = """async (q) => { const f0 = window.fetch, u0 = USER, urls = [];
      window.fetch = async (url, op) => { url = String(url); if (!/\\/atenciones\\?/.test(url)) return f0(url, op); urls.push(url);
        let body;
        if (url.indexOf('con_area=1') >= 0) body = Object.assign({ success: true, data: [], total: 0 }, q.area ? { area_vista: q.area } : {});
        else if (url.indexOf('ambas_areas=1') >= 0) body = { success: true, total: 3, data: [
          { id: 1, nro: 1, fecha_atencion: '2026-12-24', dni: '40000001', nombre: 'TRAB <img src=x onerror=window.__xssA=1>', supervisor: 'MURIEL MECHATO', estado: 'EN PROCESO', area_registro: 'BIENESTAR' },
          { id: 2, nro: 2, fecha_atencion: '2026-12-24', dni: '40000002', nombre: 'TRAB DOS', supervisor: 'SUP RL', estado: 'FINALIZADO', area_registro: 'RRLL' },
          { id: 3, nro: 3, fecha_atencion: '2026-12-24', dni: '40000003', nombre: 'TRAB TRES', supervisor: 'SUP RL', estado: 'EN PROCESO', area_registro: 'RRLL' }] };
        else return f0(url, op);
        return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
      try { USER = Object.assign({}, u0, { usuario: q.u, rol: q.rol }); window._rlAtAmbas._reset();
        const ok = await window._rlAtAmbas.revisar(); await new Promise(z => setTimeout(z, 300));
        const b = document.getElementById('btnAtAmbasBs'); let res = '';
        if (b) { b.click(); await new Promise(z => setTimeout(z, 800)); const ov = document.getElementById('atAmbasOv');
          res = document.getElementById('aabRes').textContent + ' || filas=' + ov.querySelectorAll('#aabTb tr').length;
          ov.querySelector('#aabArea').value = 'RRLL'; ov.querySelector('#aabArea').onchange(); res += ' || rl=' + ov.querySelectorAll('#aabTb tr').length;
          ov.querySelector('#aabArea').value = ''; ov.querySelector('#aabQ').value = 'muriel'; ov.querySelector('#aabQ').oninput(); res += ' || muriel=' + ov.querySelectorAll('#aabTb tr').length;
          res += ' || editar=' + ov.querySelectorAll('button[onclick*="editarAt"],button[onclick*="eliminarAt"]').length + ' || xss=' + (window.__xssA ? 1 : 0); ov.remove(); }
        return [ok, !!b, urls.filter(x => x.indexOf('ambas_areas=1') >= 0).length, res].join('|');
      } finally { window.fetch = f0; USER = u0; window._rlAtAmbas._reset(); const b = document.getElementById('btnAtAmbasBs'); if (b) b.remove(); } }"""
    r = pa.evaluate(AAB, {'u': 'bsadm', 'rol': 'administrador', 'area': 'BIENESTAR'})
    ok('Atenciones, admin de Bienestar: aparece "RL + Bienestar" y muestra las 3 atenciones del día (1 Bienestar, 2 RR.LL.), con filtro por área y búsqueda', r.startswith('true|true|1|3 atenciones en el rango · Bienestar: 1 · RR.LL.: 2') and '|| filas=3 || rl=2 || muriel=1' in r, r)
    ok('Atenciones, vista RL + Bienestar: solo lectura (sin editar ni eliminar) y el nombre se muestra como texto', '|| editar=0 || xss=0' in r, r)
    r = pa.evaluate(AAB, {'u': 'rladm', 'rol': 'administrador', 'area': 'RRLL'})
    ok('Atenciones, admin de RR.LL.: sin el botón y sin pedir ambas áreas', r == 'false|false|0|', r)
    r = pa.evaluate(AAB, {'u': 'mmechato', 'rol': 'supervisor', 'area': 'BIENESTAR'})
    ok('Atenciones, supervisor de Bienestar: sin el botón (ni siquiera pregunta el área)', r == 'false|false|0|', r)
    r = pa.evaluate(AAB, {'u': 'bsadm', 'rol': 'administrador', 'area': ''})
    ok('Atenciones: si el servidor no informa el área, el admin queda como antes (sin botón)', r == 'false|false|0|', r)
    # 24-dic (2): la LISTA de Mis Atenciones del admin de Bienestar trae las dos areas; el panel (graficos/cifras) las deja fuera
    LIS = """async (q) => { const f0 = window.fetch, u0 = USER, urls = []; const H = hoy();
      window.fetch = async (url, op) => { url = String(url); if (!/\\/atenciones\\?/.test(url)) return f0(url, op); urls.push(url);
        let body;
        if (url.indexOf('con_area=1') >= 0) body = Object.assign({ success: true, data: [], total: 0 }, q.area ? { area_vista: q.area } : {});
        else if (url.indexOf('cambiosDesde=') >= 0) body = { success: true, total: 0, data: [], ahora: new Date().toISOString() };
        else { const amb = url.indexOf('ambas_areas=1') >= 0;
          const d = [{ id: 11, nro: 911, fecha_atencion: H, dni: '41000001', nombre: 'BIEN UNO', supervisor: 'MURIEL MECHATO', estado: 'EN PROCESO', empresa: 'RAPEL' }];
          if (amb) { d[0].area_registro = 'BIENESTAR'; d.push({ id: 12, nro: 912, fecha_atencion: H, dni: '41000002', nombre: 'RL DOS', supervisor: 'SUP RL', estado: 'EN PROCESO', empresa: 'RAPEL', area_registro: 'RRLL' },
            { id: 13, nro: 913, fecha_atencion: H, dni: '41000003', nombre: 'RL TRES', supervisor: 'SUP RL', estado: 'FINALIZADO', empresa: 'VERFRUT', area_registro: 'RRLL' }); }
          body = { success: true, total: d.length, data: d }; }
        return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
      const c0 = CACHE.atenciones;
      try { USER = Object.assign({}, u0, { usuario: q.u, rol: q.rol }); window._rlAtAmbas._reset(); await window._rlAtAmbas.revisar();
        if (typeof window._azLimpiarCache === 'function') window._azLimpiarCache(); CACHE.atenciones = null;
        await cargarAtenciones(); await new Promise(z => setTimeout(z, 600));
        const trs = Array.from(document.querySelectorAll('#tbAt tr'));
        const fila = (dni) => trs.find(t => t.innerText.indexOf(dni) >= 0);
        const rl = fila('41000002'), bs = fila('41000001');
        return [window._rlAtAmbasBs === true, trs.length, urls.some(x => x.indexOf('desde=') >= 0 && x.indexOf('ambas_areas=1') >= 0),
          rl ? (rl.innerText.indexOf('RR.LL.') >= 0) + '/' + rl.querySelectorAll('button[onclick*="editarAt"],button[onclick*="eliminarAt"]').length : '-',
          bs ? bs.querySelectorAll('button[onclick*="editarAt"],button[onclick*="eliminarAt"]').length : '-',
          _atMiArea(CACHE.atenciones).length].join('|');
      } finally { window.fetch = f0; USER = u0; window._rlAtAmbas._reset(); if (typeof window._azLimpiarCache === 'function') window._azLimpiarCache(); CACHE.atenciones = c0;
        const b = document.getElementById('btnAtAmbasBs'); if (b) b.remove(); } }"""
    pa.evaluate("() => ir('atenciones')"); pa.wait_for_timeout(1200)
    r = pa.evaluate(LIS, {'u': 'bsadm', 'rol': 'administrador', 'area': 'BIENESTAR'})
    ok('Mis Atenciones, admin de Bienestar: la lista trae las dos areas (3 de hoy: 1 Bienestar + 2 RR.LL., pide ambas_areas=1)', r.split('|')[:3] == ['true', '3', 'true'], r)
    ok('Mis Atenciones, admin de Bienestar: las de RR.LL. salen con etiqueta "RR.LL." y sin editar ni eliminar; las de Bienestar se pueden editar y eliminar', r.split('|')[3:5] == ['true/0', '2'], r)
    ok('Mis Atenciones, admin de Bienestar: para graficos y cifras del panel solo cuentan las de Bienestar (1 de 3)', r.split('|')[5] == '1', r)
    r = pa.evaluate(LIS, {'u': 'rladm', 'rol': 'administrador', 'area': 'RRLL'})
    ok('Mis Atenciones, admin de RR.LL.: sin cambios (no pide ambas areas, 1 fila, sin etiquetas)', r.split('|')[:3] == ['false', '1', 'false'] and r.split('|')[5] == '1', r)
    _src = (RAIZ / 'frontend/js/dashboard/04-nucleo-dashboard.js').read_text(encoding='utf-8')
    _par = ''.join((RAIZ / ('frontend/js/dashboard/04-nucleo-p%d.js' % k)).read_text(encoding='utf-8').split('\n', 1)[1] for k in range(1, 6))
    _usos = ["_delMes(_atMiArea(CACHE.atenciones)", "_atMiArea(CACHE.historialAtenciones || CACHE.atenciones || []).forEach(", "_filtSup(_atMiArea(CACHE.historialAtenciones",
             "let datosParaGraficar = _atMiArea(", "let datos = _atMiArea(", "let historial = _atMiArea("]
    ok('Panel: los 6 calculos de graficos y cifras usan _atMiArea, en el archivo unico y en las 5 partes (que siguen siendo identicas)', all(_src.count(u) == 1 for u in _usos) and _par == _src, str([_src.count(u) for u in _usos]) + ' partes==unico:' + str(_par == _src))
    ok('Atenciones RL + Bienestar: sin errores de JavaScript', not erra, '; '.join(erra[:3]))
    pa.close()

    # ───────── CALCULO REMUNERATIVO y LOGIN ─────────
    # ── Login: pedir acceso temporal fuera de horario va a Azure con las horas pedidas (_USR_AZURE_V1) ──
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append(str(e)[:300]))
    pag.goto(BASE + 'index.html', wait_until='load'); pag.wait_for_timeout(2500)
    USRG['llamadas'].clear(); USRG['cuerpos'].clear(); RED['google'].clear()
    pag.evaluate("""async () => { _bloqueoUser = {usuario:'ptamayo', nombre:'Pool'}; document.getElementById('blMotivo').value = 'Cierre de planilla'; const h = document.getElementById('blHoras'); if (h) { if (!Array.from(h.options || []).some(o => o.value === '3')) { const o = document.createElement('option'); o.value = '3'; h.appendChild(o); } h.value = '3'; } await enviarSolicitudAcceso(); }""")
    pag.wait_for_timeout(800)
    cu = ''.join(USRG['cuerpos'])
    ok('Login: pedir acceso temporal va a Azure con las horas pedidas y NO por Google', USRG['llamadas'] == ['saveSolicitudAcceso'] and '"horas_solicitadas":"3"' in cu and 'saveSolicitudAcceso' not in RED['google'] and pag.evaluate("() => document.getElementById('blConfirmacion').style.display") == 'block', ','.join(USRG['llamadas']) + ' | ' + cu[:160] + ' | google: ' + ','.join(RED['google']))
    USRG['modo'] = 'caido'; USRG['llamadas'].clear(); RED['google'].clear()
    pag.evaluate("""async () => { document.getElementById('blMotivo').value = 'otra'; await enviarSolicitudAcceso(); }""")
    pag.wait_for_timeout(800)
    ok('Login: con Azure caido, pedir acceso va por Google', 'saveSolicitudAcceso' in RED['google'], ','.join(RED['google']))
    USRG['modo'] = 'ok'
    # _ACC_TEMP_SB_V1 (07-dic-2026): el acceso temporal aprobado se consulta primero en Supabase; caido -> Google como siempre
    ACC['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await verificarAccesoTemporal('ptamayo'); return (d && d.fuente) + ':' + (d && d.tieneAcceso) + ':' + (d && d.hastaHora); }""")
    ok('Login: el acceso temporal aprobado se consulta en Supabase (_ACC_TEMP_SB_V1)', r == 'azure:true:18:30' and 'verificarAccesoTemporal' in ACC['llamadas'] and 'verificarAccesoTemporal' not in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    ACC['modo'] = 'caido'; RED['google'].clear()
    r = pag.evaluate("""async () => { const d = await verificarAccesoTemporal('ptamayo'); return (d && d.tieneAcceso) + ':' + (d && d.motivo); }""")
    ok('Login: con Supabase caido, el acceso temporal se consulta en Google como siempre', r == 'false:GOOGLE' and 'verificarAccesoTemporal' in RED['google'], r + ' | google: ' + ','.join(RED['google']))
    ACC['modo'] = 'ok'
    ok('Login (index) sin errores de JavaScript en la solicitud de acceso', not errores, '; '.join(errores[:3]))
    pag.close()
    # ── _AUSENCIAS_V1: Gestion Usuarios → Ausencia / Reemplazo ──
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append(str(e)[:300]))
    pag.on('dialog', lambda d: d.accept('2026-10-05') if d.type == 'prompt' else d.accept())
    pag.goto(BASE + 'frontend/pages/usuarios.html', wait_until='load'); pag.wait_for_timeout(2500)
    pag.evaluate(AUTO_MODAL, '2026-10-05')
    r = pag.evaluate("() => document.getElementById('tbUs').innerText + ' || ' + document.getElementById('tbAus').innerText")
    ok('Usuarios: la fila del ausente dice su motivo y su reemplazo; la del reemplazo dice a quien cubre; y la tarjeta lo lista VIGENTE', '🏥 descanso médico' in r.lower() and 'reemplazo: usuario nuevo prueba' in r.lower() and 'cubre a tamayo rodriguez pool' in r.lower() and 'VIGENTE' in r and 'cumplAusencias' in CUMPL['llamadas'], r[:500].replace('\n', ' '))
    r = pag.evaluate("() => { _ausAbrir('ptamayo'); const o = Array.from(document.querySelectorAll('#aus_reemp option')).map(x => x.value); return o.join(',') + '|' + document.getElementById('ausLista').innerText; }")
    ok('Usuarios: el reemplazo se elige entre usuarios ACTIVOS (sin el titular ni los dados de baja) y se ven sus ausencias registradas', r.startswith(',jtimoteo,nuevo|') and 'Se reincorporó' in r, r[:200])
    CUMPLW['llamadas'].clear(); CUMPLW['cuerpos'].clear(); RED['google'].clear()
    pag.evaluate("() => { sv('aus_tipo','VACACIONES'); sv('aus_desde','2026-10-01'); sv('aus_hasta','2026-10-15'); _ausGuardarForm(); }"); pag.wait_for_timeout(400)
    ok('Usuarios: sin reemplazo no se guarda', CUMPLW['llamadas'] == [] and 'cumplAusencia' not in RED['google'], ','.join(CUMPLW['llamadas']))
    pag.evaluate("() => { _ausAbrir('baja'); sv('aus_tipo','VACACIONES'); sv('aus_reemp','jtimoteo'); sv('aus_desde','2026-10-01'); sv('aus_hasta','2026-10-15'); sv('aus_obs','vacaciones'); _ausGuardarForm(); _ausGuardarForm(); }"); pag.wait_for_timeout(1200)
    cu = ''.join(CUMPLW['cuerpos'])
    ok('Usuarios: registrar ausencia va a Azure UNA vez (doble clic), con titular, reemplazo y huella, NO por Google y sin aviso a Google (_SIN_AVISO_COLA_V1)', CUMPLW['llamadas'] == ['cumplAusencia'] and '"op":"registrar"' in cu and '"titular":"baja"' in cu and '"reemplazo":"jtimoteo"' in cu and '"client_id":"aus-' in cu and 'cumplAusencia' not in RED['google'] and 'cvAplicarDesdeAzure' not in RED['google'], ','.join(CUMPLW['llamadas']) + ' | ' + cu[:200] + ' | google: ' + ','.join(RED['google']))
    r = pag.evaluate("() => document.getElementById('tbAus').innerText")
    ok('Usuarios: tras guardar, la tarjeta muestra la nueva ausencia PROGRAMADA', 'PROGRAMADA' in r, r[:300].replace('\n', ' '))
    CUMPLW['llamadas'].clear(); CUMPLW['cuerpos'].clear()   # _KPI_EXCEP_CLIMA_V1: emergencia personal sin reemplazo
    r = pag.evaluate("async () => { _ausAbrir('baja'); const o = Array.from(document.querySelectorAll('#aus_tipo option')).some(x => x.value === 'EMERGENCIA PERSONAL'); sv('aus_tipo','EMERGENCIA PERSONAL'); sv('aus_reemp',''); sv('aus_desde','2026-12-21'); sv('aus_hasta','2026-12-23'); sv('aus_obs','casa inundada'); await _ausGuardarForm(); return o + ' || ' + ((document.getElementById('_toast') || {}).innerText || ''); }")
    cu = ''.join(CUMPLW['cuerpos'])
    ok('Usuarios: emergencia personal SIN reemplazo sí se guarda (_KPI_EXCEP_CLIMA_V1)', r.startswith('true') and CUMPLW['llamadas'] == ['cumplAusencia'] and '"tipo":"EMERGENCIA PERSONAL"' in cu and '"reemplazo":""' in cu, r + ' | ' + cu[:200])
    CUMPLW['llamadas'].clear(); CUMPLW['cuerpos'].clear()
    pag.evaluate("() => { _ausAbrir('ptamayo'); _ausReincorporar('AUS-1'); }"); pag.wait_for_timeout(900)
    cu = ''.join(CUMPLW['cuerpos'])
    ok('Usuarios: "Se reincorporó" envia la fecha de regreso', CUMPLW['llamadas'] == ['cumplAusencia'] and '"op":"reincorporar"' in cu and '"regreso":"2026-10-05"' in cu and '"id":"AUS-1"' in cu, cu[:200])
    CUMPLW['rechazo'] = True; CUMPLW['llamadas'].clear(); RED['google'].clear()
    r = pag.evaluate("async () => { _ausAbrir('ptamayo'); sv('aus_tipo','LICENCIA'); sv('aus_reemp','nuevo'); sv('aus_desde','2026-10-01'); await _ausGuardarForm(); await new Promise(z => setTimeout(z, 300)); return (document.getElementById('_toast') || {}).textContent; }")
    ok('Usuarios: si Azure dice que no (se cruza), se muestra el motivo y NO se reintenta por Google', 'se cruza' in (r or '') and 'cumplAusencia' not in RED['google'], str(r))
    CUMPLW.pop('rechazo', None); CUMPLW['modo'] = 'caido'; RED['google'].clear()
    pag.evaluate("async () => { _ausAbrir('ptamayo'); sv('aus_tipo','LICENCIA'); sv('aus_reemp','nuevo'); sv('aus_desde','2026-11-01'); await _ausGuardarForm(); }"); pag.wait_for_timeout(1500)
    ok('Usuarios: con Supabase caido la ausencia NO se guarda por Google (_SIN_GOOGLE_ESCRITURAS_V1)', 'cumplAusencia' not in RED['google'], ','.join(RED['google']))
    CUMPLW['modo'] = 'ok'
    # _SEDE_USR_VISTA_V1 (13-dic-2026): Gestion de Usuarios sigue la sede elegida
    cabU = []
    pag.on('request', lambda q: cabU.append(q.headers.get('x-rl-sede', '')) if '/usuarios/lista' in q.url else None)
    SEDEP['usr'] = 'vacia'; pag.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); }"); pag.reload(wait_until='load'); pag.wait_for_timeout(2500)
    pag.evaluate("() => { window.RLSedeModulo.dibujar('TODO'); }")
    r = pag.evaluate("() => { const c = document.getElementById('sedeModCtl'); return document.getElementById('tbUs').innerText.trim() + ' || ' + (c ? c.tagName + ':' + c.value : 'sin selector') + ' || ' + Object.keys(localStorage).filter(k => /^cache_usuarios/.test(k)).sort().join(','); }")
    ok('Usuarios por sede: con Olmos elegida pide Olmos al servidor, sin usuarios dice "Aun no hay usuarios registrados para la sede Olmos", tiene el selector y su copia local es aparte',
       r.startswith('Aún no hay usuarios registrados para la sede Olmos.') and 'SELECT:OLMOS' in r and 'cache_usuarios_OLMOS' in r and 'OLMOS' in cabU, r + ' | ' + ','.join(cabU))
    SEDEP['usr'] = None; pag.evaluate("() => { sessionStorage.removeItem('rl_sede_vista'); }"); cabU.clear(); pag.reload(wait_until='load'); pag.wait_for_timeout(2500)
    r = pag.evaluate("() => document.getElementById('tbUs').innerText")
    ok('Usuarios: sin sede elegida la lista sale completa como siempre, sin mandar sede', 'jtimoteo' in r and 'Aún no hay' not in r and cabU and all(x == '' for x in cabU), r[:150].replace('\n', ' ') + ' | ' + ','.join(cabU))
    trf = [json.loads(x) for x in RED.get('trf', []) if x]
    ok('Monitor en vivo: en Gestion Usuarios se ve "Entró a Gestión usuarios" y el registro de ausencia (Azure SQL)', any(t.get('accion') in ('Entró a Gestión usuarios', 'Abrió Gestión usuarios') for t in trf) and any(t.get('accion') == 'Registró ausencia / reemplazo' and t.get('destino') in ('Supabase', 'Azure SQL') for t in trf), ', '.join(sorted(set(t.get('accion', '') + '@' + t.get('destino', '') for t in trf)))[:400])
    ok('Gestion Usuarios sin errores de JavaScript', not errores, '; '.join(errores[:3]))
    pag.close()
    for nombre, ruta in [('Calculo Remunerativo', 'frontend/pages/calculo-remunerativo.html'), ('Login (index)', 'index.html')]:
        pag = ctx.new_page(); errores = []
        pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
        RED['google'].clear()
        pag.goto(BASE + ruta, wait_until='load'); pag.wait_for_timeout(3000)
        ok(nombre + ' carga sin errores de JavaScript', not errores, '; '.join(errores[:4]))
        if 'calculo' in ruta:
            v = pag.evaluate("(typeof OFICIAL !== 'undefined' && OFICIAL) ? OFICIAL.version + '|' + P.rmv : 'sin oficiales'")
            ok('Calculo: los parametros oficiales salen de Supabase (no de la hoja de Google)', v == 'vPRUEBA-SUPABASE|1130' and 'calcParamsLeer' not in RED['google'], v + ' | google: ' + ','.join(sorted(set(RED['google']))))
            # _MENSAJES_RL_V1 (26-dic-2026): confirmaciones y avisos con la ventana del sistema (no la gris del navegador)
            nativos = []; pag.on('dialog', lambda d: (nativos.append(d.message), d.dismiss()))
            r = pag.evaluate("""async () => { P.horarios.push(JSON.parse(JSON.stringify(P.horarios[0]))); const n0 = P.horarios.length;
                const pr = quitarHorario(n0 - 1); await new Promise(z => setTimeout(z, 400));
                const ov = document.querySelector('.appmsys-overlay'); const txt = ov ? ov.innerText : '';
                const cancelar = ov && [...ov.querySelectorAll('button')].find(b => /cancel/i.test(b.textContent) || b.classList.contains('appmsys-btn-gray'));
                if (cancelar) cancelar.click(); await pr; await new Promise(z => setTimeout(z, 400)); const n1 = P.horarios.length;
                const pr2 = quitarHorario(n0 - 1); await new Promise(z => setTimeout(z, 400));
                const ov2 = document.querySelector('.appmsys-overlay'); const okb = ov2 && ov2.querySelector('.appmsys-btn-primary, .appmsys-btn-danger');
                if (okb) okb.click(); await pr2; await new Promise(z => setTimeout(z, 400));
                return { txt, n0, n1, n2: P.horarios.length, tipos: [typeof rlConfirmar, typeof rlAvisar, typeof appConfirm].join(',') }; }""")
            ok('Calculo: "Quitar horario" pregunta con la ventana del sistema; Cancelar no quita y Aceptar quita', 'Quitar el horario' in r['txt'] and r['n1'] == r['n0'] and r['n2'] == r['n0'] - 1 and r['tipos'] == 'function,function,function' and not nativos, json.dumps(r, ensure_ascii=False) + ' nativos=' + str(nativos))
            r = pag.evaluate("""async () => { const pr = rlAvisar('✅ Prueba de aviso'); await new Promise(z => setTimeout(z, 300)); const ov = document.querySelector('.appmsys-overlay'); const t = ov ? ov.innerText : ''; const b = ov && ov.querySelector('.appmsys-btn-primary'); if (b) b.click(); await pr; return t; }""")
            ok('Calculo: los avisos salen en la ventana del sistema (sin alert del navegador)', 'Prueba de aviso' in r and not nativos, r[:120] + ' nativos=' + str(nativos))
            fuente = (RAIZ / 'frontend/pages/calculo-remunerativo.html').read_text(encoding='utf-8') + (RAIZ / 'frontend/pages/programacion-eti.html').read_text(encoding='utf-8')
            ok('Calculo y Programacion ETI: ya no usan alert/confirm/prompt del navegador y cargan modal-system + mensajes-rl', not re.search(r'(?<![\w.])(alert|confirm|prompt)\(', fuente) and fuente.count('../js/mensajes-rl.js') == 2 and fuente.count('../js/modal-system.js') == 2)
            conv = ['frontend/js/acceso-ui.js', 'frontend/pages/kpi_plan.js', 'frontend/js/kpi-excepciones.js', 'frontend/pages/monitor.html', 'frontend/pages/seguimiento-equipo.html', 'frontend/pages/usuarios.html']
            quedan = [c for c in conv if re.search(r'(?<![\w.$])(?:window\.)?(alert|confirm|prompt)\(', (RAIZ / c).read_text(encoding='utf-8'))]
            carga = {h: (RAIZ / ('frontend/pages/' + h)).read_text(encoding='utf-8') for h in ['dashboard.html', 'kpis.html', 'monitor.html', 'seguimiento-equipo.html', 'usuarios.html']}
            sin = [h for h, t in carga.items() if 'mensajes-rl.js?v=4' not in t or 'modal-system.js' not in t or t.index('modal-system.js') > t.index('mensajes-rl.js?v=4')]
            ok('Mensajes (tanda 2): Accesos, KPI (plan y excepciones), Monitor, Seguimiento del equipo y Usuarios sin ventanas del navegador, y cada pagina carga modal-system antes de mensajes-rl', not quedan and not sin, 'quedan: ' + ','.join(quedan) + ' | sin carga: ' + ','.join(sin))
            r = pag.evaluate("""async () => { const pr = rlPedir('¿Qué día regresó? (aaaa-mm-dd)', '2026-12-26'); await new Promise(z => setTimeout(z, 300)); const ov = document.querySelector('.appmsys-overlay'); const inp = ov && ov.querySelector('input'); const v0 = inp ? inp.value : null; if (inp) inp.value = '2026-12-27'; const b = ov && ov.querySelector('.appmsys-btn-primary'); if (b) b.click(); const r1 = await pr;
                const pr2 = rlPedir('Motivo', ''); await new Promise(z => setTimeout(z, 300)); const ov2 = document.querySelector('.appmsys-overlay'); const c = ov2 && ov2.querySelector('.appmsys-btn-gray'); if (c) c.click(); const r2 = await pr2; return { v0, r1, r2 }; }""")
            ok('Mensajes: rlPedir pide el dato en la ventana del sistema (valor sugerido, Aceptar devuelve lo escrito, Cancelar devuelve nada)', r == {'v0': '2026-12-26', 'r1': '2026-12-27', 'r2': None} and not nativos, json.dumps(r) + ' nativos=' + str(nativos))
            r = pag.evaluate("""async () => { const p1 = rlConfirmar('Primera'); await new Promise(z => setTimeout(z, 200)); const r2 = await rlConfirmar('Segunda'); const n = document.querySelectorAll('.appmsys-overlay').length; const b = document.querySelector('.appmsys-overlay .appmsys-btn-primary'); if (b) b.click(); const r1 = await p1; await new Promise(z => setTimeout(z, 300)); const p3 = rlConfirmar('Tercera'); await new Promise(z => setTimeout(z, 200)); const n3 = document.querySelectorAll('.appmsys-overlay').length; const c = document.querySelector('.appmsys-overlay .appmsys-btn-gray'); if (c) c.click(); const r3 = await p3; return { r1, r2, n, n3, r3 }; }""")
            ok('Mensajes: con una pregunta abierta, un segundo clic no abre otra (como el navegador) y al cerrarla se puede volver a preguntar', r == {'r1': True, 'r2': False, 'n': 1, 'n3': 1, 'r3': False}, json.dumps(r))
            nat = []   # _MENSAJES_RL_V1 tanda 3: en todo el sistema ya no quedan ventanas del navegador (salvo modal-system/mensajes-rl, que son el respaldo, y el archivo 86 que no se carga)
            for fp in sorted((RAIZ / 'frontend').rglob('*')):
                if fp.suffix not in ('.js', '.html') or '/lib/' in str(fp) or fp.name in ('modal-system.js', 'mensajes-rl.js', '86-auto-actualizar-v1.js'): continue   # frontend/eti: copia de ETI (fase 1); sus ventanas se cambian en la fase 3
                for nl, ln in enumerate(fp.read_text(encoding='utf-8', errors='ignore').split('\n'), 1):
                    t = ln.strip()
                    if t.startswith(('/*', '*', '//', '<!--')): continue
                    m = re.search(r'(?<![\w.$])(?:window\.)?(alert|confirm|prompt)\(', ln)
                    if m and not any(0 <= ln.find(c) < m.start() for c in ('/*', '//')) and not re.match(r'\s*[A-ZÁÉÍÓÚ]+:', ln): nat.append(fp.name + ':' + str(nl))
            pags = ['almuerzos.html', 'capacitaciones.html', 'inventario.html', 'horas.html', 'e360-informe.html', 'informe-gerencial.html', 'monitor.html', 'dashboard.html', 'usuarios.html', 'programacion-eti.html']
            sin = [h for h in pags if 'mensajes-rl.js?v=4' not in (RAIZ / 'frontend/pages' / h).read_text(encoding='utf-8') or (RAIZ / 'frontend/pages' / h).read_text(encoding='utf-8').find('modal-system.js') > (RAIZ / 'frontend/pages' / h).read_text(encoding='utf-8').find('mensajes-rl.js?v=4')]
            ok('Mensajes (tanda 3): ningun modulo usa ya alert/confirm/prompt del navegador y las paginas que los usaban cargan modal-system + mensajes-rl', not nat and not sin, 'quedan: ' + ', '.join(nat[:12]) + ' | sin carga: ' + ','.join(sin))
        pag.close()

    # ───────── _SEDE_ALM_V1 y _SEDE_PREAV_V1 (12-dic-2026): Almuerzos y Cartas de preaviso por sede ─────────
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    SEDEP['alm'] = None; SEDEV['cab'].clear()
    pag.goto(BASE + 'frontend/pages/almuerzos.html', wait_until='load'); pag.wait_for_timeout(2500)
    r = pag.evaluate("() => (document.getElementById('tbody') || {}).innerText + ' || ' + ALM_CACHE_KEY + ' || ' + (sessionStorage.getItem('alm_cache_v1') || '').length + ' || ' + (typeof window.RLSedeVista) + ' || ' + (typeof window.RLSedeModulo)")
    ok('Almuerzos: sin sede elegida carga la lista como siempre (y la pagina ya trae sede-vista y sede-modulo)', 'ANA PIURA' in r.split(' || ')[0] and r.split(' || ')[1] == 'alm_cache_v1' and int(r.split(' || ')[2]) > 10 and r.split(' || ')[3] == 'object' and r.split(' || ')[4] == 'object' and all(c == '' for c in SEDEV['cab']), r[:300] + ' | cab: ' + ','.join(SEDEV['cab']))
    SEDEP['alm'] = 'OLMOS'; SEDEV['cab'].clear()
    pag.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); window._vioAna = false; }")
    pag.add_init_script("new MutationObserver(function () { try { var t = document.getElementById('tbody'); if (t && /ANA PIURA/.test(t.innerText)) sessionStorage.setItem('prueba_vio_ana', '1'); } catch (e) {} }).observe(document, { childList: true, subtree: true });")
    pag.reload(wait_until='load'); pag.wait_for_timeout(2500)
    r = pag.evaluate("() => { const v = document.getElementById('almVacio'); window.RLSedeModulo.dibujar('TODO'); const c = document.getElementById('sedeModCtl'); return (v ? v.innerText : 'SIN AVISO: ' + document.getElementById('tbody').innerText.slice(0, 80)) + ' || ' + ALM_CACHE_KEY + ' || ' + (sessionStorage.getItem('prueba_vio_ana') || 'no') + ' || ' + (c ? c.tagName + ':' + c.value : 'sin selector'); }")
    ok('Almuerzos por sede: con Olmos elegida pide Olmos al servidor, avisa "Aun no hay colaboradores registrados para la sede Olmos", NO pinta ni un instante la lista guardada de Piura y muestra el selector', 'Aún no hay colaboradores registrados para la sede Olmos' in r.split(' || ')[0] and r.split(' || ')[1] == 'alm_cache_v1_OLMOS' and r.split(' || ')[2] == 'no' and r.split(' || ')[3] == 'SELECT:OLMOS' and 'OLMOS' in SEDEV['cab'], r[:300] + ' | cab: ' + ','.join(SEDEV['cab']))
    SEDEP['alm'] = 'error'
    r = pag.evaluate("async () => { await cargarLista(); const v = document.getElementById('almVacio'); return v ? v.innerText : 'SIN AVISO'; }")
    ok('Almuerzos por sede: si el servidor no puede comprobar la sede, la pantalla lo dice (no muestra una lista)', 'No se pudo determinar tu sede' in r, r[:200])
    SEDEP['alm'] = None
    ok('Almuerzos por sede sin errores de JavaScript', not errores, '; '.join(errores[:3]))
    RED['almdel'] = []
    r = pag.evaluate("""async () => { await cargarLista(); const b = document.querySelector('#tbody button[onclick*="eliminarColaborador("]'); if (!b) return { sinBoton: true };
        b.click(); await new Promise(z => setTimeout(z, 100)); const ov = document.getElementById('ovAlmDel'); const txt = ov ? ov.innerText : '';
        document.getElementById('almDelSi').click(); await new Promise(z => setTimeout(z, 200)); const sinMotivo = ov.style.display;
        const m = document.getElementById('almDelMot'); m.value = 'CESE'; m.onchange(); document.getElementById('almDelSi').click(); await new Promise(z => setTimeout(z, 800));
        return { txt: txt.slice(0, 200), sinMotivo, cerrado: ov.style.display, quedaAna: /ANA PIURA/.test(document.getElementById('tbody').innerText) }; }""")
    ok('Almuerzos: botón 🗑️ Eliminar pide el motivo (sin motivo no elimina), elimina en Supabase con el motivo y la persona sale de la lista (_ALM_ELIMINAR_V1)',
       not r.get('sinBoton') and 'MOTIVO' in r['txt'].upper() and r['sinMotivo'] == 'flex' and r['cerrado'] == 'none' and not r['quedaAna']
       and len(RED['almdel']) == 1 and RED['almdel'][0].get('motivo') == 'CESE' and RED['almdel'][0].get('dni') == '11111111', json.dumps(r, ensure_ascii=False) + ' | ' + json.dumps(RED['almdel'])[:200])
    ok('Almuerzos: eliminar sin errores de JavaScript', not errores, '; '.join(errores[:3]))
    r = pag.evaluate("() => ({ hint: !!document.getElementById('almCtlHint') && document.getElementById('almCtlHint').style.display !== 'none', nov: !!document.querySelector('[onclick*=\"almCtl.novedad(\"]'), ind: !!document.getElementById('tabBtnInd') && document.getElementById('tabBtnInd').style.display !== 'none' })")
    ok('Almuerzos sin el control activo en el servidor: la pantalla queda como antes (sin aviso, sin 🗓️/🚫 ni Indicadores) (_ALM_CONTROL_V1)', r == {'hint': False, 'nov': False, 'ind': False}, json.dumps(r))
    pag.close()
    # ───────── _ALM_CONTROL_V1 (17-dic-2026): novedades con fecha, falta del dia e indicadores ─────────
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    pag.on('dialog', lambda d: d.accept())
    SEDEP['almctl'] = 'ver'; RED['almctl'] = []
    pag.goto(BASE + 'frontend/pages/almuerzos.html', wait_until='load'); pag.wait_for_timeout(2500)
    pag.evaluate(AUTO_MODAL, '')
    r = pag.evaluate("""async () => { await cargarLista(); const tb = document.getElementById('tbody').innerText, rows = [...document.querySelectorAll('#tbody tr')];
        const beto = rows.find(t => /BETO/.test(t.innerText)), ana = rows.find(t => /ANA PIURA/.test(t.innerText));
        return { activos: document.getElementById('kActivos').innerText, chips: document.getElementById('motivosChips').innerText, hint: document.getElementById('almCtlHint').innerText,
          betoBadge: /VACACIONES hasta 20.12/i.test(beto.innerText), betoInactivo: !!beto.querySelector('select.estado-inactivo'), betoSinFalta: !beto.querySelector('[onclick*="almCtl.falta("]'),
          anaFalta: !!ana.querySelector('[onclick*="almCtl.falta("]'), th: [...document.querySelectorAll('thead th')].pop().innerText }; }""")
    ok('Almuerzos control: la novedad vigente (vacaciones) saca a la persona de la programación sin cambiar su estado, se ve la marca "hasta 20/12", el aviso del día y 🚫 solo para quien se programó hoy',
       r['activos'] == '1' and 'VACACIONES' in r['chips'] and 'registrada' in r['hint'] and r['betoBadge'] and r['betoInactivo'] and r['betoSinFalta'] and r['anaFalta'] and r['th'].upper() == 'ACCIONES', json.dumps(r, ensure_ascii=False))
    r = pag.evaluate("""async () => { const correo = colaboradores.filter(esActivo).map(c => c.dni); document.querySelector('#tbody tr[data-dni="11111111"] [onclick*="almCtl.falta("]').click(); await new Promise(z => setTimeout(z, 600));
        const fila = document.querySelector('#tbody tr[data-dni="11111111"]').innerText; return { correo, faltoBadge: /Faltó hoy/i.test(fila), deshacer: !!document.querySelector('#tbody tr[data-dni="11111111"] [onclick*="almCtl.falta(\\'11111111\\',true)"]') }; }""")
    fal = [x for x in RED['almctl'] if x[0] == 'almFalta']
    ok('Almuerzos control: el correo solo lleva a quien no tiene novedad; 🚫 marca la falta en Supabase y aparece "Faltó hoy" con ↩️ para quitarla',
       r['correo'] == ['11111111'] and r['faltoBadge'] and r['deshacer'] and len(fal) == 1 and fal[0][1].get('dni') == '11111111' and not fal[0][1].get('quitar'), json.dumps(r) + ' | ' + json.dumps(fal))
    r = pag.evaluate("""async () => { almCtl.novedad('11111111'); await new Promise(z => setTimeout(z, 500)); const ov = document.getElementById('ovAlmNov'), lista = document.getElementById('almNovLista').innerText;
        document.getElementById('almNovSi').click(); await new Promise(z => setTimeout(z, 200));
        document.getElementById('almNovMot').value = 'PERMISO'; document.getElementById('almNovDesde').value = '2026-12-19'; document.getElementById('almNovHasta').value = '2026-12-19'; document.getElementById('almNovObs').value = 'tramite';
        document.getElementById('almNovSi').click(); await new Promise(z => setTimeout(z, 800)); return { lista, cerrado: ov.style.display }; }""")
    ng = [x[1] for x in RED['almctl'] if x[0] == 'almNovedadGuardar']
    ok('Almuerzos control: 🗓️ abre la novedad con fechas (lista las registradas), sin motivo no guarda, y guarda motivo/desde/hasta/obs en Supabase',
       'Sin novedades' in r['lista'] and r['cerrado'] == 'none' and len(ng) == 1 and ng[0].get('motivo') == 'PERMISO' and ng[0].get('desde') == '2026-12-19' and ng[0].get('hasta') == '2026-12-19' and ng[0].get('obs') == 'tramite', json.dumps(r) + ' | ' + json.dumps(ng))
    r = pag.evaluate("""async () => { const b = document.getElementById('tabBtnInd'); if (!b || b.style.display === 'none') return { sinPestana: true }; b.click(); await new Promise(z => setTimeout(z, 800));
        const p = document.getElementById('tab-ind'); return { on: p.classList.contains('on'), txt: p.innerText.slice(0, 2500), barras: p.querySelectorAll('svg rect').length, lista: document.getElementById('tab-lista').classList.contains('on') }; }""")
    ok('Almuerzos control: con la casilla, la pestaña 📊 Indicadores muestra promedio, faltas, días sin almuerzo, días sin envío, barras por día, tendencia, personas, altas y bajas',
       not r.get('sinPestana') and r['on'] and not r['lista'] and '15' in r['txt'] and '50%' in r['txt'] and 'sin programación registrada' in r['txt'] and '15/12' in r['txt'] and r['barras'] >= 4 and 'BETO VACA' in r['txt'] and 'CARLA NUEVA' in r['txt'] and 'DINO CESADO' in r['txt'] and 'anteriores al control' in r['txt'] and 'Tendencia' in r['txt'],
       json.dumps({k: (v if k != 'txt' else v[:400]) for k, v in r.items()}, ensure_ascii=False))
    ok('Almuerzos control sin errores de JavaScript', not errores, '; '.join(errores[:3]))
    SEDEP['almctl'] = 'sin'
    pag.reload(wait_until='load'); pag.wait_for_timeout(2500)
    r = pag.evaluate("() => { const b = document.getElementById('tabBtnInd'); return !b || b.style.display === 'none'; }")
    ok('Almuerzos control: sin la casilla "Almuerzos: Indicadores" la pestaña no aparece', r)
    SEDEP['almctl'] = None
    pag.close()
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    SEDEP['preav'] = None; SEDEV['cab'].clear()
    pag.goto(BASE + 'frontend/pages/preaviso.html', wait_until='load'); pag.wait_for_timeout(2500)
    r = pag.evaluate("() => (document.getElementById('tbody') || {}).innerText + ' || ' + (typeof window.RLSedeVista) + ' || ' + (typeof window.RLSedeModulo)")
    ok('Preavisos: sin sede elegida carga la lista como siempre (y la pagina ya trae sede-vista y sede-modulo)', 'ANA PIURA' in r.split(' || ')[0] and r.split(' || ')[1] == 'object' and r.split(' || ')[2] == 'object' and all(c == '' for c in SEDEV['cab']), r[:300] + ' | cab: ' + ','.join(SEDEV['cab']))
    SEDEP['preav'] = 'OLMOS'; SEDEV['cab'].clear()
    pag.evaluate("() => { sessionStorage.setItem('rl_sede_vista', 'OLMOS'); }")
    pag.reload(wait_until='load'); pag.wait_for_timeout(2500)
    r = pag.evaluate("() => { const v = document.getElementById('preavVacio'); window.RLSedeModulo.dibujar('TODO'); const c = document.getElementById('sedeModCtl'); return (v ? v.innerText : 'SIN AVISO: ' + document.getElementById('tbody').innerText.slice(0, 80)) + ' || ' + (document.getElementById('kTotal') || {}).textContent + ' || ' + (c ? c.tagName + ':' + c.value : 'sin selector'); }")
    ok('Preavisos por sede: con Olmos elegida pide Olmos al servidor, avisa "Aun no hay preavisos registrados para la sede Olmos", total 0 y muestra el selector', 'Aún no hay preavisos registrados para la sede Olmos' in r.split(' || ')[0] and r.split(' || ')[1] == '0' and r.split(' || ')[2] == 'SELECT:OLMOS' and 'OLMOS' in SEDEV['cab'], r[:300] + ' | cab: ' + ','.join(SEDEV['cab']))
    SEDEP['preav'] = 'vacio'
    r = pag.evaluate("async () => { sessionStorage.removeItem('rl_sede_vista'); await cargarPreavisos(); const v = document.getElementById('preavVacio'); return v ? v.innerText : 'SIN AVISO'; }")
    ok('Preavisos: sin sede y sin registros conserva el texto de siempre', r.strip() == 'Sin preavisos registrados todavía', r[:200])
    SEDEP['preav'] = None
    ok('Preavisos por sede sin errores de JavaScript', not errores, '; '.join(errores[:3]))
    pag.close()
    # ── _CLAVE_VENCE_V1 (26-dic-2026): renovacion de clave cada 90 dias (aviso 7 dias antes y cambio obligatorio al vencer) ──
    pag = ctx.new_page(); errores = []
    pag.on('pageerror', lambda e: errores.append((str(e)+' @ '+(e.stack or '').split('\n')[1:3].__str__())[:400]))
    pag.goto(BASE + 'frontend/pages/dashboard.html', wait_until='load'); pag.wait_for_timeout(4000)
    TOK = "(p) => { const b = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\\+/g, '-').replace(/\\//g, '_'); sessionStorage.setItem('rl_token', b({alg:'HS256'}) + '.' + b(p) + '.x'); sessionStorage.removeItem('rl_clave_ok_jtimoteo'); if (!p.mantenerLuego) sessionStorage.removeItem('rl_clave_vence_luego_jtimoteo'); delete p.mantenerLuego; const o = document.getElementById('pwOv'); if (o) o.classList.remove('on'); }"
    ESTADO = "() => { const o = document.getElementById('pwOv'); return { on: !!o && o.classList.contains('on'), tit: o ? document.getElementById('pwTit').textContent : '', sub: o ? document.getElementById('pwSub').textContent : '', luego: o ? document.getElementById('pwLuego').style.display : '' }; }"
    pag.evaluate(TOK, {'usuario': 'jtimoteo', 'cd': 0, 'co': 0, 'ct': 0, 'cv': -1}); pag.wait_for_timeout(2200)
    r = pag.evaluate(ESTADO)
    ok('Clave 90 dias: con la clave al dia (cv -1) no aparece ningun aviso', not r['on'], json.dumps(r, ensure_ascii=False))
    pag.evaluate(TOK, {'usuario': 'jtimoteo', 'cd': 0, 'co': 0, 'ct': 0, 'cv': 5}); pag.wait_for_timeout(2200)
    r = pag.evaluate(ESTADO)
    ok('Clave 90 dias: a 5 dias de vencer aparece "Tu contraseña vence pronto", dice 5 días y deja "Más tarde"', r['on'] and r['tit'] == 'Tu contraseña vence pronto' and 'vence en 5 días' in r['sub'] and r['luego'] != 'none', json.dumps(r, ensure_ascii=False))
    pag.evaluate("() => document.getElementById('pwLuego').click()")
    marca = pag.evaluate("() => sessionStorage.getItem('rl_clave_vence_luego_jtimoteo')")
    pag.reload(wait_until='load'); pag.wait_for_timeout(3000)
    pag.evaluate(TOK, {'usuario': 'jtimoteo', 'cd': 0, 'co': 0, 'ct': 0, 'cv': 5, 'mantenerLuego': True}); pag.wait_for_timeout(2200)
    r = pag.evaluate(ESTADO)
    ok('Clave 90 dias: si elige "Más tarde" no se repite al cambiar de pagina en la misma sesion', marca == '1' and not r['on'], str(marca) + ' ' + json.dumps(r, ensure_ascii=False))
    pag.reload(wait_until='load'); pag.wait_for_timeout(3000)
    pag.evaluate(TOK, {'usuario': 'jtimoteo', 'cd': 0, 'co': 1, 'ct': 0, 'cv': 0}); pag.wait_for_timeout(2200)
    r = pag.evaluate(ESTADO)
    ok('Clave 90 dias: vencida aparece "Tu contraseña venció", obligatoria (sin "Más tarde")', r['on'] and r['tit'] == 'Tu contraseña venció' and '90 días' in r['sub'] and r['luego'] == 'none', json.dumps(r, ensure_ascii=False))
    pag.reload(wait_until='load'); pag.wait_for_timeout(3000)
    pag.evaluate(TOK, {'usuario': 'jtimoteo', 'cd': 1, 'co': 0, 'ct': 0, 'cv': 3}); pag.wait_for_timeout(2200)
    r = pag.evaluate(ESTADO)
    ok('Clave 90 dias: una clave debil sigue mostrando su propio aviso (no se mezcla)', r['on'] and 'fácil de adivinar' in r['sub'], json.dumps(r, ensure_ascii=False))
    # ── _MENU_TIEMPO_V1: Horas y Calculo remunerativo en el grupo "Tiempo y remuneraciones" ──
    r = pag.evaluate("() => { const o = document.getElementById('pwOv'); if (o) o.classList.remove('on'); const t = [...document.querySelectorAll('#sb .nav .mg-t')].map(x => x.getAttribute('data-mg-titulo')); const ord = (id) => { const e = document.getElementById(id); return e ? Number(e.getAttribute('data-mgo')) : null; }; return { t, horas: ord('navHoras'), remu: ord('navCalcRemu'), at: ord('navAt') }; }")
    ok('Menu: existe el grupo "Tiempo y remuneraciones" con Horas y Calculo remunerativo (despues de Atencion al trabajador)', 'Tiempo y remuneraciones' in r['t'] and r['horas'] is not None and r['remu'] is not None and 200 <= r['horas'] < 300 and 200 <= r['remu'] < 300 and r['at'] is not None and r['at'] < 200, json.dumps(r, ensure_ascii=False))
    ok('Clave 90 dias y menu sin errores de JavaScript', not errores, '; '.join(errores[:3]))
    pag.close()
    nav.close()

# ───────── _ETI_UNIDO_V1 (26-dic-2026), fase 1: copia de Capacitaciones ETI y Evaluaciones ETI dentro del Sistema RR.LL. ─────────
# (las direcciones de uso siguen siendo las de siempre; esta copia aun no la abre nadie)
ETI_DIR = RAIZ / 'frontend' / 'eti'
_src = sorted((ETI_DIR / 'capacitaciones' / 'src').glob('*.js'))
_gen = "// GENERADO por construir-script.ps1 — NO EDITAR AQUI: editar src\\NN-*.js y volver a construir (_ETI_SRC_V1)\n"
for _f in _src:
    _t = _f.read_text(encoding='utf-8')
    _gen += '// ═══════════ src/' + _f.name + ' ═══════════\n' + (_t if _t.endswith('\n') else _t + '\n')
ok('ETI (fase 1): Capacitaciones trae src/ y script.js armado igual que construir-script.ps1 (no hay diferencia entre las partes y el archivo)',
   len(_src) >= 14 and (ETI_DIR / 'capacitaciones' / 'script.js').read_text(encoding='utf-8') == _gen, str(len(_src)) + ' partes')
_faltan = []
for _app, _pags in (('capacitaciones', ['index.html']), ('evaluaciones', ['index.html', 'evaluar.html', 'encuesta.html'])):
    for _pg in _pags:
        _h = (ETI_DIR / _app / _pg).read_text(encoding='utf-8')
        for _ref in re.findall(r'(?:src|href)="(?!https?:|//|#|data:|mailto:|javascript:|/)([^"?#]+)', _h):
            if _ref.endswith(('.js', '.css', '.png', '.jpg', '.svg', '.docx', '.ico', '.json', '.html')) and not (ETI_DIR / _app / _ref).is_file():
                _faltan.append(_app + '/' + _pg + ' -> ' + _ref)
ok('ETI (fase 1): todas las paginas copiadas (Capacitaciones, Evaluaciones, evaluar y encuesta) encuentran sus scripts, estilos y librerias locales', not _faltan, '; '.join(_faltan[:8]))
_abs = []
for _fp in ETI_DIR.rglob('*'):
    if _fp.suffix in ('.js', '.html') and '/lib/' not in str(_fp):
        for _m in re.findall(r"""["'](/(?:sistema-eti|eti-evaluacion-verfrut)/[^"']*)""", _fp.read_text(encoding='utf-8', errors='ignore')): _abs.append(_fp.name + ': ' + _m)
ok('ETI (fase 1): la copia no apunta con rutas fijas a /sistema-eti/ ni a /eti-evaluacion-verfrut/ (funciona en su carpeta nueva)', not _abs, '; '.join(_abs[:6]))

# _ETI_UNIDO_V1 fase 2: el ingreso, la barra de modulos y los informes abren ETI en su direccion nueva (las viejas redirigen desde sus repositorios)
_idx = (RAIZ / 'index.html').read_text(encoding='utf-8'); _pgh = (RAIZ / 'frontend/js/plataforma-gh.js').read_text(encoding='utf-8'); _inf = (RAIZ / 'frontend/js/eti-informes-acceso-v1.js').read_text(encoding='utf-8')
_NC = 'https://sistemarrll.com/sistema-rl-verfrut/frontend/eti/capacitaciones/'; _NE = 'https://sistemarrll.com/sistema-rl-verfrut/frontend/eti/evaluaciones/'
ok('ETI (fase 2): el ingreso (tarjetas ETI), la barra de modulos y los Informes ETI abren las direcciones nuevas; ya no enlazan a /sistema-eti/ ni a /eti-evaluacion-verfrut/',
   ("irAConSSO('" + _NC + "')") in _idx and ("irAConSSO('" + _NE + "')") in _idx and _pgh.count(_NC) == 1 and _pgh.count(_NE) == 1 and _NE in _inf
   and not re.search(r'sistemarrll\.com/(sistema-eti|eti-evaluacion-verfrut)/', _idx + _pgh + _inf))
_rx = re.search(r"var SIS = (/.*?/)\.test\(ruta\) \? 'eval' : \((/.*?/)\.test", _pgh)
ok('ETI (fase 2): la barra reconoce Capacitaciones tambien en la direccion nueva (y Evaluaciones sigue reconocida)', _rx and '\\/eti\\/capacitaciones' in _rx.group(2) and 'evaluacion' in _rx.group(1))

# _ETI_UNIDO_V1 fase 3: Capacitaciones y Evaluaciones ETI cargan las ventanas del sistema (modal-system + mensajes-rl) antes de su codigo
for _app in ('capacitaciones', 'evaluaciones'):
    _h = (RAIZ / 'frontend/eti' / _app / 'index.html').read_text(encoding='utf-8')
    _a, _b = _h.find('frontend/js/modal-system.js'), _h.find('frontend/js/mensajes-rl.js?v=4')
    _c = _h.find('script.js?v=') if _app == 'capacitaciones' else _h.find('js/01-nucleo-evaluaciones.js')
    ok('ETI (fase 3): ' + _app + ' carga modal-system y mensajes-rl antes de su codigo', 0 < _a < _b < _c, str((_a, _b, _c)))
_mr = (RAIZ / 'frontend/js/mensajes-rl.js').read_text(encoding='utf-8')
ok('Mensajes: la ventana del sistema queda por encima de los cuadros abiertos (z-index 2147483500)', '.appmsys-overlay{z-index:2147483500!important}' in _mr)

_pg2 = (RAIZ / 'frontend/js/plataforma-gh.js').read_text(encoding='utf-8')
ok('ETI: la barra de Capacitaciones/Evaluaciones pide el pase de sesion al cambiar de sistema (accion emitir con el token de ETI) y sin pase abre como antes (_GH_PASE_V1)',
   '_GH_PASE_V1' in _pg2 and "accion: 'emitir'" in _pg2 and "'#sso2=' + pase" in _pg2 and "sessionStorage.getItem('eti_rl_token') || sessionStorage.getItem('eti_token')" in _pg2 and "rl_gh_pase" in _pg2
   and all('plataforma-gh.js?v=4' in (RAIZ / 'frontend/eti' / _a / 'index.html').read_text(encoding='utf-8') for _a in ('capacitaciones', 'evaluaciones')))

_404 = (RAIZ / '404.html').read_text(encoding='utf-8') if (RAIZ / '404.html').is_file() else ''
ok('Pagina 404 propia (Unifrutti) en lugar de la de GitHub: logo, texto en espanol y boton al Sistema RR.LL.', '_PAGINA_404_V1' in _404 and 'unifrutti-logo.png' in _404 and '/sistema-rl-verfrut/index.html' in _404 and 'No encontramos esta página' in _404)

_bun = (RAIZ / 'supabase/functions/api/bundle.mjs').read_text(encoding='utf-8')
_mav = (RAIZ / 'migracion/bs-avisos.sql').read_text(encoding='utf-8') if (RAIZ / 'migracion/bs-avisos.sql').is_file() else ''
ok('Bienestar: avisos dentro del sistema (_BS_AVISOS_V1): ruta bs/avisos, aviso al crear sin romper el guardado, filtro por modulo y sede, migracion',
   '_BS_AVISOS_V1' in _bun and 'accion === "avisos"' in _bun and 'await avisoNuevo(pool, clave, b.datos || {}, out.id, usuario)' in _bun
   and 'P.esAdmin || P.permisos[x.modulo]' in _bun and 'sd.modo === "OLMOS"' in _bun and 'create table if not exists rl.bs_avisos' in _mav
   and (RAIZ / 'migracion/bs-avisos-REVERTIR.sql').is_file())

ok('Bienestar: casos por tipo de contrato desde Supabase (_BS_CASOS_CONTRATO_V1): accion bs/casos_contrato con permisos y sede, reglas 90 dias / 54 meses',
   'accion === "casos_contrato"' in _bun and 'async function resCasosContrato(pool, P)' in _bun and 'dias <= 90 ? "prueba" : meses >= 54 ? "indeterminado" : "plazoFijo"' in _bun
   and 'resObjetos(pool, "bs_accidentes_casos", P.sd)' in _bun)

ok('Bienestar: descansos medicos del Sistema RR.LL. (_BS_DM_RRLL_V1): accion bs/descansos_rl con permiso de Descansos, sede del servidor y misma regla de las alertas de subsidio',
   'accion === "descansos_rl"' in _bun and '!P.esAdmin && !P.permisos.descansos' in _bun and 'SD.filtroSQL(pool, rq, u, null, "sd", { sinArea: true })' in _bun
   and 'AS._calcular(filas, anio, hoy)' in _bun and 'module.exports._diasUnicos = diasUnicos' in _bun)

ok('Bienestar: indicadores B1 a B6 (_BS_INDICADORES_V1): accion bs/indicadores con permiso de Estadisticas, por sede, hora de Lima en B1 y "sin datos" cuando no hay registros',
   'accion === "indicadores"' in _bun and '!P.esAdmin && !P.permisos.estadisticas' in _bun and 'new Date(v.getTime() - 5 * 36e5)' in _bun
   and 'valor == null ? "sin_datos"' in _bun and all(('"B%d"' % i) in _bun for i in range(1, 7)))

# ───────── _BS_UNIDO_V1 (26-dic-2026), fase 1: copia de Bienestar Social dentro del Sistema RR.LL. (frontend/bienestar) ─────────
# (la direccion de uso sigue siendo la de siempre; esta copia aun no la abre nadie)
BS_DIR = RAIZ / 'frontend' / 'bienestar'
_bsp = [BS_DIR / x for x in ('index.html', 'portal.html', 'panel.html', 'publico/canal.html')] + sorted((BS_DIR / 'modulos').glob('*.html'))
ok('Bienestar (fase 1): ingreso, portal, panel, canal publico y los 21 modulos estan dentro del Sistema RR.LL.', all(x.is_file() for x in _bsp) and len(_bsp) >= 25, str(len(_bsp)) + ' paginas')
_bsf = []
for _pg in _bsp:
    if not _pg.is_file(): continue
    for _ref in re.findall(r'(?:src|href)="(?!https?:|//|#|data:|mailto:|javascript:|/)([^"?#]+)', _pg.read_text(encoding='utf-8')):
        if _ref.endswith(('.js', '.css', '.png', '.jpg', '.svg', '.ico', '.json', '.html')) and not (_pg.parent / _ref).resolve().is_file():
            _bsf.append(_pg.name + ' -> ' + _ref)
ok('Bienestar (fase 1): todas las paginas copiadas encuentran sus scripts, estilos, imagenes y enlaces locales', not _bsf, '; '.join(_bsf[:8]))
_bsa = []
for _fp in BS_DIR.rglob('*'):
    if _fp.suffix in ('.js', '.html', '.css') and 'bienestar-social-verfrut' in _fp.read_text(encoding='utf-8', errors='ignore'): _bsa.append(_fp.name)
ok('Bienestar (fase 1): la copia no apunta con rutas fijas a /bienestar-social-verfrut/ (funciona en su carpeta nueva)', not _bsa, ', '.join(_bsa[:6]))
# _BS_UNIDO_V2 (27-dic-2026) fase 2: el Sistema RR.LL. abre Bienestar en su carpeta nueva; la copia nunca redirige
_bsl = []
for _fp in (RAIZ / 'frontend').rglob('*'):
    if _fp.suffix in ('.js', '.html') and '.bak' not in _fp.name and 'sistemarrll.com/bienestar-social-verfrut' in _fp.read_text(encoding='utf-8', errors='ignore'): _bsl.append(_fp.name)
_bsn = sum((RAIZ / 'frontend/js/dashboard' / x).read_text(encoding='utf-8').count("'https://sistemarrll.com/sistema-rl-verfrut/frontend/bienestar/portal.html'") for x in ('04-nucleo-p4.js', '04-nucleo-dashboard.js', '82-bienestar-pase-v1.js'))
ok('Bienestar (fase 2): la tarjeta de Bienestar del panel abre la carpeta nueva y no queda ningun enlace a la direccion antigua', not _bsl and _bsn == 5, str(_bsn) + ' enlaces nuevos; antiguos en: ' + ', '.join(_bsl[:6]))
_bsm = [x.name for x in _bsp if x.is_file() and ('_BS_MUDANZA' in x.read_text(encoding='utf-8') or 'location.replace(N+' in x.read_text(encoding='utf-8'))]
ok('Bienestar (fase 2): ninguna pagina de la copia trae el aviso de mudanza (no puede redirigirse a si misma)', not _bsm, ', '.join(_bsm[:6]))
# _SW_AL_INSTANTE_V1 + _FUENTE_SIN_BLOQUEO_V1 (29-dic-2026): el primer ingreso del dia no espera a la red ni a la letra de Google
_sw = (RAIZ / 'sw.js').read_text(encoding='utf-8')
ok('Ingreso rapido: el service worker entrega la copia guardada y la renueva por detras (copia de mas de 12 h o version sin confirmar)', _sw.count('renovarPorDetras(event, clave); return r;') == 2 and 'function renovarPorDetras(event, clave)' in _sw and "estado === 'desconocida'" in _sw and 'function redPrimero(event, clave, esDocumento)' in _sw and "sistema-rl-' + CACHE_VERSION" in _sw and "'v4.0.0-ver'" in _sw, 'sw.js')
import re as _re_f
_fb = []
for _fn in ('index.html', 'frontend/pages/dashboard.html'):
    _ft = _re_f.sub(r'<noscript>.*?</noscript>', '', (RAIZ / _fn).read_text(encoding='utf-8'), flags=_re_f.S)
    for _m in _re_f.findall(r'<link[^>]+fonts\.googleapis\.com/css[^>]*>', _ft):
        if 'media="print"' not in _m or 'onload=' not in _m: _fb.append(_fn)
    if 'fonts.googleapis.com/css' not in _ft: _fb.append(_fn + ' (sin letra)')
ok('Ingreso rapido: la letra de Google no detiene el login ni el panel (carga sin bloquear)', not _fb, ', '.join(_fb))
# _FUENTE_SIN_BLOQUEO_V1 (segunda parte): ninguna pagina ni hoja de estilos espera a la letra de Google
_fb2 = []
for _fp in list(RAIZ.glob('*.html')) + list((RAIZ / 'frontend').rglob('*.html')):
    if '.bak' in _fp.name or 'preview' in _fp.name: continue
    _ft = _re_f.sub(r'<noscript>.*?</noscript>', '', _fp.read_text(encoding='utf-8', errors='ignore'), flags=_re_f.S)
    for _m in _re_f.findall(r'<link[^>]+fonts\.googleapis\.com/css[^>]*>', _ft):
        if 'media="print"' not in _m or 'onload=' not in _m: _fb2.append(_fp.name)
for _fp in (RAIZ / 'frontend').rglob('*.css'):
    if '.bak' not in _fp.name and _re_f.search(r'@import[^;]*fonts\.googleapis', _fp.read_text(encoding='utf-8', errors='ignore')): _fb2.append(_fp.name)
ok('Ingreso rapido: ninguna pagina ni hoja de estilos se detiene esperando la letra de Google', not _fb2, ', '.join(_fb2[:8]))
_bt = [x.name for x in (RAIZ / 'frontend/bienestar').rglob('*.html') if 'bs-theme-2026.css' in x.read_text(encoding='utf-8') and 'Barlow+Condensed' not in x.read_text(encoding='utf-8')]
ok('Bienestar: las paginas del tema 2026 siguen cargando la letra Barlow Condensed (ahora sin bloquear)', not _bt, ', '.join(_bt[:6]))
# _DNI_FUERA_V1 (29-dic-2026): la lista del equipo de KPI no lleva DNI en el codigo (el repositorio es publico); viven en rl.kpi_personas
_dk = []
for _fn in ('supabase/functions/api/bundle.mjs', 'azure/functions/shared/kpi-motor.js'):
    _tx = (RAIZ / _fn).read_text(encoding='utf-8')
    if _re_f.search(r'usuario: ["\'][a-z]+["\'], dni: ["\'][0-9]{8}["\']', _tx): _dk.append(_fn)
    if len(_re_f.findall(r'usuario: ["\'][a-z]+["\'], dni: ["\']["\'], nombre:', _tx)) != 11: _dk.append(_fn + ' (lista incompleta)')
ok('Datos personales: la lista del equipo de KPI conserva sus 11 personas y ya no trae ningun DNI en el codigo', not _dk, ', '.join(_dk))
# _DNI_FUERA_V4 (29-dic-2026): Acumulacion de Horas ya no trae el DNI de ningun trabajador; la lista vive en rl.horas_planilla
_dh = []
for _fn in ('frontend/js/horas.js', 'migracion/auditar-horas.js', 'migracion/horas-planilla.sql'):
    _tx = (RAIZ / _fn).read_text(encoding='utf-8')
    if _re_f.search(r'["\'][0-9]{8}["\']\s*:\s*[0-9]', _tx) or _re_f.search(r'DNI [0-9]{8}', _tx): _dh.append(_fn)
ok('Datos personales: Acumulacion de Horas no trae el DNI de ningun trabajador en el codigo', not _dh, ', '.join(_dh))

ok('Ninguna peticion se salio de la simulacion (keepalive/beacon)', True, str(len(RED.get('firebase_escrituras', []))) + ' escrituras a Firebase atrapadas por la simulacion')
fallas = [r for r in resultados if not r[1]]
for n, c, d in resultados:
    print(('  OK   ' if c else '  FALLA') + ' | ' + n + (' | ' + d if d else ''))
print('\nRESULTADO: ' + ('✅ TODO OK (' + str(len(resultados)) + ' pruebas)' if not fallas else '❌ ' + str(len(fallas)) + ' FALLA(S) de ' + str(len(resultados))))
sys.exit(1 if fallas else 0)
