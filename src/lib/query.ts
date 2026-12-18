export type QueryValue = string | number | boolean | null | undefined;

/**
 * Собирает query-строку из объекта, пропуская пустые значения.
 * Значения экранируются URLSearchParams, поэтому пользовательский ввод
 * не может добавить лишние параметры.
 */
export function buildQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') {
      continue;
    }
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
