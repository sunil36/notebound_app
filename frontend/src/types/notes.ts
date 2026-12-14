export type CodeLanguage = 'python' | 'jsx' | 'php' | 'sql';

export interface ChapterTopicBrief {
  id: number;
  chapter_id: number;
  title: string;
  position: number;
  section_count: number;
}

export interface ChapterSummary {
  id: number;
  title: string;
  position: number;
  topic_count: number;
  topics: ChapterTopicBrief[];
  created_at: string;
  updated_at: string;
}

export interface SectionItem {
  id: number;
  topic_id: number;
  header: string;
  note_text: string;
  code: string | null;
  code_language: CodeLanguage | null;
  example: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface SectionDraft {
  clientKey: string;
  id?: number;
  header: string;
  note_text: string;
  showCode: boolean;
  code: string;
  code_language: CodeLanguage;
  showExample: boolean;
  example: string;
}

export interface TopicListItem {
  id: number;
  chapter_id: number;
  title: string;
  position: number;
  section_count: number;
  chapter_title: string;
  chapter_position: number;
  created_at: string;
  updated_at: string;
}

export interface TopicDetail extends TopicListItem {
  sections: SectionItem[];
}

export type MatchField = 'chapter' | 'topic' | 'header' | 'note' | 'code' | 'example';

export interface SearchMatch {
  chapter_id: number;
  chapter_title: string;
  chapter_position: number;
  topic_id: number | null;
  topic_title: string | null;
  section_id: number | null;
  section_header: string | null;
  match_field: MatchField;
  snippet: string;
}

export interface SearchResponse {
  query: string;
  total: number;
  results: SearchMatch[];
}
