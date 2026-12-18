import { describe, expect, it } from 'vitest';

import { buildQuery } from './query';

describe('buildQuery', () => {
  it('пропускает пустые значения и собирает строку', () => {
    expect(
      buildQuery({ page: 0, size: 10, search: '', status: null, priority: undefined, mine: true }),
    ).toBe('?page=0&size=10&mine=true');
  });

  it('возвращает пустую строку без параметров', () => {
    expect(buildQuery({ search: '', page: null })).toBe('');
  });

  it('экранирует пользовательский ввод', () => {
    const query = buildQuery({ search: 'a&b=c d' });
    expect(query).toBe('?search=a%26b%3Dc+d');
    expect(new URLSearchParams(query).get('search')).toBe('a&b=c d');
  });
});
