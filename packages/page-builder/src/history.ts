import type { Page } from "@cityline/page-renderer";
export interface History {
  past: Page[];
  present: Page;
  future: Page[];
  group?: string;
}
export function historyOf(page: Page): History {
  return { past: [], present: structuredClone(page), future: [] };
}
export function changeHistory(h: History, page: Page, group?: string): History {
  if (JSON.stringify(h.present) === JSON.stringify(page)) return h;
  return {
    past:
      group && group === h.group
        ? h.past
        : [...h.past, structuredClone(h.present)].slice(-60),
    present: structuredClone(page),
    future: [],
    group,
  };
}
export function undo(h: History): History {
  if (!h.past.length) return h;
  return {
    past: h.past.slice(0, -1),
    present: structuredClone(h.past.at(-1)!),
    future: [structuredClone(h.present), ...h.future].slice(0, 60),
  };
}
export function redo(h: History): History {
  if (!h.future.length) return h;
  return {
    past: [...h.past, structuredClone(h.present)].slice(-60),
    present: structuredClone(h.future[0]),
    future: h.future.slice(1),
  };
}
