import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: '',
    title: 'Photo Scanner',
    loadComponent: () =>
      import('./pages/scan/scan-page.component').then(
        (m) => m.ScanPageComponent,
      ),
  },
  { path: '**', redirectTo: '' },
];
