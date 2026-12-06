// Orison Drift — the canvas renderer. Everything is drawn in code: a seeded
// starfield over soft nebula washes, a distinct drawn icon for every kind of
// site, route lines, and the skiff Orison herself. No images, no assets.

import { FIELD, KIND_STYLE, PALETTE, FONT, SITES } from './config.js';
import { createRandom } from './random.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rand = createRandom(20261204);
  const stars = [];
  for (let i = 0; i < 340; i += 1) {
    stars.push({ x: rand() * FIELD.width, y: rand() * FIELD.height, r: 0.5 + rand() * 1.5, tw: rand() * Math.PI * 2, dim: rand() < 0.3 });
  }
  const nebulas = [
    { x: 300, y: 180, r: 340, c: PALETTE.nebulaA },
    { x: 900, y: 520, r: 380, c: PALETTE.nebulaB },
    { x: 700, y: 120, r: 300, c: PALETTE.nebulaC },
    { x: 180, y: 600, r: 300, c: PALETTE.nebulaB },
    { x: 1120, y: 260, r: 260, c: PALETTE.nebulaA },
  ];

  function fit() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    return { w, h, scale, ox: (w - FIELD.width * scale) / 2, oy: (h - FIELD.height * scale) / 2, dpr };
  }

  /** Convert a stage (CSS pixel) point to logical map coordinates. */
  function toLogical(px, py) {
    const { scale, ox, oy } = fit();
    return { x: (px - ox) / scale, y: (py - oy) / scale };
  }

  function drawSiteIcon(s, rec, now) {
    const st = KIND_STYLE[s.kind];
    const { x, y, r } = s;
    ctx.save();
    ctx.translate(x, y);
    // beacon / charted halo
    if (s.beacon && !rec.surveyed) {
      const pulse = 1 + Math.sin(now / 620 + x) * 0.12;
      ctx.beginPath();
      ctx.arc(0, 0, (r + 13) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244,185,93,0.5)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    if (rec.surveyed) {
      ctx.beginPath(); ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(127,224,168,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.15, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.25, st.color);
    grad.addColorStop(1, 'rgba(4,8,16,0.9)');
    switch (s.kind) {
      case 'station': {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = st.color;
        ctx.fillRect(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1);
        ctx.rotate(-Math.PI / 4);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
        ctx.fillStyle = '#04070f'; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
        ctx.fillStyle = st.color; ctx.fill();
        break;
      }
      case 'shoals': {
        ctx.fillStyle = st.color;
        const rr = createRandom(s.x * 7 + s.y);
        for (let i = 0; i < 9; i += 1) {
          const a = rr() * Math.PI * 2; const d = rr() * r * 0.95; const rad = 2 + rr() * 5;
          ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rad, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'gas': {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
        for (const off of [-0.45, 0, 0.45]) {
          ctx.beginPath(); ctx.ellipse(0, r * off, r * 1.05, r * 0.22, 0.2, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 0.36, -0.25, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(183,155,240,0.6)'; ctx.lineWidth = 2; ctx.stroke();
        break;
      }
      case 'forge': {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
        ctx.fillStyle = 'rgba(255,120,80,0.85)';
        for (const [cx, cy, cr] of [[-0.3, 0.25, 0.2], [0.32, -0.12, 0.14], [0.05, 0.42, 0.1]]) {
          ctx.beginPath(); ctx.arc(r * cx, r * cy, r * cr, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'dark': {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = '#12102a'; ctx.fill();
        ctx.strokeStyle = st.color; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.arc(r * 0.3, -r * 0.25, r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = st.color; ctx.fill();
        break;
      }
      default: {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        ctx.beginPath(); ctx.ellipse(-r * 0.3, r * 0.4, r * 0.75, r * 0.3, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r * 0.42, -r * 0.3, r * 0.5, r * 0.22, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (s.kind === 'ice') {
          ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(r * 0.1, r * 0.15); ctx.lineTo(r * 0.55, -r * 0.05); ctx.stroke();
        }
        if (s.kind === 'ruins') {
          ctx.strokeStyle = 'rgba(4,8,16,0.55)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(r * 0.6, 0); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, -r * 0.6); ctx.lineTo(0, r * 0.6); ctx.stroke();
        }
      }
    }
    ctx.restore();

    // label
    ctx.font = `600 12.5px ${FONT}`;
    ctx.textAlign = 'center';
    const label = rec.charted ? s.name : 'Uncharted signal';
    ctx.fillStyle = 'rgba(4,8,16,0.72)';
    const wLabel = ctx.measureText(label).width + 12;
    ctx.fillRect(x - wLabel / 2, y + r + 7, wLabel, 17);
    ctx.fillStyle = rec.charted ? PALETTE.text : PALETTE.muted;
    ctx.fillText(label, x, y + r + 20);
    if (rec.charted) {
      ctx.font = `9.5px ${FONT}`;
      ctx.fillStyle = rec.surveyed ? '#7fe0a8' : PALETTE.muted;
      const sub = rec.surveyed ? 'SURVEYED' : KIND_STYLE[s.kind].label + (s.beacon ? ' · BEACON' : '');
      ctx.fillText(sub, x, y + r + 34);
    }
  }

  function draw(state, now) {
    const { w, h, scale, ox, oy, dpr } = fit();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    for (const n of nebulas) {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const st of stars) {
      const a = st.dim ? 0.35 : 0.55 + Math.sin(now / 900 + st.tw) * 0.3;
      ctx.globalAlpha = Math.max(0.08, a);
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // faint chart grid
    ctx.strokeStyle = 'rgba(122,162,214,0.07)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= FIELD.width; gx += 160) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, FIELD.height); ctx.stroke(); }
    for (let gy = 0; gy <= FIELD.height; gy += 160) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(FIELD.width, gy); ctx.stroke(); }

    // course line
    const ship = state.ship;
    if (state.course) {
      ctx.save();
      ctx.strokeStyle = PALETTE.route;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -now / 40;
      ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(state.course.x, state.course.y); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.arc(state.course.x, state.course.y, 5, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.route; ctx.lineWidth = 1.4; ctx.stroke();
    }

    // scan pulse
    if (state.scanPulse > 0) {
      const p = 1 - state.scanPulse / 1.1;
      ctx.beginPath(); ctx.arc(ship.x, ship.y, 30 + p * 280, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(95,212,230,${0.5 * (1 - p)})`; ctx.lineWidth = 2; ctx.stroke();
    }

    for (const s of SITES) drawSiteIcon(s, state.sites[s.id], now);

    // docked ring
    if (state.docked) {
      const s = SITES.find((v) => v.id === state.docked);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 11, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(95,212,230,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
    }

    // the ship
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const fl = 12 + Math.sin(now / 37) * 4;
      const fg = ctx.createLinearGradient(-10, 0, -10 - fl, 0);
      fg.addColorStop(0, 'rgba(255,190,90,0.95)');
      fg.addColorStop(1, 'rgba(255,110,60,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(-9, 4.4); ctx.lineTo(-10 - fl, 0); ctx.lineTo(-9, -4.4); ctx.closePath(); ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(14, 0); ctx.lineTo(-8, 8.5); ctx.lineTo(-4.5, 0); ctx.lineTo(-8, -8.5); ctx.closePath();
    ctx.fillStyle = PALETTE.shipBody; ctx.fill();
    ctx.strokeStyle = PALETTE.ship; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(3.5, 0, 3, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.ship; ctx.fill();
    ctx.restore();

    // compass rose, bottom-left of the map
    ctx.save();
    ctx.translate(44, FIELD.height - 44);
    ctx.strokeStyle = 'rgba(147,163,187,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(4, 4); ctx.lineTo(-4, 4); ctx.closePath();
    ctx.fillStyle = 'rgba(232,238,247,0.75)'; ctx.fill();
    ctx.font = `9px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.muted;
    ctx.fillText('VEYRA', 0, 30);
    ctx.restore();
  }

  return { draw, toLogical };
}
