import { createRouter, effect, flushEffects } from '../tui/index.js';
import type { Route } from '../tui/index.js';

// ─────────────────────────────────────────────
//  Phase 14 — routing (v1.10.4)
//
//  The two properties worth pinning are the ones that are invisible until
//  they break: a route cannot be shadowed by the order it was declared in,
//  and a guard's redirect cannot loop forever. The rest is history
//  bookkeeping, which is easy to get subtly wrong — pushing from the middle
//  of the stack has to drop what was ahead, and a guard has to be able to
//  refuse a `back()` as readily as a `push()`.
// ─────────────────────────────────────────────

const routes: Route<{ title: string }>[] = [
  { path: '/', name: 'home', meta: { title: 'Dashboard' } },
  { path: '/users/:id', name: 'user', meta: { title: 'User' } },
  { path: '/users/new', name: 'new-user', meta: { title: 'New user' } },
  { path: '/files/*rest', name: 'file', meta: { title: 'File' } },
  { path: '/settings/profile', name: 'profile', meta: { title: 'Profile' } },
];

describe('createRouter — matching (v1.10.4)', () => {
  it('lands on the first route as declared, not as ranked', () => {
    // `/users/new` is the most specific pattern, so a router that used the
    // ranked head would start there instead of at home.
    const router = createRouter(routes);
    expect(router.current.get()?.route.name).toBe('home');
  });

  it('matches a static route', () => {
    const router = createRouter(routes);
    expect(router.push('/settings/profile')).toBe(true);
    expect(router.current.get()?.route.name).toBe('profile');
  });

  it('prefers a static segment over a parameter, whatever the order', () => {
    const router = createRouter(routes);
    router.push('/users/new');
    expect(router.current.get()?.route.name).toBe('new-user');
  });

  it('prefers it the other way round too', () => {
    const reversed = createRouter([...routes].reverse());
    reversed.push('/users/new');
    expect(reversed.current.get()?.route.name).toBe('new-user');
  });

  it('captures a parameter', () => {
    const router = createRouter(routes);
    router.push('/users/42');
    expect(router.current.get()?.params).toEqual({ id: '42' });
    expect(router.current.get()?.route.name).toBe('user');
  });

  it('captures a catch-all with its slashes', () => {
    const router = createRouter(routes);
    router.push('/files/a/b/c.txt');
    expect(router.current.get()?.params).toEqual({ rest: 'a/b/c.txt' });
  });

  it('lets a catch-all match nothing at all', () => {
    const router = createRouter(routes);
    router.push('/files');
    expect(router.current.get()?.params).toEqual({ rest: '' });
  });

  it('names an unnamed catch-all "rest"', () => {
    const router = createRouter([{ path: '/x/*' }]);
    router.push('/x/y/z');
    expect(router.current.get()?.params).toEqual({ rest: 'y/z' });
  });

  it('parses a query string', () => {
    const router = createRouter(routes);
    router.push('/users/7?tab=logs&q=a%20b');
    expect(router.current.get()?.query).toEqual({ tab: 'logs', q: 'a b' });
    expect(router.current.get()?.pathname).toBe('/users/7');
    expect(router.current.get()?.path).toBe('/users/7?tab=logs&q=a%20b');
  });

  it('treats a bare query key as a flag with an empty value', () => {
    const router = createRouter(routes);
    router.push('/?verbose');
    expect(router.current.get()?.query).toEqual({ verbose: '' });
  });

  it('decodes a plus as a space in the query', () => {
    const router = createRouter(routes);
    router.push('/?q=a+b');
    expect(router.current.get()?.query).toEqual({ q: 'a b' });
  });

  it('ignores empty query pairs and a nameless one', () => {
    const router = createRouter(routes);
    router.push('/?&=x&a=1');
    expect(router.current.get()?.query).toEqual({ a: '1' });
  });

  it('drops a hash fragment', () => {
    const router = createRouter(routes);
    router.push('/users/3#section');
    expect(router.current.get()?.params).toEqual({ id: '3' });
  });

  it('percent-decodes a parameter', () => {
    const router = createRouter(routes);
    router.push('/users/a%20b');
    expect(router.current.get()?.params).toEqual({ id: 'a b' });
  });

  it('keeps malformed percent-encoding rather than throwing', () => {
    const router = createRouter(routes);
    expect(router.push('/users/%')).toBe(true);
    expect(router.current.get()?.params).toEqual({ id: '%' });
  });

  it('ignores a trailing slash', () => {
    const router = createRouter(routes);
    router.push('/settings/profile/');
    expect(router.current.get()?.route.name).toBe('profile');
  });

  it('refuses a path nothing matches', () => {
    const router = createRouter(routes);
    expect(router.push('/nope/nope/nope')).toBe(false);
    expect(router.current.get()?.route.name).toBe('home');
  });

  it('resolves without navigating', () => {
    const router = createRouter(routes);
    expect(router.resolve('/users/9')?.params).toEqual({ id: '9' });
    expect(router.current.get()?.route.name).toBe('home');
    expect(router.resolve('/nope')).toBeNull();
    expect(router.resolve(42 as unknown as string)).toBeNull();
  });

  it('skips malformed route entries', () => {
    const router = createRouter([
      { path: '/' },
      null as unknown as Route,
      { name: 'broken' } as unknown as Route,
    ]);
    expect(router.routes).toHaveLength(1);
  });

  it('survives being given no routes', () => {
    const router = createRouter([]);
    expect(router.current.get()).toBeNull();
    expect(router.push('/')).toBe(false);
  });

  it('survives being given something that is not an array', () => {
    const router = createRouter(null as unknown as Route[]);
    expect(router.routes).toEqual([]);
  });

  it('ranks a parameter above a catch-all', () => {
    const router = createRouter([{ path: '/a/*rest' }, { path: '/a/:id' }]);
    router.push('/a/7');
    expect(router.current.get()?.params).toEqual({ id: '7' });
  });

  it('ranks the longer of two otherwise equal patterns first', () => {
    const router = createRouter([{ path: '/a', name: 'short' }, { path: '/a/b', name: 'long' }]);
    router.push('/a/b');
    expect(router.current.get()?.route.name).toBe('long');
  });

  it('breaks a true tie by declaration order', () => {
    const router = createRouter([{ path: '/:x', name: 'first' }, { path: '/:y', name: 'second' }]);
    router.push('/q');
    expect(router.current.get()?.route.name).toBe('first');
  });
});

describe('createRouter — history (v1.10.4)', () => {
  it('pushes entries and steps back', () => {
    const router = createRouter(routes);
    router.push('/users/1');
    router.push('/users/2');
    expect(router.history()).toEqual(['/', '/users/1', '/users/2']);
    expect(router.back()).toBe(true);
    expect(router.current.get()?.pathname).toBe('/users/1');
    expect(router.back()).toBe(true);
    expect(router.current.get()?.pathname).toBe('/');
    expect(router.back()).toBe(false);
  });

  it('steps forward again', () => {
    const router = createRouter(routes);
    router.push('/users/1');
    router.back();
    expect(router.canGoForward).toBe(true);
    expect(router.forward()).toBe(true);
    expect(router.current.get()?.pathname).toBe('/users/1');
    expect(router.forward()).toBe(false);
  });

  it('drops the forward entries when pushing from the middle', () => {
    const router = createRouter(routes);
    router.push('/users/1');
    router.push('/users/2');
    router.back();
    router.push('/users/3');
    expect(router.history()).toEqual(['/', '/users/1', '/users/3']);
    expect(router.canGoForward).toBe(false);
  });

  it('replaces the current entry instead of adding one', () => {
    const router = createRouter(routes);
    router.push('/users/1');
    expect(router.replace('/users/2')).toBe(true);
    expect(router.history()).toEqual(['/', '/users/2']);
  });

  it('replaces into an empty history', () => {
    const router = createRouter([{ path: '/a' }, { path: '/b' }], { initial: '/nope' });
    expect(router.history()).toEqual([]);
    expect(router.replace('/b')).toBe(true);
    expect(router.history()).toEqual(['/b']);
  });

  it('reports canGoBack and canGoForward', () => {
    const router = createRouter(routes);
    expect(router.canGoBack).toBe(false);
    router.push('/users/1');
    expect(router.canGoBack).toBe(true);
    expect(router.canGoForward).toBe(false);
  });

  it('caps the history', () => {
    const router = createRouter(routes, { historyLimit: 3 });
    for (let i = 0; i < 10; i++) router.push(`/users/${i}`);
    expect(router.history()).toEqual(['/users/7', '/users/8', '/users/9']);
  });

  it('treats a non-finite history limit as the default', () => {
    const router = createRouter(routes, { historyLimit: Number.NaN });
    for (let i = 0; i < 5; i++) router.push(`/users/${i}`);
    expect(router.history()).toHaveLength(6);
  });

  it('hands back a copy of the history', () => {
    const router = createRouter(routes);
    const first = router.history();
    (first as string[]).push('/injected');
    expect(router.history()).toEqual(['/']);
  });

  it('starts nowhere when the initial path matches nothing', () => {
    const router = createRouter(routes, { initial: '/nope' });
    expect(router.current.get()).toBeNull();
    expect(router.canGoBack).toBe(false);
  });

  it('honours an explicit initial path', () => {
    const router = createRouter(routes, { initial: '/users/5' });
    expect(router.current.get()?.params).toEqual({ id: '5' });
  });
});

describe('createRouter — named routes (v1.10.4)', () => {
  it('builds a path from a name and params', () => {
    const router = createRouter(routes);
    expect(router.href('user', { id: 9 })).toBe('/users/9');
    expect(router.href('home')).toBe('/');
    expect(router.href('profile')).toBe('/settings/profile');
  });

  it('returns null for an unknown name', () => {
    expect(createRouter(routes).href('nope')).toBeNull();
  });

  it('returns null when a required parameter is missing', () => {
    expect(createRouter(routes).href('user')).toBeNull();
  });

  it('lets a catch-all be left out', () => {
    expect(createRouter(routes).href('file')).toBe('/files');
    expect(createRouter(routes).href('file', { rest: 'a/b' })).toBe('/files/a/b');
  });

  it('navigates by name', () => {
    const router = createRouter(routes);
    expect(router.go('user', { id: 3 })).toBe(true);
    expect(router.current.get()?.params).toEqual({ id: '3' });
    expect(router.go('nope')).toBe(false);
  });
});

describe('createRouter — guards (v1.10.4)', () => {
  it('refuses a navigation when a guard returns false', () => {
    const router = createRouter(routes);
    router.beforeEach((to) => to.pathname !== '/users/1');
    expect(router.push('/users/1')).toBe(false);
    expect(router.current.get()?.pathname).toBe('/');
    expect(router.history()).toEqual(['/']);
  });

  it('redirects when a guard returns a path', () => {
    const router = createRouter(routes);
    router.beforeEach((to) => (to.pathname === '/users/1' ? '/settings/profile' : undefined));
    expect(router.push('/users/1')).toBe(true);
    expect(router.current.get()?.route.name).toBe('profile');
    // The entry recorded is where it landed, not where it was aimed.
    expect(router.history()).toEqual(['/', '/settings/profile']);
  });

  it('gives a guard the route it is leaving, and null at startup', () => {
    const seen: Array<string | null> = [];
    const router = createRouter(routes, {
      beforeEach: (_to, from) => { seen.push(from?.pathname ?? null); },
    });
    router.push('/users/1');
    expect(seen).toEqual([null, '/']);
  });

  it('runs guards in registration order and stops at the first redirect', () => {
    const router = createRouter(routes);
    const ran: number[] = [];
    router.beforeEach((to) => { ran.push(1); return to.pathname === '/users/1' ? '/' : undefined; });
    router.beforeEach(() => { ran.push(2); });
    router.push('/users/1');
    // The second guard never saw the refused target; it saw the redirect.
    expect(ran).toEqual([1, 1, 2]);
  });

  it('removes a guard', () => {
    const router = createRouter(routes);
    const off = router.beforeEach(() => false);
    expect(router.push('/users/1')).toBe(false);
    off();
    off();                   // idempotent
    expect(router.push('/users/1')).toBe(true);
  });

  it('ignores a guard that is not a function', () => {
    const router = createRouter(routes);
    const off = router.beforeEach(null as unknown as () => boolean);
    off();
    expect(router.push('/users/1')).toBe(true);
  });

  it('lets a guard refuse a back(), which is what an unsaved form needs', () => {
    const router = createRouter(routes);
    router.push('/users/1');
    router.beforeEach((to) => to.pathname !== '/');
    expect(router.back()).toBe(false);
    expect(router.current.get()?.pathname).toBe('/users/1');
  });

  it('bounds a redirect loop', () => {
    const router = createRouter([{ path: '/a' }, { path: '/b' }]);
    router.beforeEach((to) => (to.pathname === '/a' ? '/b' : '/a'));
    expect(() => router.push('/a')).toThrow(/ANSIMAX_ROUTER_REDIRECT_LOOP/);
  });

  it('names the chain in the loop error', () => {
    const router = createRouter([{ path: '/a' }, { path: '/b' }], { maxRedirects: 4 });
    router.beforeEach((to) => (to.pathname === '/a' ? '/b' : '/a'));
    expect(() => router.push('/a')).toThrow(/\/a → \/b/);
  });

  it('refuses rather than loops when a redirect target matches nothing', () => {
    const router = createRouter(routes);
    router.beforeEach(() => '/nowhere');
    expect(router.push('/users/1')).toBe(false);
  });

  it('allows maxRedirects of zero — no redirect at all', () => {
    const router = createRouter([{ path: '/a' }, { path: '/b' }], { maxRedirects: 0 });
    router.beforeEach((to) => (to.pathname === '/a' ? '/b' : undefined));
    expect(() => router.push('/a')).toThrow(/ANSIMAX_ROUTER_REDIRECT_LOOP/);
  });

  it('treats a non-finite maxRedirects as the default', () => {
    const router = createRouter(routes, { maxRedirects: Number.NaN });
    router.beforeEach((to) => (to.pathname === '/users/1' ? '/' : undefined));
    expect(router.push('/users/1')).toBe(true);
  });
});

describe('createRouter — reactivity (v1.10.4)', () => {
  it('is a signal, so a view reading it re-runs on navigation', () => {
    const router = createRouter(routes);
    const seen: string[] = [];
    const stop = effect(() => { seen.push(router.current.get()?.pathname ?? 'none'); });
    flushEffects();
    router.push('/users/1');
    flushEffects();
    router.push('/settings/profile');
    flushEffects();
    stop();
    router.push('/users/2');
    flushEffects();
    expect(seen).toEqual(['/', '/users/1', '/settings/profile']);
  });

  it('does not re-run for a navigation that was refused', () => {
    const router = createRouter(routes);
    router.beforeEach((to) => to.pathname !== '/users/1');
    let runs = 0;
    const stop = effect(() => { router.current.get(); runs++; });
    flushEffects();
    router.push('/users/1');
    flushEffects();
    expect(runs).toBe(1);
    stop();
  });

  it('exposes the routes in the order they will be tried', () => {
    const router = createRouter(routes);
    const names = router.routes.map((r) => r.name);
    expect(names.indexOf('new-user')).toBeLessThan(names.indexOf('user'));
    expect(names.indexOf('user')).toBeLessThan(names.indexOf('file'));
  });

  it('carries the caller meta through', () => {
    const router = createRouter(routes);
    router.push('/users/1');
    expect(router.current.get()?.route.meta?.title).toBe('User');
  });
});
