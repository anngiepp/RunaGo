import { describe, expect, it } from 'vitest';
import { motivoRecomendacion } from './formato';

describe('motivoRecomendacion', () => {
  it('usa el nombre de la categoría con sus tildes y mayúsculas', () => {
    const evento = {
      motivo: 'Coincide con: musica',
      coincidencias: ['musica'],
      categoria: { nombre: 'Música' },
    };
    expect(motivoRecomendacion(evento)).toBe('Porque te interesa Música');
  });

  it('si coincide por una etiqueta, la pone con mayúscula', () => {
    const evento = {
      motivo: 'Coincide con: jazz',
      coincidencias: ['jazz'],
      categoria: { nombre: 'Conciertos' },
    };
    expect(motivoRecomendacion(evento)).toBe('Porque te interesa Jazz');
  });

  it('sin coincidencias deja el motivo de la API', () => {
    const evento = {
      motivo: 'Popular en RunaGo',
      coincidencias: [],
      categoria: { nombre: 'Rock' },
    };
    expect(motivoRecomendacion(evento)).toBe('Popular en RunaGo');
  });
});
