$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$usagePath = Join-Path $root "usage.json"
$envPath = Join-Path $root ".env"
if (Test-Path $envPath) {
    Get-Content -LiteralPath $envPath | ForEach-Object {
        if ($_ -match '^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$') {
            $key = $matches[1]
            $value = $matches[2].Trim('"', "'")
            if (-not [Environment]::GetEnvironmentVariable($key)) {
                [Environment]::SetEnvironmentVariable($key, $value, "Process")
            }
        }
    }
}
$port = if ($env:PORT) { [int]$env:PORT } else { 4173 }
$script:ownerPin = $env:WHOOS_OWNER_PIN
$script:lastOwnerAttempt = [DateTime]::MinValue
$stations = @{
    halim = @{ name = "Stasiun Kereta Cepat Halim"; latitude = -6.2424; longitude = 106.8863 }
    karawang = @{ name = "Stasiun Kereta Cepat Karawang"; latitude = -6.3486; longitude = 107.3001 }
    padalarang = @{ name = "Stasiun Kereta Cepat Padalarang"; latitude = -6.8434; longitude = 107.4921 }
    tegaluar = @{ name = "Stasiun Kereta Cepat Tegalluar Summarecon"; latitude = -6.9740; longitude = 107.6897 }
}
$script:lastGeocodeAt = [DateTime]::MinValue
$script:geocodeCache = @{}
$stationOrder = @("halim", "karawang", "padalarang", "tegaluar")

function Write-Response($Context, [int]$StatusCode, $Body, [string]$ContentType = "application/json; charset=utf-8") {
    $Context.Response.StatusCode = $StatusCode
    $Context.Response.ContentType = $ContentType
    $Context.Response.Headers["Cache-Control"] = "no-store"
    $Context.Response.Headers["X-Content-Type-Options"] = "nosniff"
    if ($ContentType.StartsWith("application/json")) {
        $text = ConvertTo-Json -InputObject $Body -Depth 16 -Compress
    } else {
        $text = [string]$Body
    }
    $bytes = [Text.Encoding]::UTF8.GetBytes($text)
    $Context.Response.ContentLength64 = $bytes.Length
    $Context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Context.Response.Close()
}

function Get-UsageSessions {
    if (-not (Test-Path $usagePath)) { return @() }
    try {
        $data = Get-Content -LiteralPath $usagePath -Raw -Encoding UTF8 | ConvertFrom-Json
        return @($data.sessions)
    } catch {
        return @()
    }
}

function Get-UsageStats {
    $sessions = @(Get-UsageSessions)
    $names = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
    $minuteActivity = @{}
    foreach ($session in $sessions) {
        if (-not $session.name) { continue }
        $name = ([string]$session.name).Trim()
        [void]$names.Add($name)
        if (-not $session.date -or -not $session.time) { continue }
        $time = ([string]$session.time).Substring(0, 5)
        $key = "{0}|{1}" -f $session.date, $time
        if (-not $minuteActivity.ContainsKey($key)) {
            $minuteActivity[$key] = @{
                day = [string]$session.day
                date = [string]$session.date
                time = $time
                names = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
            }
        }
        [void]$minuteActivity[$key].names.Add($name)
    }
    $activity = @($minuteActivity.Values | ForEach-Object {
        @{
            day = $_.day
            date = $_.date
            time = "{0} WIB" -f $_.time
            people = $_.names.Count
        }
    } | Sort-Object @{ Expression = "date"; Descending = $true }, @{ Expression = "time"; Descending = $true } | Select-Object -First 8)
    return @{ namedUsers = $names.Count; activity = $activity }
}

function New-ApiError([int]$StatusCode, [string]$Message) {
    $apiError = [InvalidOperationException]::new($Message)
    $apiError.Data["HttpStatus"] = $StatusCode
    return $apiError
}

function Test-FiniteNumber($Value) {
    $number = 0.0
    if ($null -eq $Value -or -not [double]::TryParse(
        [string]$Value,
        [Globalization.NumberStyles]::Float,
        [Globalization.CultureInfo]::InvariantCulture,
        [ref]$number
    )) { return $false }
    return (-not [double]::IsNaN($number)) -and (-not [double]::IsInfinity($number))
}

function Resolve-Origin([string]$Origin, $Coordinates) {
    if ($null -ne $Coordinates) {
        if ([string]::IsNullOrWhiteSpace([string]$Coordinates.latitude) -or
            [string]::IsNullOrWhiteSpace([string]$Coordinates.longitude)) {
            throw (New-ApiError 400 "Koordinat GPS tidak lengkap.")
        }
        $latitude = 0.0
        $longitude = 0.0
        $latitudeValid = [double]::TryParse([string]$Coordinates.latitude, [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$latitude)
        $longitudeValid = [double]::TryParse([string]$Coordinates.longitude, [Globalization.NumberStyles]::Float, [Globalization.CultureInfo]::InvariantCulture, [ref]$longitude)
        if (-not $latitudeValid -or -not $longitudeValid -or
            [double]::IsNaN($latitude) -or [double]::IsInfinity($latitude) -or
            [double]::IsNaN($longitude) -or [double]::IsInfinity($longitude) -or
            $latitude -lt -90 -or $latitude -gt 90 -or $longitude -lt -180 -or $longitude -gt 180) {
            throw (New-ApiError 400 "Koordinat GPS tidak valid.")
        }
        return @{ latitude = $latitude; longitude = $longitude }
    }
    if ($script:geocodeCache.ContainsKey($Origin)) { return $script:geocodeCache[$Origin] }
    $elapsed = ([DateTime]::UtcNow - $script:lastGeocodeAt).TotalSeconds
    if ($elapsed -lt 1) {
        [System.Threading.Thread]::Sleep([int][Math]::Ceiling((1.05 - $elapsed) * 1000))
    }
    $script:lastGeocodeAt = [DateTime]::UtcNow
    $query = [Uri]::EscapeDataString($Origin)
    $geocodeUri = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=id&accept-language=id&q=$query"
    try {
        $locations = Invoke-RestMethod -Uri $geocodeUri -Method Get -Headers @{ "User-Agent" = "WhoosConnect/0.1 (route planning app)" } -TimeoutSec 20
    } catch {
        throw (New-ApiError 502 "Layanan pencarian lokasi Nominatim OpenStreetMap sedang tidak tersedia. Coba lagi nanti.")
    }
    if (-not $locations -or -not $locations.Count) {
        throw (New-ApiError 422 "Lokasi tidak ditemukan. Periksa nama atau gunakan koordinat lokasi yang sudah diverifikasi.")
    }

    $location = @{
        latitude = [double]::Parse([string]$locations[0].lat, [Globalization.CultureInfo]::InvariantCulture)
        longitude = [double]::Parse([string]$locations[0].lon, [Globalization.CultureInfo]::InvariantCulture)
    }
    if ($location.latitude -lt -90 -or $location.latitude -gt 90 -or
        $location.longitude -lt -180 -or $location.longitude -gt 180) {
        throw (New-ApiError 502 "Nominatim OpenStreetMap memberikan koordinat yang tidak valid.")
    }
    $script:geocodeCache[$Origin] = $location
    return $location
}

function Get-OSRMRoutes([string]$Origin, $Station, [string]$Preference, $OriginCoordinates, $DestinationCoordinates) {
    $location = Resolve-Origin $Origin $OriginCoordinates
    $destination = if ($null -ne $DestinationCoordinates) { Resolve-Origin "Tujuan penelitian" $DestinationCoordinates } else { $Station }
    $originLatitude = $location.latitude
    $originLongitude = $location.longitude
    $coordinates = "{0},{1};{2},{3}" -f $originLongitude, $originLatitude, $destination.longitude, $destination.latitude
    $routeUri = "https://router.project-osrm.org/route/v1/driving/$coordinates`?alternatives=3&overview=full&geometries=polyline"
    try {
        $result = Invoke-RestMethod -Uri $routeUri -Method Get -Headers @{ "User-Agent" = "WhoosConnect/0.1 (route planning app)" } -TimeoutSec 25
    } catch {
        throw (New-ApiError 502 "Layanan rute jalan OSRM sedang tidak tersedia. Coba lagi nanti.")
    }
    if ($result.code -eq "NoRoute" -or $result.code -eq "NoSegment") {
        throw (New-ApiError 422 "OSRM tidak menemukan rute jalan kendaraan untuk titik tersebut.")
    }
    if ($result.code -eq "Ok" -and -not $result.routes) {
        throw (New-ApiError 422 "OSRM tidak menemukan rute jalan kendaraan untuk titik tersebut.")
    }
    if ($result.code -ne "Ok") {
        throw (New-ApiError 502 "OSRM memberikan respons rute yang tidak valid.")
    }

    $routes = [System.Collections.Generic.List[object]]::new()
    foreach ($route in $result.routes) {
        if (-not (Test-FiniteNumber $route.duration) -or
            -not (Test-FiniteNumber $route.distance) -or
            [double]$route.duration -lt 0 -or [double]$route.distance -lt 0 -or
            [string]::IsNullOrWhiteSpace([string]$route.geometry)) { continue }
        $summary = if ($route.legs[0].summary) { $route.legs[0].summary } else { "Rute kendaraan dari OpenStreetMap" }
        $routes.Add(@{
            mode = "DRIVE"
            modeLabel = "Kendaraan pribadi"
            summary = $summary
            durationSeconds = [double]$route.duration
            distanceKm = [double]$route.distance / 1000
            transferCount = 0
            segments = @(@{ label = "Kendaraan pribadi"; symbol = "K" })
            geometry = $route.geometry
        })
    }
    if (-not $routes.Count) {
        throw (New-ApiError 502 "OSRM memberikan data rute yang tidak lengkap.")
    }
    if ($Preference -eq "distance") {
        return @($routes.ToArray() | Sort-Object distanceKm)
    }
    if ($Preference -eq "time" -or $Preference -eq "transfers") {
        return @($routes.ToArray() | Sort-Object durationSeconds)
    }
    return @($routes.ToArray())
}

function Get-OSRMConnectionLeg($OriginLocation, $DestinationLocation, [string]$Label) {
    $coordinates = "{0},{1};{2},{3}" -f $OriginLocation.longitude, $OriginLocation.latitude, $DestinationLocation.longitude, $DestinationLocation.latitude
    $routeUri = "https://router.project-osrm.org/route/v1/driving/$coordinates`?overview=full&geometries=polyline"
    $result = Invoke-RestMethod -Uri $routeUri -Method Get -Headers @{ "User-Agent" = "WhoosConnect/0.1 (route planning app)" } -TimeoutSec 25
    if ($result.code -ne "Ok" -or -not $result.routes) {
        throw "OSRM tidak menemukan sambungan jalan untuk $Label."
    }
    $route = $result.routes[0]
    return @{
        label = $Label
        durationSeconds = [double]$route.duration
        distanceKm = [double]$route.distance / 1000
        geometry = $route.geometry
    }
}

function Get-OSRMComparison([string]$Origin, $OriginCoordinates) {
    $location = Resolve-Origin $Origin $OriginCoordinates
    $coordinates = [System.Collections.Generic.List[string]]::new()
    $coordinates.Add(("{0},{1}" -f $location.longitude, $location.latitude))
    foreach ($key in $stationOrder) {
        $coordinates.Add(("{0},{1}" -f $stations[$key].longitude, $stations[$key].latitude))
    }
    $coordinatePath = $coordinates -join ";"
    $tableUri = "https://router.project-osrm.org/table/v1/driving/$coordinatePath`?sources=0&destinations=1;2;3;4&annotations=duration,distance"
    try {
        $table = Invoke-RestMethod -Uri $tableUri -Method Get -Headers @{ "User-Agent" = "WhoosConnect/0.1 (route planning app)" } -TimeoutSec 25
    } catch {
        throw (New-ApiError 502 "Layanan perbandingan rute OSRM sedang tidak tersedia. Coba lagi nanti.")
    }
    if ($table.code -ne "Ok" -or -not $table.durations -or -not $table.distances) {
        throw (New-ApiError 502 "OSRM tidak dapat membandingkan rute ke semua stasiun saat ini.")
    }
    $comparisons = [System.Collections.Generic.List[object]]::new()
    for ($index = 0; $index -lt $stationOrder.Count; $index++) {
        $distance = $table.distances[0][$index]
        $duration = $table.durations[0][$index]
        $key = $stationOrder[$index]
        $snap = if ($table.destinations.Count -gt $index) { $table.destinations[$index].location } else { $null }
        $snapValid = $null -ne $snap -and $snap.Count -ge 2 -and
            (Test-FiniteNumber $snap[0]) -and (Test-FiniteNumber $snap[1]) -and
            [double]$snap[0] -ge -180 -and [double]$snap[0] -le 180 -and
            [double]$snap[1] -ge -90 -and [double]$snap[1] -le 90
        if (-not (Test-FiniteNumber $distance) -or [double]$distance -lt 0 -or
            -not (Test-FiniteNumber $duration) -or [double]$duration -lt 0 -or -not $snapValid) {
            $fallbackRoutes = @(Get-OSRMRoutes $Origin $stations[$key] "balanced" $OriginCoordinates)
            if (-not $fallbackRoutes.Count) { continue }
            $distance = $fallbackRoutes[0].distanceKm * 1000
            $duration = $fallbackRoutes[0].durationSeconds
            $snap = @($stations[$key].longitude, $stations[$key].latitude)
        }
        $comparisons.Add(@{
            key = $key
            name = $stations[$key].name
            distanceKm = [double]$distance / 1000
            durationSeconds = [double]$duration
            latitude = [double]$snap[1]
            longitude = [double]$snap[0]
        })
    }
    if ($comparisons.Count -ne $stationOrder.Count) {
        throw (New-ApiError 502 "OSRM tidak dapat mendeteksi rute ke semua stasiun. Coba lagi nanti.")
    }
    $originSnap = $table.sources[0].location
    $originSnapValid = $null -ne $originSnap -and $originSnap.Count -ge 2 -and
        (Test-FiniteNumber $originSnap[0]) -and (Test-FiniteNumber $originSnap[1]) -and
        [double]$originSnap[0] -ge -180 -and [double]$originSnap[0] -le 180 -and
        [double]$originSnap[1] -ge -90 -and [double]$originSnap[1] -le 90
    if (-not $originSnapValid) { $originSnap = @($location.longitude, $location.latitude) }
    return @{
        origin = @{ latitude = [double]$originSnap[1]; longitude = [double]$originSnap[0] }
        stations = @($comparisons.ToArray())
    }
}

function Get-HalimRouteOptions([string]$Destination, [string]$DepartureTime) {
    $destinationLocation = Resolve-Origin $Destination $null
    $originLocation = @{ latitude = [double]$stations.halim.latitude; longitude = [double]$stations.halim.longitude }
    $destinationStation = @{ latitude = [double]$destinationLocation.latitude; longitude = [double]$destinationLocation.longitude }
    $capturedAt = [DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(7)).ToString("yyyy-MM-dd")
    $options = [System.Collections.Generic.List[object]]::new()
    $warnings = [System.Collections.Generic.List[string]]::new()

    try {
        $driveRoutes = @(Get-OSRMRoutes "Stasiun Kereta Cepat Halim" $destinationStation "balanced" $originLocation)
        for ($index = 0; $index -lt $driveRoutes.Count; $index++) {
            $route = $driveRoutes[$index]
            $options.Add(@{
                id = "D$($index + 1)"
                name = "Kendaraan pribadi · rute $($index + 1)"
                origin = "halim"
                destination = $Destination
                sequence = "Stasiun Kereta Cepat Halim → Kendaraan pribadi → $Destination"
                transferPoints = @()
                roadSummary = $route.summary
                routeEvidence = @{ dataType = "simulation"; source = "OSRM"; capturedAt = $capturedAt }
                source = "OSRM"
                capturedAt = $capturedAt
                totalDurationMinutes = $null
                transferCount = 0
                metrics = @{
                    travelMinutes = @{ value = [math]::Round(([double]$route.durationSeconds / 60), 2); dataType = "simulation"; source = "OSRM"; capturedAt = $capturedAt }
                    waitingMinutes = @{ value = $null; dataType = "unverified"; source = ""; capturedAt = "" }
                    walkingMinutes = @{ value = $null; dataType = "unverified"; source = ""; capturedAt = "" }
                    fareIdr = @{ value = $null; dataType = "unverified"; source = ""; capturedAt = "" }
                    accessibilityScore = @{ value = $null; dataType = "unverified"; source = ""; capturedAt = "" }
                }
                providerDurationMinutes = [math]::Round(([double]$route.durationSeconds / 60), 2)
                distanceKm = [double]$route.distanceKm
                segments = @($route.segments)
            })
        }
    } catch {
        $warnings.Add("OSRM tidak memberikan rute kendaraan: $($_.Exception.Message)")
    }

    $warnings.Add("Rute angkutan umum dari Stasiun Halim belum dihitung di aplikasi karena feed jadwal transit gratis yang tervalidasi belum tersedia. Gunakan sumber operator untuk memeriksa layanan.")

    return @{
        routes = @($options.ToArray())
        warnings = @($warnings.ToArray())
        capturedAt = $capturedAt
    }
}

$listener = [Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "Whoos Connect berjalan di http://localhost:$port"

while ($listener.IsListening) {
    $context = $listener.GetContext()
    try {
        $request = $context.Request
        $path = $request.Url.AbsolutePath
        if ($request.HttpMethod -eq "GET" -and $path -eq "/api/health") {
            Write-Response $context 200 @{ configured = $true; mapProvider = "OpenStreetMap"; routeProvider = "OSRM"; transitAvailable = $false; transitProvider = "none"; transitNotice = "Feed transit gratis terverifikasi belum dikonfigurasi." }
            continue
        }
        if ($request.HttpMethod -eq "GET" -and $path -eq "/api/usage") {
            Write-Response $context 404 @{ error = "Statistik hanya tersedia untuk pemilik aplikasi." }
            continue
        }
        if ($request.HttpMethod -eq "POST" -and $path -eq "/api/owner/usage") {
            if (-not $script:ownerPin) {
                Write-Response $context 503 @{ error = "PIN pemilik belum diatur di file .env." }
                continue
            }
            $elapsed = ([DateTime]::UtcNow - $script:lastOwnerAttempt).TotalSeconds
            if ($elapsed -lt 1) {
                Write-Response $context 429 @{ error = "Tunggu sebentar sebelum mencoba lagi." }
                continue
            }
            $script:lastOwnerAttempt = [DateTime]::UtcNow
            $reader = [IO.StreamReader]::new($request.InputStream, $request.ContentEncoding)
            $rawBody = $reader.ReadToEnd()
            $reader.Dispose()
            if ($rawBody.Length -gt 8192) {
                Write-Response $context 413 @{ error = "Permintaan terlalu besar." }
                continue
            }
            $inputData = $rawBody | ConvertFrom-Json
            $providedPin = [string]$inputData.pin
            if (-not [string]::Equals($providedPin, $script:ownerPin, [StringComparison]::Ordinal)) {
                Write-Response $context 401 @{ error = "PIN pemilik tidak cocok." }
                continue
            }
            Write-Response $context 200 (Get-UsageStats)
            continue
        }
        if ($request.HttpMethod -eq "POST" -and $path -eq "/api/login") {
            $reader = [IO.StreamReader]::new($request.InputStream, $request.ContentEncoding)
            $rawBody = $reader.ReadToEnd()
            $reader.Dispose()
            if ($rawBody.Length -gt 8192) {
                Write-Response $context 413 @{ error = "Permintaan terlalu besar." }
                continue
            }
            $inputData = $rawBody | ConvertFrom-Json
            $name = ([string]$inputData.name -replace '[\x00-\x1F\x7F]', '').Trim() -replace '\s+', ' '
            $email = ([string]$inputData.email -replace '[\x00-\x20\x7F]', '').Trim().ToLowerInvariant()
            if (-not $name) {
                Write-Response $context 400 @{ error = "Masukkan nama terlebih dahulu." }
                continue
            }
            if ($email.Length -gt 254 -or $email -notmatch '^[A-Z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$') {
                Write-Response $context 400 @{ error = "Masukkan alamat email yang valid." }
                continue
            }
            if ($name.Length -gt 60) { $name = $name.Substring(0, 60).Trim() }
            $sessions = @(Get-UsageSessions)
            $localTime = [DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(7))
            $sessions += @{
                name = $name
                email = $email
                day = $localTime.ToString("dddd", [Globalization.CultureInfo]::GetCultureInfo("id-ID"))
                date = $localTime.ToString("yyyy-MM-dd")
                time = $localTime.ToString("HH:mm:ss")
                loggedAt = $localTime.ToString("o")
            }
            $storedData = ConvertTo-Json -InputObject @{ sessions = $sessions } -Depth 6
            [IO.File]::WriteAllText($usagePath, $storedData, [Text.UTF8Encoding]::new($false))
            Write-Response $context 201 @{ name = $name; email = $email }
            continue
        }
        if ($request.HttpMethod -eq "POST" -and $path -eq "/api/whoosh-schedules") {
            $reader = [IO.StreamReader]::new($request.InputStream, $request.ContentEncoding)
            $rawBody = $reader.ReadToEnd()
            $reader.Dispose()
            if ($rawBody.Length -gt 8192) { Write-Response $context 413 @{ error = "Permintaan terlalu besar." }; continue }
            $inputData = $rawBody | ConvertFrom-Json
            $stationCodes = @{ halim = "IDHMA"; karawang = "IDKGA"; padalarang = "IDPGA"; tegaluar = "IDTLA" }
            $fromKey = [string]$inputData.from
            $toKey = [string]$inputData.to
            $dateText = [string]$inputData.date
            $travelDate = [DateTime]::MinValue
            if (-not $stationCodes.ContainsKey($fromKey) -or -not $stationCodes.ContainsKey($toKey) -or $fromKey -eq $toKey -or -not [DateTime]::TryParseExact($dateText, "yyyy-MM-dd", [Globalization.CultureInfo]::InvariantCulture, [Globalization.DateTimeStyles]::None, [ref]$travelDate)) {
                Write-Response $context 400 @{ error = "Rute atau tanggal keberangkatan tidak valid." }; continue
            }
            $today = [DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(7)).Date
            if ($travelDate.Date -lt $today -or $travelDate.Date -gt $today.AddDays(14)) {
                Write-Response $context 400 @{ error = "Tanggal harus berada dalam rentang hari ini sampai 14 hari ke depan." }; continue
            }
            $dateCode = $travelDate.ToString("yyyyMMdd", [Globalization.CultureInfo]::InvariantCulture)
            $kcicUri = "https://ticket.kcic.co.id/ticket/ticketCache/query?trainDate=$dateCode&fromStationTelecode=$($stationCodes[$fromKey])&toStationTelecode=$($stationCodes[$toKey])"
            try {
                $kcicData = Invoke-RestMethod -Uri $kcicUri -Method Get -Headers @{
                    "User-Agent" = "WhoosConnect/0.1"; "saleMode" = "E"; "languageCode" = "id_ID"; "versionNo" = "v1.0"
                    "platform" = "web"; "appVersion" = "1.2.002"; "appVersionCode" = "35"; "deviceid" = "00000000"
                } -TimeoutSec 20
                if ($kcicData.returnState -ne 0) {
                    $errorMessage = if ($kcicData.errorMessage) { [string]$kcicData.errorMessage } else { "KCIC belum dapat memberikan jadwal untuk pencarian ini." }
                    Write-Response $context 502 @{ error = $errorMessage }; continue
                }
                Write-Response $context 200 @{ trains = @($kcicData.data); checkedAt = [DateTimeOffset]::UtcNow.ToOffset([TimeSpan]::FromHours(7)).ToString("o"); date = $dateText }
            } catch {
                Write-Response $context 502 @{ error = "Tidak dapat mengambil jadwal KCIC saat ini. Coba lagi atau buka portal tiket resmi." }
            }
            continue
        }
        if ($request.HttpMethod -eq "POST" -and $path -eq "/api/routes") {
            $reader = [IO.StreamReader]::new($request.InputStream, $request.ContentEncoding)
            $rawBody = $reader.ReadToEnd()
            $reader.Dispose()
            if ($rawBody.Length -gt 8192) {
                Write-Response $context 413 @{ error = "Permintaan terlalu besar." }
                continue
            }
            $inputData = $rawBody | ConvertFrom-Json
            $origin = ([string]$inputData.origin).Trim()
            $originCoordinates = $inputData.originCoordinates
            $destinationCoordinates = $inputData.destinationCoordinates
            $station = $stations[[string]$inputData.station]
            $modes = @($inputData.modes | Where-Object { $_ -in @("TRANSIT", "DRIVE") } | Select-Object -Unique)
            if ((-not $origin -and $null -eq $originCoordinates) -or -not $station -or -not $modes.Count) {
                Write-Response $context 400 @{ error = "Lokasi asal, stasiun, atau moda tidak valid." }
                continue
            }
            if ($null -ne $originCoordinates -or $null -ne $destinationCoordinates) {
                try {
                    if ($null -ne $originCoordinates) { $null = Resolve-Origin $origin $originCoordinates }
                    if ($null -ne $destinationCoordinates) { $null = Resolve-Origin "Tujuan penelitian" $destinationCoordinates }
                } catch {
                    $errorStatus = if ($_.Exception.Data.Contains("HttpStatus")) { [int]$_.Exception.Data["HttpStatus"] } else { 400 }
                    Write-Response $context $errorStatus @{ error = $_.Exception.Message }
                    continue
                }
            }
            if ($inputData.researchScenario -eq $true -and
                ($null -eq $originCoordinates -or $null -eq $destinationCoordinates)) {
                Write-Response $context 400 @{ error = "Koordinat asal dan tujuan penelitian harus diisi serta diverifikasi sebelum mencari rute." }
                continue
            }
            if (-not $origin) { $origin = "Titik asal berkoordinat" }
            if ($origin.Length -gt 300) { $origin = $origin.Substring(0, 300) }
            $warnings = @()
            $transitRoutes = @()
            if ($modes -contains "TRANSIT") {
                $warnings += "Rute angkutan umum otomatis belum tersedia. OSM/Nominatim/OSRM gratis yang dipakai saat ini hanya mendukung pencarian lokasi dan rute jalan; feed jadwal transit gratis yang tervalidasi belum tersedia. Periksa rute dan jadwal pada sumber resmi operator."
            }
            $routes = @()
            if ($modes -contains "DRIVE") {
                try {
                    $routes = @(Get-OSRMRoutes $origin $station ([string]$inputData.preference) $originCoordinates $destinationCoordinates)
                } catch {
                    $errorStatus = if ($_.Exception.Data.Contains("HttpStatus")) { [int]$_.Exception.Data["HttpStatus"] } else { 502 }
                    Write-Response $context $errorStatus @{ error = $_.Exception.Message }
                    continue
                }
            }
            $message = if ($routes.Count) { $null } elseif ($warnings.Count) { $warnings[0] } else { "Tidak ada rute yang tersedia untuk pilihan tersebut." }
            Write-Response $context 200 @{ routes = $routes; transitRoutes = $transitRoutes; warnings = $warnings; message = $message }
            continue
        }
        if ($request.HttpMethod -eq "POST" -and $path -eq "/api/halim/routes") {
            $reader = [IO.StreamReader]::new($request.InputStream, $request.ContentEncoding)
            $rawBody = $reader.ReadToEnd()
            $reader.Dispose()
            if ($rawBody.Length -gt 8192) {
                Write-Response $context 413 @{ error = "Permintaan terlalu besar." }
                continue
            }
            $inputData = $rawBody | ConvertFrom-Json
            $destination = ([string]$inputData.destination).Trim()
            if (-not $destination) {
                Write-Response $context 400 @{ error = "Masukkan tujuan akhir dari Stasiun Halim." }
                continue
            }
            if ($destination.Length -gt 300) {
                Write-Response $context 400 @{ error = "Tujuan maksimal 300 karakter." }
                continue
            }
            try {
                $result = Get-HalimRouteOptions $destination ([string]$inputData.departureTime)
                Write-Response $context 200 $result
            } catch {
                Write-Response $context 502 @{ error = "Tidak dapat mencari rute dari Stasiun Halim: $($_.Exception.Message)" }
            }
            continue
        }
        if ($request.HttpMethod -eq "POST" -and $path -eq "/api/journey") {
            $reader = [IO.StreamReader]::new($request.InputStream, $request.ContentEncoding)
            $rawBody = $reader.ReadToEnd()
            $reader.Dispose()
            if ($rawBody.Length -gt 8192) {
                Write-Response $context 413 @{ error = "Permintaan terlalu besar." }
                continue
            }
            $inputData = $rawBody | ConvertFrom-Json
            $origin = ([string]$inputData.origin).Trim()
            $destination = ([string]$inputData.destination).Trim()
            $boardKey = [string]$inputData.boardStation
            $alightKey = [string]$inputData.alightStation
            if (-not $origin -or -not $destination -or -not $stations.ContainsKey($boardKey) -or -not $stations.ContainsKey($alightKey)) {
                Write-Response $context 400 @{ error = "Lokasi asal, tujuan akhir, dan stasiun naik/turun harus diisi." }
                continue
            }
            if ($boardKey -eq $alightKey) {
                Write-Response $context 400 @{ error = "Pilih stasiun naik dan stasiun turun yang berbeda." }
                continue
            }
            if ($origin.Length -gt 300 -or $destination.Length -gt 300) {
                Write-Response $context 400 @{ error = "Alamat maksimal 300 karakter." }
                continue
            }
            try {
                $originLocation = Resolve-Origin $origin $inputData.originCoordinates
                $destinationLocation = Resolve-Origin $destination $inputData.destinationCoordinates
                $boardStation = $stations[$boardKey]
                $alightStation = $stations[$alightKey]
                $firstMile = Get-OSRMConnectionLeg $originLocation $boardStation "Asal ke stasiun naik"
                $lastMile = Get-OSRMConnectionLeg $alightStation $destinationLocation "Stasiun turun ke tujuan"
                Write-Response $context 200 @{
                    origin = $origin
                    destination = $destination
                    boardStation = $boardStation.name
                    boardStationKey = $boardKey
                    alightStation = $alightStation.name
                    alightStationKey = $alightKey
                    originLocation = $originLocation
                    destinationLocation = $destinationLocation
                    boardLocation = @{ latitude = $boardStation.latitude; longitude = $boardStation.longitude }
                    alightLocation = @{ latitude = $alightStation.latitude; longitude = $alightStation.longitude }
                    firstMile = $firstMile
                    whoosh = @{ label = "Whoosh"; scheduleUrl = "https://ticket.kcic.co.id/webTrade/#/home/index"; scheduleVerified = $false }
                    lastMile = $lastMile
                }
            } catch {
                Write-Response $context 502 @{ error = $_.Exception.Message }
            }
            continue
        }
        if ($request.HttpMethod -eq "POST" -and $path -eq "/api/compare") {
            $reader = [IO.StreamReader]::new($request.InputStream, $request.ContentEncoding)
            $rawBody = $reader.ReadToEnd()
            $reader.Dispose()
            if ($rawBody.Length -gt 8192) {
                Write-Response $context 413 @{ error = "Permintaan terlalu besar." }
                continue
            }
            $inputData = $rawBody | ConvertFrom-Json
            $origin = ([string]$inputData.origin).Trim()
            $originCoordinates = $inputData.originCoordinates
            if (-not $origin -and $null -eq $originCoordinates) {
                Write-Response $context 400 @{ error = "Masukkan lokasi asal untuk membandingkan stasiun." }
                continue
            }
            if ($null -ne $originCoordinates) {
                try {
                    $null = Resolve-Origin $origin $originCoordinates
                } catch {
                    $errorStatus = if ($_.Exception.Data.Contains("HttpStatus")) { [int]$_.Exception.Data["HttpStatus"] } else { 400 }
                    Write-Response $context $errorStatus @{ error = $_.Exception.Message }
                    continue
                }
            }
            if ($inputData.researchScenario -eq $true -and $null -eq $originCoordinates) {
                Write-Response $context 400 @{ error = "Koordinat asal penelitian harus diisi serta diverifikasi sebelum membandingkan stasiun." }
                continue
            }
            if (-not $origin) { $origin = "Titik asal berkoordinat" }
            if ($origin.Length -gt 300) { $origin = $origin.Substring(0, 300) }
            try {
                $comparison = Get-OSRMComparison $origin $originCoordinates
                Write-Response $context 200 $comparison
            } catch {
                $errorStatus = if ($_.Exception.Data.Contains("HttpStatus")) { [int]$_.Exception.Data["HttpStatus"] } else { 502 }
                Write-Response $context $errorStatus @{ error = $_.Exception.Message }
            }
            continue
        }
        if ($request.HttpMethod -eq "GET") {
            $file = switch ($path) {
                "/" { "index.html" }
                "/index.html" { "index.html" }
                "/app.js" { "app.js" }
                "/route-saw.js" { "route-saw.js" }
                "/halim-comparison.js" { "halim-comparison.js" }
                "/research-location-config.js" { "research-location-config.js" }
                "/whoosh_connect_data_rute_resmi.js" { "whoosh_connect_data_rute_resmi.js" }
                default { $null }
            }
            if (-not $file) {
                Write-Response $context 404 @{ error = "Tidak ditemukan." }
                continue
            }
            $contentType = if ($file.EndsWith(".js")) { "text/javascript; charset=utf-8" } else { "text/html; charset=utf-8" }
            $content = [IO.File]::ReadAllText((Join-Path $root $file), [Text.Encoding]::UTF8)
            Write-Response $context 200 $content $contentType
            continue
        }
        Write-Response $context 405 @{ error = "Metode tidak didukung." }
    } catch {
        try { Write-Response $context 502 @{ error = $_.Exception.Message } } catch { }
    }
}
