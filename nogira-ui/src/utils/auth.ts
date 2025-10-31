// Auto-logout when token expires
export function setupAuthInterceptor() {
  // Intercept all fetch requests globally to attach Authorization and handle 401/403
  const originalFetch = window.fetch;

  window.fetch = async function(input: RequestInfo | URL, init?: RequestInit) {
    // Clone init and inject Authorization header if token exists
    const token = localStorage.getItem('token');
    let nextInit: RequestInit = init ? { ...init } : {};
    nextInit.headers = new Headers(init?.headers || {});
    if (token && !(nextInit.headers as Headers).has('Authorization')) {
      (nextInit.headers as Headers).set('Authorization', `Bearer ${token}`);
    }

    // Rewrite absolute localhost API/UI calls to runtime base (env-driven)
    try {
      const apiBase = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const uiOrigin = window.location.origin;
      const toUrlString = (req: RequestInfo | URL) => (typeof req === 'string' ? req : req.toString());
      const originalUrl = toUrlString(input);

      // Only process absolute URLs; leave relative paths intact
      if (/^https?:\/\//i.test(originalUrl)) {
        const parsed = new URL(originalUrl);
        if (parsed.hostname === 'localhost') {
          // Decide target origin based on path namespace
          const isApi = parsed.pathname.startsWith('/api/');
          const targetOrigin = isApi && apiBase ? apiBase : uiOrigin;
          const rebuilt = targetOrigin.replace(/\/$/, '') + parsed.pathname + parsed.search + parsed.hash;
          input = rebuilt;
        }
      }
    } catch (_) {
      // noop: if parsing fails, proceed with original request
    }

    const response = await originalFetch(input, nextInit);

    // If unauthorized, logout; if forbidden, go to /forbidden
    const url = typeof input === 'string' ? input : input.toString();
    if (response.status === 401) {
      if (!url.includes('/api/auth/login') && !url.includes('/api/auth/register') && !url.includes('/api/auth/activate')) {
        console.log('Token expired or invalid, logging out...');
        localStorage.removeItem('token');
        sessionStorage.removeItem('currentUser');
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
      }
    } else if (response.status === 403) {
      // Do not logout; redirect to forbidden
      if (!window.location.pathname.startsWith('/forbidden')) {
        window.location.href = '/forbidden';
      }
    }

    return response;
  };
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return !!localStorage.getItem('token');
}

// Get current user from session
export function getCurrentUser(): any {
  const userStr = sessionStorage.getItem('currentUser');
  return userStr ? JSON.parse(userStr) : null;
}

// Logout user
export function logout() {
  localStorage.removeItem('token');
  sessionStorage.removeItem('currentUser');
  window.location.href = '/login';
}

// Get token from localStorage
export function getToken(): string | null {
  return localStorage.getItem('token');
}

