# dashboard.html modularizado (_MODULAR_V1, 24-oct-2026)

Cada archivo es un bloque <script> que antes vivia dentro de dashboard.html, extraido SIN cambios y cargado en el mismo lugar y orden (el numero es el orden de carga). Fase 2 pendiente: partir 04-nucleo-dashboard.js por modulos.

04-nucleo-dashboard.js                    480971 bytes  linea 1327
05-firebase-modulo.js                       3576 bytes  linea 10439
06-sw-sin-traba-v1.js                       3469 bytes  linea 11002
10-atencion-v2.js                           6764 bytes  linea 11097
11-nro-licencia-v1.js                       4390 bytes  linea 11264
12-confirma-envio-v1.js                     7254 bytes  linea 11379
13-consulta-azure-v1.js                    11844 bytes  linea 11523
14-atencion-v3.js                           9556 bytes  linea 11793
15-candado-eliminar-v1.js                   4355 bytes  linea 12028
16-eliminadas-v1.js                         6103 bytes  linea 12136
17-lic-en-proceso-v1.js                     3564 bytes  linea 12296
18-azure-reloj-v1.js                        5300 bytes  linea 12387
19-permisos-ui-v1.js                       24139 bytes  linea 12494
20-ls-autolimpia-v1.js                      4474 bytes  linea 12958
21-horarios-ui-v2.js                       17215 bytes  linea 13077
22-buscar-at-v1.js                          2290 bytes  linea 13393
23-parentesco-v1.js                         7005 bytes  linea 13454
24-stats-azure-v1.js                       11389 bytes  linea 13624
25-hoy-dia-v1.js                            4402 bytes  linea 13813
26-cumpl-ui-v1.js                          53234 bytes  linea 13902
27-trafico-v1.js                            3095 bytes  linea 14401
28-asistente-datos-v1.js                   24791 bytes  linea 14476
29-asistente-admin-v1.js                   14155 bytes  linea 14727
30-fotos-v1.js                              6310 bytes  linea 14915
31-fotos-v2.js                              8822 bytes  linea 15030
32-casos-ui-v2.js                           5140 bytes  linea 15273
33-casos-ui-v3.js                           3673 bytes  linea 15434
34-sup-admin-v1.js                         16941 bytes  linea 15491
35-inicio-todos-v1.js                        669 bytes  linea 15704
36-antidoble-v1.js                          3977 bytes  linea 15718
37-atguarda-v1.js                           8166 bytes  linea 15810
38-novedades-v1.js                          3519 bytes  linea 15965
39-asistente-datos-v1.js                    8190 bytes  linea 16030
40-casos-sup-v1.js                          4451 bytes  linea 16164
41-at-sup-azure-v1.js                       4135 bytes  linea 16236
42-edit-azure-v1.js                         1306 bytes  linea 16311
43-acceso-azure-v1.js                       2867 bytes  linea 16342
44-cv-azure-v1.js                           3381 bytes  linea 16396
45-cumpl-azure-v1.js                        2809 bytes  linea 16456
46-at-azure-primero-v1.js                   5260 bytes  linea 16510
47-edit-azure-primero-v1.js                 5326 bytes  linea 16594
48-mod-simples-v1.js                        2556 bytes  linea 16681
49-estadm-azure-v1.js                       2018 bytes  linea 16716
50-preload-azure-v1.js                      6176 bytes  linea 16750
51-cv-azure-primero-v1.js                   4425 bytes  linea 16836
52-fus-azure-v1.js                          3867 bytes  linea 16909
53-sol-azure-v1.js                          3809 bytes  linea 16970
54-cumpl-w-v1.js                            3990 bytes  linea 17031
55-usr-azure-v1.js                          5767 bytes  linea 17093
56-ausencias-v1.js                         12757 bytes  linea 17175
57-casos-ui-v3.js                           2721 bytes  linea 17342
58-at-tipo-licencia-v4.js                  17674 bytes  linea 17383
59-at-aviso-regularizar-v1.js               3657 bytes  linea 17722
60-at-tipo-lic-v1.js                        9058 bytes  linea 17781
61-envio-informe-v1.js                      9523 bytes  linea 17962
62-remitir-v1.js                            (nuevo 25-oct-2026) _KPI_A2_V1: boton Remitido a en Mis Atenciones (KPI A2)

## _NUCLEO_PARTES_V1 (24-dic-2026): el nucleo en 5 partes

`dashboard.html` carga `04-nucleo-p1.js` a `04-nucleo-p5.js`, en el mismo lugar y orden. Son el `04-nucleo-dashboard.js` partido en el inicio de una sentencia de primer nivel, sin cambiar nada: unidas, son identicas al original. Se verifico con acorn que ninguna parte usa al cargar algo declarado en una parte posterior.

- Interruptor: `localStorage.rl_nucleo_partes = 'off'` vuelve a cargar `04-nucleo-dashboard.js`.
- **Mientras existan los dos, cualquier cambio al nucleo se hace en la parte que corresponde Y en `04-nucleo-dashboard.js`.** Cuando las partes lleven 1-2 semanas estables, se retira el archivo unico y el interruptor.
- Paso siguiente (fase 3): cargar las partes de modulos (Casos, Visitas, Exportar...) al abrirlos.
