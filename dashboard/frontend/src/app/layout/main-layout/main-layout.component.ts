import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Observable, catchError, filter, of } from 'rxjs';

import { DashboardApiService } from '../../core/services/dashboard-api.service';
import { SystemHealth } from '../../core/models/system-health.model';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <div class="app-shell">
      <app-sidebar [health]="health$ | async"></app-sidebar>
      <div class="content-shell">
        <app-topbar [pageTitle]="pageTitle" [onRefresh]="onRefresh.bind(this)"></app-topbar>
        <main class="content-area">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [
    `
      .app-shell {
        display: flex;
        min-height: 100vh;
        background: var(--bg);
        color: var(--text);
        align-items: stretch;
      }

      .content-shell {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
      }

      .content-area {
        padding: 1.5rem 1.75rem 2rem;
        max-width: 1600px;
        width: 100%;
      }
    `,
  ],
})
export class MainLayoutComponent implements OnInit {
  pageTitle = 'Overview';
  health$?: Observable<SystemHealth>;

  constructor(
    private readonly api: DashboardApiService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly title: Title,
  ) {}

  ngOnInit(): void {
    this.health$ = this.loadHealth();
    this.updateTitle();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.updateTitle());
  }

  private loadHealth(): Observable<SystemHealth> {
    // the backend answers 500 with a health body when DefectDojo is down: show it instead of nothing
    return this.api.systemHealth().pipe(catchError((error) => of(error?.error as SystemHealth)));
  }

  private updateTitle(): void {
    let child = this.route.firstChild;
    while (child?.firstChild) child = child.firstChild;
    this.pageTitle = child?.snapshot.data?.['title'] || 'Overview';
    this.title.setTitle(`${this.pageTitle} · VOC`);
  }

  onRefresh(): void {
    this.health$ = this.loadHealth();
  }
}
