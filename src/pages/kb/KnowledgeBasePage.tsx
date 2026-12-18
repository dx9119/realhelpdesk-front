import { useState, type FormEvent } from 'react';

import { apiDelete, apiGet, errorMessage } from '../../api/client';
import type {
  ArticleResponse,
  CategoryResponse,
  ItemsResponse,
  PageResponse,
  PortalInfoResponse,
} from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { EmptyState, ErrorBanner, Notice, PageHeader, Pagination, SectionTitle, Spinner, Tabs } from '../../components/ui';
import { useApiPage } from '../../hooks/useApiPage';
import { formatDate } from '../../lib/format';
import { useToast } from '../../toast/ToastContext';
import { ArticleFormModal } from './ArticleFormModal';
import { CategoryFormModal } from './CategoryFormModal';

const PAGE_SIZE = 10;

type KbTab = 'articles' | 'categories';

export function KnowledgeBasePage() {
  const { isOperator } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<KbTab>('articles');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [portalFilter, setPortalFilter] = useState('');
  const [page, setPage] = useState(0);

  const [articleModalOpen, setArticleModalOpen] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<number | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const categories = useApiPage<ItemsResponse<CategoryResponse>>(
    () => apiGet<ItemsResponse<CategoryResponse>>('/knowledgebase/categories').then(({ data }) => data),
    [],
  );

  const portals = useApiPage<ItemsResponse<PortalInfoResponse>>(
    () => apiGet<ItemsResponse<PortalInfoResponse>>('/portals/info').then(({ data }) => data),
    [],
  );

  const articles = useApiPage<PageResponse<ArticleResponse>>(
    () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('size', String(PAGE_SIZE));
      params.set('sortBy', 'createdAt');
      params.set('order', 'desc');
      if (search) {
        params.set('search', search);
      }
      if (categoryFilter) {
        params.set('categoryId', categoryFilter);
      }
      if (portalFilter) {
        params.set('portalId', portalFilter);
      }
      return apiGet<PageResponse<ArticleResponse>>(`/knowledgebase/articles?${params.toString()}`).then(({ data }) => data);
    },
    [search, categoryFilter, portalFilter, page],
  );

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(0);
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

  const removeCategory = async (category: CategoryResponse) => {
    if (!window.confirm(`Удалить категорию «${category.name}»? Статьи категории останутся в базе.`)) {
      return;
    }
    setActionError(null);
    try {
      await apiDelete(`/knowledgebase/categories/${category.id}`);
      notify('Категория удалена', 'ok');
      categories.reload();
      articles.reload();
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="База знаний"
        subtitle={
          isOperator
            ? 'Статьи и категории: глобальные материалы и материалы порталов.'
            : 'Глобальные статьи и статьи доступных вам порталов.'
        }
        actions={
          tab === 'articles' && isOperator ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingArticleId(null);
                setArticleModalOpen(true);
              }}
            >
              Создать статью
            </button>
          ) : tab === 'categories' && isOperator ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingCategoryId(null);
                setCategoryModalOpen(true);
              }}
            >
              Создать категорию
            </button>
          ) : null
        }
      />

      {isOperator ? (
        <Tabs
          items={[
            { id: 'articles', label: 'Статьи' },
            { id: 'categories', label: 'Категории' },
          ]}
          active={tab}
          onChange={(id) => {
            setTab(id as KbTab);
            setActionError(null);
          }}
        />
      ) : (
        <Notice>
          Создавать и редактировать статьи можно в разделе портала (вкладка «База знаний»), а управление
          категориями и глобальными статьями доступно оператору.
        </Notice>
      )}

      {actionError ? <ErrorBanner message={actionError} /> : null}

      {tab === 'articles' ? (
        <div className="stack">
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
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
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
            <label className="field field-inline">
              <span>Портал</span>
              <select
                value={portalFilter}
                onChange={(event) => {
                  setPortalFilter(event.target.value);
                  setPage(0);
                }}
              >
                <option value="">Все доступные</option>
                {(portals.data?.items ?? []).map((portal) => (
                  <option key={portal.id} value={portal.id}>
                    {portal.namePortal}
                  </option>
                ))}
              </select>
            </label>
          </div>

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
                      {isOperator ? (
                        <div className="inline-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setEditingArticleId(article.id);
                              setArticleModalOpen(true);
                            }}
                          >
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
                      ) : null}
                    </div>
                    <div className="meta-row">
                      <span className="badge badge-neutral">{article.categoryName}</span>
                      <span className="badge badge-neutral">
                        {article.portalId === null ? 'Глобальная' : `Портал #${article.portalId}`}
                      </span>
                      <span className="muted small">{formatDate(article.createdAt)}</span>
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
            <EmptyState title="Статей не найдено" hint="Измените условия поиска или выберите другой фильтр." />
          )}
        </div>
      ) : (
        <div className="stack">
          <SectionTitle title="Категории базы знаний" />
          {categories.error ? <ErrorBanner message={categories.error} onRetry={categories.reload} /> : null}
          {categories.loading ? (
            <Spinner label="Загружаем категории…" />
          ) : categories.data && categories.data.items.length > 0 ? (
            <div className="list-stack">
              {categories.data.items.map((category) => (
                <div key={category.id} className="card list-row">
                  <div className="list-row-column">
                    <strong>{category.name}</strong>
                    <span className="muted small">{category.description || 'Без описания'}</span>
                  </div>
                  <div className="inline-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setEditingCategoryId(category.id);
                        setCategoryModalOpen(true);
                      }}
                    >
                      Изменить
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => void removeCategory(category)}
                    >
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Категорий нет" hint="Создайте первую категорию, чтобы добавлять статьи." />
          )}
        </div>
      )}

      <ArticleFormModal
        open={articleModalOpen}
        articleId={editingArticleId}
        fixedPortalId={isOperator ? undefined : null}
        onClose={() => setArticleModalOpen(false)}
        onSaved={() => {
          setArticleModalOpen(false);
          notify(editingArticleId === null ? 'Статья создана' : 'Статья сохранена', 'ok');
          articles.reload();
        }}
      />

      <CategoryFormModal
        open={categoryModalOpen}
        categoryId={editingCategoryId}
        onClose={() => setCategoryModalOpen(false)}
        onSaved={() => {
          setCategoryModalOpen(false);
          notify(editingCategoryId === null ? 'Категория создана' : 'Категория сохранена', 'ok');
          categories.reload();
          articles.reload();
        }}
      />
    </div>
  );
}
