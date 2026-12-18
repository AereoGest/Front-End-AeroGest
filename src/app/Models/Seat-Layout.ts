import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const ASIENTOS_POR_FILA = {
  primera: 4,
  ejecutiva: 6,
  economica: 6,
} as const;

export const CAPACIDAD_MINIMA = 4;

// Alta de avión: capacidad par y >= 4
export const capacidadAvionValidator: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v = Number(c.value);
  return Number.isInteger(v) && v >= CAPACIDAD_MINIMA && v % 2 === 0
    ? null
    : { capacidadInvalida: true };
};

// Alta de vuelo: múltiplos por clase y suma <= capacidad del avión
export function asientosVueloValidator(getCapacidad: () => number): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const p = Number(group.get('primera')?.value) || 0;
    const e = Number(group.get('ejecutiva')?.value) || 0;
    const t = Number(group.get('economica')?.value) || 0;

    const errors: ValidationErrors = {};
    if (p % ASIENTOS_POR_FILA.primera) errors['primeraMultiplo'] = true;
    if (e % ASIENTOS_POR_FILA.ejecutiva) errors['ejecutivaMultiplo'] = true;
    if (t % ASIENTOS_POR_FILA.economica) errors['economicaMultiplo'] = true;
    if (p + e + t === 0) errors['sinAsientos'] = true;
    if (p + e + t > getCapacidad()) errors['excedeCapacidad'] = true;

    return Object.keys(errors).length ? errors : null;
  };
}