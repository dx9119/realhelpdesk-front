import { useEffect, useState, type FormEvent } from 'react';

import { apiGet, apiSend, errorMessage } from '../../api/client';
import type { CategoryResponse } from '../../api/types';
import { ErrorBanner, Modal, Spinner } from '../../components/ui';

interface CategoryFormModalProps {
  open: boolean;
  categoryId: number | null;
  onClose: () => void;
  onSaved: () => void;
}

export function CategoryFormModal({ open, categoryId, onClose, onSaved }: CategoryFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [etag, setEtag] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    let cancelled = false;
    setSaveError(null);
    setLoadError(null);

    if (categoryId === null) {
      setName('');
      setDescription('');
      setEtag(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    apiGet<CategoryResponse>(`/knowledgebase/categories/${categoryId}`)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setName(result.data.name);
        setDescription(result.data.description ?? '');
        setEtag(result.etag);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setLoadError(errorMessage(cause));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, categoryId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      const body = { name: name.trim(), description: description.trim() || null };
      if (categoryId === null) {
        await apiSend<CategoryResponse>('POST', '/knowledgebase/categories', body);
      } else {
        const headers: Record<string, string> = {};
        if (etag) {
          headers['If-Match'] = etag;
        }
        await apiSend<CategoryResponse>('PUT', `/knowledgebase/categories/${categoryId}`, body, headers);
      }
      onSaved();
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={categoryId === null ? 'Новая категория' : 'Редактирование категории'} onClose={onClose}>
      {loading ? (
        <Spinner label="Загружаем категорию…" />
      ) : loadError ? (
        <ErrorBanner message={loadError} />
      ) : (
        <form className="form-stack" onSubmit={submit}>
          {saveError ? <ErrorBanner message={saveError} /> : null}
          <label className="field">
            <span>Название</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              required
              placeholder="Например, Оплата и тарифы"
            />
          </label>
          <label className="field">
            <span>Описание</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={2000}
              rows={4}
              placeholder="Необязательное описание категории"
            />
          </label>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
