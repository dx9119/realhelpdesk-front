import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';

import { Notice, Tabs } from '../../components/ui';
import { AiAnalysesSection } from './ai/AiAnalysesSection';
import { AiChatSection } from './ai/AiChatSection';
import { AiDraftsSection } from './ai/AiDraftsSection';
import { AiHistorySection } from './ai/AiHistorySection';
import { AiPreferencesSection } from './ai/AiPreferencesSection';
import { AiRulesSection } from './ai/AiRulesSection';
import { AiSettingsSection } from './ai/AiSettingsSection';
import type { PortalOutletContext } from './portalContext';

type AiTab = 'settings' | 'rules' | 'preferences' | 'analyses' | 'drafts' | 'history' | 'chat';

const TABS: Array<{ id: AiTab; label: string }> = [
  { id: 'settings', label: 'Настройки' },
  { id: 'rules', label: 'Правила' },
  { id: 'preferences', label: 'Мои оповещения' },
  { id: 'analyses', label: 'Анализы' },
  { id: 'drafts', label: 'Черновики' },
  { id: 'history', label: 'Журналы' },
  { id: 'chat', label: 'Чат' },
];

export function AiAssistantPage() {
  const { portalId, access } = useOutletContext<PortalOutletContext>();
  const [tab, setTab] = useState<AiTab>('settings');

  if (!access.canManage) {
    return (
      <Notice variant="warn">
        ИИ-ассистент доступен владельцу и доверенным пользователям портала.
      </Notice>
    );
  }

  return (
    <div className="stack">
      <Tabs items={TABS} active={tab} onChange={(id) => setTab(id as AiTab)} />

      {tab === 'settings' ? <AiSettingsSection portalId={portalId} /> : null}
      {tab === 'rules' ? <AiRulesSection portalId={portalId} /> : null}
      {tab === 'preferences' ? <AiPreferencesSection portalId={portalId} /> : null}
      {tab === 'analyses' ? <AiAnalysesSection portalId={portalId} /> : null}
      {tab === 'drafts' ? <AiDraftsSection portalId={portalId} /> : null}
      {tab === 'history' ? <AiHistorySection portalId={portalId} /> : null}
      {tab === 'chat' ? <AiChatSection portalId={portalId} /> : null}
    </div>
  );
}
