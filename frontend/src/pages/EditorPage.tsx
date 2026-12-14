import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Code2, Lightbulb, Plus, Trash2 } from 'lucide-react';
import { useChapters } from '../hooks/useChapters';
import { useCreateTopicWithSections, useSaveFullTopic, useTopic } from '../hooks/useTopics';
import { useUnsavedWarning } from '../hooks/useUnsavedWarning';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ReorderControls } from '../components/ReorderControls';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import type { CodeLanguage, SectionDraft } from '../types/notes';

const CODE_LANGUAGES: { value: CodeLanguage; label: string }[] = [
  { value: 'python', label: 'Python' },
  { value: 'jsx', label: 'JSX' },
  { value: 'php', label: 'PHP' },
  { value: 'sql', label: 'SQL' },
];

let draftCounter = 1;
function makeEmptyDraft(): SectionDraft {
  return {
    clientKey: `draft-${draftCounter++}`,
    header: '',
    note_text: '',
    showCode: false,
    code: '',
    code_language: 'python',
    showExample: false,
    example: '',
  };
}

function serializeState(chapterId: string, title: string, sections: SectionDraft[]): string {
  return JSON.stringify({
    chapterId,
    title,
    sections: sections.map((s) => ({
      id: s.id ?? null,
      header: s.header,
      note_text: s.note_text,
      showCode: s.showCode,
      code: s.code,
      code_language: s.code_language,
      showExample: s.showExample,
      example: s.example,
    })),
  });
}

export function EditorPage() {
  const { topicId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isEditing = Boolean(topicId);
  const numericTopicId = topicId ? Number(topicId) : undefined;
  const presetChapterId = searchParams.get('chapterId') ?? '';

  const chaptersQuery = useChapters();
  const topicQuery = useTopic(numericTopicId);
  const createTopic = useCreateTopicWithSections();
  const saveFullTopic = useSaveFullTopic();

  const chapters = chaptersQuery.data ?? [];

  const [chapterId, setChapterId] = useState(presetChapterId);
  const [title, setTitle] = useState('');
  const [sections, setSections] = useState<SectionDraft[]>([makeEmptyDraft()]);
  const [initialized, setInitialized] = useState(false);
  const [baseline, setBaseline] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [leaveConfirmTarget, setLeaveConfirmTarget] = useState<string | null>(null);

  useEffect(() => {
    if (initialized) return;

    if (isEditing && topicQuery.data) {
      const t = topicQuery.data;
      const loadedSections: SectionDraft[] =
        t.sections.length > 0
          ? t.sections.map((s) => ({
              clientKey: `sec-${s.id}`,
              id: s.id,
              header: s.header,
              note_text: s.note_text,
              showCode: Boolean(s.code),
              code: s.code ?? '',
              code_language: s.code_language ?? 'python',
              showExample: Boolean(s.example),
              example: s.example ?? '',
            }))
          : [makeEmptyDraft()];

      const ch = String(t.chapter_id);
      setChapterId(ch);
      setTitle(t.title);
      setSections(loadedSections);
      setBaseline(serializeState(ch, t.title, loadedSections));
      setInitialized(true);
    } else if (!isEditing && chapters.length > 0) {
      const defaultCh = presetChapterId && chapters.some((c) => String(c.id) === presetChapterId)
        ? presetChapterId
        : String(chapters[0].id);
      const initialSections = [makeEmptyDraft()];
      setChapterId(defaultCh);
      setTitle('');
      setSections(initialSections);
      setBaseline(serializeState(defaultCh, '', initialSections));
      setInitialized(true);
    }
  }, [isEditing, topicQuery.data, chapters, presetChapterId, initialized]);

  const currentSerialized = useMemo(
    () => serializeState(chapterId, title, sections),
    [chapterId, title, sections],
  );
  const isDirty = initialized && currentSerialized !== baseline;

  useUnsavedWarning(isDirty);

  function requestLeave(targetPath: string) {
    if (isDirty) {
      setLeaveConfirmTarget(targetPath);
    } else {
      navigate(targetPath);
    }
  }

  function updateSection(clientKey: string, patch: Partial<SectionDraft>) {
    setSections((prev) =>
      prev.map((sec) => (sec.clientKey === clientKey ? { ...sec, ...patch } : sec)),
    );
  }

  function moveSection(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= sections.length) return;
    setSections((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  }

  function removeSection(clientKey: string) {
    setSections((prev) => (prev.length <= 1 ? prev : prev.filter((sec) => sec.clientKey !== clientKey)));
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    const parsedChapterId = Number(chapterId);
    if (!parsedChapterId) {
      setFormError('Please select a chapter.');
      return;
    }
    if (!title.trim()) {
      setFormError('Please enter a topic name.');
      return;
    }

    const nonEmptySections = sections.filter(
      (sec) => sec.header.trim() || sec.note_text.trim() || (sec.showCode && sec.code.trim()) || (sec.showExample && sec.example.trim()),
    );
    const missingHeader = nonEmptySections.some((sec) => !sec.header.trim());
    if (missingHeader) {
      setFormError('Every section needs a header.');
      return;
    }

    const payloadSections = nonEmptySections.map((sec) => ({
      id: sec.id ?? null,
      header: sec.header.trim(),
      note_text: sec.note_text,
      code: sec.showCode && sec.code.trim() ? sec.code : null,
      code_language: sec.showCode && sec.code.trim() ? sec.code_language : null,
      example: sec.showExample && sec.example.trim() ? sec.example : null,
    }));

    try {
      const saved =
        isEditing && numericTopicId
          ? await saveFullTopic.mutateAsync({
              topicId: numericTopicId,
              payload: {
                chapter_id: parsedChapterId,
                title: title.trim(),
                sections: payloadSections,
              },
            })
          : await createTopic.mutateAsync({
              chapter_id: parsedChapterId,
              title: title.trim(),
              sections: payloadSections,
            });

      setBaseline(currentSerialized);
      navigate(`/topics/${saved.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save topic.');
    }
  }

  const isSaving = createTopic.isPending || saveFullTopic.isPending;
  const backTarget = isEditing && numericTopicId ? `/topics/${numericTopicId}` : '/';

  if (chaptersQuery.isLoading || (isEditing && topicQuery.isLoading)) {
    return (
      <main className="editor-main">
        <LoadingState label="Loading editor..." />
      </main>
    );
  }

  if (chaptersQuery.isError) {
    return (
      <main className="editor-main">
        <ErrorState message="Could not load chapters." onRetry={() => chaptersQuery.refetch()} />
      </main>
    );
  }

  if (chapters.length === 0) {
    return (
      <main className="editor-main">
        <EmptyState
          title="Create a chapter first"
          description="You need at least one chapter before creating a topic."
          action={
            <button type="button" className="pill-btn pill-btn-ink" onClick={() => navigate('/')}>
              Go to Library
            </button>
          }
        />
      </main>
    );
  }

  if (isEditing && (topicQuery.isError || !topicQuery.data)) {
    return (
      <main className="editor-main">
        <ErrorState message="Topic not found." onRetry={() => navigate('/')} />
      </main>
    );
  }

  return (
    <form onSubmit={handleSave} noValidate>
      <header className="editor-header">
        <div className="editor-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="pill-btn pill-btn-ghost-dark pill-btn-sm"
              onClick={() => requestLeave(backTarget)}
            >
              <ArrowLeft size={14} />
              Back
            </button>
            <div>
              <div className="font-heading" style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                {isEditing ? 'Edit topic' : 'New topic'}
              </div>
              <div style={{ fontSize: '0.75rem', color: isDirty ? 'var(--lime)' : 'rgba(255,255,255,0.6)' }}>
                {isDirty ? 'Unsaved changes' : 'All changes saved'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="pill-btn pill-btn-ghost-dark pill-btn-sm"
              onClick={() => requestLeave(backTarget)}
            >
              Cancel
            </button>
            <button type="submit" className="pill-btn pill-btn-lime pill-btn-sm" disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save topic'}
            </button>
          </div>
        </div>
      </header>

      <main className="editor-main">
        {formError && (
          <div className="error-banner" role="alert">
            {formError}
          </div>
        )}

        <section className="surface-card editor-meta-grid">
          <div>
            <label htmlFor="editor-chapter" className="field-label">
              Chapter
            </label>
            <select
              id="editor-chapter"
              className="light-select"
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
            >
              {chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="editor-topic-title" className="field-label">
              Topic name
            </label>
            <input
              id="editor-topic-title"
              type="text"
              className="light-input"
              maxLength={160}
              placeholder="e.g., List Comprehensions"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
        </section>

        {sections.map((section, index) => (
          <section key={section.clientKey} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span className="pill-btn pill-btn-ink pill-btn-sm" style={{ cursor: 'default' }}>
                Section {String(index + 1).padStart(2, '0')}
              </span>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
                <button
                  type="button"
                  className="pill-btn pill-btn-sm"
                  aria-pressed={section.showCode}
                  style={{
                    backgroundColor: section.showCode ? 'var(--sky)' : 'var(--paper)',
                    color: 'var(--ink)',
                  }}
                  onClick={() => updateSection(section.clientKey, { showCode: !section.showCode })}
                >
                  <Code2 size={14} />
                  {section.showCode ? 'Code on' : 'Add code'}
                </button>

                <button
                  type="button"
                  className="pill-btn pill-btn-sm"
                  aria-pressed={section.showExample}
                  style={{
                    backgroundColor: section.showExample ? 'var(--pink)' : 'var(--paper)',
                    color: 'var(--ink)',
                  }}
                  onClick={() => updateSection(section.clientKey, { showExample: !section.showExample })}
                >
                  <Lightbulb size={14} />
                  {section.showExample ? 'Example on' : 'Add example'}
                </button>

                <ReorderControls
                  label={`section ${index + 1}`}
                  canMoveUp={index > 0}
                  canMoveDown={index < sections.length - 1}
                  onMoveUp={() => moveSection(index, -1)}
                  onMoveDown={() => moveSection(index, 1)}
                />

                {sections.length > 1 && (
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove section ${index + 1}`}
                    onClick={() => removeSection(section.clientKey)}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor={`header-${section.clientKey}`} className="field-label">
                Section header
              </label>
              <input
                id={`header-${section.clientKey}`}
                type="text"
                className="light-input"
                maxLength={200}
                placeholder="Short heading for this idea"
                value={section.header}
                onChange={(e) => updateSection(section.clientKey, { header: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor={`note-${section.clientKey}`} className="field-label">
                Note
              </label>
              <textarea
                id={`note-${section.clientKey}`}
                className="light-textarea"
                rows={4}
                placeholder="Write your explanation..."
                value={section.note_text}
                onChange={(e) => updateSection(section.clientKey, { note_text: e.target.value })}
              />
            </div>

            {section.showCode && (
              <div style={{ backgroundColor: 'var(--ink)', borderRadius: 18, padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <span className="code-lang">Code snippet</span>
                  <label htmlFor={`lang-${section.clientKey}`} className="sr-only">
                    Code language
                  </label>
                  <select
                    id={`lang-${section.clientKey}`}
                    className="dark-input"
                    style={{ width: 'auto', padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}
                    value={section.code_language}
                    onChange={(e) =>
                      updateSection(section.clientKey, {
                        code_language: e.target.value as CodeLanguage,
                      })
                    }
                  >
                    {CODE_LANGUAGES.map((lang) => (
                      <option key={lang.value} value={lang.value}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  aria-label="Code snippet"
                  className="font-mono"
                  rows={5}
                  placeholder="Paste or type your code..."
                  value={section.code}
                  onChange={(e) => updateSection(section.clientKey, { code: e.target.value })}
                  style={{
                    width: '100%',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,0.14)',
                    backgroundColor: 'var(--ink-soft)',
                    color: '#e6edf3',
                    padding: '0.75rem',
                    fontSize: '0.85rem',
                    resize: 'vertical',
                  }}
                />
              </div>
            )}

            {section.showExample && (
              <div className="example-box">
                <label htmlFor={`example-${section.clientKey}`} className="field-label">
                  Example
                </label>
                <textarea
                  id={`example-${section.clientKey}`}
                  className="light-textarea font-mono"
                  rows={3}
                  placeholder="Input / output or usage example..."
                  value={section.example}
                  onChange={(e) => updateSection(section.clientKey, { example: e.target.value })}
                  style={{ backgroundColor: '#ffffff', fontSize: '0.85rem' }}
                />
              </div>
            )}
          </section>
        ))}

        <button
          type="button"
          className="add-section-btn"
          onClick={() => setSections((prev) => [...prev, makeEmptyDraft()])}
        >
          <Plus size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Add another section
        </button>
      </main>

      <ConfirmDialog
        open={Boolean(leaveConfirmTarget)}
        title="Leave with unsaved changes?"
        message="Your edits have not been saved yet. Leaving now will discard them."
        confirmLabel="Discard & leave"
        cancelLabel="Keep editing"
        onCancel={() => setLeaveConfirmTarget(null)}
        onConfirm={() => {
          const target = leaveConfirmTarget ?? '/';
          setLeaveConfirmTarget(null);
          navigate(target);
        }}
      />
    </form>
  );
}
