import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';
import { EditorPage } from '../pages/EditorPage';
import { api } from '../lib/api';

vi.mock('../lib/api', () => ({
  api: {
    getChapters: vi.fn(),
    getTopic: vi.fn(),
    createTopic: vi.fn(),
    saveFullTopic: vi.fn(),
  },
}));

describe('EditorPage', () => {
  it('toggles code/example and warns before leaving with unsaved changes', async () => {
    const user = userEvent.setup();
    vi.mocked(api.getChapters).mockResolvedValue([
      {
        id: 1,
        title: 'Python',
        position: 0,
        topic_count: 0,
        topics: [],
        created_at: '2026-12-12T00:00:00Z',
        updated_at: '2026-12-12T00:00:00Z',
      },
    ]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/editor/new']}>
          <Routes>
            <Route path="/" element={<div>Home Library</div>} />
            <Route path="/editor/new" element={<EditorPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const titleInput = await screen.findByLabelText('Topic name');
    await user.type(titleInput, 'Decorators');
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add code' }));
    expect(screen.getByLabelText('Code snippet')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Leave with unsaved changes?')).toBeInTheDocument();
  });
});
