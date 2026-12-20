export interface User {
  id: string;
  full_name: string;
  email: string;
  bio: string;
  timezone: string;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export type ThemeId =
  | 'lavender-dream'
  | 'midnight-purple'
  | 'ocean-blue'
  | 'blush-pink'
  | 'dark-mode'
  | 'fresh-green'
  | 'sunset-peach'
  | 'nordic-slate';

export type ColorMode = 'light' | 'dark';

export interface UserPreferences {
  theme: ThemeId;
  color_mode: ColorMode;
  notifications_enabled: boolean;
  reminder_sound: boolean;
  default_snooze_minutes: number;
  daily_summary_enabled: boolean;
  private_mode: boolean;
  dashboard_layout: string[];
  ai_provider?: string | null;
  ai_model?: string | null;
  ai_base_url?: string | null;
  has_user_ai_key?: boolean;
}

export type Priority = 'high' | 'medium' | 'low';

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string;
  due_date: string | null;
  due_time: string | null;
  priority: Priority;
  category: string;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  is_pinned: boolean;
  note_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarEvent {
  notification_offsets?: number[];
  id: string;
  user_id: string;
  title: string;
  description: string;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  category: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface RoadmapSubtask {
  id: string;
  topic_id: string;
  title: string;
  is_completed: boolean;
  completed_at: string | null;
  order_index: number;
}

export interface RoadmapTopic {
  id: string;
  roadmap_id: string;
  title: string;
  description: string;
  learning_notes: string;
  target_date: string | null;
  is_completed: boolean;
  completed_at: string | null;
  order_index: number;
  subtasks: RoadmapSubtask[];
}

export interface Roadmap {
  id: string;
  user_id: string;
  title: string;
  category: string;
  description: string;
  target_date: string | null;
  topics: RoadmapTopic[];
  completedTopics: number;
  totalTopics: number;
  progressPercent: number;
  created_at: string;
  updated_at: string;
}

export interface RoadmapTemplate {
  key: string;
  title: string;
  category: string;
  description: string;
  topics: Array<{ title: string; description: string; subtasks: string[] }>;
}

export interface Reminder {
  id: string;
  user_id: string;
  title: string;
  description: string;
  reminder_type: 'task' | 'event' | 'study' | 'custom';
  linked_task_id: string | null;
  linked_event_id: string | null;
  remind_date: string;
  remind_time: string;
  recurrence: 'once' | 'daily' | 'weekly' | 'monthly' | 'custom_weekdays';
  weekdays: number[];
  is_completed: boolean;
  snoozed_until: string | null;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  reminder_time: string | null;
  frequency: 'daily' | 'weekdays';
  weekdays: number[];
  status: 'active' | 'paused';
  completedToday: boolean;
  isScheduledToday: boolean;
  currentStreak: number;
  bestStreak: number;
  weeklyProgress: number;
  monthlyProgress: number;
  weeklyDates: Array<{ date: string; completed: boolean; scheduled: boolean }>;
  created_at: string;
  updated_at: string;
}

export interface ChatConversation {
  id: string;
  user_id: string;
  assistant_type: 'general' | 'motivation';
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface DashboardSummary {
  date: string;
  tasks: {
    total: number;
    completed: number;
    pending: number;
    highPriorityPending: Task[];
  };
  habits: {
    todaysHabits: Array<Habit>;
    doneToday: number;
    totalToday: number;
  };
  upcomingEvents: CalendarEvent[];
  upcomingReminders: Reminder[];
  roadmaps: {
    items: Array<{
      id: string;
      title: string;
      category: string;
      totalTopics: number;
      completedTopics: number;
      progressPercent: number;
    }>;
    overallProgress: number;
    completedTopics: number;
    totalTopics: number;
  };
  productivityPercent: number;
  weeklyActivity: Array<{
    date: string;
    label: string;
    tasksCompleted: number;
    habitsCompleted: number;
    learningPoints: number;
  }>;
  weeklyHighlights: {
    tasksDone: number;
    habitsDone: number;
    learningTopicsDone: number;
  };
}
