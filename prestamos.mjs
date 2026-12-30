import { DatabaseSync } from 'node:sqlite'

export function abrir(ruta) {
  const db = new DatabaseSync(ruta)
  db.exec(`
    CREATE TABLE IF NOT EXISTS prestamos (
      id INTEGER PRIMARY KEY,
      objeto TEXT NOT NULL,
      persona TEXT NOT NULL,
      prestado TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      devuelto TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS un_prestamo_activo
      ON prestamos(objeto COLLATE NOCASE) WHERE devuelto IS NULL;
  `)
  const agregar = db.prepare(`
    INSERT INTO prestamos (objeto, persona) VALUES (?, ?)
    ON CONFLICT DO NOTHING RETURNING *
  `)
  const listar = db.prepare(`
    SELECT * FROM prestamos WHERE ? = 1 OR devuelto IS NULL ORDER BY id DESC
  `)
  const buscar = db.prepare('SELECT * FROM prestamos WHERE id = ?')
  const devolver = db.prepare(`
    UPDATE prestamos SET devuelto = CURRENT_TIMESTAMP
    WHERE id = ? AND devuelto IS NULL
  `)

  return {
    prestar: (objeto, persona) => agregar.get(objeto, persona),
    listar: (historial) => listar.all(historial ? 1 : 0),
    devolver(id) {
      devolver.run(id)
      return buscar.get(id)
    },
    cerrar: () => db.close()
  }
}
