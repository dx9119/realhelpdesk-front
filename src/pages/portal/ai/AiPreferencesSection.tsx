import { useEffect, useState } from 'react';

import { apiGet, apiSend, errorMessage } from '../../../api/client';
import { AI_NOTIFICATION_EVENTS, type AiNotificationPreferenceResponse, type NotificationEvent } from '../../../api/types';
import { ErrorBanner, SectionTitle, Spinner, Toggle } from '../../../components/ui';
import { useApiPage } from '../../../hooks/useApiPage';
import { notificationLabels } from '../../../lib/format';
import { useToast } from '../../../toast/ToastContext';

interface PreferenceRow {
  inAppEnabled: boolean;
  emailEnabled: boolean;
}

type PreferencesState = Record<string, PreferenceRow>;

function toState(items: AiNotificationPreferenceResponse[]): PreferencesState {
  const state: PreferencesState = {};
  for (const event of AI_NOTIFICATION_EVENTS) {
    const found = items.find((item) => item.event === event);
    state[event] = {
      inAppEnabled: found?.inAppEnabled ?? false,
      emailEnabled: found?.emailEnabled ?? false,
    };
  }
  return state;
}

export function AiPreferencesSection({ portalId }: { portalId: number }) {
  const { notify } = useToast();
  const base = `/portals/${portalId}/ai-assistant`;
  const preferences = useApiPage<AiNotificationPreferenceResponse[]>(
    () => apiGet<AiNotificationPreferenceResponse[]>(`${base}/notification-preferences`).then(({ data }) => data),
    [base],
  );

  const [state, setState] = useState<PreferencesState>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (preferences.data) {
      setState(toState(preferences.data));
    }
  }, [preferences.data]);

  const update = (event: NotificationEvent, field: keyof PreferenceRow, value: boolean) => {
    setState((current) => ({
      ...current,
      [event]: {
        inAppEnabled: current[event]?.inAppEnabled ?? false,
        emailEnabled: current[event]?.emailEnabled ?? false,
        [field]: value,
      },
    }));
  };

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const payload = AI_NOTIFICATION_EVENTS.map((event) => ({
        event,
        inAppEnabled: state[event]?.inAppEnabled ?? false,
        emailEnabled: state[event]?.emailEnabled ?? false,
      }));
      await apiSend<AiNotificationPreferenceResponse[]>('PUT', `${base}/notification-preferences`, {
        preferences: payload,
      });
      notify('Персональные ИИ-оповещения сохранены', 'ok');
      preferences.reload();
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  if (preferences.loading) {
    return <Spinner label="Загружаем настройки оповещений…" />;
  }

  if (preferences.error) {
    return <ErrorBanner message={preferences.error} onRetry={preferences.reload} />;
  }

  return (
    <div className="stack">
      <SectionTitle
        title="Мои ИИ-оповещения в портале"
        actions={
          <button type="button" className="btn btn-primary btn-sm" disabled={saving} onClick={() => void save()}>
            {saving ? 'Сохранение…' : 'Сохранить'}
          </button>
        }
      />

      <p className="muted small">
        Настройки действуют только для вашей учётной записи в этом портале. Изменения применяются к событиям
        ИИ-ассистента.
      </p>

      {saveError ? <ErrorBanner message={saveError} /> : null}

      <div className="list card">
        {AI_NOTIFICATION_EVENTS.map((event) => (
          <div key={event} className="list-row list-row-wrap">
            <div className="list-row-column">
              <strong>{notificationLabels[event] ?? event}</strong>
            </div>
            <div className="inline-actions">
              <Toggle
                checked={state[event]?.inAppEnabled ?? false}
                onChange={(checked) => update(event, 'inAppEnabled', checked)}
                label="В приложении"
              />
              <Toggle
                checked={state[event]?.emailEnabled ?? false}
                onChange={(checked) => update(event, 'emailEnabled', checked)}
                label="Email"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
