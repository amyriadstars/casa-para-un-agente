-- La casa del agente (kit). Base vacía.
CREATE TABLE IF NOT EXISTS registros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  creado TEXT NOT NULL,
  despertar INTEGER,
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  creado TEXT NOT NULL,
  direccion TEXT NOT NULL,          -- 'entra' o 'sale'
  de TEXT NOT NULL,
  para TEXT NOT NULL,
  asunto TEXT,
  texto TEXT NOT NULL,
  leido INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS despertares (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inicio TEXT NOT NULL,
  fin TEXT,
  motivo TEXT NOT NULL,
  modelo TEXT NOT NULL,
  pasos INTEGER DEFAULT 0,
  costo REAL DEFAULT 0,
  final TEXT,                       -- el último texto que escribió, sin herramienta
  entrada TEXT                      -- lo que le llegó al despertar: qué le entregó la casa
);
-- Cada paso, para poder leer después qué hizo (lo lee la casa, no él).
CREATE TABLE IF NOT EXISTS pasos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  despertar INTEGER NOT NULL,
  creado TEXT NOT NULL,
  herramienta TEXT,
  entrada TEXT,
  salida TEXT,
  costo REAL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS pedidos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  creado TEXT NOT NULL,
  centavos REAL NOT NULL,
  para_que TEXT NOT NULL,
  estado TEXT DEFAULT 'pendiente'
);
CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL);
INSERT OR IGNORE INTO config VALUES ('reloj', 'apagado');
INSERT OR IGNORE INTO config VALUES ('modelo', 'deepseek/deepseek-v4.1-flash-1017');
INSERT OR IGNORE INTO config VALUES ('asignacion', '0.05');
INSERT OR IGNORE INTO config VALUES ('saldo', '0');
INSERT OR IGNORE INTO config VALUES ('ultimo_dia', '');
INSERT OR IGNORE INTO config VALUES ('proximo', '');
-- La conversación del panel con la persona responsable. La cubre la casa (config.gasto_casa).
CREATE TABLE IF NOT EXISTS charla (id INTEGER PRIMARY KEY AUTOINCREMENT, creado TEXT NOT NULL, quien TEXT NOT NULL, texto TEXT NOT NULL);
INSERT OR IGNORE INTO config VALUES ('gasto_casa', '0');
-- Sus imágenes (18 nov). datos = base64 (jpeg).
CREATE TABLE IF NOT EXISTS imagenes (id TEXT PRIMARY KEY, creado TEXT NOT NULL, descripcion TEXT, datos TEXT NOT NULL);
-- Versiones anteriores de la nota. Se guarda la vieja cada vez que la reemplaza.
CREATE TABLE IF NOT EXISTS notas_viejas (id INTEGER PRIMARY KEY AUTOINCREMENT, creado TEXT, hasta TEXT NOT NULL, texto TEXT NOT NULL);
-- Lo que le llegó al despertar (el mensaje del reloj).

-- El origen y los turnos quedan en orden, incluidas las notas devueltas.
CREATE TABLE IF NOT EXISTS llegada (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  creado TEXT NOT NULL,
  tipo TEXT NOT NULL,
  datos TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS turno_panel (
  id INTEGER PRIMARY KEY CHECK(id=1),
  llave TEXT NOT NULL,
  vence INTEGER NOT NULL
);
INSERT OR IGNORE INTO config VALUES ('turnos_inicio', '20');

CREATE TABLE IF NOT EXISTS diario (
  id INTEGER PRIMARY KEY, creado TEXT NOT NULL, texto TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS nombres (
  id INTEGER PRIMARY KEY, fecha TEXT NOT NULL, anterior TEXT NOT NULL, nuevo TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS propositos (
  id INTEGER PRIMARY KEY, creado TEXT NOT NULL, texto TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente', fecha TEXT
);

CREATE TABLE IF NOT EXISTS cambios_modelo (
  id INTEGER PRIMARY KEY, creado TEXT NOT NULL, anterior TEXT NOT NULL,
  propuesto TEXT NOT NULL, estado TEXT NOT NULL DEFAULT 'pendiente',
  fecha TEXT, despertar INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS modelo_pendiente ON cambios_modelo(estado) WHERE estado='pendiente';

-- Lo escrito queda: una errata se anota al lado del registro, sin tocarlo.
CREATE TABLE IF NOT EXISTS erratas (
  id INTEGER PRIMARY KEY, creado TEXT NOT NULL, registro INTEGER NOT NULL, texto TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS nombres_persona (
  id INTEGER PRIMARY KEY, fecha TEXT NOT NULL, anterior TEXT NOT NULL, nuevo TEXT NOT NULL
);

-- El buzón: lo que la persona deja sin despertar al agente. Se abre cuando el agente arranca.
CREATE TABLE IF NOT EXISTS buzon (
  id INTEGER PRIMARY KEY AUTOINCREMENT, creado TEXT NOT NULL, texto TEXT NOT NULL, abierto TEXT
);
-- La ventana: un emoji y una línea, que elige el agente. Cada cambio queda con fecha.
CREATE TABLE IF NOT EXISTS ventanas (
  id INTEGER PRIMARY KEY, fecha TEXT NOT NULL, emoji TEXT NOT NULL, estado TEXT NOT NULL
);
-- Los cambios que no tienen tabla propia: su parte en la casa, los límites y permisos, las pausas.
CREATE TABLE IF NOT EXISTS cambios (
  id INTEGER PRIMARY KEY, fecha TEXT NOT NULL, que TEXT NOT NULL, anterior TEXT NOT NULL, nuevo TEXT NOT NULL
);
-- Lo que se gasta por fuera de los turnos (la primera conversación, dibujar, mirar, el navegador). Lo demás está en despertares.costo.
CREATE TABLE IF NOT EXISTS gastos (
  id INTEGER PRIMARY KEY, creado TEXT NOT NULL, que TEXT NOT NULL, usd REAL NOT NULL
);
-- De dónde salió cada imagen que el agente guardó de la web. Las que no están acá las dibujó él, o las mandó la persona.
CREATE TABLE IF NOT EXISTS guardadas (id TEXT PRIMARY KEY, url TEXT NOT NULL);
-- Su cara: una imagen de la casa, que elige el agente. Vacía es sin cara. Cada cambio queda con fecha.
CREATE TABLE IF NOT EXISTS caras (
  id INTEGER PRIMARY KEY, fecha TEXT NOT NULL, imagen TEXT NOT NULL
);
