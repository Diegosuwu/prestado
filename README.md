# prestado

¿Quién se quedó con mi adaptador? Una API local para llevar la cuenta de lo que prestas y cuándo te lo devuelven.

Arranca con `node servidor.mjs` desde esta carpeta. Requiere Node 22.13 o superior y usa SQLite incluido en Node. Crea `prestamos.db` en el directorio actual.

Prueba las peticiones de [ejemplo.http](ejemplo.http) o usa PowerShell.

```powershell
$url = 'http://127.0.0.1:3000/prestamos'
$datos = @{ objeto = 'Adaptador USB-C'; persona = 'Fer' } | ConvertTo-Json
$fila = Invoke-RestMethod $url -Method Post -ContentType 'application/json' -Body $datos
Invoke-RestMethod $url
Invoke-RestMethod "$url/$($fila.id)/devolver" -Method Patch
Invoke-RestMethod "$($url)?historial=1"
```

La lista normal solo trae pendientes. Si intentas prestar dos veces el mismo objeto, responde con un 409. Usa nombres distintos para dos objetos iguales, por ejemplo `Control 1` y `Control 2`.

Escucha en `127.0.0.1` y no tiene usuarios ni autenticación. Es para uso local. Las fechas se guardan en UTC.

`node --test` prueba la API con una base en memoria.
