import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { abrir } from './prestamos.mjs'

function campo(valor) {
  return typeof valor === 'string' && valor.trim().length > 0 && valor.length <= 100
}

async function leer(req) {
  let texto = ''
  req.setEncoding('utf8')
  for await (const parte of req) {
    texto += parte
    if (texto.length > 4096) return null
  }
  try { return JSON.parse(texto) } catch { return null }
}

export function crearServidor(datos) {
  return createServer(async (req, res) => {
    function enviar(estado, contenido) {
      res.writeHead(estado, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      })
      res.end(JSON.stringify(contenido) + '\n')
    }

    try {
      const url = new URL(req.url, 'http://localhost')
      if (req.method === 'GET' && url.pathname === '/prestamos') {
        return enviar(200, datos.listar(url.searchParams.get('historial') === '1'))
      }

      if (req.method === 'POST' && url.pathname === '/prestamos') {
        const tipo = req.headers['content-type']?.split(';')[0].trim().toLowerCase()
        if (tipo !== 'application/json') return enviar(415, { error: 'Usa application/json' })
        const body = await leer(req)
        if (!campo(body?.persona) || !campo(body?.objeto)) {
          return enviar(400, { error: 'Indica objeto y persona, hasta 100 caracteres cada uno' })
        }
        const fila = datos.prestar(body.objeto.trim(), body.persona.trim())
        if (!fila) return enviar(409, { error: 'Ese objeto sigue prestado' })
        return enviar(201, fila)
      }

      const ruta = url.pathname.match(/^\/prestamos\/(\d+)\/devolver$/)
      if (req.method === 'PATCH' && ruta) {
        const id = Number(ruta[1])
        const fila = Number.isSafeInteger(id) && datos.devolver(id)
        if (fila) return enviar(200, fila)
        return enviar(404, { error: 'No existe ese préstamo' })
      }
      enviar(404, { error: 'Ruta desconocida' })
    } catch (error) {
      console.error(error.message)
      enviar(500, { error: 'No pude completar la operación' })
    }
  })
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const datos = abrir('prestamos.db')
  const servidor = crearServidor(datos)
  servidor.listen(3000, '127.0.0.1', () => console.log('http://127.0.0.1:3000/prestamos'))
  servidor.on('close', datos.cerrar)
  process.on('SIGINT', () => servidor.close())
}
