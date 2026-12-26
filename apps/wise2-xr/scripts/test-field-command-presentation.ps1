$ErrorActionPreference = 'Stop'
$source = Join-Path $PSScriptRoot '../Assets/Scripts/Contracts/HvacFieldCommandPresentation.cs'
Add-Type -Path $source
function Assert-Equal($Actual, $Expected, $Name) {
    if ($Actual -cne $Expected) { throw "$Name expected '$Expected', received '$Actual'" }
    Write-Output "PASS: $Name"
}
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::ResolveNodeId(' ')) 'pocket-node-01' 'legacy node fallback'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::ResolveNodeId(' pocket-node-05 ')) 'pocket-node-05' 'configured node'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::BuildLatestUrl('https://api.wise2.net','pocket-node-05')) 'https://api.wise2.net/api/v1/hvac/telemetry/pocket-node-05/latest' 'global API prefix'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::BuildLatestUrl('https://api.wise2.net/api/','node 5')) 'https://api.wise2.net/api/v1/hvac/telemetry/node%205/latest' 'no doubled prefix, escaped ID'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::BuildLatestUrl('','node')) '' 'missing base URL'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('CONNECTED',118.4,'psig')) '118.4 psig' 'fresh pressure'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('CONNECTED',0,'A')) '0.0 A' 'valid zero'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('DEMO',15,'deltaF')) '15.0 deltaF' 'explicit demo'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('DEGRADED',118.4,'psig')) '--' 'stale pressure hidden'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('NO_TELEMETRY',0,'A')) '--' 'no telemetry'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('UNKNOWN',99,'V')) '--' 'unknown state'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('CONNECTED',[double]::NaN,'V')) '--' 'invalid number'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('CONNECTED',12,'')) '--' 'missing unit'
Assert-Equal ([Wise2.XR.HvacFieldCommandPresentation]::MeasurementText('CONNECTED',$null,'V')) '--' 'missing value'
