# _FASE0_BLINDAJE_V1 (23-dic-2026): script de la etapa de Azure (Azure se dio de baja el 06-dic-2026). Ya no se usa: puede pisar
# las llaves de Supabase con valores viejos, cambiar de base o publicar en Azure. El servidor se publica con .\desplegar-servidor.ps1
Write-Host 'ALTO: este script es de la etapa de Azure (dada de baja el 06-dic-2026) y ya no se usa. No se hizo nada. El servidor se publica con .\desplegar-servidor.ps1' -ForegroundColor Red; return
# volver-a-azure-sql.ps1 (05-nov-2026): vuelve a usar Azure SQL (apaga Supabase). No borra nada en ninguna base.
# OJO: lo que se haya registrado en Supabase despues del cambio NO esta en Azure SQL (avisale a Claude para pasarlo).
az functionapp config appsettings set -g rg-sistema-rl -n rl-fn-verfrut --settings "USAR_SUPABASE=0" -o none
az functionapp restart -g rg-sistema-rl -n rl-fn-verfrut
"LISTO: el sistema vuelve a usar Azure SQL. En 1 minuto todos hacen Ctrl+F5."
