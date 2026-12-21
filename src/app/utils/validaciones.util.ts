/**
 * Reglas de validación y sanitización compartidas por todos los formularios del frontend,
 * espejadas exactamente con ReglasDatosPersonales.java del backend.
 */

export const EMAIL_REGEX =
    /^[a-zA-Z0-9ñÑ!#$%&'*\/=?^_+\-{|}~]+(?:\.[a-zA-Z0-9ñÑ!#$%&'*\/=?^_+\-{|}~]+)*@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

/** 8 a 64 caracteres ASCII imprimibles (sin espacios ni emojis), con minúscula, mayúscula y símbolo. */
export const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~])[\x21-\x7E]{8,64}$/;

/** Nombres/apellidos reales: 2-100 chars, al menos 2 letras, admite tildes, diéresis, espacios, guion y apóstrofe. */
export const NOMBRE_APELLIDO_REGEX =
  /^(?=(?:.*[a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ]){2,})[a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ' \-]{2,100}$/;

/** DNI argentino: 7 u 8 dígitos, prohibiendo valores compuestos únicamente por ceros (00000000). */
export const DNI_REGEX = /^(?!0+$)\d{7,8}$/;

/** Pasaporte: 6 a 9 caracteres alfanuméricos en mayúscula sin espacios ni guiones. */
export const PASAPORTE_REGEX = /^[A-Z0-9]{6,9}$/;

/** Teléfono en formato internacional: '+' seguido de 8 a 15 dígitos (ej. +5491112345678). */
export const TELEFONO_INTERNACIONAL_REGEX = /^\+\d{8,15}$/;

/** Identificación fiscal / pasaporte exterior: 6 a 20 alfanuméricos en mayúscula. */
export const ID_FISCAL_EXTERIOR_REGEX = /^[A-Z0-9]{6,20}$/;

/** Modelo de avión: al menos 2 caracteres alfanuméricos significativos (bloquea " - ", "---", etc.). */
export const MODELO_AVION_REGEX =
  /^(?=(?:.*[a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ0-9]){2,})[a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ0-9 .\-/'()]{2,100}$/;

const PREFIJOS_CUIT_VALIDOS = new Set(['20', '23', '24', '27', '30', '33', '34']);
const MULTIPLICADORES_CUIT = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

export function normalizarEmail(raw: string): string {
  return (raw ?? '').replace(/\s+/g, '').toLowerCase();
}

export function esEmailValido(raw: string): boolean {
  if (!raw || raw !== raw.trim()) return false;
    if (!EMAIL_REGEX.test(raw)) return false;

  const [usuario, dominio] = raw.split('@');
  const bytes = (texto: string) => new TextEncoder().encode(texto).length;
  if (bytes(raw) > 254 || bytes(usuario) > 64) return false;

  // Gmail no permite la ñ
  return !(/ñ/i.test(usuario) && /^(gmail|googlemail)\.com$/i.test(dominio));
}

export function esPasswordValida(raw: string): boolean {
  return PASSWORD_REGEX.test(raw ?? '');
}

export function esNombreValido(raw: string): boolean {
  return NOMBRE_APELLIDO_REGEX.test((raw ?? '').trim());
}

export function esDniValido(raw: string): boolean {
  return DNI_REGEX.test((raw ?? '').trim());
}

export function esPasaporteValido(raw: string): boolean {
  const s = (raw ?? '').trim();
  return PASAPORTE_REGEX.test(s.toUpperCase()) && !/[\s\-]/.test(s);
}

export function esTelefonoInternacionalValido(raw: string): boolean {
  return TELEFONO_INTERNACIONAL_REGEX.test((raw ?? '').trim());
}

/** Valida CUIT/CUIL argentino (11 dígitos o XX-XXXXXXXX-X, prefijo válido y dígito verificador módulo 11). */
export function esCuitCuilValido(raw: string): boolean {
  const trimmed = (raw ?? '').trim();
  let digitos: string;
  if (/^\d{11}$/.test(trimmed)) {
    digitos = trimmed;
  } else if (/^\d{2}-\d{8}-\d$/.test(trimmed)) {
    digitos = trimmed.replace(/-/g, '');
  } else {
    return false;
  }
  const prefijo = digitos.slice(0, 2);
  if (!PREFIJOS_CUIT_VALIDOS.has(prefijo)) {
    return false;
  }
  let suma = 0;
  for (let i = 0; i < 10; i++) {
    suma += Number(digitos[i]) * MULTIPLICADORES_CUIT[i];
  }
  const resto = suma % 11;
  const esperado = resto === 0 ? 0 : resto === 1 ? -1 : 11 - resto;
  return Number(digitos[10]) === esperado;
}

export function esIdFiscalExteriorValido(raw: string): boolean {
  return ID_FISCAL_EXTERIOR_REGEX.test((raw ?? '').trim().toUpperCase());
}

export function tipoComprobantePara(situacionFiscal: string | null | undefined): 'Factura A' | 'Factura B' {
  const s = (situacionFiscal ?? '').trim();
  return s === 'Responsable Inscripto' || s === 'Monotributista' ? 'Factura A' : 'Factura B';
}

export function esMayorDeEdad(isoDate: string): boolean {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (y < 1900) return false;
  const hoy = new Date();
  let edad = hoy.getFullYear() - y;
  const mesActual = hoy.getMonth() + 1;
  if (mesActual < m || (mesActual === m && hoy.getDate() < d)) {
    edad--;
  }
  return edad >= 18;
}

/** Sanitiza un texto de nombre/apellido al escribir o pegar (mantiene tildes, diéresis, espacio, guion y apóstrofe). */
export function sanitizarNombre(raw: string, maxLen = 100): string {
  return (raw ?? '')
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ' \-]/g, '')
    .slice(0, maxLen);
}

/** Sanitiza teléfono internacional: conserva '+' solo al inicio y hasta 15 dígitos después. */
export function sanitizarTelefonoInternacional(raw: string): string {
  const trimmed = (raw ?? '').trim();
  const digitos = trimmed.replace(/\D/g, '').slice(0, 15);
  if (!digitos && !trimmed.startsWith('+')) return '';
  return '+' + digitos;
}

/** Sanitiza DNI al escribir o pegar (ej. "47.666.666" o "47 666 666" -> "47666666", máx 8 dígitos). */
export function sanitizarDni(raw: string): string {
  return (raw ?? '').replace(/\D/g, '').slice(0, 8);
}

/** Sanitiza pasaporte: mayúsculas, alfanumérico puro sin espacios ni guiones, máx 9 caracteres. */
export function sanitizarPasaporte(raw: string): string {
  return (raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 9);
}

/** Sanitiza vencimiento de tarjeta (ej. "11/30", "11/2030", " 11 / 30 " -> "11/30"). */
export function sanitizarVencimientoTarjeta(raw: string): string {
  const s = (raw ?? '').trim();
  // Maneja pegado de formato MM/AAAA -> MM/AA
  const match4 = s.match(/^(\d{1,2})\s*[/\-]\s*\d{2}(\d{2})$/);
  if (match4) {
    const mm = match4[1].padStart(2, '0');
    return `${mm}/${match4[2]}`;
  }
  const digitos = s.replace(/\D/g, '').slice(0, 4);
  if (digitos.length > 2) {
    return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  }
  return digitos;
}

/**
 * Devuelve una URL optimizada en WebP para imágenes hospedadas en Cloudinary,
 * sin modificar URLs existentes en la base de datos ni URLs ya en formato WebP.
 */
export function webpCloudinaryUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }
  if (url.includes('/image/upload/f_webp') || url.toLowerCase().endsWith('.webp')) {
    return url;
  }
  return url.replace('/image/upload/', '/image/upload/f_webp,q_auto/');
}
