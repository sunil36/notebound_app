const CHAPTER_COLORS = ['#FF9B66', '#C8EE52', '#8CCBFF', '#FFADCF'] as const;

export function getChapterColor(index: number): string {
  const safeIndex = Math.max(0, index);
  return CHAPTER_COLORS[safeIndex % CHAPTER_COLORS.length];
}

export function formatChapterNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}
