import { Component } from '@angular/core';
import { LayoutShell } from './shell/layout-shell';

@Component({
  imports: [LayoutShell],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
