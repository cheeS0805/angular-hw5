import { Component } from '@angular/core';
import { CoursesHttpPage } from './pages/courses-http-page/courses-http-page';

@Component({
  selector: 'app-root',
  imports: [CoursesHttpPage],
  template: '<app-courses-http-page />',
})
export class App {}
