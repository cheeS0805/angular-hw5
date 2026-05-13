import { Injectable, signal } from '@angular/core';
import {
  AppEvent,
  CreateEventData,
  EventsByType,
  EventType,
  EventTypeMap,
  ReadonlyEvent,
  UpdateEventData,
  findById,
} from '../models/event.models';

@Injectable({ providedIn: 'root' })
export class EventManagerService {
  private readonly _events = signal<AppEvent[]>([]);

  add<T extends AppEvent>(data: CreateEventData<T>): T {
    if (!data.title || data.title.trim() === '') {
      throw new Error('Назва події не може бути порожньою');
    }
    if (!data.date) {
      throw new Error('Дата події є обов\'язковою');
    }
    const event = {
      ...data,
      id: this.generateId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as T;
    this._events.update(events => [...events, event]);
    return event;
  }

  remove(id: string): void {
    const index = this._events().findIndex(e => e.id === id);
    if (index === -1) {
      throw new Error(`Подію з id "${id}" не знайдено`);
    }
    this._events.update(events => events.filter(e => e.id !== id));
  }

  update<T extends AppEvent>(id: string, data: UpdateEventData<T>): T {
    const events = this._events();
    const index = events.findIndex(e => e.id === id);
    if (index === -1) {
      throw new Error(`Подію з id "${id}" не знайдено`);
    }
    const updated = { ...events[index], ...data, updatedAt: new Date() } as T;
    this._events.update(list => list.map(e => (e.id === id ? updated : e)));
    return updated;
  }

  getAll(): ReadonlyArray<ReadonlyEvent<AppEvent>> {
    return this._events().map(e => Object.freeze({ ...e }) as ReadonlyEvent<AppEvent>);
  }

  getByType<K extends EventType>(type: K): EventTypeMap<K>[] {
    return this._events().filter(e => e.type === type) as EventTypeMap<K>[];
  }

  filter(predicate: (event: AppEvent) => boolean): AppEvent[] {
    return this._events().filter(predicate);
  }

  groupByType(): EventsByType {
    return this._events().reduce(
      (acc, event) => {
        acc[event.type].push(event);
        return acc;
      },
      { meeting: [], task: [], reminder: [] } as EventsByType,
    );
  }

  findById<T extends AppEvent>(id: string): T | undefined {
    return findById(this._events(), id) as T | undefined;
  }

  private generateId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}
