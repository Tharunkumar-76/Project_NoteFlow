export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

export interface User {
  id: number;
  user_id: string;
  email?: string;
  name: string;
  role: UserRole;
  department?: string;
  reputation_points: number;
  avatar_url?: string;
  created_at: string;
}

export interface Subject {
  id: number;
  course_code: string;
  section: string;
  name: string;
  department: string;
  semester?: number;
  faculty_id: number;
  faculty_name?: string;
}

export interface Enrollment {
  id: number;
  student_id: number;
  subject_id: number;
  enrolled_at: string;
}

export interface Note {
  id: number;
  title: string;
  description?: string;
  file_url: string;
  subject_id: number;
  uploaded_by: number;
  page_count: number;
  created_at: string;
  // Joined fields
  course_code?: string;
  subject_name?: string;
  uploader_name?: string;
  semester?: number;
}

export interface Video {
  id: number;
  title: string;
  description?: string;
  youtube_url: string;
  youtube_id: string;
  video_type: 'SINGLE' | 'PLAYLIST';
  thumbnail_url?: string;
  subject_id: number;
  note_id?: number;
  uploaded_by: number;
  created_at: string;
  // Joined
  course_code?: string;
  subject_name?: string;
  uploader_name?: string;
}

export interface NoteChunk {
  id: number;
  note_id: number;
  chunk_index: number;
  content: string;
}

export interface NoteEmbedding {
  id: number;
  chunk_id: number;
  subject_id: number;
  embedding: number[];
}

export interface Doubt {
  id: number;
  question: string;
  subject_id: number;
  asked_by: number;
  created_at: string;
  // Joined
  asker_name?: string;
  course_code?: string;
  answers?: DoubtAnswer[];
}

export interface DoubtAnswer {
  id: number;
  doubt_id: number;
  answer: string;
  is_ai_generated: boolean;
  context_chunks?: number[];
  answered_by?: number;
  upvotes: number;
  created_at: string;
  answerer_name?: string;
}

export interface Idea {
  id: number;
  title: string;
  content: string;
  author_id: number;
  tags?: string[];
  upvotes: number;
  created_at: string;
  // Joined
  author_name?: string;
  author_avatar?: string;
  user_vote?: 'UP' | 'DOWN' | null;
}

export interface ReputationLog {
  id: number;
  user_id: number;
  points: number;
  reason: string;
  created_at: string;
}

export interface SessionUser {
  id: number;
  user_id: string;
  email?: string;
  name: string;
  role: UserRole;
  department?: string;
  reputation_points: number;
  avatar_url?: string | null;
}
