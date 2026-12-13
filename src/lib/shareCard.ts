/** Generates the 1200×630 score-card PNG shared/downloaded from the Summary screen. */

export interface ShareCardData {
  accuracyPct: number;
  correctAttempts: number;
  totalAttempts: number;
  bestStreak: number;
  avgResponseMs: number;
  totalMs: number;
  settingsLine: string;
  missed: Array<[string, number]>;
  dateLabel: string;
}

function formatDuration(ms: number): string {
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function generateShareCard(data: ShareCardData): Promise<Blob> {
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // palette gradient background (#B3CFE5 -> #4A7FA7 -> #1A3D63)
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#BFF1FC');
  bg.addColorStop(0.5, '#36D7F7');
  bg.addColorStop(1, '#0783A8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // iridescent aurora blobs (pic-1 liquid glass hues, kept subtle)
  const blob = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  blob(180, 110, 320, 'rgba(201,184,242,0.40)');
  blob(1030, 520, 340, 'rgba(249,217,118,0.45)');
  blob(1080, 90, 240, 'rgba(255,255,255,0.35)');

  // frosted panel
  roundRect(ctx, 52, 52, W - 104, H - 104, 44);
  ctx.fillStyle = 'rgba(248,243,240,0.90)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const font = (weight: number, size: number) => `${weight} ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif`;
  const ink = '#2B211F';
  const mid = '#06748F';

  // header
  ctx.fillStyle = ink;
  ctx.font = font(800, 46);
  ctx.textAlign = 'left';
  ctx.fillText('SightRead', 96, 128);
  ctx.font = font(600, 27);
  ctx.fillStyle = mid;
  ctx.fillText('sight-reading practice', 96, 166);
  ctx.textAlign = 'right';
  ctx.font = font(600, 27);
  ctx.fillText(data.dateLabel, W - 96, 128);
  ctx.textAlign = 'left';

  // big accuracy (left)
  ctx.fillStyle = '#0783A8';
  ctx.font = font(900, 168);
  ctx.fillText(`${data.accuracyPct}%`, 88, 356);
  ctx.font = font(700, 30);
  ctx.fillStyle = mid;
  ctx.fillText('ACCURACY', 96, 402);

  // stats column (right)
  const rows: Array<[string, string]> = [
    ['Correct', `${data.correctAttempts}/${data.totalAttempts}`],
    ['Best streak', String(data.bestStreak)],
    ['Avg response', data.avgResponseMs > 0 ? `${(data.avgResponseMs / 1000).toFixed(1)}s` : '—'],
    ['Total time', formatDuration(data.totalMs)],
  ];
  ctx.font = font(700, 34);
  let y = 258;
  for (const [label, value] of rows) {
    ctx.fillStyle = mid;
    ctx.textAlign = 'right';
    ctx.fillText(value, W - 96, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(74,127,167,0.75)';
    ctx.font = font(600, 28);
    ctx.fillText(label, 640, y);
    ctx.font = font(700, 34);
    y += 56;
  }

  // settings line
  ctx.fillStyle = ink;
  ctx.font = font(700, 32);
  ctx.fillText(data.settingsLine, 96, 478);

  // missed notes / perfect
  ctx.font = font(600, 30);
  if (data.missed.length > 0) {
    ctx.fillStyle = '#B03A32';
    const txt = 'Needs practice: ' + data.missed.map(([l, c]) => `${l.replace('#', '♯')} ${c}×`).join('  ·  ');
    ctx.fillText(txt, 96, 532);
  } else {
    ctx.fillStyle = '#178a6c';
    ctx.fillText('No missed notes — perfect session!', 96, 532);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not render share card'))), 'image/png');
  });
}
