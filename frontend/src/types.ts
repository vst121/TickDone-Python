export interface Todo {
  id: number;
  title: string;
  description: string | null;
  is_completed: boolean;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  is_overdue: boolean;
}

export interface TodoCreatePayload {
  title: string;
  description?: string | null;
  due_date?: string | null;
}

export interface TodoUpdatePayload {
  title?: string;
  description?: string | null;
  is_completed?: boolean;
  due_date?: string | null;
}

export type FilterStatus = 'all' | 'active' | 'completed' | 'overdue';
