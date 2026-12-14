import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export const CHAPTERS_KEY = ['chapters'] as const;

export function useChapters() {
  return useQuery({
    queryKey: CHAPTERS_KEY,
    queryFn: api.getChapters,
  });
}

export function useCreateChapter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (title: string) => api.createChapter(title),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAPTERS_KEY }),
  });
}

export function useRenameChapter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ chapterId, title }: { chapterId: number; title: string }) =>
      api.renameChapter(chapterId, title),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAPTERS_KEY });
      qc.invalidateQueries({ queryKey: ['topics'] });
    },
  });
}

export function useDeleteChapter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (chapterId: number) => api.deleteChapter(chapterId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAPTERS_KEY });
      qc.invalidateQueries({ queryKey: ['topics'] });
    },
  });
}

export function useReorderChapters() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: number[]) => api.reorderChapters(orderedIds),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAPTERS_KEY }),
  });
}
