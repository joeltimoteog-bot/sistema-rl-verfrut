## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Sedes Piura / Olmos

Antes de tocar cualquier cosa relacionada con sedes (Piura / Olmos), alcances de usuario, Bienestar por sede, Evaluaciones ETI o Capacitaciones ETI, lee `docs/SEDES_PIURA_OLMOS.md`: reune las reglas decididas por Joel, lo ya publicado, los interruptores y los pendientes.

## Fuente del servidor (_FASE0_BLINDAJE_V1, 23-dic-2026)

- El servidor que corre es la Edge Function `api` de Supabase: **`supabase/functions/api/bundle.mjs` es la única fuente**. Los cambios del servidor se hacen ahí y se publican con `.\desplegar-servidor.ps1` (la salud debe decir el número de rutas).
- `azure/functions/` está **archivada** (ver `azure/functions/LEEME-ARCHIVADO.md`). No tiene los cambios desde mediados de diciembre de 2026. Cuando un documento cite `azure/functions/shared/x.js`, el código vigente es el bloque `"shared/x.js"(exports, module)` de `bundle.mjs`.
- Los scripts de la etapa de Azure (`subir-a-supabase.ps1`, `subir-fase3.ps1`, `reparar-llaves.ps1`, `cambiar-a-supabase.ps1`, `volver-a-azure-sql.ps1`, `migrar-archivos.ps1`, `azure/functions/publicar-azure.ps1`) están bloqueados: se detienen sin hacer nada.
