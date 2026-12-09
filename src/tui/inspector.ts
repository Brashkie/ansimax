/**
 * ansimax/tui/inspector — seeing the component tree, Phase 14.
 *
 * The reactive layer's whole promise is that a write redraws exactly what it
 * should. That is a claim about something invisible: the dependency graph lives
 * in closures, and when a frame redraws more than it needed to there is nothing
 * to look at — only a suspicion that something is reading more than it uses.
 *
 * This makes it visible. Feed each frame's {@link LayoutResult} to an inspector
 * and it keeps, per node, what the node drew and how many times that changed.
 * A node whose content is identical frame after frame and whose render count
 * keeps climbing is a node re-rendering for nothing, and that is almost always
 * one `signal.get()` in the wrong place.
 *
 * Two deliberate limits, because the honest version is more useful than an
 * impressive one:
 *
 * - **It observes, it does not instrument.** No hooks into `signal`, no proxy
 *   around the view functions, nothing that changes the behaviour it is
 *   measuring. It compares successive layouts, which is information the app
 *   already produced.
 * - **"Changed" means the node's own lines changed.** A node can re-run and
 *   produce the same text — that is exactly the waste worth finding — so
 *   `renders` counts frames and `changes` counts frames where the output
 *   differed. The gap between them is the signal.
 *
 * @module
 * @since 1.11.0
 */

import type { LaidOutNode, LayoutResult, Rect } from './component.js';

/** What the inspector knows about one node. @since 1.11.0 */
export interface NodeReport {
  /** The node's `id`, or a positional path like `0.2.1` when it has none. */
  path: string;
  /** The declared `id`, if any. */
  id: string | null;
  /** Depth from the root. */
  depth: number;
  /** Where it landed in the last frame. */
  rect: Rect;
  /** Whether it can take focus. */
  focusable: boolean;
  /** How many frames this node has been laid out in. */
  renders: number;
  /** In how many of those its own lines differed from the frame before. */
  changes: number;
  /** Whether its lines differed in the most recent frame. */
  changed: boolean;
  /** Its own line count in the last frame. */
  lines: number;
}

/** A frame's worth of findings. @since 1.11.0 */
export interface FrameReport {
  /** The frame number, counting from 1. */
  frame: number;
  /** Every node, parents before children — the order `layoutTree` returns. */
  nodes: NodeReport[];
  /** Nodes whose lines changed in this frame. */
  changedNodes: NodeReport[];
  /**
   * Nodes that were laid out again and drew the same thing.
   *
   * The number to watch. On a frame where one value changed, this should hold
   * every node except the ones that display it; when it holds the whole tree,
   * something is making every view re-run.
   */
  wasted: NodeReport[];
  /** Rows in the frame. */
  height: number;
  /** Milliseconds since the previous frame was recorded, or `0` for the first. */
  sinceLast: number;
}

/** Options for {@link createInspector}. @since 1.11.0 */
export interface InspectorOptions {
  /** How many frames of history to keep for {@link Inspector.frames}. Default `60`. */
  history?: number;
  /** Clock, for tests. Default `Date.now`. */
  now?: () => number;
}

/** An attached inspector. @since 1.11.0 */
export interface Inspector {
  /** Record a frame and return what it found. */
  record(result: LayoutResult): FrameReport;
  /** The most recent report, or `null` before the first frame. */
  readonly last: FrameReport | null;
  /** The reports still in history, oldest first. */
  frames(): readonly FrameReport[];
  /** The tree as text, with a marker on each node that changed. */
  render(opts?: RenderInspectorOptions): string;
  /** Forget everything. */
  reset(): void;
}

/** Options for {@link Inspector.render}. @since 1.11.0 */
export interface RenderInspectorOptions {
  /** Mark nodes that changed in the last frame. Default `true`. */
  mark?: boolean;
  /** Show `renders/changes` per node. Default `true`. */
  counts?: boolean;
  /** Show each node's rectangle. Default `false`. */
  rects?: boolean;
  /** Colorize a line. Receives the line and whether that node changed. */
  colorFn?: (line: string, changed: boolean) => string;
}

/**
 * A node's identity across frames.
 *
 * An `id` when it has one, because that survives the tree being rearranged.
 * Otherwise its position — which is the honest fallback: an unnamed node has
 * no identity beyond where it sits, and saying so is better than pretending
 * two different nodes at the same place are the same one.
 */
const pathOf = (node: LaidOutNode, indexInParent: number[]): string => {
  const id = node.spec.id;
  if (typeof id === 'string' && id.length > 0) return id;
  // The root's index path is empty, and an empty string is a poor name for
  // the one node every tree has.
  return indexInParent.length === 0 ? 'root' : indexInParent.join('.');
};

/**
 * The lines a node drew itself, excluding what its children drew.
 *
 * Taken from the layout rather than by calling the view again: re-running a
 * view to find out what it produced doubles every side effect inside it, and
 * an inspector that changes what it measures is worse than no inspector.
 */
const ownLines = (node: LaidOutNode): string[] => (
  Array.isArray(node.own) ? node.own : []
);

/**
 * Attach an inspector.
 *
 * @example
 * ```js
 * import { createInspector, layoutTree, signal } from 'ansimax';
 *
 * const count = signal(0);
 * const root = {
 *   layout: 'rows',
 *   children: [
 *     { id: 'header', view: () => 'Dashboard' },
 *     { id: 'counter', view: () => `count: ${count.get()}` },
 *   ],
 * };
 *
 * const devtools = createInspector();
 * devtools.record(layoutTree(root, { width: 40, height: 10 }));
 * count.set(1);
 * const report = devtools.record(layoutTree(root, { width: 40, height: 10 }));
 *
 * report.changedNodes.map((n) => n.path);   // ['counter']
 * report.wasted.map((n) => n.path);         // ['header']
 * console.log(devtools.render());
 * ```
 *
 * @since 1.11.0
 */
export const createInspector = (opts: InspectorOptions = {}): Inspector => {
  const limit = Number.isFinite(opts.history)
    ? Math.max(1, Math.floor(opts.history as number))
    : 60;
  const clock = typeof opts.now === 'function' ? opts.now : Date.now;

  interface Tracked {
    renders: number;
    changes: number;
    signature: string;
  }
  const tracked = new Map<string, Tracked>();
  let history: FrameReport[] = [];
  let frame = 0;
  let stamp = 0;
  let latest: FrameReport | null = null;

  const record = (result: LayoutResult): FrameReport => {
    frame += 1;
    const at = clock();
    const sinceLast = frame === 1 ? 0 : at - stamp;
    stamp = at;

    const nodes: NodeReport[] = [];
    const changedNodes: NodeReport[] = [];
    const wasted: NodeReport[] = [];

    // The positional path needs each node's index among its siblings, which
    // the flat node list does not carry — so it is derived once here.
    const indexOf = new Map<LaidOutNode, number[]>();
    const list = Array.isArray(result?.nodes) ? result.nodes : [];
    for (const node of list) {
      if (node.parent === null) indexOf.set(node, []);
      else {
        const parentPath = indexOf.get(node.parent) ?? [];
        indexOf.set(node, [...parentPath, node.parent.children.indexOf(node)]);
      }
    }
    const focusable = new Set(Array.isArray(result?.focusable) ? result.focusable : []);

    for (const node of list) {
      const path = pathOf(node, indexOf.get(node) ?? []);
      const own = ownLines(node);
      const signature = own.join('\n');
      const before = tracked.get(path);
      const changed = before !== undefined && before.signature !== signature;
      const entry: Tracked = {
        renders: (before?.renders ?? 0) + 1,
        changes: (before?.changes ?? 0) + (changed ? 1 : 0),
        signature,
      };
      tracked.set(path, entry);

      const report: NodeReport = {
        path,
        id: typeof node.spec.id === 'string' ? node.spec.id : null,
        depth: node.depth,
        rect: node.rect,
        focusable: focusable.has(node),
        renders: entry.renders,
        changes: entry.changes,
        changed,
        lines: own.length,
      };
      nodes.push(report);
      if (changed) changedNodes.push(report);
      // A node is only wasted once it has a previous frame to be identical to.
      else if (before !== undefined) wasted.push(report);
    }

    const next: FrameReport = {
      frame,
      nodes,
      changedNodes,
      wasted,
      height: Array.isArray(result?.lines) ? result.lines.length : 0,
      sinceLast,
    };
    history.push(next);
    if (history.length > limit) history = history.slice(history.length - limit);
    latest = next;
    return next;
  };

  const render = (renderOpts: RenderInspectorOptions = {}): string => {
    if (latest === null) return '(no frames recorded)';
    const mark = renderOpts.mark !== false;
    const counts = renderOpts.counts !== false;
    const out: string[] = [
      `frame ${latest.frame} · ${latest.nodes.length} nodes · `
      + `${latest.changedNodes.length} changed · ${latest.wasted.length} redrew the same`,
    ];
    for (const node of latest.nodes) {
      const indent = '  '.repeat(node.depth);
      const flag = mark ? (node.changed ? '● ' : '  ') : '';
      const tail: string[] = [];
      if (counts) tail.push(`${node.changes}/${node.renders}`);
      if (renderOpts.rects === true) {
        tail.push(`${node.rect.width}x${node.rect.height}@${node.rect.x},${node.rect.y}`);
      }
      if (node.focusable) tail.push('focusable');
      const line = `${flag}${indent}${node.path}${tail.length > 0 ? `  ${tail.join(' · ')}` : ''}`;
      out.push(typeof renderOpts.colorFn === 'function'
        ? renderOpts.colorFn(line, node.changed)
        : line);
    }
    return out.join('\n');
  };

  return {
    record,
    get last() {
      return latest;
    },
    frames: () => [...history],
    render,
    reset() {
      tracked.clear();
      history = [];
      frame = 0;
      stamp = 0;
      latest = null;
    },
  };
};
