# _FASE0_BLINDAJE_V1 (23-dic-2026): script de la etapa de Azure (Azure se dio de baja el 06-dic-2026). Ya no se usa: puede pisar
# las llaves de Supabase con valores viejos, cambiar de base o publicar en Azure. El servidor se publica con .\desplegar-servidor.ps1
Write-Host 'ALTO: este script es de la etapa de Azure (dada de baja el 06-dic-2026) y ya no se usa. No se hizo nada. El servidor se publica con .\desplegar-servidor.ps1' -ForegroundColor Red; return
# ═══════════════════════════════════════════════════════════════════════════
#  publicar-azure.ps1 — publicar las Azure Functions SIN romper el sistema
#  (06-oct-2026) .funcignore excluye node_modules: si se publica sin
#  "--build remote", Azure queda SIN librerias (mssql, jsonwebtoken) y TODAS
#  las funciones fallan con 500 en 1 ms -> el sistema cae al respaldo de
#  Google y se pone lento. Este script siempre publica con --build remote.
#  Uso:  cd C:\sistema-rl-verfrut\azure\functions ;  .\publicar-azure.ps1
# ═══════════════════════════════════════════════════════════════════════════
Set-Location $PSScriptRoot
func azure functionapp publish rl-fn-verfrut --build remote
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR al publicar. Azure NO se actualizo." -ForegroundColor Red; exit 1 }

Write-Host "`nComprobando que Azure responda..." -ForegroundColor Cyan
Start-Sleep -Seconds 20
try {
  $r = Invoke-WebRequest -Uri "https://rl-fn-verfrut.azurewebsites.net/api/mod/horas/horasListarMotivos" -Method Post -Body '{}' -ContentType 'application/json' -UseBasicParsing
  Write-Host "OK: Azure responde (HTTP $($r.StatusCode))" -ForegroundColor Green
} catch {
  $code = 0; try { $code = $_.Exception.Response.StatusCode.value__ } catch {}
  if ($code -eq 401) { Write-Host "OK: Azure responde y esta protegido (HTTP 401 sin sesion, como debe ser desde el 18-oct)" -ForegroundColor Green }
  else { Write-Host "ATENCION: Azure respondio con error: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host "Revisa el portal (Secuencia de registro) antes de seguir." -ForegroundColor Red }
}
