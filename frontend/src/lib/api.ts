import type {
  ChapterSummary,
  CodeLanguage,
  SearchResponse,
  SectionItem,
  TopicDetail,
  TopicListItem,
} from '../types/notes';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || 'http://127.0.0.1:8000/api/v1';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (typeof data?.detail === 'string') {
        detail = data.detail;
      } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
        detail = data.detail[0].msg;
      }
    } catch {
      // Ignore JSON parse errors on error responses
    }
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export interface FullSectionInput {
  id?: number | null;
  header: string;
  note_text: string;
  code: string | null;
  code_language: CodeLanguage | null;
  example: string | null;
}

export const api = {
  getChapters: () => request<ChapterSummary[]>('/chapters'),
  createChapter: (title: string) =>
    request<ChapterSummary>('/chapters', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  renameChapter: (chapterId: number, title: string) =>
    request<ChapterSummary>(`/chapters/${chapterId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),
  deleteChapter: (chapterId: number) =>
    request<void>(`/chapters/${chapterId}`, { method: 'DELETE' }),
  reorderChapters: (ordered_ids: number[]) =>
    request<ChapterSummary[]>('/chapters/reorder', {
      method: 'PUT',
      body: JSON.stringify({ ordered_ids }),
    }),

  getTopics: (chapterId?: number) =>
    request<TopicListItem[]>(chapterId ? `/topics?chapter_id=${chapterId}` : '/topics'),
  getTopic: (topicId: number) => request<TopicDetail>(`/topics/${topicId}`),
  createTopic: (chapterId: number, title: string) =>
    request<TopicDetail>(`/chapters/${chapterId}/topics`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  updateTopic: (topicId: number, payload: { title?: string; chapter_id?: number }) =>
    request<TopicDetail>(`/topics/${topicId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  saveFullTopic: (
    topicId: number,
    payload: { chapter_id: number; title: string; sections: FullSectionInput[] },
  ) =>
    request<TopicDetail>(`/topics/${topicId}/full`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteTopic: (topicId: number) =>
    request<void>(`/topics/${topicId}`, { method: 'DELETE' }),
  reorderTopics: (ordered_ids: number[]) =>
    request<TopicListItem[]>('/topics/reorder', {
      method: 'PUT',
      body: JSON.stringify({ ordered_ids }),
    }),

  deleteSection: (sectionId: number) =>
    request<void>(`/sections/${sectionId}`, { method: 'DELETE' }),
  reorderSections: (topicId: number, ordered_ids: number[]) =>
    request<SectionItem[]>(`/topics/${topicId}/sections/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ ordered_ids }),
    }),

  search: (query: string) =>
    request<SearchResponse>(`/search?q=${encodeURIComponent(query)}`),
};
