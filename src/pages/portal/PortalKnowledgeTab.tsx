import { useState, type FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';

import { apiDelete, apiGet, errorMessage } from '../../api/client';
import type { ArticleResponse, CategoryResponse, ItemsResponse, PageResponse } from '../../api/types';
import { EmptyState, ErrorBanner, Notice, Pagination, SectionTitle, Spinner } from '../../components/ui';
import { useApiPage } from '../../hooks/useApiPage';
import { formatDate } from '../../lib/format';
import { useToast } from '../../toast/ToastContext';
import { ArticleFormModal } from '../kb/ArticleFormModal';
import type { PortalOutletContext } from './portalContext';

const PAGE_SIZE = 10;

export function PortalKnowledgeTab() {
  const { portalId, access } = useOutletContext<PortalOutletContext>();
  const { notify } = useToast();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const categories = useApiPage<ItemsResponse<CategoryResponse>>(
    () => apiGet<ItemsResponse<CategoryResponse>>('/knowledgebase/categories').then(({ data }) => data),
    [],
  );

  const articles = useApiPage<PageResponse<ArticleResponse>>(
    () => {
      const params = new URLSearchParams();
      params.set('portalId', String(portalId));
      params.set('page', String(page));
      params.set('size', String(PAGE_SIZE));
      params.set('sortBy', 'createdAt');
      params.set('order', 'desc');
      if (search) {
        params.set('search', search);
      }
      if (categoryId) {
        params.set('categoryId', categoryId);
      }
      return apiGet<PageResponse<ArticleResponse>>(`/knowledgebase/articles?${params.toString()}`).then(({ data }) => data);
    },
    [portalId, search, categoryId, page],
  );

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(0);
  };

  const openCreate = () => {
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (articleId: number) => {
    setEditingId(articleId);
    setModalOpen(true);
  };

  const removeArticle = async (article: ArticleResponse) => {
    if (!window.confirm(`Удалить статью «${article.question}»?`)) {
      return;
    }
    setActionError(null);
    try {
      await apiDelete(`/knowledgebase/articles/${article.id}`);
      notify('Статья удалена', 'ok');
      articles.reload();
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  };

  if (!access.canManage) {
    return (
      <Notice variant="warn">
        Раздел базы знаний доступен владельцу и доверенным пользователям портала.
      </Notice>
    );
  }

  return (
    <div className="stack">
      <SectionTitle
        title="Статьи базы знаний портала"
        actions={
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
            Создать статью
          </button>
        }
      />

      <div className="toolbar toolbar-wrap">
        <form className="toolbar-main" onSubmit={submitSearch}>
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            maxLength={50}
            placeholder="Поиск по вопросу и ответу"
            aria-label="Поиск по статьям"
          />
          <button type="submit" className="btn btn-ghost btn-sm">
            Найти
          </button>
        </form>
        <label className="field field-inline">
          <span>Категория</span>
          <select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(0);
            }}
          >
            <option value="">Все</option>
            {(categories.data?.items ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {actionError ? <ErrorBanner message={actionError} /> : null}
      {articles.error ? <ErrorBanner message={articles.error} onRetry={articles.reload} /> : null}

      {articles.loading ? (
        <Spinner label="Загружаем статьи…" />
      ) : articles.data && articles.data.content.length > 0 ? (
        <>
          <div className="list-stack">
            {articles.data.content.map((article) => (
              <article key={article.id} className="card kb-article">
                <div className="kb-article-head">
                  <h3>{article.question}</h3>
                  <div className="inline-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(article.id)}>
                      Изменить
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => void removeArticle(article)}
                    >
                      Удалить
                    </button>
                  </div>
                </div>
                <div className="meta-row">
                  <span className="badge badge-neutral">{article.categoryName}</span>
                  <span className="muted small">Обновлено {formatDate(article.createdAt)}</span>
                </div>
                <details>
                  <summary>Показать ответ</summary>
                  <p className="kb-answer">{article.answer}</p>
                </details>
              </article>
            ))}
          </div>
          <Pagination
            page={articles.data.page}
            totalPages={articles.data.totalPages}
            totalElements={articles.data.totalElements}
            onChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          title="Статей портала нет"
          hint="Добавьте статьи — ИИ-ассистент портала будет опираться на них при ответах."
        />
      )}

      <ArticleFormModal
        open={modalOpen}
        articleId={editingId}
        fixedPortalId={portalId}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          setModalOpen(false);
          notify(editingId === null ? 'Статья создана' : 'Статья сохранена', 'ok');
          articles.reload();
        }}
      />
    </div>
  );
}
