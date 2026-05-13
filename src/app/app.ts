import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AppEvent,
  EventType,
  MeetingEvent,
  ReminderEvent,
  TaskEvent,
  isMeetingEvent,
  isReminderEvent,
  isTaskEvent,
} from './models/event.models';
import { EventManagerService } from './services/event-manager.service';

interface EventFormState {
  type: EventType;
  title: string;
  description: string;
  date: string;
  tags: string;
  location: string;
  attendees: string;
  duration: number;
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  assignee: string;
  repeatInterval: '' | 'daily' | 'weekly' | 'monthly';
  notifyBefore: number;
}

const defaultForm = (): EventFormState => ({
  type: 'meeting',
  title: '',
  description: '',
  date: '',
  tags: '',
  location: '',
  attendees: '',
  duration: 60,
  priority: 'medium',
  completed: false,
  assignee: '',
  repeatInterval: '',
  notifyBefore: 30,
});

@Component({
  selector: 'app-root',
  imports: [DatePipe, NgClass, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly manager = inject(EventManagerService);

  activeFilter = signal<EventType | 'all'>('all');
  errorLog = signal<string[]>([]);
  formVisible = signal(false);
  formMode = signal<'add' | 'edit'>('add');
  editingId = signal<string | null>(null);
  formError = signal<string | null>(null);
  formData: EventFormState = defaultForm();

  filteredEvents = computed((): AppEvent[] => {
    const filter = this.activeFilter();
    if (filter === 'all') return [...this.manager.getAll()];
    return this.manager.getByType(filter);
  });

  allEvents = computed(() => [...this.manager.getAll()]);
  groupedEvents = computed(() => this.manager.groupByType());

  highPriorityTasks = computed(() =>
    this.manager.filter(e => isTaskEvent(e) && e.priority === 'high'),
  );

  completedTasks = computed(() =>
    this.manager.filter(e => isTaskEvent(e) && e.completed),
  );

  upcomingMeetings = computed(() =>
    this.manager.filter(e => isMeetingEvent(e) && new Date(e.date) >= new Date()),
  );

  repeatingReminders = computed(() =>
    this.manager.filter(e => isReminderEvent(e) && !!e.repeatInterval),
  );

  stats = computed(() => ({
    total: this.allEvents().length,
    meetings: this.groupedEvents().meeting.length,
    tasks: this.groupedEvents().task.length,
    reminders: this.groupedEvents().reminder.length,
  }));

  isMeetingEvent = isMeetingEvent;
  isTaskEvent = isTaskEvent;
  isReminderEvent = isReminderEvent;

  ngOnInit(): void {
    this.seedEvents();
    this.demoErrorHandling();
  }

  setFilter(filter: EventType | 'all'): void {
    this.activeFilter.set(filter);
  }

  openAddForm(): void {
    this.formData = defaultForm();
    this.formMode.set('add');
    this.editingId.set(null);
    this.formError.set(null);
    this.formVisible.set(true);
  }

  openEditForm(event: AppEvent): void {
    const date = new Date(event.date).toISOString().slice(0, 16);
    this.formData = {
      type: event.type,
      title: event.title,
      description: event.description,
      date,
      tags: event.tags.join(', '),
      location: isMeetingEvent(event) ? event.location : '',
      attendees: isMeetingEvent(event) ? event.attendees.join(', ') : '',
      duration: isMeetingEvent(event) ? event.duration : 60,
      priority: isTaskEvent(event) ? event.priority : 'medium',
      completed: isTaskEvent(event) ? event.completed : false,
      assignee: isTaskEvent(event) ? event.assignee : '',
      repeatInterval: isReminderEvent(event) ? (event.repeatInterval ?? '') : '',
      notifyBefore: isReminderEvent(event) ? event.notifyBefore : 30,
    };
    this.formMode.set('edit');
    this.editingId.set(event.id);
    this.formError.set(null);
    this.formVisible.set(true);
  }

  closeForm(): void {
    this.formVisible.set(false);
    this.formError.set(null);
  }

  saveForm(): void {
    this.formError.set(null);
    const tags = this.formData.tags.split(',').map(t => t.trim()).filter(Boolean);
    const date = new Date(this.formData.date);
    try {
      if (this.formMode() === 'add') {
        this.addEvent(tags, date);
      } else {
        this.updateEvent(tags, date);
      }
      this.closeForm();
    } catch (e) {
      this.formError.set((e as Error).message);
    }
  }

  deleteEvent(id: string): void {
    if (!confirm('Видалити цю подію?')) return;
    try {
      this.manager.remove(id);
    } catch (e) {
      console.error(e);
    }
  }

  setFormType(type: EventType): void {
    this.formData = { ...this.formData, type };
  }

  private addEvent(tags: string[], date: Date): void {
    const base = { title: this.formData.title, description: this.formData.description, date, tags };
    switch (this.formData.type) {
      case 'meeting':
        this.manager.add<MeetingEvent>({
          ...base, type: 'meeting',
          location: this.formData.location,
          attendees: this.formData.attendees.split(',').map(a => a.trim()).filter(Boolean),
          duration: this.formData.duration,
        });
        break;
      case 'task':
        this.manager.add<TaskEvent>({
          ...base, type: 'task',
          priority: this.formData.priority,
          completed: this.formData.completed,
          assignee: this.formData.assignee,
        });
        break;
      case 'reminder':
        this.manager.add<ReminderEvent>({
          ...base, type: 'reminder',
          repeatInterval: this.formData.repeatInterval || undefined,
          notifyBefore: this.formData.notifyBefore,
        });
        break;
    }
  }

  private updateEvent(tags: string[], date: Date): void {
    const id = this.editingId()!;
    const base = { title: this.formData.title, description: this.formData.description, date, tags };
    switch (this.formData.type) {
      case 'meeting':
        this.manager.update<MeetingEvent>(id, {
          ...base,
          location: this.formData.location,
          attendees: this.formData.attendees.split(',').map(a => a.trim()).filter(Boolean),
          duration: this.formData.duration,
        });
        break;
      case 'task':
        this.manager.update<TaskEvent>(id, {
          ...base,
          priority: this.formData.priority,
          completed: this.formData.completed,
          assignee: this.formData.assignee,
        });
        break;
      case 'reminder':
        this.manager.update<ReminderEvent>(id, {
          ...base,
          repeatInterval: this.formData.repeatInterval || undefined,
          notifyBefore: this.formData.notifyBefore,
        });
        break;
    }
  }

  private seedEvents(): void {
    this.manager.add<MeetingEvent>({
      type: 'meeting',
      title: 'Планування спринту Q3',
      description: 'Щотижнева нарада команди для планування наступного спринту розробки',
      date: new Date('2026-05-20T10:00:00'),
      location: 'Конференц-зал A',
      attendees: ['Олексій Коваль', 'Марія Петренко', 'Іван Сидоренко'],
      duration: 90,
      tags: ['agile', 'planning', 'sprint'],
    });

    this.manager.add<MeetingEvent>({
      type: 'meeting',
      title: 'Демо продукту для клієнта',
      description: 'Презентація нових можливостей платформи замовнику',
      date: new Date('2026-05-25T14:00:00'),
      location: 'Zoom – посилання у листі',
      attendees: ['Наталія Бондар', 'Сергій Ткач', 'Олена Мороз'],
      duration: 60,
      tags: ['demo', 'client', 'presentation'],
    });

    this.manager.add<MeetingEvent>({
      type: 'meeting',
      title: 'Ретроспектива спринту',
      description: 'Аналіз завершеного спринту та обговорення покращень',
      date: new Date('2026-06-01T16:00:00'),
      location: 'Переговорна B',
      attendees: ['Вся команда розробки'],
      duration: 45,
      tags: ['retrospective', 'agile'],
    });

    this.manager.add<TaskEvent>({
      type: 'task',
      title: 'Реалізувати авторизацію через JWT',
      description: 'Додати підтримку JWT-токенів для захисту API-ендпоінтів',
      date: new Date('2026-05-18T09:00:00'),
      priority: 'high',
      completed: false,
      assignee: 'Олексій Коваль',
      tags: ['security', 'backend', 'jwt'],
    });

    this.manager.add<TaskEvent>({
      type: 'task',
      title: 'Написати unit-тести для EventManager',
      description: 'Покрити тестами всі методи класу EventManager з валідацією',
      date: new Date('2026-05-22T12:00:00'),
      priority: 'medium',
      completed: true,
      assignee: 'Марія Петренко',
      tags: ['testing', 'quality'],
    });

    this.manager.add<TaskEvent>({
      type: 'task',
      title: 'Оптимізувати SQL-запити звітів',
      description: 'Виявлені повільні запити у модулі аналітики — потрібна оптимізація індексів',
      date: new Date('2026-05-30T11:00:00'),
      priority: 'high',
      completed: false,
      assignee: 'Іван Сидоренко',
      tags: ['performance', 'database'],
    });

    this.manager.add<TaskEvent>({
      type: 'task',
      title: 'Оновити документацію API',
      description: 'Синхронізувати Swagger-документацію з останніми змінами ендпоінтів',
      date: new Date('2026-06-05T15:00:00'),
      priority: 'low',
      completed: false,
      assignee: 'Наталія Бондар',
      tags: ['documentation', 'api'],
    });

    this.manager.add<ReminderEvent>({
      type: 'reminder',
      title: 'Щотижневий backup бази даних',
      description: 'Автоматичне нагадування про резервне копіювання виробничої БД',
      date: new Date('2026-05-17T23:00:00'),
      repeatInterval: 'weekly',
      notifyBefore: 60,
      tags: ['backup', 'infrastructure'],
    });

    this.manager.add<ReminderEvent>({
      type: 'reminder',
      title: 'Оплатити хмарні сервіси',
      description: 'Термін оплати підписки AWS та GitHub Actions закінчується',
      date: new Date('2026-05-31T09:00:00'),
      notifyBefore: 1440,
      tags: ['billing', 'cloud'],
    });

    this.manager.add<ReminderEvent>({
      type: 'reminder',
      title: 'Щоденний standup',
      description: 'Нагадування про щоденну синхронізацію команди о 9:30',
      date: new Date('2026-05-14T09:15:00'),
      repeatInterval: 'daily',
      notifyBefore: 15,
      tags: ['standup', 'team'],
    });

    const events = this.manager.getAll();
    if (events.length > 0) {
      this.manager.update<MeetingEvent>(events[0].id, { title: 'Планування спринту Q3 (оновлено)' });
    }
  }

  private demoErrorHandling(): void {
    const errors: string[] = [];

    try {
      this.manager.remove('nonexistent-id');
    } catch (e) {
      errors.push(`remove: ${(e as Error).message}`);
    }

    try {
      this.manager.update('nonexistent-id', { title: 'Test' });
    } catch (e) {
      errors.push(`update: ${(e as Error).message}`);
    }

    try {
      this.manager.add<TaskEvent>({
        type: 'task', title: '', description: '',
        date: new Date(), priority: 'low', completed: false, assignee: '', tags: [],
      });
    } catch (e) {
      errors.push(`add (empty title): ${(e as Error).message}`);
    }

    this.errorLog.set(errors);
  }
}
