/**
 * Utilidades unificadas de formato y parseo de fechas para todo AeroGest.
 * Presentación unificada en formato DD/MM/AAAA y almacenamiento/transporte ISO yyyy-MM-dd.
 */

export function hoyLocalIso(): string {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, '0');
  const d = String(hoy.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fechaMaximaMayorDeEdadIso(): string {
  const hoy = new Date();
  const y = hoy.getFullYear() - 18;
  const m = String(hoy.getMonth() + 1).padStart(2, '0');
  const d = String(hoy.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Convierte yyyy-MM-dd (o ISO timestamp) a DD/MM/AAAA de manera consistente en toda la app. */
export function formatearFechaArg(valor: string | null | undefined): string {
  if (!valor) return '—';
  const match = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return String(valor);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

/** Convierte ISO DateTime a DD/MM/AAAA HH:mm. */
export function formatearFechaHoraArg(valor: string | null | undefined): string {
  if (!valor) return '—';
  const match = String(valor).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]} ${match[4]}:${match[5]}`;
  }
  return formatearFechaArg(valor);
}

/** Parsea DD/MM/AAAA estricto (validando días reales por mes y año bisiesto) a ISO yyyy-MM-dd. */
export function ddMmAaaaAIso(texto: string): string | null {
  const m = (texto ?? '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const anio = Number(m[3]);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31 || anio < 1900 || anio > 2100) {
    return null;
  }
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() !== mes - 1 ||
    fecha.getUTCDate() !== dia
  ) {
    return null;
  }
  return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** Calcula duración legible (ej. "2h 15m") sin errores de DST ni NaN. */
export function formatearDuracionVuelo(vuelo: {
  duracionMinutos?: number | null;
  fechaSalida?: string | null;
  horaSalida?: string | null;
  fechaLlegada?: string | null;
  horaLlegada?: string | null;
}): string {
  let mins = vuelo.duracionMinutos ?? null;
  if (mins == null && vuelo.fechaSalida && vuelo.horaSalida && vuelo.fechaLlegada && vuelo.horaLlegada) {
    const s = parseUtcMs(vuelo.fechaSalida, vuelo.horaSalida);
    const l = parseUtcMs(vuelo.fechaLlegada, vuelo.horaLlegada);
    if (s !== null && l !== null && l > s) {
      mins = Math.round((l - s) / 60000);
    }
  }
  if (mins == null || !Number.isFinite(mins) || mins <= 0) {
    return '—';
  }
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

function parseUtcMs(fecha: string, hora: string): number | null {
  const fm = fecha.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const hm = hora.match(/^(\d{2}):(\d{2})/);
  if (!fm || !hm) return null;
  return Date.UTC(Number(fm[1]), Number(fm[2]) - 1, Number(fm[3]), Number(hm[1]), Number(hm[2]));
}
