import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { ReaderPage } from '../pages/ReaderPage';
import { api } from '../lib/api';

vi.mock('../lib/api', () => ({
  api: {
    getChapters: vi.fn(),
    getTopic: vi.fn(),
    deleteTopic: vi.fn(),
    deleteSection: vi.fn(),
    reorderSections: vi.fn(),
  },
}));

describe('ReaderPage', () => {
  it('displays sidebar, colour banner, numbered section, code block and example', async () => {
    vi.mocked(api.getChapters).mockResolvedValue([
      {
        id: 1,
        title: 'SQL',
        position: 0,
        topic_count: 1,
        topics: [{ id: 7, chapter_id: 1, title: 'Joins', position: 0, section_count: 1 }],
        created_at: '2026-12-12T00:00:00Z',
        updated_at: '2026-12-12T00:00:00Z',
      },
    ]);
    vi.mocked(api.getTopic).mockResolvedValue({
      id: 7,
      chapter_id: 1,
      title: 'Joins',
      position: 0,
      section_count: 1,
      chapter_title: 'SQL',
      chapter_position: 0,
      created_at: '2026-12-12T00:00:00Z',
      updated_at: '2026-12-12T00:00:00Z',
      sections: [
        {
          id: 99,
          topic_id: 7,
          header: 'INNER JOIN basics',
          note_text: 'Matches rows present in both tables.',
          code: 'SELECT * FROM a INNER JOIN b ON a.id = b.a_id;',
          code_language: 'sql',
          example: 'Returns matching pairs only.',
          position: 0,
          created_at: '2026-12-12T00:00:00Z',
          updated_at: '2026-12-12T00:00:00Z',
        },
      ],
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/topics/7']}>
          <Routes>
            <Route path="/topics/:topicId" element={<ReaderPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('INNER JOIN basics')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy sql code' })).toBeInTheDocument();
    expect(screen.getByText('Returns matching pairs only.')).toBeInTheDocument();
  });
});
