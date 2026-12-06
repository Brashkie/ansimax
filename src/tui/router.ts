/**
 * ansimax/tui/router — multi-screen navigation with history, Phase 14.
 *
 * An application with more than one screen has to answer three questions, and
 * answering them by hand is where the bugs live: which screen am I on, how did
 * I get here, and may I leave. A router is those three answers in one object —
 * a current match, a history stack, and guards.
 *
 * The current route is a **signal**, which is the whole reason this belongs
 * beside `createApp` rather than in a utility module: a view that reads
 * `router.current.get()` is subscribed to it, so navigating redraws exactly
 * the components that render the route and nothing else. There is no
 * `router.onChange(() => app.redraw())` to forget to call.
 *
 * Two choices worth stating:
 *
 * - **Routes are ranked by specificity, not by declaration order.** `/users/new`
 *   beats `/users/:id` for the path `/users/new` whichever order they were
 *   registered in. Order-dependent matching means a route can be shadowed by
 *   one declared above it, and the symptom — a screen that never appears — is
 *   nowhere near the cause.
 * - **A guard may redirect, and a redirect is bounded.** Returning a path from
 *   a guard navigates there instead; a chain of guards that redirect into each
 *   other is a hang, so the chain is capped and the cap names the loop.
 *
 * @module
 * @since 1.10.4
 */

import { signal } from './signal.js';
import type { Dispose, Readable } from './signal.js';

/** A screen, and whatever the caller wants to attach to it. @since 1.10.4 */
export interface Route<T = unknown> {
  /**
   * The pattern. Three kinds of segment:
   *
   * - static — `/settings`, matched literally
   * - parameter — `/users/:id`, matched by one segment and captured as `id`
   * - catch-all — `/files/*rest`, matched by every remaining segment, captured
   *   as `rest` with the slashes intact
   *
   * `'/'` is the root. A trailing slash is ignored, so `/a` and `/a/` are the
   * same route and the same path.
   */
  path: string;
  /** Optional name, for navigating without restating the pattern. */
  name?: string;
  /** Anything at all: a view function, a node spec, a title, a permission. */
  meta?: T;
}

/** The route a path resolved to. @since 1.10.4 */
export interface RouteMatch<T = unknown> {
  /** The route that matched. */
  route: Route<T>;
  /** The full path as navigated, query string included. */
  path: string;
  /** Just the path, without the query. */
  pathname: string;
  /** Captured segments, by parameter name, percent-decoded. */
  params: Readonly<Record<string, string>>;
  /** The query string parsed into pairs, percent-decoded. */
  query: Readonly<Record<string, string>>;
}

/**
 * A guard. Return `false` to refuse the navigation, a path to go there
 * instead, or nothing to allow it.
 *
 * `from` is `null` on the first navigation, which is how a guard tells "the
 * app is starting" from "the user pressed back".
 *
 * @since 1.10.4
 */
// A guard that simply does its checking and lets the navigation through is
// `() => void`, which is not assignable to `boolean | string | undefined` —
// so the suggested fix would reject the most common guard there is. The
// ignore has to sit on the line directly above the return type, not above
// the declaration.
export type RouteGuard<T = unknown> = (
  to: RouteMatch<T>,
  from: RouteMatch<T> | null,
  // biome-ignore lint/suspicious/noConfusingVoidType: `undefined` rejects `(to) => { check(to); }`
) => boolean | string | void;

/** Options for {@link createRouter}. @since 1.10.4 */
export interface RouterOptions<T = unknown> {
  /**
   * Where to navigate on creation. Default: the path of the first route *as
   * declared* — which is the home screen, and not the same thing as the first
   * route after specificity ranking.
   */
  initial?: string;
  /** How many entries the history keeps. Default `100`. */
  historyLimit?: number;
  /**
   * How many guard redirects to follow before calling it a loop. Default `10`.
   */
  maxRedirects?: number;
  /** A guard registered before the initial navigation, so it sees it. */
  beforeEach?: RouteGuard<T>;
}

/** Navigation, history and the current screen. @since 1.10.4 */
export interface Router<T = unknown> {
  /**
   * The current match, as a signal. Read it in a view and the view redraws
   * when it changes; `null` only if the initial path matched nothing.
   */
  readonly current: Readable<RouteMatch<T> | null>;
  /** Resolve a path without navigating. `null` when nothing matches. */
  resolve(path: string): RouteMatch<T> | null;
  /** Navigate, pushing a history entry. `false` if refused or unmatched. */
  push(path: string): boolean;
  /** Navigate, replacing the current history entry rather than adding one. */
  replace(path: string): boolean;
  /** The path of a named route, with `params` filled in. `null` if unknown. */
  href(name: string, params?: Record<string, string | number>): string | null;
  /** Navigate to a named route. */
  go(name: string, params?: Record<string, string | number>): boolean;
  /** Step back through history. `false` at the beginning, or if refused. */
  back(): boolean;
  /** Step forward. `false` at the end, or if refused. */
  forward(): boolean;
  /** Whether {@link Router.back} would go anywhere. */
  readonly canGoBack: boolean;
  /** Whether {@link Router.forward} would go anywhere. */
  readonly canGoForward: boolean;
  /** The history, oldest first. */
  history(): readonly string[];
  /** Register a guard. Returns the function that removes it. */
  beforeEach(guard: RouteGuard<T>): Dispose;
  /** The registered routes, in the order they will be tried. */
  readonly routes: readonly Route<T>[];
}

type SegmentKind = 0 | 1 | 2; // splat | param | static — ranked by value

interface Segment {
  kind: SegmentKind;
  /** The literal for a static segment, the name for a param or splat. */
  value: string;
}

interface Compiled<T> {
  route: Route<T>;
  segments: Segment[];
  /** Declaration index, the tie-break when specificity is equal. */
  order: number;
}

/** Split a path into its segments, ignoring empties and a trailing slash. */
const split = (path: string): string[] => {
  const parts: string[] = [];
  for (const part of path.split('/')) if (part !== '') parts.push(part);
  return parts;
};

/** Percent-decode, falling back to the raw text rather than throwing. */
const decode = (text: string): string => {
  // `decodeURIComponent('%')` throws a URIError. A malformed path is the
  // caller's to fix, but it is not a reason for navigation to blow up.
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

const compile = <T>(route: Route<T>, order: number): Compiled<T> => {
  const segments: Segment[] = [];
  for (const part of split(route.path)) {
    if (part.startsWith(':') && part.length > 1) segments.push({ kind: 1, value: part.slice(1) });
    else if (part.startsWith('*')) segments.push({ kind: 0, value: part.slice(1) || 'rest' });
    else segments.push({ kind: 2, value: part });
  }
  return { route, segments, order };
};

/**
 * Rank two patterns. A static segment beats a parameter, which beats a
 * catch-all, decided at the first segment where they differ — so `/users/new`
 * sorts ahead of `/users/:id` without either knowing about the other.
 */
const compare = <T>(a: Compiled<T>, b: Compiled<T>): number => {
  const shared = Math.min(a.segments.length, b.segments.length);
  for (let i = 0; i < shared; i++) {
    const ka = (a.segments[i] as Segment).kind;
    const kb = (b.segments[i] as Segment).kind;
    if (ka !== kb) return kb - ka;
  }
  // Same kinds as far as both go: the longer pattern is the more specific one,
  // unless the shorter one ends in a catch-all, which is the least specific
  // thing there is.
  const aSplat = a.segments[a.segments.length - 1]?.kind === 0;
  const bSplat = b.segments[b.segments.length - 1]?.kind === 0;
  if (aSplat !== bSplat) return aSplat ? 1 : -1;
  if (a.segments.length !== b.segments.length) return b.segments.length - a.segments.length;
  return a.order - b.order;
};

const parseQuery = (text: string): Record<string, string> => {
  const query: Record<string, string> = {};
  if (text === '') return query;
  for (const pair of text.split('&')) {
    if (pair === '') continue;
    const eq = pair.indexOf('=');
    // A bare key is a key with an empty value — `?verbose` is a flag, and
    // dropping it would lose the only thing the caller said.
    const key = eq < 0 ? pair : pair.slice(0, eq);
    const value = eq < 0 ? '' : pair.slice(eq + 1);
    if (key === '') continue;
    query[decode(key.replace(/\+/g, ' '))] = decode(value.replace(/\+/g, ' '));
  }
  return query;
};

/**
 * Create a router over a list of routes.
 *
 * @example
 * ```js
 * import { createRouter } from 'ansimax';
 *
 * const router = createRouter([
 *   { path: '/', name: 'home', meta: { title: 'Dashboard' } },
 *   { path: '/users/new', name: 'new-user' },
 *   { path: '/users/:id', name: 'user' },
 *   { path: '/files/*rest', name: 'file' },
 * ]);
 *
 * router.current.get().route.name;        // 'home'
 *
 * router.push('/users/new');
 * router.current.get().route.name;        // 'new-user'  — not 'user'
 *
 * router.push('/users/42?tab=logs');
 * router.current.get().params;            // { id: '42' }
 * router.current.get().query;             // { tab: 'logs' }
 *
 * router.push('/files/a/b/c.txt');
 * router.current.get().params;            // { rest: 'a/b/c.txt' }
 *
 * router.back();
 * router.current.get().pathname;          // '/users/42'
 *
 * // A guard that refuses, and one that redirects
 * router.beforeEach((to) => to.pathname !== '/admin');
 * router.beforeEach((to) => (to.pathname === '/old' ? '/' : undefined));
 * ```
 *
 * @since 1.10.4
 */
export const createRouter = <T = unknown>(
  routes: readonly Route<T>[],
  opts: RouterOptions<T> = {},
): Router<T> => {
  // `Array.isArray` on a `readonly T[]` narrows to `any[]`, which quietly
  // erases the parameter and makes every route a `Route<unknown>` — so the
  // element type is restated here rather than inferred from the guard.
  const given: readonly Route<T>[] = Array.isArray(routes)
    ? (routes as readonly Route<T>[]).filter((r) => typeof r?.path === 'string')
    : [];
  // Ranked once, at creation: matching is then a walk down a fixed list and
  // the answer cannot depend on when a route happened to be registered.
  const compiled = given.map((route, i) => compile(route, i)).sort(compare);
  const ordered = compiled.map((c) => c.route);

  const limit = Number.isFinite(opts.historyLimit)
    ? Math.max(1, Math.floor(opts.historyLimit as number))
    : 100;
  const maxRedirects = Number.isFinite(opts.maxRedirects)
    ? Math.max(0, Math.floor(opts.maxRedirects as number))
    : 10;

  const guards: RouteGuard<T>[] = [];
  if (typeof opts.beforeEach === 'function') guards.push(opts.beforeEach);

  const current = signal<RouteMatch<T> | null>(null);
  let entries: string[] = [];
  let index = -1;

  const resolve = (path: string): RouteMatch<T> | null => {
    if (typeof path !== 'string') return null;
    const hashless = path.split('#')[0] as string;
    const q = hashless.indexOf('?');
    const pathText = q < 0 ? hashless : hashless.slice(0, q);
    const query = parseQuery(q < 0 ? '' : hashless.slice(q + 1));
    const parts = split(pathText);
    const pathname = `/${parts.join('/')}`;

    for (const candidate of compiled) {
      const segments = candidate.segments;
      const params: Record<string, string> = {};
      let matched = true;
      for (let i = 0; i < segments.length; i++) {
        const segment = segments[i] as Segment;
        if (segment.kind === 0) {
          // Catch-all: everything left, slashes and all. It matches zero
          // segments too — `/files/*rest` answers for `/files`.
          params[segment.value] = parts.slice(i).map(decode).join('/');
          return { route: candidate.route, path, pathname, params, query };
        }
        const part = parts[i];
        if (part === undefined) { matched = false; break; }
        if (segment.kind === 2) {
          if (decode(part) !== segment.value) { matched = false; break; }
        } else {
          params[segment.value] = decode(part);
        }
      }
      if (matched && parts.length === segments.length) {
        return { route: candidate.route, path, pathname, params, query };
      }
    }
    return null;
  };

  /**
   * Run the guards, following redirects. Returns the match to commit, or
   * `null` when a guard refused or nothing matched.
   */
  const vet = (path: string): RouteMatch<T> | null => {
    const seen: string[] = [];
    let target = path;
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const match = resolve(target);
      if (match === null) return null;
      const from = current.peek();
      let redirect: string | null = null;
      for (const guard of guards.slice()) {
        const verdict = guard(match, from);
        if (verdict === false) return null;
        if (typeof verdict === 'string') { redirect = verdict; break; }
      }
      if (redirect === null) return match;
      seen.push(target);
      target = redirect;
    }
    throw new RangeError(
      `ANSIMAX_ROUTER_REDIRECT_LOOP: ${maxRedirects} redirects from '${path}' — ${seen.slice(0, 6).join(' → ')}`,
    );
  };

  const commit = (match: RouteMatch<T>, mode: 'push' | 'replace' | 'none'): void => {
    if (mode === 'push') {
      // Navigating from the middle of the history drops what was ahead: the
      // forward entries described a future that no longer happened.
      entries = entries.slice(0, index + 1);
      entries.push(match.path);
      if (entries.length > limit) entries = entries.slice(entries.length - limit);
      index = entries.length - 1;
    } else if (mode === 'replace') {
      if (index < 0) { entries = [match.path]; index = 0; } else entries[index] = match.path;
    }
    current.set(match);
  };

  const navigate = (path: string, mode: 'push' | 'replace'): boolean => {
    const match = vet(path);
    if (match === null) return false;
    commit(match, mode);
    return true;
  };

  const step = (delta: number): boolean => {
    const target = index + delta;
    if (target < 0 || target >= entries.length) return false;
    // A guard sees a back/forward like any other navigation and may refuse
    // it — an unsaved form is exactly the thing that should be able to.
    const match = vet(entries[target] as string);
    if (match === null) return false;
    index = target;
    commit(match, 'none');
    return true;
  };

  const href = (name: string, params: Record<string, string | number> = {}): string | null => {
    const found = compiled.find((c) => c.route.name === name);
    if (found === undefined) return null;
    const parts: string[] = [];
    for (const segment of found.segments) {
      if (segment.kind === 2) { parts.push(segment.value); continue; }
      const value = params[segment.value];
      if (value === undefined) {
        // A catch-all may be left out — it stands for "the rest", and the
        // rest can be nothing. A named parameter cannot: a path with `:id`
        // and no id is not a path.
        if (segment.kind === 0) continue;
        return null;
      }
      parts.push(String(value));
    }
    return `/${parts.join('/')}`;
  };

  const router: Router<T> = {
    current,
    resolve,
    push: (path) => navigate(path, 'push'),
    replace: (path) => navigate(path, 'replace'),
    href,
    go(name, params) {
      const path = href(name, params);
      return path === null ? false : navigate(path, 'push');
    },
    back: () => step(-1),
    forward: () => step(1),
    get canGoBack() { return index > 0; },
    get canGoForward() { return index >= 0 && index < entries.length - 1; },
    history: () => [...entries],
    beforeEach(guard) {
      if (typeof guard !== 'function') return () => {};
      guards.push(guard);
      let live = true;
      return (): void => {
        if (!live) return;
        live = false;
        const i = guards.indexOf(guard);
        if (i >= 0) guards.splice(i, 1);
      };
    },
    routes: ordered,
  };

  // The initial navigation goes through the guards like any other, so a guard
  // that refuses the landing screen is honoured at startup rather than first
  // noticed on the second navigation.
  // The first route *as declared*, not as ranked. `ordered` is sorted by
  // specificity, so its head is the narrowest pattern rather than the home
  // screen — a router declared `/` first would have started on `/users/new`.
  const first = typeof opts.initial === 'string'
    ? opts.initial
    : (given[0]?.path ?? '/');
  navigate(first, 'push');

  return router;
};
