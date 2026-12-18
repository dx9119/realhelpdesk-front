import { useEffect, useState, type FormEvent } from 'react';

import { apiGet, apiSend, errorMessage } from '../../api/client';
import type { ArticleResponse, CategoryResponse, ItemsResponse, PortalInfoResponse } from '../../api/types';
import { ErrorBanner, Modal, Notice, Spinner } from '../../components/ui';

interface ArticleFormModalProps {
  open: boolean;
  /** null — создание новой статьи. */
  articleId: number | null;
  /**
   * Фиксированная область статьи: число — портал, null — глобальная.
   * undefined — выбор области доступен (оператор на общей странице БЗ).
   */
  fixedPortalId: number | null | undefined;
  onClose: () => void;
  onSaved: () => void;
}

export function ArticleFormModal({
  open,
  articleId,
  fixedPortalId,
  onClose,
  onSaved,
}: ArticleFormModalProps) {
  const allowAreaSelection = fixedPortalId === undefined;

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [portals, setPortals] = useState<PortalInfoResponse[]>([]);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [portalValue, setPortalValue] = useState('');
  const [etag, setEtag] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setSaveError(null);

    const load = async () => {
      try {
        const categoriesResult = await apiGet<ItemsResponse<CategoryResponse>>('/knowledgebase/categories');
        if (cancelled) {
          return;
        }
        setCategories(categoriesResult.data.items);

        if (allowAreaSelection) {
          const portalsResult = await apiGet<ItemsResponse<PortalInfoResponse>>('/portals/info');
          if (cancelled) {
            return;
          }
          setPortals(portalsResult.data.items);
        }

        if (articleId !== null) {
          const articleResult = await apiGet<ArticleResponse>(`/knowledgebase/articles/${articleId}`);
          if (cancelled) {
            return;
          }
          const article = articleResult.data;
          setQuestion(article.question);
          setAnswer(article.answer);
          setCategoryId(String(article.categoryId));
          setPortalValue(article.portalId === null ? '' : String(article.portalId));
          setEtag(articleResult.etag);
        } else {
          setQuestion('');
          setAnswer('');
          setCategoryId(categoriesResult.data.items[0] ? String(categoriesResult.data.items[0].id) : '');
          setPortalValue(fixedPortalId === null ? '' : fixedPortalId !== undefined ? String(fixedPortalId) : '');
          setEtag(null);
        }
      } catch (cause) {
        if (!cancelled) {
          setLoadError(errorMessage(cause));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [open, articleId, fixedPortalId, allowAreaSelection]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const portalId = allowAreaSelection ? (portalValue === '' ? null : Number(portalValue)) : fixedPortalId;
      const body = {
        question: question.trim(),
        answer: answer.trim(),
        categoryId: Number(categoryId),
        portalId: portalId === undefined ? null : portalId,
      };
      if (articleId === null) {
        await apiSend<ArticleResponse>('POST', '/knowledgebase/articles', body);
      } else {
        const headers: Record<string, string> = {};
        if (etag) {
          headers['If-Match'] = etag;
        }
        await apiSend<ArticleResponse>('PUT', `/knowledgebase/articles/${articleId}`, body, headers);
      }
      onSaved();
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={articleId === null ? 'Новая статья базы знаний' : 'Редактирование статьи'}
      onClose={onClose}
      wide
    >
      {loading ? (
        <Spinner label="Загружаем данные…" />
      ) : loadError ? (
        <ErrorBanner message={loadError} />
      ) : (
        <form className="form-stack" onSubmit={submit}>
          {saveError ? <ErrorBanner message={saveError} /> : null}
          {categories.length === 0 ? (
            <Notice variant="warn">
              Справочник категорий пуст. Создайте категорию в разделе «База знаний» (доступно оператору).
            </Notice>
          ) : null}
          <label className="field">
            <span>Вопрос</span>
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={500}
              required
              placeholder="Как пользователь сформулирует вопрос"
            />
          </label>
          <label className="field">
            <span>Ответ</span>
            <textarea
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              maxLength={10000}
              rows={8}
              required
              placeholder="Текст ответа для базы знаний и ИИ-ассистента"
            />
          </label>
          <div className="form-row">
            <label className="field">
              <span>Категория</span>
              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                required
                disabled={categories.length === 0}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            {allowAreaSelection ? (
              <label className="field">
                <span>Область</span>
                <select value={portalValue} onChange={(event) => setPortalValue(event.target.value)}>
                  <option value="">Глобальная статья</option>
                  {portals.map((portal) => (
                    <option key={portal.id} value={portal.id}>
                      Портал: {portal.namePortal}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="field">
                <span>Область</span>
                <input
                  value={fixedPortalId === null ? 'Глобальная статья' : `Портал #${fixedPortalId}`}
                  readOnly
                  disabled
                />
              </label>
            )}
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Отмена
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || !question.trim() || !answer.trim() || !categoryId}
            >
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
