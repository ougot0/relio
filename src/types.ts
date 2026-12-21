export type Role = 'dirigeant' | 'responsable' | 'employe';
export type TaskStatus = 'a_faire' | 'en_cours' | 'terminee';
export type TaskPriority = 'basse' | 'normale' | 'haute' | 'urgente';

export interface Profile { id: string; first_name: string; last_name: string; avatar_path: string | null }
export interface Company {
  id: string; name: string; logo_path: string | null; trades: string[]; owner_id: string;
  plan: string; subscription_status: string; trial_ends_at: string; max_members: number;
}
export interface Membership { company_id: string; user_id: string; role: Role; permissions: Record<string, boolean> }
export interface Channel { id: string; company_id: string; name: string; trade: string | null; is_general: boolean }
export interface Message {
  id: string; company_id: string; channel_id: string; author_id: string; kind: 'text' | 'voice' | 'image' | 'file';
  body: string; attachment_path: string | null; attachment_name: string | null; reply_to: string | null;
  pinned: boolean; created_at: string;
}
export interface Attachment { path: string; name: string; mime?: string }
export interface LibraryContent {
  text?: string;
  fields?: Record<string, string>;
  ingredients?: { name: string; qty: string; unit: string }[];
  steps?: string[];
  checklist?: { label: string; done?: boolean }[];
  allergens?: string[];
  emoji?: string;
  photos?: string[];
  attachments?: Attachment[];
}
export interface LibraryItem {
  id: string; company_id: string; category: string; title: string; content: LibraryContent;
  version: number; updated_by: string | null; updated_at: string; created_by: string;
}
export interface LibraryVersion {
  id: string; item_id: string; version: number; title: string; content: LibraryContent;
  edited_by: string | null; important: boolean; note: string | null; created_at: string;
}
export interface Task {
  id: string; company_id: string; title: string; description: string; priority: TaskPriority; status: TaskStatus;
  due_at: string | null; assignee_id: string | null; attachments: Attachment[]; created_by: string; created_at: string;
}
export interface Handover { id: string; company_id: string; author_id: string; shift: string; body: string; created_at: string }
