import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  useChapters,
  useCreateChapter,
  useDeleteChapter,
  useRenameChapter,
  useReorderChapters,
} from '../hooks/useChapters';
import { useSearch } from '../hooks/useSearch';
import { useTopics } from '../hooks/useTopics';
import { formatChapterNumber, getChapterColor } from '../lib/colors';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { HighlightText } from '../components/HighlightText';
import { ReorderControls } from '../components/ReorderControls';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import type { ChapterSummary } from '../types/notes';

type ViewMode = 'cards' | 'list';

export function LibraryPage() {
  const navigate = useNavigate();
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [chapterFormError, setChapterFormError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [renaming, setRenaming] = useState<{ id: number; title: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChapterSummary | null>(null);

  const chaptersQuery = useChapters();
  const topicsQuery = useTopics();
  const searchQueryResult = useSearch(searchQuery);

  const createChapter = useCreateChapter();
  const renameChapter = useRenameChapter();
  const deleteChapter = useDeleteChapter();
  const reorderChapters = useReorderChapters();

  const chapters = chaptersQuery.data ?? [];
  const allTopics = topicsQuery.data ?? [];
  const trimmedSearch = searchQuery.trim();

  async function handleCreateChapter(event: FormEvent) {
    event.preventDefault();
    const title = newChapterTitle.trim();
    if (!title) {
      setChapterFormError('Enter a chapter name.');
      return;
    }
    setChapterFormError(null);
    try {
      await createChapter.mutateAsync(title);
      setNewChapterTitle('');
    } catch (err) {
      setChapterFormError(err instanceof Error ? err.message : 'Could not create chapter.');
    }
  }

  async function handleRenameSubmit(event: FormEvent) {
    event.preventDefault();
    if (!renaming) return;
    const title = renaming.title.trim();
    if (!title) return;
    await renameChapter.mutateAsync({ chapterId: renaming.id, title });
    setRenaming(null);
  }

  function handleMoveChapter(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= chapters.length) return;
    const reordered = [...chapters];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIndex, 0, moved);
    reorderChapters.mutate(reordered.map((c) => c.id));
  }

  return (
    <div>
      <header className="lib-header">
        <div className="lib-header-inner">
          <div className="lib-topbar">
            <Link to="/" className="brand-mark" aria-label="Notebound home">
              <span className="brand-badge">N</span>
              <span>
                <span className="brand-name" style={{ display: 'block' }}>
                  Notebound
                </span>
                <span className="brand-sub" style={{ display: 'block' }}>
                  Personal topic-wise notebook
                </span>
              </span>
            </Link>

            <form className="new-chapter-form" onSubmit={handleCreateChapter} noValidate>
              <label htmlFor="new-chapter-input" className="sr-only">
                New chapter
              </label>
              <input
                id="new-chapter-input"
                type="text"
                className="dark-input"
                placeholder="New chapter..."
                maxLength={120}
                value={newChapterTitle}
                onChange={(e) => {
                  setNewChapterTitle(e.target.value);
                  if (chapterFormError) setChapterFormError(null);
                }}
              />
              <button
                type="submit"
                className="pill-btn pill-btn-lime"
                disabled={createChapter.isPending}
              >
                <Plus size={16} />
                Add
              </button>
            </form>
          </div>

          {chapterFormError && (
            <div className="error-banner" role="alert" style={{ marginBottom: '1rem', maxWidth: 420 }}>
              {chapterFormError}
            </div>
          )}

          <h1 className="hero-title">All your notes, bound by topic.</h1>
          <p className="hero-sub">
            Organize chapters, topics, explanations, syntax-highlighted code snippets, and worked examples in one fast place.
          </p>

          <div className="lib-controls">
            <div className="search-wrap">
              <Search size={17} className="search-icon" aria-hidden="true" />
              <label htmlFor="library-search" className="sr-only">
                Search notes
              </label>
              <input
                id="library-search"
                type="search"
                className="dark-input"
                placeholder="Search chapters, topics, headers, notes, code, or examples..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="segmented" role="group" aria-label="Library view mode">
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'cards' ? 'active' : ''}`}
                aria-pressed={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
              >
                Chapters
              </button>
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'list' ? 'active' : ''}`}
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
              >
                All topics
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="lib-main">
        {trimmedSearch && (
          <section className="search-panel" aria-label="Search results">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <h2 style={{ fontSize: '1.15rem' }}>
                {searchQueryResult.isLoading
                  ? 'Searching...'
                  : `${searchQueryResult.data?.total ?? 0} match${(searchQueryResult.data?.total ?? 0) === 1 ? '' : 'es'} for "${trimmedSearch}"`}
              </h2>
              <button type="button" className="pill-btn pill-btn-light pill-btn-sm" onClick={() => setSearchQuery('')}>
                Clear search
              </button>
            </div>

            {searchQueryResult.isError && (
              <p className="error-banner" style={{ marginTop: '0.75rem' }}>
                Could not run search. Please try again.
              </p>
            )}

            {!searchQueryResult.isLoading && (searchQueryResult.data?.results.length ?? 0) === 0 && (
              <p style={{ margin: '0.75rem 0 0', color: 'var(--ink-muted)' }}>
                No matching chapters, topics, headers, notes, code, or examples found.
              </p>
            )}

            <div className="search-results-grid">
              {searchQueryResult.data?.results.map((hit, idx) => (
                <Link
                  key={`${hit.chapter_id}-${hit.topic_id ?? 'c'}-${hit.section_id ?? 't'}-${hit.match_field}-${idx}`}
                  to={hit.topic_id ? `/topics/${hit.topic_id}` : '/'}
                  className="search-hit"
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="field-badge">{hit.match_field}</span>
                    <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>
                      {hit.chapter_title}
                      {hit.topic_title ? ` / ${hit.topic_title}` : ''}
                    </span>
                    {hit.section_header && (
                      <span style={{ color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
                        · {hit.section_header}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: '#2f4352' }}>
                    <HighlightText text={hit.snippet} query={trimmedSearch} />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {chaptersQuery.isLoading ? (
          <LoadingState label="Loading your chapters..." />
        ) : chaptersQuery.isError ? (
          <ErrorState
            message={chaptersQuery.error instanceof Error ? chaptersQuery.error.message : 'Unable to load chapters.'}
            onRetry={() => chaptersQuery.refetch()}
          />
        ) : chapters.length === 0 ? (
          <EmptyState
            title="Start your first chapter"
            description="Use the New chapter input at the top to create a chapter and organize your notes by topic."
          />
        ) : viewMode === 'cards' ? (
          <section className="chapter-grid" aria-label="Chapters">
            {chapters.map((chapter, index) => (
              <article
                key={chapter.id}
                className="chapter-card"
                style={{ backgroundColor: getChapterColor(index) }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="chapter-card-head">
                    <div style={{ minWidth: 0 }}>
                      <div className="chapter-number">{formatChapterNumber(index)}</div>
                      {renaming?.id === chapter.id ? (
                        <form onSubmit={handleRenameSubmit} style={{ marginTop: '0.45rem', display: 'flex', gap: '0.4rem' }}>
                          <input
                            type="text"
                            className="light-input"
                            style={{ backgroundColor: '#fff', padding: '0.4rem 0.7rem' }}
                            value={renaming.title}
                            autoFocus
                            onChange={(e) => setRenaming({ ...renaming, title: e.target.value })}
                          />
                          <button type="submit" className="pill-btn pill-btn-ink pill-btn-sm">
                            Save
                          </button>
                          <button
                            type="button"
                            className="pill-btn pill-btn-white pill-btn-sm"
                            onClick={() => setRenaming(null)}
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <h2 className="chapter-title">{chapter.title}</h2>
                      )}
                    </div>
                    <span className="count-pill">
                      {chapter.topic_count} {chapter.topic_count === 1 ? 'topic' : 'topics'}
                    </span>
                  </div>

                  <div className="topic-links">
                    {chapter.topics.length === 0 ? (
                      <div style={{ fontSize: '0.88rem', opacity: 0.72 }}>No topics yet.</div>
                    ) : (
                      chapter.topics.map((topic) => (
                        <Link key={topic.id} to={`/topics/${topic.id}`} className="topic-link-row">
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {topic.title}
                          </span>
                          <span style={{ fontSize: '0.78rem', opacity: 0.65, flexShrink: 0 }}>
                            {topic.section_count} sec →
                          </span>
                        </Link>
                      ))
                    )}
                  </div>
                </div>

                <div className="chapter-card-footer">
                  <button
                    type="button"
                    className="pill-btn pill-btn-ink pill-btn-sm"
                    onClick={() => navigate(`/editor/new?chapterId=${chapter.id}`)}
                  >
                    <Plus size={14} />
                    Add topic
                  </button>

                  <div className="card-actions">
                    <ReorderControls
                      label={`chapter ${chapter.title}`}
                      canMoveUp={index > 0}
                      canMoveDown={index < chapters.length - 1}
                      onMoveUp={() => handleMoveChapter(index, -1)}
                      onMoveDown={() => handleMoveChapter(index, 1)}
                      disabled={reorderChapters.isPending}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Rename chapter ${chapter.title}`}
                      onClick={() => setRenaming({ id: chapter.id, title: chapter.title })}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Delete chapter ${chapter.title}`}
                      onClick={() => setDeleteTarget(chapter)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : allTopics.length === 0 ? (
          <EmptyState
            title="No topics yet"
            description="Add a topic inside any chapter to see it listed here."
            action={
              <button
                type="button"
                className="pill-btn pill-btn-ink"
                onClick={() => navigate(`/editor/new?chapterId=${chapters[0].id}`)}
              >
                <Plus size={16} />
                Create topic
              </button>
            }
          />
        ) : (
          <section className="topic-list" aria-label="All topics">
            {allTopics.map((topic) => (
              <Link key={topic.id} to={`/topics/${topic.id}`} className="topic-list-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
                  <span
                    className="chapter-chip"
                    style={{ backgroundColor: getChapterColor(topic.chapter_position) }}
                  >
                    {formatChapterNumber(topic.chapter_position)}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div className="font-heading" style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                      {topic.title}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                      {topic.chapter_title} · {topic.section_count} {topic.section_count === 1 ? 'section' : 'sections'}
                    </div>
                  </div>
                </div>
                <span className="pill-btn pill-btn-light pill-btn-sm">Open →</span>
              </Link>
            ))}
          </section>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this chapter?"
        message={
          deleteTarget
            ? `Deleting "${deleteTarget.title}" will also remove its ${deleteTarget.topic_count} topic(s) and all sections inside them.`
            : ''
        }
        confirmLabel="Delete chapter"
        busy={deleteChapter.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteChapter.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
