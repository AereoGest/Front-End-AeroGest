/** Qué pasó con las millas en cada movimiento (igual que TipoMovimientoMillas del back). */
export type TipoMovimientoMillas = 'ACUMULACION' | 'CANJE' | 'DEVOLUCION_CANJE' | 'REVERSION_ACUMULACION';

/** Un movimiento del historial de millas. */
export interface MovimientoMillas {
  id: number;
  tipo: TipoMovimientoMillas;
  /** Positivo si sumó millas, negativo si restó. */
  cantidad: number;
  saldoResultante: number;
  fecha: string;
  codigoReserva: string | null;
  descripcion: string | null;
}

/** Respuesta de GET /api/millas/mi-saldo (SCRUM-75). */
export interface Millas {
  saldo: number;
  /** Pesos pagados para ganar 1 milla (100). */
  pesosPorMillaGanada: number;
  /** Pesos que descuenta cada milla canjeada (1). */
  pesosPorMillaCanjeada: number;
  movimientos: MovimientoMillas[];
}
