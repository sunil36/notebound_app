import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { useChapters } from '../hooks/useChapters';
import { useDeleteSection, useDeleteTopic, useReorderSections, useTopic } from '../hooks/useTopics';
import { formatChapterNumber, getChapterColor } from '../lib/colors';
import { CodeBlock } from '../components/CodeBlock';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ReorderControls } from '../components/ReorderControls';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import type { SectionItem } from '../types/notes';

export function ReaderPage() {
  const { topicId } = useParams();
  const numericTopicId = topicId ? Number(topicId) : undefined;
  const navigate = useNavigate();

  const [sidebarFilter, setSidebarFilter] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [confirmDeleteTopic, setConfirmDeleteTopic] = useState(false);
  const [sectionToDelete, setSectionToDelete] = useState<SectionItem | null>(null);

  const chaptersQuery = useChapters();
  const topicQuery = useTopic(numericTopicId);
  const deleteTopic = useDeleteTopic();
  const deleteSection = useDeleteSection();
  const reorderSections = useReorderSections();

  const chapters = chaptersQuery.data ?? [];
  const topic = topicQuery.data;

  const filteredChapters = useMemo(() => {
    const q = sidebarFilter.trim().toLowerCase();
    if (!q) return chapters;
    return chapters
      .map((ch) => {
        const chMatches = ch.title.toLowerCase().includes(q);
        const matchingTopics = chMatches
          ? ch.topics
          : ch.topics.filter((t) => t.title.toLowerCase().includes(q));
        return { ...ch, topics: matchingTopics, visible: chMatches || matchingTopics.length > 0 };
      })
      .filter((ch) => ch.visible);
  }, [chapters, sidebarFilter]);

  function handleMoveSection(index: number, direction: -1 | 1) {
    if (!topic) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= topic.sections.length) return;
    const reordered = [...topic.sections];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIndex, 0, moved);
    reorderSections.mutate({
      topicId: topic.id,
      orderedIds: reordered.map((s) => s.id),
    });
  }

  return (
    <div className="reader-shell">
      <aside className={`reader-sidebar ${sidebarOpen ? '' : 'collapsed'}`} aria-label="Chapters and topics">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
          <Link to="/" className="pill-btn pill-btn-ghost-dark pill-btn-sm">
            <ArrowLeft size={14} />
            Library
          </Link>
          <button
            type="button"
            className="pill-btn pill-btn-ghost-dark pill-btn-sm mobile-menu-btn"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            Chapters {sidebarOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        <div className="reader-tree-wrap" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <label htmlFor="reader-sidebar-filter" className="sr-only">
            Filter chapters and topics
          </label>
          <input
            id="reader-sidebar-filter"
            type="search"
            className="dark-input"
            style={{ padding: '0.52rem 0.9rem', fontSize: '0.84rem' }}
            placeholder="Filter chapters & topics..."
            value={sidebarFilter}
            onChange={(e) => setSidebarFilter(e.target.value)}
          />

          <nav aria-label="Chapter topic tree">
            {filteredChapters.map((chapter) => {
              const color = getChapterColor(chapter.position);
              return (
                <div key={chapter.id} className="tree-group">
                  <div className="tree-chapter">
                    <span className="tree-dot" style={{ backgroundColor: color }} />
                    <span>
                      {formatChapterNumber(chapter.position)} · {chapter.title}
                    </span>
                  </div>
                  {chapter.topics.length === 0 ? (
                    <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.45)', paddingLeft: '0.85rem' }}>
                      No topics
                    </span>
                  ) : (
                    chapter.topics.map((item) => (
                      <Link
                        key={item.id}
                        to={`/topics/${item.id}`}
                        className={`tree-topic-btn ${item.id === numericTopicId ? 'active' : ''}`}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.title}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              );
            })}
            {filteredChapters.length === 0 && (
              <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.6)' }}>
                No matching chapters or topics.
              </p>
            )}
          </nav>
        </div>
      </aside>

      <main className="reader-main">
        <div className="reader-content">
          {topicQuery.isLoading ? (
            <LoadingState label="Loading topic..." />
          ) : topicQuery.isError || !topic ? (
            <ErrorState
              message={
                topicQuery.error instanceof Error
                  ? topicQuery.error.message
                  : 'That topic could not be found.'
              }
              onRetry={() => navigate('/')}
            />
          ) : (
            <>
              <header
                className="reader-banner"
                style={{ backgroundColor: getChapterColor(topic.chapter_position) }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="reader-banner-kicker">
                    {formatChapterNumber(topic.chapter_position)} · {topic.chapter_title}
                  </div>
                  <h1 className="reader-banner-title">{topic.title}</h1>
                  <p style={{ margin: '0.45rem 0 0', fontSize: '0.88rem', fontWeight: 600, opacity: 0.78 }}>
                    {topic.sections.length} {topic.sections.length === 1 ? 'section' : 'sections'}
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="pill-btn pill-btn-ink pill-btn-sm"
                    onClick={() => navigate(`/editor/${topic.id}`)}
                  >
                    <Pencil size={14} />
                    Edit topic
                  </button>
                  <button
                    type="button"
                    className="pill-btn pill-btn-white pill-btn-sm"
                    onClick={() => setConfirmDeleteTopic(true)}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </header>

              {topic.sections.length === 0 ? (
                <EmptyState
                  title="No sections yet"
                  description="Open the editor to add headers, notes, optional code snippets, and examples."
                  action={
                    <button
                      type="button"
                      className="pill-btn pill-btn-ink"
                      onClick={() => navigate(`/editor/${topic.id}`)}
                    >
                      <Plus size={16} />
                      Add sections
                    </button>
                  }
                />
              ) : (
                topic.sections.map((section, index) => (
                  <article key={section.id} className="section-card">
                    <div className="section-head">
                      <div className="section-title-row">
                        <span className="section-num">{String(index + 1).padStart(2, '0')}</span>
                        <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>{section.header}</h2>
                      </div>
                      <div className="card-actions">
                        <ReorderControls
                          label={`section ${section.header}`}
                          canMoveUp={index > 0}
                          canMoveDown={index < topic.sections.length - 1}
                          onMoveUp={() => handleMoveSection(index, -1)}
                          onMoveDown={() => handleMoveSection(index, 1)}
                          disabled={reorderSections.isPending}
                        />
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Delete section ${section.header}`}
                          onClick={() => setSectionToDelete(section)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {section.note_text && <p className="section-note">{section.note_text}</p>}

                    {section.code && section.code_language && (
                      <CodeBlock code={section.code} language={section.code_language} />
                    )}

                    {section.example && (
                      <div className="example-box">
                        <div className="example-label">Example</div>
                        <pre>{section.example}</pre>
                      </div>
                    )}
                  </article>
                ))
              )}
            </>
          )}
        </div>
      </main>

      <ConfirmDialog
        open={confirmDeleteTopic}
        title="Delete this topic?"
        message={
          topic
            ? `This will permanently delete "${topic.title}" and all ${topic.sections.length} section(s).`
            : ''
        }
        confirmLabel="Delete topic"
        busy={deleteTopic.isPending}
        onCancel={() => setConfirmDeleteTopic(false)}
        onConfirm={async () => {
          if (!topic) return;
          await deleteTopic.mutateAsync(topic.id);
          setConfirmDeleteTopic(false);
          navigate('/');
        }}
      />

      <ConfirmDialog
        open={Boolean(sectionToDelete)}
        title="Delete this section?"
        message={sectionToDelete ? `Remove section "${sectionToDelete.header}" from this topic?` : ''}
        confirmLabel="Delete section"
        busy={deleteSection.isPending}
        onCancel={() => setSectionToDelete(null)}
        onConfirm={async () => {
          if (!sectionToDelete || !topic) return;
          await deleteSection.mutateAsync({ sectionId: sectionToDelete.id, topicId: topic.id });
          setSectionToDelete(null);
        }}
      />
    </div>
  );
}
