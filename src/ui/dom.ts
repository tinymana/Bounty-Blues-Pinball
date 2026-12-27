import { paintedRoot } from '../art/portrait';
export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const base = new URL((window as { BB_ROOT?: string }).BB_ROOT ?? '../', document.baseURI).href;
/** art lives beside the play folder in the build */
export const art = (k: string) => `${base}art/${k}.webp`;
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
paintedRoot.url = art;
