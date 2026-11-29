import { Routes } from '@angular/router';

import { AiAnalysisPageComponent } from './features/ai-analysis/ai-analysis-page.component';
import { AnalyticsPageComponent } from './features/analytics/analytics-page.component';
import { AssetsPageComponent } from './features/assets/assets-page.component';
import { FindingDetailsPageComponent } from './features/finding-details/finding-details-page.component';
import { FindingsPageComponent } from './features/findings/findings-page.component';
import { OverviewPageComponent } from './features/overview/overview-page.component';
import { ReportsPageComponent } from './features/reports/reports-page.component';
import { ScansPageComponent } from './features/scans/scans-page.component';
import { SettingsPageComponent } from './features/settings/settings-page.component';

export const routes: Routes = [
  { path: '', redirectTo: '/overview', pathMatch: 'full' },
  { path: 'overview', component: OverviewPageComponent },
  { path: 'findings', component: FindingsPageComponent },
  { path: 'findings/:id', component: FindingDetailsPageComponent },
  { path: 'scans', component: ScansPageComponent },
  { path: 'ai-analysis', component: AiAnalysisPageComponent },
  { path: 'assets', component: AssetsPageComponent },
  { path: 'analytics', component: AnalyticsPageComponent },
  { path: 'reports', component: ReportsPageComponent },
  { path: 'settings', component: SettingsPageComponent },
];
