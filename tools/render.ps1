# Draws PDF pages with Windows' own PDF reader: render.ps1 in.pdf outPrefix [width]
param($Pdf,$Out,[int]$Width=1224)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime];$null=[Windows.Data.Pdf.PdfDocument,Windows.Data.Pdf,ContentType=WindowsRuntime];$null=[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$m=[System.WindowsRuntimeSystemExtensions].GetMethods()
$op=($m|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
$ac=($m|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction'})[0]
function Wait-Op($o,$t){$k=$op.MakeGenericMethod($t).Invoke($null,@($o));$k.Wait();$k.Result}
$f=Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path $Pdf).Path)) ([Windows.Storage.StorageFile])
$d=Wait-Op ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($f)) ([Windows.Data.Pdf.PdfDocument])
for($i=0;$i -lt $d.PageCount;$i++){$p=$d.GetPage($i);$s=New-Object Windows.Storage.Streams.InMemoryRandomAccessStream;$o=New-Object Windows.Data.Pdf.PdfPageRenderOptions;$o.DestinationWidth=$Width
$ac.Invoke($null,@($p.RenderToStreamAsync($s,$o))).Wait();$n=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($s);$w=[IO.File]::Create("$Out-$($i+1).png");$n.CopyTo($w);$w.Close()
"$Out-$($i+1).png $($p.Size.Width)x$($p.Size.Height)"}
