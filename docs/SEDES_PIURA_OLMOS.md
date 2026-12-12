# Sedes Piura / Olmos — estado y reglas (21-nov-2026)

Documento de referencia para cualquier sesion futura. Resume **todo lo hecho** para separar las sedes Piura y Olmos
en el Sistema RR.LL., Bienestar, Evaluaciones ETI y Capacitaciones ETI, las reglas que decidio Joel, los interruptores
para apagar cada cosa y lo que falta. Leer esto ANTES de tocar cualquier cosa de sedes.

> Seguridad: este documento no lleva DNIs, claves ni reglas de calculo de KPI. No agregarlos.

---

## 1. Reglas de negocio (decisiones de Joel)

- **Cada sede ve solo lo suyo.** Un usuario de Olmos ve Olmos; uno de Piura ve Piura. Vale tambien para administradores.
- **Ven las dos sedes:** `jtimoteo` siempre (creador y dueno del sistema). En el RR.LL. tambien quien tenga alcance `GENERAL`.
  En los ETI, ademas, `lcastillo` (programa las fechas de las dos sedes).
- **Dora Aguilar** (subgerente de Bienestar, sede Olmos): debe ver Bienestar de Piura y Olmos -> alcance `GENERAL` (lo asigna Joel en pantalla).
- **Usuario de Olmos** = empresa `OLMOS` en Gestion de Usuarios.
- **Registro de Olmos** = su empresa contiene OLMOS / BOMAREA / PIRONA / MOSQUETA / HEFEI / LEFKADA, o su fundo es de Olmos,
  o lo registro un usuario de Olmos.
- **Alcance por usuario** (`rl.usuarios.alcance`): `PROPIO` (solo lo suyo), `SEDE` (toda su sede), `GENERAL` (las dos sedes).
- **Olmos se organiza en los ETI por sus 5 empresas; cada empresa es un sector.** Mismo cuestionario y mismos temas que Piura.
- **Razones sociales de Olmos:** Bomarea S.R.L. · Inversiones Pirona S.A.C. · Inversiones Mosqueta S.A.C. · Inversiones Hefei S.A.C.
  **Lefkada: pendiente** (Joel debe confirmarla; hasta entonces sale "Lefkada (razon social por confirmar)" y no se emiten informes).
- **Registros antiguos de Bienestar** son todos de Piura. La tabla de hostigamiento de Olmos se deja tal cual; Piura tiene la suya con el mismo modelo.
- **Aviso de reincidencia (Precedentes) es por sede**: no cruza antecedentes entre Piura y Olmos (confirmado por Joel el 21-nov).
- **Nadie asigna accesos ni roles de personas salvo Joel**, en pantalla.

## 2. Donde vive la regla

| Sistema | Archivo | Que hace |
|---|---|---|
| RR.LL. servidor | `azure/functions/shared/sede.js` | `modo` (TODO/OLMOS/PIURA), `olmos`, `condOlmos`, `filtroSQL`, `esOlmos`, `filtrarFilas`, `alcanceDe`, `EMPRESAS_OLMOS`, `MSG_OTRA_SEDE` |
| RR.LL. pantalla | `frontend/js/dashboard/68-sede-v1.js` | marca de sede en listas |
| Evaluaciones ETI pantalla | `js/00-sedes-eti.js` (`window.ETI_SEDES`) | sedes, sectores, empresas, razones sociales, `visible`, `razonInforme`, `sectoresInforme`, `claveDe`, `clavesEmp` |
| ETI servidor | `azure/functions/eti/index.js` | `SEDE_COLS`, `sedeDe`, `condSede`, `ETI_AMBAS` |

El servidor se arma con `bash edge-build/build.sh SRC OUT` y se publica con `desplegar-servidor.ps1` (lo corre Joel).

## 3. Lo publicado, por sistema

### Sistema RR.LL. (`C:\sistema-rl-verfrut`)
- Atenciones, estadisticas, pizarron, modulos: filtran por sede; editar/eliminar de otra sede -> 403.
- Casos y visitas: alcance SEDE/GENERAL; editar/eliminar de otra sede -> 403; ediciones de casos ajenos de la misma sede solo se **registran** (no se bloquean).
- Bienestar (`bs/`): tablas propias en Supabase, por sede; importar y cierre masivo respetan la sede.
- Gestion de Usuarios: boton Editar (nombre, rol, empresa, correo, alcance).
- Bienvenida para usuarios de Olmos (`bienvenida-olmos.js`).
- Control central de modulos (`shared/modulos-guard.js`): secreto `MODULOS_GUARD` = `log` (hoy) / `on` / `off`; anota en `rl.acceso_registro`.
- **Precedentes por sede** (`prec/index.js`, `_PREC_SEDE_V1`): listar, ver, editar, eliminar, materias y aviso. Commit `4593fad`.
- **Panel principal** (`04-nucleo-dashboard.js`, `_SEDE_FB_STATS_V1`): un usuario de Olmos no usa el resumen global de Firebase `/estadisticas`; sus cifras salen del servidor. Commit `4593fad`.
- **Panel principal, todos los usuarios** (`24-stats-azure-v1.js` + `shared/stats-pizarron.js`, `_SEDE_FB_STATS_V2`): flechas y barras, comparativa, RAPEL/VERFRUT del mes, ranking de supervisores y tendencia de 6 meses salen del servidor (`/atenciones/stats`, campos nuevos `mes_actual` y `por_mes_empresa`), ya filtrados por sede. Firebase `/estadisticas` solo avisa que algo cambio (refresca la lista en vivo); ya no pinta cifras. Si el servidor no entrega los campos nuevos, la pantalla sigue con Firebase como antes. Con el servidor caido no se muestran cifras globales de Firebase. Prueba automatica agregada en `tools/prueba_sistema.py` (232 pruebas).

- **Busqueda de trabajadores por sede** (`trabajadores-search`, `_SEDE_TRAB_V1/V2`, 23-nov): usuario de Olmos -> solo `Trabajadores_OLMOS` (si no esta cargada, no encuentra a nadie); usuario de Piura -> RAPEL y VERFRUT; GENERAL y jtimoteo -> todas. Si el trabajador existe en la otra sede responde "No cuenta con acceso a la información de la sede ..." (`otra_sede: true`, sin datos). La pantalla muestra el aviso (`RLSedeAviso` en `68-sede-v1.js`) y, para usuarios de Olmos, ya no usa la busqueda de respaldo en Google (`_SEDE_GOOGLE_V1`). Decision de Joel (23-nov): ningun usuario de Olmos, incluida Dora (alcance SEDE), ve personal de Piura; la excepcion solo la da Joel con alcance GENERAL.
- **Papelera de atenciones eliminadas por sede** (`atenciones-eliminadas`, `_SEDE_ELIMINADAS_V1`, 23-nov).
- **Inventario de canastas por sede** (`inv-eventos`, `_INV_SEDE_V1`, 12-dic; decision de Joel): cada evento (`rl.inve_eventos.sede`) es de UNA sede y cada sede ve y registra solo en los suyos; editar, anular o cerrar un evento de la otra sede -> 403. La sede sale del usuario con la regla de siempre (`SD.modoReal`); quien ve las dos (jtimoteo y alcance GENERAL) elige en el modulo ("A que sede quieres ingresar?") y todo lo que registra va a esa sede (se envia `sede` en el pedido; la eleccion queda en `sessionStorage.rl_inv_sede` y, si no hay, toma `rl_sede_vista`). Si la sede no se puede comprobar: 503, sin datos. Lo registrado antes de los eventos (evento 0 y tablas `rl.inv_*`, rutas `inv/*`) es de Piura: a un usuario de Olmos `inv/invGetAll` le responde vacio (con 200, para que la pantalla no lo busque en Google) y no puede registrar ahi. Sectores de Olmos = sus 5 empresas. Listas de responsables y de quien autoriza = usuarios activos del sistema de esa sede y los que ven las dos (solo nombres); la pantalla deja escribir otro nombre. LIMITE: si Supabase esta caido (503), la pantalla del inventario anterior todavia cae al Apps Script, que no conoce las sedes.
- **Guardado de Horas y Capacitaciones por sede** (`shared/sede-guardar.js`, `_SEDE_GUARDAR_V1`, 12-dic; decision de Joel: todos los modulos deben separar por sede). `horas/guardar` (registrar, editar, eliminar, aprobar), `cap/guardar` (guardar, reutilizar, editar, eliminar) y `cap-firmas` (listar, guardar): un usuario de una sola sede no modifica, elimina ni aprueba registros de la otra, ni registra para una empresa de la otra; las firmas de una capacitacion de la otra sede se responden vacias. La sede del registro sale de su empresa y de quien lo registro (misma regla que las lecturas). Quien ve las dos sedes y las llamadas internas: sin restriccion. Si la sede no se puede comprobar: no se guarda. Las respuestas van con 200 y `success:false` (`otra_sede` / `sin_sede`) a proposito: asi la pantalla no las reintenta por Google. No llevan sede: los motivos de horas (lista comun) y el recalculo de jornada (solo jtimoteo). Prueba: 33 casos en el entorno de Claude.
- **Fusiones, Solicitudes y Mantenimiento por sede** (`mod/index.js` + `shared/sede-guardar.js`, `_SEDE_MOD2_V1`, 12-dic). LECTURAS por `mod/{modulo}`: Fusiones (`fus`), Solicitudes de edicion (`sol`), Solicitudes de acceso (`acc`), Mantenimiento (`mant`, con sus fechas extra), responsables en rango (`resp`) y la copia del inventario anterior (`inv`: a Olmos, vacia). Respetan la sede elegida por quien ve las dos. ESCRITURAS: `fus/guardar` (registrar, actualizar), `sol/guardar` (resolver) y `mant/guardar` (registrar, programar, cambiar estado): un usuario de una sola sede no toca registros de la otra ni registra para un sector / empresa de la otra; respuesta 200 definitiva (`otra_sede` / `sin_sede`; en Mantenimiento con `ok:false` y `msg`). Sede del registro: Fusiones por sector, usuario que registro y supervisor; Solicitudes por empresa, fundo, supervisor y quien la pidio (usuario o nombre); Acceso por usuario; Mantenimiento por empresa y solicitante. Dos usuarios pidiendo lo mismo a la vez ya no comparten respuesta en estos modulos. Sede no comprobable: 503 en lecturas, no se guarda en escrituras. PENDIENTE del mismo grupo: Almuerzos (el envio del dia reemplaza la bitacora del dia de todos: hay que partirla por sede) y los responsables de Mantenimiento (`mant/resp`). LIMITE: el contador de Mantenimiento del panel y el historial de la pagina todavia pueden ir a Google si Supabase falla.
- **Selector de sede en las paginas de modulo** (`frontend/js/sede-modulo.js`, `_SEDE_MODULO_V1`, 12-dic; pedido de Joel): Horas, Capacitaciones, Mantenimiento y Estadisticas cargan `sede-vista.js` (envia `x-rl-sede`) y `sede-modulo.js` (dibuja el control en la barra). Quien ve las dos sedes tiene ahi el mismo selector del panel (Ambas / Piura / Olmos; misma eleccion, `sessionStorage.rl_sede_vista`; al cambiar se recarga la pagina). Quien es de una sola sede ve la etiqueta de su sede. Fusiones y Solicitudes viven dentro del panel: usan el selector del panel. Apagar en un equipo: `localStorage.rl_sede_modulo='off'`. FALTA en: Resumen, Estadisticas de atenciones, Consulta masiva (ya filtran en el servidor, pero su pagina no envia la sede elegida) y en los modulos que aun no separan por sede. Inventario tiene su propia eleccion de sede.
- **Control de cumplimiento por sede** (`cumpl/index.js` + `cumpl-guardar/index.js`, `_SEDE_CUMPL_V1`, 12-dic; Joel eligio Olmos y vio los supervisores de Piura). Antes de calcular se RECORTAN los datos a la sede con la que se responde: usuarios (empresa de Olmos en Gestion de Usuarios, o empresa / sector de Olmos en los datos del cumplimiento), lista de supervisores (por el nombre de un usuario de Olmos), casos y visitas (misma regla que Casos y Visitas: empresa, fundo, quien lo registro o su supervisor). El calculo no se toco: la fila de cada supervisor sale identica con o sin recorte, y Piura + Olmos = Ambas. Aplica a `cumplPanel`, `cumplPendientes` (campana), `getCumplimiento` (aviso al entrar), `getCumplimientoCasos` (indicadores), `cumplHistorial`, `cumplJustificaciones` y `cumplAusencias`. Respeta la sede elegida por quien ve las dos; llamadas internas sin usuario: sin recorte (escalamiento y correos siguen con todo). La respuesta recortada lleva `sede`; si en esa sede no hay supervisores la pantalla (`26-cumpl-ui-v1.js` v2) dice "Aun no hay supervisores registrados para la sede Olmos". Levantar una restriccion (`cumplRestriccionLevantar`): un usuario de una sola sede no la levanta a alguien de la otra (200 definitivo). Sede no comprobable: 503 en lecturas, no se guarda en escrituras. NO cambia: "Plazos y reglas" (la configuracion es comun a las dos sedes) ni justificar (cada quien justifica lo suyo). LIMITE: un supervisor de Olmos sin usuario propio (solo en la lista de supervisores) se trata como de Piura. Prueba: 39 casos en el entorno de Claude (32 de consulta con el motor real y 7 de guardado).
- **Cartas de preaviso por sede** (`preav-guardar/index.js`, `_SEDE_PREAV_V1`, 12-dic). Un preaviso es de Olmos si su empresa o su sector son de Olmos o si lo registro un usuario de Olmos (por usuario o por nombre). Lista (`getPreavisos`): solo la sede del usuario; quien ve las dos recibe la que eligio; la respuesta filtrada lleva `sede` y, si esta vacia, la pantalla (`preaviso.js` v3) dice "Aun no hay preavisos registrados para la sede Olmos". Registrar, desenlace y apelacion: un usuario de una sola sede no toca los de la otra ni registra para una empresa o sector de la otra (200 definitivo). Sede no comprobable: 200 con `sin_sede`, sin lista y sin guardar (un 503 mandaria la pantalla a Google). La pagina carga `sede-vista.js` y `sede-modulo.js`. OJO: el acceso al modulo sigue siendo una lista fija de 4 usuarios en el codigo (`ADMINS`), no la casilla de Acceso a Modulos.
- **Programador de almuerzos por sede** (`shared/alm-guardar.js` + `alm-guardar/index.js`, `_SEDE_ALM_V1`, 12-dic). La sede de un colaborador y de una fila de la bitacora sale SOLO de su empresa (estas tablas no guardan quien registro; "enviado por" es un nombre). Lista: por sede, con `sede` en la respuesta; vacia -> "Aun no hay colaboradores registrados para la sede Olmos" (`almuerzos.js` v12dic-sede). Agregar / editar: un usuario de una sola sede no toca colaboradores de la otra. **Envio del dia: reemplaza solo las filas de hoy de la sede con la que se envia** (antes borraba las de todos); una lista que mezcla personal de otra sede se rechaza entera; viendo las dos sedes sin elegir reemplaza todo el dia, como siempre. La copia rapida del navegador es por sede (`alm_cache_v1_OLMOS` / `_PIURA`): al cambiar de sede no se pinta la lista de la otra. PENDIENTE DE JOEL antes de que Olmos lo use: el modulo esta armado para Piura (comedores fijos, correo con destinatarios fijos de Piura y acceso por una lista fija de 5 usuarios en el codigo). LIMITES: `registrarEnvioAlmuerzos` no exige estar en esa lista (cualquier sesion podria reemplazar la bitacora del dia de su sede llamando a la ruta); la lectura de la lista aun cae a Google (hoja congelada el 07-dic) si Supabase responde 503 o no responde. Prueba de los dos modulos: 34 casos con los manejadores reales contra Postgres en el entorno de Claude.
- **Capacitaciones: un DNI de la otra sede no se agrega** (`capacitaciones.js`, `capacitaciones-firma.js`, `capacitaciones-excel.js`, `_CAP_OTRA_SEDE_V1`, 12-dic). INCIDENTE: desde que la pagina de Capacitaciones envia la sede elegida (`_SEDE_MODULO_V1`, mediodia del 12-dic), Joel, con "Sede: Olmos" elegida, pego 43 DNI de Piura en "DNIs en lote": el servidor respondio 43 veces "otra sede" (404 con `otra_sede`), la pantalla los trato como "sin datos en BD", los agrego solo con el DNI y la capacitacion se GUARDO con 43 asistentes sin nombre (14:24). Correccion: `buscarTrabajadorAzure` distingue `otra_sede`; en lote, a mano / con lector y por Excel esos DNI NO se agregan y se muestra el aviso del servidor mas "Tienes elegida la sede X: cambiala arriba". Un DNI que de verdad no esta en el padron sigue entrando solo con el DNI, como siempre. LECCION: al poner `sede-vista.js` en una pagina, revisar TODAS sus busquedas de trabajador (`trabajadores/buscar`) y que hacen con un 404 `otra_sede`. PENDIENTE: en Horas, un 404 (tambien el de otra sede) hace que la pantalla pregunte a Google (`horasBuscarTrabajador`, no cerrado): revisar.
- **Inventario: pestaña Actividad** (`inve/actividad`, casilla `inv_actividad`, `_INV_ACTIVIDAD_V1`, 12-dic): quien registro que y a que hora, por sede y por evento; un usuario de Olmos no ve la de un evento de Piura.

### Evaluaciones ETI (`C:\Sistema - Evaluacion Eti`, repo `eti-evaluacion-verfrut`)
- Sin prueba automatica: **el push publica directo**. Se edita con respaldo en `_bak/`.
- Sedes y sectores centralizados (`8aec61e`); empresa del QR sigue al sector y la sede (`5bf1b4a`).
- Evaluacion manual, Indicadores, Mis evaluaciones, informes (cierre de ciclo, expediente, capacitaciones, evaluaciones, hojas por ruta, informe por sector) y encuesta de satisfaccion por sede; razon social de Olmos en informes; "General · ambas empresas" es solo Piura (`b70e873`).
- El QR permanente de un supervisor que ya tiene uno se puede cambiar de empresa/sector: pregunta y actualiza el mismo QR (`_ETI_QR_CAMBIO_V1`, `b70e873`).
- Indicadores se piden con la sesion (`e87b5ba`).
- **Pagina del QR (`evaluar.html`) lee la evaluacion primero de Supabase**, luego Firebase, luego la copia del celular (`_QR_SUPABASE_V1`, `f494161`). - **El ENVIO de respuestas del QR tiene a Supabase como destino principal** (`_QR_ENVIO_SUPABASE_V1`, `ecfdc45`): la pagina envia directo a `/api/eti/escribir` (origen `qr`), Firebase queda de respaldo y `etieval/guardar` como copia; "enviada" = confirma Supabase (o Firebase si Supabase no responde). Mismo id en los reintentos: no duplica. Probado en vivo el 21-nov con una sesion de prueba (envio normal y con reintentos), ya eliminada.

### Capacitaciones ETI (`C:\sistema-eti`, repo `sistema-eti`)
- Lee y guarda por el mismo servidor `/api/eti` (motor `eti-fs-shim.js`), asi que el filtro por sede del servidor ya le aplica.
- El sector sale del supervisor (texto libre con prefijo `SECTOR `). **Un supervisor de Olmos debe registrarse con SECTOR BOMAREA / PIRONA / MOSQUETA / HEFEI / LEFKADA**; con otro nombre el servidor lo trata como de Piura. Hay sugerencias en los dos formularios (`e8d3a24`).
- `script.js` es GENERADO desde `src\NN-*.js` con `construir-script.ps1`.

### Servidor de los ETI (`/api/eti`, en el repo del RR.LL.)
- `_ETI_SEDE_SERVIDOR_V1` (`dd58c06`): con sesion, `consultar` y `doc` entregan solo documentos de la sede del usuario. Sin sesion (pagina del trabajador) no cambia.
- `_ETI_SEDE_ESCRITURA_V1` (`646fa48`): con sesion, nadie modifica ni borra un documento existente de la otra sede. **Crear no se restringe.** El mensaje de error incluye "no permitida" a proposito (asi la cola espejo no reintenta).
- `_ETI_STATS_SEDE_V1` (`646fa48`): `etieval/stats` filtra por sede cuando llega la sesion.
- `_ETI_SEDE_SUPS_V1` (`15015be`): `supervisores_eti` tambien va por sede.
- Colecciones con sede (`SEDE_COLS`): respuestas_qr, evaluaciones_conocimiento, sesiones_qr, programaciones_eti, programaciones_eval, capacitaciones, encuestas_qr, encuestas_sat, alertas_ref, informes_eti, informes_cap, informes_enviados, evaluaciones_depuradas, supervisores_eti.

## 4. Interruptores (secretos de Supabase)

| Secreto | Valor | Efecto |
|---|---|---|
| `SEDE_FILTRO` | `off` | Apaga TODA la separacion por sede en el servidor (RR.LL. y ETI). Solo para emergencia. |
| `MODULOS_GUARD` | `log` / `on` / `off` | Control central de modulos. Hoy `log`. |
| `ETI_STATS_SESION` | `on` | Exige sesion para ver indicadores de ETI. Hoy apagado: activar tras confirmar que todos entran. |

En el navegador: `localStorage.eti_motor = 'firestore'` devuelve Capacitaciones ETI a Firebase (camino de retorno).
En el celular / navegador: `localStorage.eti_qr_envio = 'firebase'` devuelve el envio del QR a como era (Firebase manda).
En el navegador: `localStorage.stats_fuente = 'firebase'` devuelve los cuadros del panel principal del RR.LL. al resumen de Firebase.

## 5. Pendientes

**De Joel**
- Alcance `GENERAL` a Dora. Configurar a `mportocarrero` en Acceso a Modulos (hoy sin filas de permisos; su rol le abre todo).
- Razon social de Lefkada. Nomina de Olmos (para restringir la busqueda de trabajadores por sede).
- Decidir quien edita casos ajenos dentro de la misma sede.
- Probar con Dora: bienvenida, modulos y su QR de ETI.

**Tecnicos, en este orden**
1. Con uso real: revisar que todos entren a Indicadores de ETI y activar `ETI_STATS_SESION=on`; revisar `rl.acceso_registro` antes de `MODULOS_GUARD=on`.
2. HECHO (21-nov): envio del QR con Supabase como destino principal (`_QR_ENVIO_SUPABASE_V1`).
3. HECHO (21-nov): panel principal con las cifras del servidor para todos (`_SEDE_FB_STATS_V2`). Falta mirarlo con uso real el lunes.
4. Retirar Firebase (ya se puede empezar). Unas 30 pantallas del RR.LL. y los dos ETI aun lo leen o lo usan de respaldo. Decision de Joel (21-nov): TODO debe leer y guardar en Supabase; Firebase no debe quedar ni como respaldo.
   Ojo: `evaluar.html` hoy NO abre si Firebase no carga (muestra "Sin conexion"); hay que quitar esa dependencia antes de retirar Firebase del QR. Opcional: prueba de carga de 100 envios simultaneos del QR (no se ha hecho).
5. Pendientes antiguos: sesion obligatoria en Apps Script (`GAS_SESION_MODO=on`), rotar la clave de sesiones (cierra la sesion de todos: hacerlo en un horario sin usuarios), origenes permitidos (CORS/CSP), retirar Azure.
6. Supervisores de Olmos en la lista fija de Evaluaciones ETI (`js/01-nucleo-evaluaciones.js`) cuando los contraten.

**Respaldos (21-nov-2026, sin costo adicional; Joel descarto PITR por precio)**
- Supabase: respaldo diario automatico (toda la base, ultimos dias). PITR NO esta activo.
- Drive `Respaldos Sistema RR.LL.`: copia semanal (domingo 03:00, `respaldo-semanal.js`), ahora con los esquemas `rl` y `eti`.
- Drive `Respaldos Sistema RR.LL. > ETI diario`: copia de cada noche (23:00, `respaldo-eti-diario.js`, `_RESPALDO_ETI_V1`) del esquema `eti`; guarda 14 noches; avisa por correo si falla. Primera copia real: 53 tablas, 10 390 filas, unos 2,5 min (el limite del script es 5 min: si los ETI crecen mucho habra que partirla).
- Sin copia propia: los archivos de Storage (pendiente de revisar).

**Limites conocidos (no ocultar)**
- **Bienestar Social, cierre de pantalla para Olmos** (`_BS_SEDE_PANTALLA_V1`, 23-nov): `assets/js/bs-sede.js` (cargado despues de `modal-system.js` en portal, panel y los 21 modulos). El servidor dice la sede en `bs/permisos` (`sede`: OLMOS / PIURA / TODO, `_BS_SEDE_PERMISOS_V1`). A un usuario de Olmos se le cierran las consultas y guardados que van al Apps Script de Bienestar (siguen pasando: iniciar sesion, llave de Supabase, permisos, bitacora y correos de aviso), ve el aviso "No cuenta con acceso a la informacion de la sede Piura." y las listas/pastillas de empresa muestran BOMAREA, PIRONA, MOSQUETA, HEFEI, LEFKADA. Piura y alcance General: sin cambios. Interruptor (no vale para Olmos): `localStorage.bs_sede_pantalla='off'`. Respaldo: `_bak/sede-pantalla-23nov/`.
- **Bienestar Social, cierre dentro de Google** (`_BS_SEDE_GOOGLE_V1`, 23-nov, Apps Script version 93): al iniciar sesion, `auth/sso` (accion `sesion`) dice la sede del usuario (`_SSO_SEDE_V1`) y el Apps Script la guarda en la sesion (`permisos._sede`). A una sesion de OLMOS, `bs_validarAcceso` le rechaza toda accion de datos (403, `otra_sede`), salvo `bs_login`, `bs_sbToken`, `bs_permisosUsuario`, `bs_registrarEvento` y `bs_notificar*`. Interruptor: propiedad del script `BS_SEDE_GOOGLE=off`. Respaldos: `gas/*.bak-20261123-1050`.
- **Selector de sede** (`_SEDE_VISTA_V1`, 23-nov): solo para quien ve las dos sedes (jtimoteo y alcance GENERAL). `frontend/js/sede-vista.js` (cargado tras `azure-token.js` en `dashboard.html`) manda la cabecera `x-rl-sede: PIURA|OLMOS` (eleccion en `sessionStorage.rl_sede_vista`; vacio = Ambas); el selector se dibuja en `68-sede-v1.js` (v5) cuando `auth/sso` dice `sede: TODO`. En el servidor, el adaptador envuelve la llamada con `SD.conVista()` (AsyncLocalStorage) y `SD.modo()` responde la sede elegida SOLO si el modo real es TODO; `SD.modoReal()` da la sede verdadera (la usan `auth/sso` y `bs/permisos`). OJO: el cambio del adaptador vive solo en `bundle.mjs` (no hay fuente del adaptador en el repo). Limites: solo `dashboard.html`; solo angosta lo que ya filtra por sede; sin selector en Bienestar ni en Evaluaciones ETI.
- **Horas y Capacitaciones por sede** (`_MOD_SEDE_V1`, 23-nov, `azure/functions/mod/index.js`): las lecturas `mod/horas/*` y `mod/cap/*` filtran ANTES de calcular con la regla de siempre (empresa de Olmos o registrado/creado por un usuario de Olmos); una memoria por sede; el selector de sede funciona solo. Si la sede no se puede determinar: 503. Llamadas internas del Apps Script: sin filtro. Prueba: `_parches/mod-sede-23nov/prueba_mod_sede.js` (25 casos). LIMITES: (1) HECHO el 12-dic (`_SEDE_GUARDAR_V1`): guardar, editar, eliminar y aprobar ya comprueban la sede; (2) si el servidor falla, la pantalla del RR.LL. cae al Apps Script, que NO conoce las sedes: falta cerrar ese respaldo para usuarios de Olmos; (3) las estadisticas de capacitaciones siguen rotuladas RAPEL / VERFRUT. Pendientes por sede (12-dic, tarde): responsables de Mantenimiento, Evaluacion 360, KPIs, Informe GH, Horarios, Informes integrales, supervisores y motivos, lista de usuarios y Padron. OJO: el selector de sede del panel se ve en todos los modulos, tambien en estos que aun no filtran.
- **Retiro de Google del RR.LL.** (`_SIN_GOOGLE_V1`, 23-nov, `frontend/js/azure-token.js`; decision de Joel: "todo debe ir con Supabase", Olmos y Piura a la vez). Dos piezas: (1) MEDICION: cada accion que todavia va al Apps Script se anota en Actividad (`actividad/ingreso`, sistema `google-rrll`, modulo = accion; una vez por accion cada 10 min por pestaña); apagar: `localStorage.rl_mide_google='off'`. (2) CIERRE: las acciones de la lista `SG_CERRADAS` no salen a Google (la pantalla recibe "el servidor no respondio"); apagar: `localStorage.rl_sin_google='off'`. Primer cierre (23-nov, noche): 15 lecturas de solo-respaldo (buscarTrabajador, horas*, capacitaciones*, getFusiones, getSolicitudes, getMotivosCasos, getSupervisores, getEstadisticasAdmin, getSolicitudesAcceso, getResponsablesEnRango), elegidas con la prueba automatica y con la medicion real (15 usuarios, ninguna fue a Google). NO cerradas: Mantenimiento (listar), Inventario (invGetAll) y las que la medicion si vio ir a Google (getAtencionesOptimizado, getUsuarios, getPreloadOptimizado, horariosListar, getVisitas, permisosListar, cumplPendientes); tampoco las copias a las hojas ni el aviso a Firebase. Candidatas solo-respaldo anotadas en el archivo.
- **Limites conocidos de Bienestar:** una sesion de Google anterior al cambio (o creada cuando el servidor no pudo leer la sede) no trae la sede y no se cierra hasta el siguiente inicio de sesion (12 h como maximo); ahi sigue valiendo el cierre de pantalla. Etiqueta "Sede Olmos" / "Ambas sedes" y textos de tarjetas: `_BS_SEDE_ETIQUETA_V1` (bs-sede v2) y `_SEDE_ETIQUETA_V1` (RR.LL.). Falta: indicadores de cada modulo con filtros RAPEL/VERFRUT (se veran cuando Olmos tenga casos), sectores/buzones de Olmos en los formularios y que un usuario de Piura no vea por Google la hoja de Hostigamiento de Olmos.
- El servidor de Google (Apps Script) del RR.LL. tampoco filtra por sede; solo se usa de respaldo cuando Supabase falla.
- `MODULOS_GUARD` sigue en `log`: con `on` hoy se bloquearia a una usuaria de Piura al cargar Casos y Visitas en su panel (revisar el mapa antes).
- Mientras Firebase exista como respaldo, los datos de los ETI siguen ahi sin el filtro por sede.
- Usuarios de ETI que no existen en `rl.usuarios` se tratan como de Piura.
- El filtro del servidor de ETI solo se probo en produccion con `jtimoteo` (que ve todo); el resto se probo en base de prueba y por conteos.

## 6. Como se trabaja (reglas de Joel)

- No mentir: decir que se probo y que no. Probar antes de publicar. Cambios quirurgicos con `.bak`.
- Un bloque de PowerShell por mensaje. Scripts `aplicar-*.ps1` 100 % ASCII, en `C:\sistema-rl-verfrut\_parches\<carpeta>`.
- Joel ejecuta `git push`, `desplegar-servidor.ps1`, `clasp` y los SQL. No usar sus credenciales ni las de otras personas.
- Consultas en el editor SQL de Supabase: solo lectura y solo conteos (nunca DNIs ni listas de personas).
- El flujo `publicar.yml` del RR.LL. corre `tools/prueba_sistema.py` (231 pruebas) y publica solo si todo pasa (~5-8 min).
