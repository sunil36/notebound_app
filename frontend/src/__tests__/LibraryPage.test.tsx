import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { LibraryPage } from '../pages/LibraryPage';
import { api } from '../lib/api';

vi.mock('../lib/api', () => ({
  api: {
    getChapters: vi.fn(),
    getTopics: vi.fn(),
    createChapter: vi.fn(),
    renameChapter: vi.fn(),
    deleteChapter: vi.fn(),
    reorderChapters: vi.fn(),
    search: vi.fn(),
  },
}));

function renderLibrary() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <LibraryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('LibraryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.getChapters).mockResolvedValue([
      {
        id: 1,
        title: 'Python Foundations',
        position: 0,
        topic_count: 1,
        topics: [{ id: 10, chapter_id: 1, title: 'List Comprehensions', position: 0, section_count: 2 }],
        created_at: '2026-12-12T00:00:00Z',
        updated_at: '2026-12-12T00:00:00Z',
      },
    ]);
    vi.mocked(api.getTopics).mockResolvedValue([
      {
        id: 10,
        chapter_id: 1,
        title: 'List Comprehensions',
        position: 0,
        section_count: 2,
        chapter_title: 'Python Foundations',
        chapter_position: 0,
        created_at: '2026-12-12T00:00:00Z',
        updated_at: '2026-12-12T00:00:00Z',
      },
    ]);
    vi.mocked(api.search).mockResolvedValue({
      query: 'range',
      total: 1,
      results: [
        {
          chapter_id: 1,
          chapter_title: 'Python Foundations',
          chapter_position: 0,
          topic_id: 10,
          topic_title: 'List Comprehensions',
          section_id: 100,
          section_header: 'Transform',
          match_field: 'code',
          snippet: 'for n in range(10)',
        },
      ],
    });
  });

  it('renders chapter cards, toggles to list view, and displays search matches', async () => {
    const user = userEvent.setup();
    renderLibrary();

    expect(await screen.findByText('Python Foundations')).toBeInTheDocument();
    expect(screen.getByText('01')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'All topics' }));
    expect(await screen.findByText('List Comprehensions')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Search notes'), 'range');
    await waitFor(() => {
      expect(screen.getByText(/1 match for "range"/i)).toBeInTheDocument();
    });
    expect(screen.getByText('code')).toBeInTheDocument();
  });

  it('asks for confirmation before deleting a chapter', async () => {
    const user = userEvent.setup();
    vi.mocked(api.deleteChapter).mockResolvedValue(undefined);
    renderLibrary();

    await screen.findByText('Python Foundations');
    await user.click(screen.getByRole('button', { name: 'Delete chapter Python Foundations' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete chapter' }));
    await waitFor(() => expect(api.deleteChapter).toHaveBeenCalledWith(1));
  });
});
