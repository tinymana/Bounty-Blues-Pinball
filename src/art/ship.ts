import { paintedRoot } from './portrait';
/** The Last Call, cut in half like a doll's house. Every room is a button, every window shows the current port. */
const K = 'stroke="#05060f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
export const SKY: Record<string, { a: string; b: string; planet: string; ring: string }> = {
  neon: { a: '#1b2a86', b: '#3a1750', planet: '#e8584a', ring: '#ffc247' }, dust: { a: '#7a2412', b: '#f2a03f', planet: '#c9582a', ring: '#ffe9a8' }, yard: { a: '#0c1420', b: '#34506e', planet: '#5f6c8c', ring: '#9be564' }, blue: { a: '#0a3f7a', b: '#5fd6c9', planet: '#2ab0b0', ring: '#fff1cf' }, sun: { a: '#0a0610', b: '#7a1a16', planet: '#12060a', ring: '#ff3b2a' },
};
/** what floats past the big window */
const DRIFT: Record<string, string> = { neon: 'm-shuttle', dust: 'm-asteroid', yard: 'm-wreck', blue: 'm-shuttle', sun: 'm-pirate' };
export function view(planet: string, w: number, h: number, id: string): string {
  const s = SKY[planet] ?? SKY.neon, st = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 97) % w}" cy="${(i * 53) % (h * 0.8)}" r="${(0.8 + (i % 3) * 0.6) * (w < 100 ? 0.4 : 1)}" fill="#fbe8c0" opacity="${0.4 + (i % 4) * 0.2}"/>`).join('');
  return `<svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${s.a}"/><stop offset="1" stop-color="${s.b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/>${st}<image href="${paintedRoot.url('planet-' + (SKY[planet] ? planet : 'neon'))}" x="${w * 0.72 - h * 0.34}" y="${h * 0.02}" width="${h * 0.68}" height="${h * 0.68}"/>${id === 'big' ? `<image class="p-bob" href="${paintedRoot.url(DRIFT[planet] ?? DRIFT.neon)}" x="${w * -0.03}" y="${h * 0.8 - Math.min(w * 0.6, h * 0.31)}" width="${Math.min(w * 0.6, h * 0.31)}" height="${Math.min(w * 0.6, h * 0.31)}"/>` : ''}</svg>`;
}
const ball = (p: string, x: number, y: number, r: number) => `<image href="${paintedRoot.url('planet-' + (SKY[p] ? p : 'neon'))}" x="${x - r}" y="${y - r}" width="${r * 2}" height="${r * 2}"/>`;
const room = (id: string, x: number, y: number, w: number, h: number, name: string, wall: string, inner: string) => `<g class="room" data-a="go:${id}" role="button" tabindex="0" aria-label="${name}" transform="translate(${x} ${y})"><clipPath id="r-${id}"><rect width="${w}" height="${h}"/></clipPath><g clip-path="url(#r-${id})"><rect width="${w}" height="${h}" fill="${wall}"/><path d="M${w * 0.62} 0H${w}V${h}H${w * 0.78}Z" fill="#05060f" opacity=".22"/>${inner}<rect y="${h - 12}" width="${w}" height="12" fill="#05060f" opacity=".45"/><rect class="hl" width="${w}" height="${h}"/></g><rect width="${w}" height="${h}" fill="none" stroke="#05060f" stroke-width="5"/><g transform="translate(6 6)"><rect width="${name.length * 9.6 + 14}" height="21" fill="#05060f"/><text x="7" y="15.6" font-size="12.6" fill="#ffd23f">${name}</text></g></g>`;

export function shipSvg(planet: string, crew: string[], unread: number, hull: number, wanted: string[] = []): string {
  const W = 166, H = 122, x1 = 25, x2 = 199, TOP = 208, y = (i: number) => TOP + i * (H + 7), END = TOP + 4 * (H + 7) + 6;
  // painted rooms: 4:3 pictures sitting on the floor of each cell. (u, v) are positions inside the picture.
  const PH = W * 0.75, OY = H - PH, X = (u: number) => u * W, Y = (v: number) => v * PH + OY, pic = (k: string, extra = '') => `<image href="${paintedRoot.url('room-' + k)}" x="0" y="${OY}" width="${W}" height="${PH}" ${extra}/>`;
  const face = (id: string, u: number, v: number, w: number, h: number, bg = '') => `<svg x="${X(u)}" y="${Y(v)}" width="${w * W}" height="${h * PH}" viewBox="0 0 80 ${80 * (h * PH) / (w * W)}">${bg ? `<rect width="80" height="140" fill="${bg}"/>` : ''}<image href="${paintedRoot.url('face-' + id)}" x="-10" y="1" width="100" height="125"/></svg>`;
  const im = (k: string, x: number, yy: number, w: number, h: number, extra = '') => `<image href="${paintedRoot.url(k)}" x="${x}" y="${yy}" width="${w}" height="${h}" ${extra}/>`;
  return `<svg class="ship" viewBox="0 0 390 ${END}" role="group" aria-label="Inside The Last Call"><defs><linearGradient id="skyf" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#05060f" stop-opacity="0"/><stop offset="1" stop-color="#05060f"/></linearGradient></defs>
  <rect width="390" height="${END}" fill="#05060f"/>${im('ship-sky', 0, 0, 390, 300)}<rect width="390" height="301" fill="url(#skyf)"/>${im('planet-' + (SKY[planet] ? planet : 'neon'), 214, -26, 196, 196)}
  ${im('ship-wall', 0, TOP - 14, 390, END - TOP + 14, 'preserveAspectRatio="xMidYMid slice"')}<rect y="${TOP - 16}" width="390" height="5" fill="#05060f"/><rect y="${TOP - 11}" width="390" height="12" fill="#05060f" opacity=".5"/>
  <g class="p-bob"><g transform="rotate(${hull < 40 ? 2.6 : 0} 195 120)">${im('ship-exterior', 6, 46, 378, 150)}</g></g>
  <text x="15" y="35" font-size="25" fill="#fbe8c0" stroke="#05060f" stroke-width="7" stroke-linejoin="round" paint-order="stroke">THE LAST CALL</text>
  ${room('window', x1, y(0), W, H, 'Window', '#0b1420', `${pic('window')}<clipPath id="port"><circle cx="${X(0.632)}" cy="${Y(0.337)}" r="${W * 0.16}"/></clipPath><g clip-path="url(#port)"><g transform="translate(${X(0.632) - 42} ${Y(0.337) - 29}) translate(3 2) scale(.93)">${view(planet, 84, 58, 'wv')}</g></g>`)}
  ${room('cockpit', x2, y(0), W, H, 'Cockpit', '#0b1420', `${pic('cockpit')}${ball(planet, X(0.73), Y(0.32), 14)}`)}
  ${room('tv', x1, y(1), W, H, 'Television', '#0b1420', `${pic('tv')}<g class="p-pulse">${face('anchor', 0.158, 0.522, 0.128, 0.17, '#ffd23f')}</g>`)}
  ${room('computer', x2, y(1), W, H, 'Computer', '#0b1420', `${pic('computer')}${[[0.252, 0.44, 0.1], [0.408, 0.425, 0.15], [0.61, 0.445, 0.1]].map(([u, v, w], i) => [0, 1, 2, 3].map(k => `<path class="${(k + i) % 2 ? 'p-pulse' : ''}" d="M${X(u)} ${Y(v + k * 0.028)}h${X(w) * (0.45 + ((k * 3 + i) % 5) / 9)}" stroke="#06351a" stroke-width="1.8"/>`).join('')).join('')}`)}
  ${room('kitchen', x1, y(2), W, H, 'Kitchen', '#0b1420', `${pic('kitchen')}${crew.slice(0, 6).map((id, i, all) => face(id, 0.375 - 0.115 + (i - (all.length - 1) / 2) * Math.min(0.19, 0.5 / Math.max(1, all.length - 1)), 0.37, 0.23, 0.36)).join('')}<clipPath id="tbl"><path d="M0 ${Y(0.672)}H${X(0.755)}V${H}H0Z"/></clipPath>${pic('kitchen', 'clip-path="url(#tbl)"')}`)}
  ${room('comms', x2, y(2), W, H, 'Wanted board', '#0b1420', `${pic('comms')}${[[0.374, 0.14, 0.108, 0.135], [0.508, 0.236, 0.126, 0.18], [0.704, 0.135, 0.11, 0.17]].map(([u, v, w, h], i) => (wanted[i] ? face(wanted[i], u, v, w, h) : '')).join('')}${unread ? `<circle cx="${W - 15}" cy="16" r="14" fill="#e0281c" ${K}/><text x="${W - 15}" y="21.4" text-anchor="middle" font-size="15" fill="#fff">${unread}</text>` : ''}`)}
  ${room('garage', x1, y(3), W, H, 'Garage', '#0b1420', `${pic('garage')}<circle class="p-pulse" cx="${X(0.79)}" cy="${Y(0.61)}" r="7" fill="#ffe07a" opacity=".5"/>`)}
  ${room('cabin', x2, y(3), W, H, 'Cabin', '#0b1420', `${pic('cabin')}${ball(planet, X(0.74), Y(0.21), 8)}`)}
  </svg>`;
}
