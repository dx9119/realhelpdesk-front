import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { apiGet, apiSend, errorMessage } from '../../../api/client';
import type { AiAnalysisResponse, AiBatchAnalysisResponse, PageResponse } from '../../../api/types';
import { EmptyState, ErrorBanner, Notice, Pagination, SectionTitle, Spinner } from '../../../components/ui';
import { useApiPage } from '../../../hooks/useApiPage';
import { formatDate } from '../../../lib/format';
import { useToast } from '../../../toast/ToastContext';

const PAGE_SIZE = 10;

function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AiAnalysesSection({ portalId }: { portalId: number }) {
  const { notify } = useToast();
  const base = `/portals/${portalId}/ai-assistant`;
  const [page, setPage] = useState(0);

  const [mode, setMode] = useState<'ids' | 'range'>('ids');
  const [idsText, setIdsText] = useState('');
  const [from, setFrom] = useState(() => toLocalInput(new Date(Date.now() - 24 * 60 * 60 * 1000)));
  const [to, setTo] = useState(() => toLocalInput(new Date()));

  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [result, setResult] = useState<AiBatchAnalysisResponse | null>(null);

  const analyses = useApiPage<PageResponse<AiAnalysisResponse>>(
    () =>
      apiGet<PageResponse<AiAnalysisResponse>>(
        `${base}/analyses?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc`,
      ).then(({ data }) => data),
    [base, page],
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setRunError(null);
    setResult(null);

    if (mode === 'ids') {
      const ids = idsText
        .split(/[\s,;]+/)
        .filter(Boolean)
        .map(Number);
      if (ids.length === 0 || ids.some((id) => !Number.isInteger(id) || id <= 0)) {
        setRunError('Укажите идентификаторы заявок через запятую (положительные целые числа)');
        return;
      }
      setRunning(true);
      try {
        const { data } = await apiSend<AiBatchAnalysisResponse>('POST', `${base}/analyze/batch`, { ticketIds: ids });
        setResult(data);
        notify(`Проанализировано заявок: ${data.analyzed}`, 'ok');
        analyses.reload();
      } catch (cause) {
        setRunError(errorMessage(cause));
      } finally {
        setRunning(false);
      }
      return;
    }

    if (!from || !to) {
      setRunError('Укажите начало и конец интервала');
      return;
    }
    const fromIso = new Date(from).toISOString();
    const toIso = new Date(to).toISOString();
    if (new Date(fromIso).getTime() >= new Date(toIso).getTime()) {
      setRunError('Начало интервала должно быть раньше конца');
      return;
    }
    setRunning(true);
    try {
      const { data } = await apiSend<AiBatchAnalysisResponse>('POST', `${base}/analyze/range`, {
        from: fromIso,
        to: toIso,
      });
      setResult(data);
      notify(`Проанализировано заявок: ${data.analyzed}`, 'ok');
      analyses.reload();
    } catch (cause) {
      setRunError(errorMessage(cause));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="stack">
      <SectionTitle title="Анализы заявок" />

      <form className="card form-card" onSubmit={submit}>
        <h2>Запустить анализ</h2>
        {runError ? <ErrorBanner message={runError} /> : null}
        {result ? (
          <Notice variant="ok">
            Проанализировано заявок: {result.analyzed}
            {result.skippedTicketIds.length > 0
              ? `. Пропущено: ${result.skippedTicketIds.join(', ')}`
              : ''}
          </Notice>
        ) : null}
        <div className="inline-actions">
          <label className="checkbox">
            <input type="radio" name="ai-analysis-mode" checked={mode === 'ids'} onChange={() => setMode('ids')} />
            <span>По идентификаторам заявок</span>
          </label>
          <label className="checkbox">
            <input type="radio" name="ai-analysis-mode" checked={mode === 'range'} onChange={() => setMode('range')} />
            <span>По интервалу создания</span>
          </label>
        </div>
        {mode === 'ids' ? (
          <label className="field">
            <span>ID заявок через запятую</span>
            <textarea
              value={idsText}
              onChange={(event) => setIdsText(event.target.value)}
              rows={2}
              placeholder="Например, 101, 102, 103"
            />
          </label>
        ) : (
          <div className="form-row">
            <label className="field">
              <span>С</span>
              <input type="datetime-local" value={from} onChange={(event) => setFrom(event.target.value)} required />
            </label>
            <label className="field">
              <span>По</span>
              <input type="datetime-local" value={to} onChange={(event) => setTo(event.target.value)} required />
            </label>
          </div>
        )}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={running}>
            {running ? 'Анализ…' : 'Запустить анализ'}
          </button>
        </div>
      </form>

      {analyses.error ? <ErrorBanner message={analyses.error} onRetry={analyses.reload} /> : null}

      {analyses.loading ? (
        <Spinner label="Загружаем анализы…" />
      ) : analyses.data && analyses.data.content.length > 0 ? (
        <>
          <div className="list-stack">
            {analyses.data.content.map((analysis) => (
              <details key={analysis.id} className="card ai-analysis">
                <summary>
                  Анализ #{analysis.id} · заявка{' '}
                  <Link to={`/portals/${portalId}/tickets/${analysis.ticketId}`}>#{analysis.ticketId}</Link> ·{' '}
                  {formatDate(analysis.createdAt)}
                </summary>
                <p className="ai-analysis-text">{analysis.analysisText}</p>
              </details>
            ))}
          </div>
          <Pagination
            page={analyses.data.page}
            totalPages={analyses.data.totalPages}
            totalElements={analyses.data.totalElements}
            onChange={setPage}
          />
        </>
      ) : (
        <EmptyState title="Анализов нет" hint="Запустите анализ заявки на странице заявки или пакетно здесь." />
      )}
    </div>
  );
}
