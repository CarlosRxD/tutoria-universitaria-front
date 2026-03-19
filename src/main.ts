import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter }        from '@angular/router';
import {provideHttpClient, withFetch} from '@angular/common/http';

import { AppComponent }  from '@app/app.component';
import { appRoutes }        from './app/app.routes';
import {provideAnimations} from '@angular/platform-browser/animations';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(appRoutes),
    provideHttpClient(withFetch()),
    provideAnimations()
  ]
}).catch(err => console.error(err));
