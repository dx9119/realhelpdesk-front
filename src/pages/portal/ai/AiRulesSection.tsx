import { useEffect, useState } from 'react';

import { apiGet, apiSend, errorMessage } from '../../../api/client';
import type { AiNotificationRuleRequest, AiNotificationRuleResponse } from '../../../api/types';
import { EmptyState, ErrorBanner, SectionTitle, Spinner, Toggle } from '../../../components/ui';
import { useApiPage } from '../../../hooks/useApiPage';
import { formatDate } from '../../../lib/format';
import { useToast } from '../../../toast/ToastContext';

interface RuleDraft extends AiNotificationRuleRequest {
  key: string;
  updatedAt?: string;
}

let ruleKeySeq = 0;

export function AiRulesSection({ portalId }: { portalId: number }) {
  const { notify } = useToast();
  const base = `/portals/${portalId}/ai-assistant`;
  const rules = useApiPage<AiNotificationRuleResponse[]>(
    () => apiGet<AiNotificationRuleResponse[]>(`${base}/notification-rules`).then(({ data }) => data),
    [base],
  );

  const [drafts, setDrafts] = useState<RuleDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (rules.data) {
      setDrafts(
        rules.data.map((rule) => ({
          key: `rule-${rule.id}`,
          name: rule.name,
          conditionPrompt: rule.conditionPrompt,
          enabled: rule.enabled,
          updatedAt: rule.updatedAt,
        })),
      );
    }
  }, [rules.data]);

  const addRule = () => {
    ruleKeySeq += 1;
    setDrafts((current) => [...current, { key: `new-${ruleKeySeq}`, name: '', conditionPrompt: '', enabled: true }]);
  };

  const updateRule = <K extends keyof RuleDraft>(key: string, field: K, value: RuleDraft[K]) => {
    setDrafts((current) => current.map((rule) => (rule.key === key ? { ...rule, [field]: value } : rule)));
  };

  const removeRule = (key: string) => {
    setDrafts((current) => current.filter((rule) => rule.key !== key));
  };

  const invalid = drafts.some((rule) => !rule.name.trim() || !rule.conditionPrompt.trim());

  const save = async () => {
    if (invalid) {
      setSaveError('Заполните название и промт условия для каждого правила');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await apiSend<AiNotificationRuleResponse[]>('PUT', `${base}/notification-rules`, {
        rules: drafts.map((rule) => ({
          name: rule.name.trim(),
          conditionPrompt: rule.conditionPrompt.trim(),
          enabled: rule.enabled,
        })),
      });
      notify('Правила оповещений сохранены', 'ok');
      rules.reload();
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  if (rules.loading) {
    return <Spinner label="Загружаем правила…" />;
  }

  if (rules.error) {
    return <ErrorBanner message={rules.error} onRetry={rules.reload} />;
  }

  return (
    <div className="stack">
      <SectionTitle
        title="Правила оповещений ИИ"
        actions={
          <div className="inline-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={addRule}>
              Добавить правило
            </button>
            <button type="button" className="btn btn-primary btn-sm" disabled={saving || invalid} onClick={() => void save()}>
              {saving ? 'Сохранение…' : 'Сохранить правила'}
            </button>
          </div>
        }
      />

      <p className="muted small">
        ИИ проверяет новые заявки и сообщения по промтам условий и создаёт оповещения при срабатывании правила.
      </p>

      {saveError ? <ErrorBanner message={saveError} /> : null}

      {drafts.length === 0 ? (
        <EmptyState title="Правил нет" hint="Добавьте правило, чтобы ИИ следил за важными обращениями." />
      ) : (
        <div className="list-stack">
          {drafts.map((rule) => (
            <div key={rule.key} className="card form-card">
              <div className="list-row">
                <div className="list-row-main">
                  <strong>{rule.name || 'Новое правило'}</strong>
                  {rule.updatedAt ? (
                    <span className="muted small">Обновлено {formatDate(rule.updatedAt)}</span>
                  ) : null}
                </div>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => removeRule(rule.key)}>
                  Удалить
                </button>
              </div>
              <label className="field">
                <span>Название</span>
                <input
                  value={rule.name}
                  onChange={(event) => updateRule(rule.key, 'name', event.target.value)}
                  maxLength={255}
                  placeholder="Например, Угроза увольнения"
                />
              </label>
              <label className="field">
                <span>Промт условия</span>
                <textarea
                  value={rule.conditionPrompt}
                  onChange={(event) => updateRule(rule.key, 'conditionPrompt', event.target.value)}
                  rows={3}
                  placeholder="Опишите, что должен распознать ИИ"
                />
              </label>
              <Toggle
                checked={rule.enabled}
                onChange={(checked) => updateRule(rule.key, 'enabled', checked)}
                label="Правило включено"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
