import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Observable, filter } from 'rxjs';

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
      <app-sidebar></app-sidebar>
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
        background: #020817;
        color: #e2e8f0;
      }

      .content-shell {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
      }

      .content-area {
        padding: 1.2rem;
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
  ) {}

  ngOnInit(): void {
    this.health$ = this.api.systemHealth();
    this.updateTitle();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.updateTitle());
  }

  private updateTitle(): void {
    let child = this.route.firstChild;
    while (child?.firstChild) child = child.firstChild;
    this.pageTitle = child?.snapshot.data?.['title'] || 'Overview';
  }

  onRefresh(): void {
    this.health$ = this.api.systemHealth();
  }
}
