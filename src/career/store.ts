import type { Career } from './career';
export interface Settings { master: number; music: number; sfx: number; voice: number; speech: boolean; shake: boolean; camera: 'cabinet' | 'overhead' | 'follow'; quality: 'auto' | 'high' | 'low'; haptics: boolean; grain: boolean; big: boolean }
export interface Entry { name: string; score: number; date: string; what?: string }
export interface Save { v: 1; career: Career | null; settings: Settings; boards: Record<string, Entry[]>; collection: string[]; tutorial: boolean; initials: string }
const KEY = 'bounty-blues-v1';
export const DEFAULTS: Settings = { master: 0.9, music: 0.55, sfx: 0.8, voice: 0.85, speech: true, shake: true, camera: 'cabinet', quality: 'auto', haptics: true, grain: true, big: false };
export const blank = (): Save => ({ v: 1, career: null, settings: { ...DEFAULTS }, boards: {}, collection: [], tutorial: false, initials: 'NOV' });
/** storage can be missing or blocked (private tabs, previews); the game then runs from memory */
export interface Box { getItem(k: string): string | null; setItem(k: string, v: string): void }
const box = (): Box | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
export function parse(s: string | null): Save { if (!s) return blank(); try { const d = JSON.parse(s) as Save; if (d.v !== 1) return blank(); return { ...blank(), ...d, settings: { ...DEFAULTS, ...d.settings } }; } catch { return blank(); } }
export function load(b: Box | null = box()): Save { try { return parse(b?.getItem(KEY) ?? null); } catch { return blank(); } }
export function store(s: Save, b: Box | null = box()): boolean { try { b?.setItem(KEY, JSON.stringify(s)); return !!b; } catch { return false; } }
export function post(s: Save, board: string, e: Entry): number { const l = (s.boards[board] ??= []); l.push(e); l.sort((a, b) => b.score - a.score); l.length = Math.min(l.length, 10); return l.indexOf(e); }
