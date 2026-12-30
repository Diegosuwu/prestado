import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { abrir } from './prestamos.mjs'
import { crearServidor } from './servidor.mjs'

async function api(t) {
  const db = abrir(':memory:')
  const server = crearServidor(db)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    db.cerrar()
  })
  return (method, ruta = '', datos) => fetch('http://127.0.0.1:' + server.address().port + '/prestamos' + ruta, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos)
  })
}

test('se puede volver a prestar algo después de devolverlo', async t => {
  const pedir = await api(t)
  const libro = { objeto: 'Dune', persona: 'Luz' }
  const alta = await pedir('POST', '', libro)
  assert.equal(alta.status, 201)
  const { id } = await alta.json()
  assert.equal((await pedir('POST', '', { ...libro, objeto: ' dune ' })).status, 409)
  assert.equal((await (await pedir('GET')).json()).length, 1)
  const devolucion = await pedir('PATCH', '/' + id + '/devolver')
  assert.ok((await devolucion.json()).devuelto)
  assert.deepEqual(await (await pedir('GET')).json(), [])
  assert.equal((await pedir('POST', '', libro)).status, 201)
  assert.equal((await (await pedir('GET', '?historial=1')).json()).length, 2)
})

test('rechaza datos incompletos y devoluciones que no existen', async t => {
  const pedir = await api(t)
  assert.equal((await pedir('POST', '', { objeto: '   ', persona: 'Ana' })).status, 400)
  assert.equal((await pedir('PATCH', '/300/devolver')).status, 404)
  assert.equal((await pedir('GET', '/otra')).status, 404)
})
