export enum Rol {
  ADMIN = 'admin',
  JEFE = 'jefe',
  CAJERO = 'cajero',
  /** Solo toma pedidos y los manda a caja: no ve ventas, gastos ni cierres. */
  MOZO = 'mozo',
}

/** Quienes pueden registrar y ver ventas. */
export const ROLES_CAJA = [Rol.ADMIN, Rol.JEFE, Rol.CAJERO];
