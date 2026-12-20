import { Component } from '@angular/core';

// The Auth0 SDK processes the authorization response exactly once.
// This route prevents Angular's wildcard redirect from replacing the callback URL.
@Component({selector:'app-auth-callback',standalone:true,
  template:'<main style="padding:2rem;text-align:center"><p role="status">Finishing sign-in...</p></main>'})
export class AuthCallbackComponent {}
