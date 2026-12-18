import { describe, expect, it } from 'vitest';

import { parseSseBlock } from './notifications';

describe('parseSseBlock', () => {
  it('разбирает событие notification с JSON-данными', () => {
    const parsed = parseSseBlock('event: notification\ndata: {"id":7,"read":false}');
    expect(parsed).toEqual({ event: 'notification', data: '{"id":7,"read":false}', id: undefined });
  });

  it('игнорирует комментарии и пустые блоки', () => {
    expect(parseSseBlock(': connected')).toBeNull();
    expect(parseSseBlock('')).toBeNull();
  });

  it('склеивает несколько строк data и поддерживает CRLF', () => {
    const parsed = parseSseBlock('event: notification\r\ndata: line1\r\ndata: line2\r\nid: 5');
    expect(parsed).toEqual({ event: 'notification', data: 'line1\nline2', id: '5' });
  });

  it('по умолчанию использует тип события message', () => {
    expect(parseSseBlock('data: hello')).toEqual({ event: 'message', data: 'hello', id: undefined });
  });
});
