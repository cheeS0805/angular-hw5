import { Component, OnInit, inject, signal } from '@angular/core';
import { NgClass, NgFor, NgIf } from '@angular/common';
import { CoursesService } from '../../services/courses.service';
import { Course } from '../../models/course.model';

@Component({
  selector: 'app-courses-http-page',
  imports: [NgFor, NgIf, NgClass],
  templateUrl: './courses-http-page.html',
  styleUrl: './courses-http-page.scss',
})
export class CoursesHttpPage implements OnInit {
  private readonly coursesService = inject(CoursesService);

  courses = signal<Course[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadCourses();
  }

  loadCourses(): void {
    this.loading.set(true);
    this.error.set(null);
    this.courses.set([]);

    this.coursesService.getCourses().subscribe({
      next: (data) => {
        this.courses.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(
          'Не вдалось завантажити курси. Перевірте, чи запущено json-server на порту 3000.',
        );
        this.loading.set(false);
      },
    });
  }

  getCategoryColor(category: string): string {
    const map: Record<string, string> = {
      Frontend: 'badge--frontend',
      Backend: 'badge--backend',
      Programming: 'badge--programming',
    };
    return map[category] ?? 'badge--default';
  }
}
