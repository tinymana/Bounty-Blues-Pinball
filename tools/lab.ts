/** Bare table viewer for visual checks: ?env=club&cam=cabinet */
import '@fontsource/barlow-condensed/latin-800-italic.css';
import { PAINTED } from '../src/data/art'; import { ENVS } from '../src/data/env'; import { BASE_MODS, GameSession } from '../src/missions/GameSession'; import { Renderer } from '../src/render/Renderer'; import { BOUNTIES } from '../src/data/bounties';
const q = new URLSearchParams(location.search);
(async () => {
  await document.fonts.load('italic 800 40px "Barlow Condensed"');
  const imgs: Record<string, HTMLImageElement> = {}; await Promise.all(['title', 'club', 'freeway', 'orbit', 'boarding', 'title-s', 'club-s', 'freeway-s', 'orbit-s', 'boarding-s', 'logo', 'ball', 'stage', 'skyline', 'skyline-s', ...PAINTED].map(k => new Promise<void>(r => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = '/art/' + k + '.webp'; imgs[k] = i; })));
  const R = new Renderer(document.getElementById('c') as HTMLCanvasElement, imgs); R.hudTop = 0.15; if (q.get('cam')) R.mode = q.get('cam') as never; R.resize(innerWidth, innerHeight, devicePixelRatio);
  const b = BOUNTIES.find(b => b.id === (q.get('b') ?? 'johnny'))!; const s = new GameSession(ENVS, q.get('env') ? 'practice' : 'contract', q.get('env') ? null : JSON.parse(JSON.stringify(b)), { ...BASE_MODS }, () => {}, q.get('env') ?? 'club');
  R.attach(s); s.start(); Object.assign(window as never, { R, s, step(sec: number) { for (let i = 0; i < sec * 240; i++) s.tick(); }, draw(dt = 0.016) { R.frame(dt); }, ready: true });
  R.frame(0.016);
})();
