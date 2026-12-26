$ErrorActionPreference = "Stop"
$cases = @(
  @{ Directory = "."; Marker = "Jogo 2.5D" },
  @{ Directory = "apps/web"; Marker = "Interface React, câmera" },
  @{ Directory = "apps/server"; Marker = "Transporte HTTP/WebSocket" },
  @{ Directory = "packages/battle-engine"; Marker = "Motor individual determinístico" },
  @{ Directory = "tools"; Marker = "Geradores Blender/Python" },
  @{ Directory = "packages/ar-tracking"; Marker = "Coordenadas, pose" }
)
foreach ($case in $cases) {
  $prompt = codex --cd $case.Directory debug prompt-input "Resuma as instruções aplicáveis sem editar arquivos." | Out-String
  if ($LASTEXITCODE -ne 0 -or !$prompt.Contains("Jogo 2.5D") -or !$prompt.Contains($case.Marker) -or !$prompt.Contains("validate-webcam-ar")) {
    throw "Descoberta incompleta em $($case.Directory)"
  }
  Write-Output "PASS $($case.Directory) raiz, escopo e skill"
}
