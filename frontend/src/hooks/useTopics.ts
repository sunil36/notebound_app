import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type FullSectionInput } from '../lib/api';
import { CHAPTERS_KEY } from './useChapters';

export const TOPICS_KEY = ['topics'] as const;

export function useTopics() {
  return useQuery({
    queryKey: TOPICS_KEY,
    queryFn: () => api.getTopics(),
  });
}

export function useTopic(topicId: number | undefined) {
  return useQuery({
    queryKey: ['topic', topicId],
    queryFn: () => api.getTopic(topicId!),
    enabled: typeof topicId === 'number' && !Number.isNaN(topicId),
  });
}

export function useCreateTopicWithSections() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      chapter_id: number;
      title: string;
      sections: FullSectionInput[];
    }) => {
      const created = await api.createTopic(payload.chapter_id, payload.title);
      if (payload.sections.length === 0) return created;
      return api.saveFullTopic(created.id, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAPTERS_KEY });
      qc.invalidateQueries({ queryKey: TOPICS_KEY });
    },
  });
}

export function useSaveFullTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      topicId,
      payload,
    }: {
      topicId: number;
      payload: { chapter_id: number; title: string; sections: FullSectionInput[] };
    }) => api.saveFullTopic(topicId, payload),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: CHAPTERS_KEY });
      qc.invalidateQueries({ queryKey: TOPICS_KEY });
      qc.invalidateQueries({ queryKey: ['topic', variables.topicId] });
    },
  });
}

export function useDeleteTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (topicId: number) => api.deleteTopic(topicId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAPTERS_KEY });
      qc.invalidateQueries({ queryKey: TOPICS_KEY });
    },
  });
}

export function useReorderTopics() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: number[]) => api.reorderTopics(orderedIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAPTERS_KEY });
      qc.invalidateQueries({ queryKey: TOPICS_KEY });
    },
  });
}

export function useDeleteSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sectionId }: { sectionId: number; topicId: number }) =>
      api.deleteSection(sectionId),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['topic', variables.topicId] });
      qc.invalidateQueries({ queryKey: CHAPTERS_KEY });
      qc.invalidateQueries({ queryKey: TOPICS_KEY });
    },
  });
}

export function useReorderSections() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ topicId, orderedIds }: { topicId: number; orderedIds: number[] }) =>
      api.reorderSections(topicId, orderedIds),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['topic', variables.topicId] });
    },
  });
}
