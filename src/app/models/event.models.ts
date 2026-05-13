export interface BaseEvent {
  id: string;
  title: string;
  description: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  tags: string[];
}

export interface MeetingEvent extends BaseEvent {
  type: 'meeting';
  location: string;
  attendees: string[];
  duration: number;
}

export interface TaskEvent extends BaseEvent {
  type: 'task';
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  assignee: string;
}

export interface ReminderEvent extends BaseEvent {
  type: 'reminder';
  repeatInterval?: 'daily' | 'weekly' | 'monthly';
  notifyBefore: number;
}

export type AppEvent = MeetingEvent | TaskEvent | ReminderEvent;

export type EventType = AppEvent['type'];

export type CreateEventData<T extends AppEvent> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;

export type UpdateEventData<T extends AppEvent> = Partial<Omit<T, 'id' | 'type' | 'createdAt'>>;

export type EventsByType = Record<EventType, AppEvent[]>;

export type ReadonlyEvent<T extends AppEvent> = Readonly<T>;

export type EventTypeMap<T extends EventType> = T extends 'meeting'
  ? MeetingEvent
  : T extends 'task'
  ? TaskEvent
  : T extends 'reminder'
  ? ReminderEvent
  : never;

export type OptionalEventFields<T extends AppEvent> = {
  [K in keyof T]: K extends 'id' | 'type' ? T[K] : T[K] | undefined;
};

export function isMeetingEvent(event: AppEvent): event is MeetingEvent {
  return event.type === 'meeting';
}

export function isTaskEvent(event: AppEvent): event is TaskEvent {
  return event.type === 'task';
}

export function isReminderEvent(event: AppEvent): event is ReminderEvent {
  return event.type === 'reminder';
}

export function findById<T extends { id: string }>(items: T[], id: string): T | undefined {
  return items.find(item => item.id === id);
}
