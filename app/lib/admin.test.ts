import { describe, expect, it } from 'vitest';
import { soles } from './formato';

describe('soles', () => {
  it('muestra el monto con dos decimales y coma', () => {
    expect(soles(45.8)).toBe('S/ 45,80');
    expect(soles(0)).toBe('S/ 0,00');
    expect(soles(29.9 + 15.9)).toBe('S/ 45,80');
  });
});
