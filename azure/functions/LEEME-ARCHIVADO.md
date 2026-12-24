# ⚠️ Carpeta ARCHIVADA — no es la fuente del servidor (_FASE0_BLINDAJE_V1, 23-dic-2026)

Esta carpeta tiene el código del servidor de la etapa de **Azure Functions**. Azure se dio de baja el 06-dic-2026.

**La fuente actual del servidor es `supabase/functions/api/bundle.mjs`**: ahí están todos los cambios desde mediados de
diciembre de 2026, que **no** existen en esta carpeta. Por ejemplo: `_AUSENCIA_BLOQUEO_V1`, `_E360_BANCO_V1`,
`_ETI_SYNC_FUERA_V1`, `_PERM_LOTE_V1`, `_SUBSIDIO_PANEL_V1` y `_AT_COMPARAR_V1`.

- **No** edites aquí esperando cambiar el servidor: edita `bundle.mjs`. Cada módulo de esta carpeta tiene allí un bloque
  `__commonJS` con el mismo nombre de archivo, por ejemplo `"shared/sede.js"(exports, module)`.
- Publicar el servidor: `cd C:\sistema-rl-verfrut ; .\desplegar-servidor.ps1` (la salud debe decir el número de rutas).
- `publicar-azure.ps1` y los scripts de la etapa de Azure de la raíz quedan bloqueados: se detienen sin hacer nada.
- Todavía se usan desde aquí:
  - `tools/prueba_kpis.js` (pruebas de `cumpl-motor` y `kpi-motor`);
  - los scripts de `migracion/` que leían Azure SQL (históricos).
  Por eso la carpeta no se borra.
