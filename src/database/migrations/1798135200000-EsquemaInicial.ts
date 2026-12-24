import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

const TABLAS = [
  `CREATE TABLE IF NOT EXISTS categorias (
    id varchar(36) NOT NULL,
    nombre varchar(150) NOT NULL,
    icon varchar(10) NOT NULL DEFAULT '🍕',
    orden int NOT NULL DEFAULT '0',
    createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS productos (
    id varchar(36) NOT NULL,
    nombre varchar(200) NOT NULL,
    precio double NOT NULL,
    category_id varchar(36) NOT NULL,
    createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY FK_4a763b9359292f725fdd8ed020c (category_id),
    CONSTRAINT FK_4a763b9359292f725fdd8ed020c FOREIGN KEY (category_id) REFERENCES categorias (id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS usuarios (
    id varchar(36) NOT NULL,
    nombre varchar(150) NOT NULL,
    username varchar(100) NOT NULL,
    password varchar(255) NOT NULL,
    rol varchar(20) NOT NULL,
    activo tinyint NOT NULL DEFAULT '1',
    createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY IDX_9f78cfde576fc28f279e2b7a9c (username)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS ventas (
    id varchar(36) NOT NULL,
    numero_comprobante varchar(50) NOT NULL,
    tipo_comprobante varchar(10) NOT NULL,
    metodo_pago varchar(20) NOT NULL,
    delivery tinyint NOT NULL DEFAULT '0',
    delivery_direccion text,
    delivery_referencia text,
    delivery_contacto text,
    delivery_nombre text,
    cliente_documento text,
    cliente_nombre text,
    cliente_razon_social text,
    cajero text,
    sunat_estado varchar(20) NOT NULL DEFAULT 'PENDIENTE',
    items_json text NOT NULL,
    pagos_json text,
    total double NOT NULL,
    igv double DEFAULT NULL,
    createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS gastos (
    id varchar(36) NOT NULL,
    fecha varchar(10) NOT NULL,
    insumo varchar(200) NOT NULL,
    cantidad varchar(100) DEFAULT NULL,
    monto double NOT NULL,
    hora varchar(10) DEFAULT NULL,
    registrado_por varchar(150) DEFAULT NULL,
    createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS jornadas (
    fecha varchar(10) NOT NULL,
    estado varchar(20) NOT NULL DEFAULT 'abierta',
    datos_json text,
    finalizado_at varchar(40) DEFAULT NULL,
    reabierto_at varchar(40) DEFAULT NULL,
    reabierto_por varchar(150) DEFAULT NULL,
    PRIMARY KEY (fecha)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS configuracion (
    clave varchar(50) NOT NULL,
    valor text NOT NULL,
    updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (clave)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS api_tokens (
    id varchar(50) NOT NULL,
    proveedor varchar(50) NOT NULL DEFAULT 'apisperu',
    nombre varchar(150) NOT NULL,
    token text NOT NULL,
    activo tinyint NOT NULL DEFAULT '1',
    createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS cliente_cache (
    doc_key varchar(20) NOT NULL,
    datos_json text NOT NULL,
    updated_at datetime NOT NULL,
    PRIMARY KEY (doc_key)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

/**
 * Punto de partida. En una base nueva crea las tablas; en una que ya existe no toca
 * los datos: solo agrega las columnas que falten de versiones anteriores del sistema.
 */
export class EsquemaInicial1798135200000 implements MigrationInterface {
  name = 'EsquemaInicial1798135200000';

  async up(q: QueryRunner) {
    for (const sql of TABLAS) await q.query(sql);
    for (const [name, type] of [['pagos_json', 'text'], ['igv', 'double']]) {
      if (!(await q.hasColumn('ventas', name))) await q.addColumn('ventas', new TableColumn({ name, type, isNullable: true }));
    }
  }

  async down() {
    throw new Error('No se revierte: borraría todas las tablas del negocio');
  }
}
