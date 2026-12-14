/**
 * Generates a print-grade 1280×720 X / Twitter Medal Postcard PNG compositing:
 * - Live WebGL action screenshot of the player's flight
 * - Official IMPOSSIBLE® white horizontal split logo (NEVER plain un-split text!)
 * - League Gothic ALL CAPS medal badge (GOLD / SILVER / BRONZE) + optional Bullseye / Streak pills
 * - Telemetry strip (RINGS · TOP SPEED · MAX PROXIMITY · SCORE)
 * - Official IMPOSSIBLE Navy (#0D2856) + Royal Blue (#2563EB) + Black/White/Grey palette
 */
export function formatTime(sec) {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const whole = Math.floor(rem);
  const hundredths = Math.floor((rem - whole) * 100);
  return `${mins}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function renderMedalPostcard({
  snapshotCanvas,
  logoImg,
  course,
  timeSec,
  medal,
  ringsHit,
  totalRings,
  topSpeedMph,
  maxProx,
  score,
  bestStreak = 0,
  landingLabel = '',
}) {
  const W = 1280;
  const H = 720;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // 1. Background: live flight screenshot scaled cover-fit
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);
  if (snapshotCanvas && snapshotCanvas.width > 0 && snapshotCanvas.height > 0) {
    const srcAspect = snapshotCanvas.width / snapshotCanvas.height;
    const dstAspect = W / H;
    let dw = W, dh = H, dx = 0, dy = 0;
    if (srcAspect > dstAspect) {
      dw = H * srcAspect;
      dx = (W - dw) * 0.5;
    } else {
      dh = W / srcAspect;
      dy = (H - dh) * 0.5;
    }
    ctx.drawImage(snapshotCanvas, dx, dy, dw, dh);
  }

  // 2. Editorial cinema gradient scrim (keeps right 55% vivid 3D alpine action!)
  const leftGrad = ctx.createLinearGradient(0, 0, W * 0.74, 0);
  leftGrad.addColorStop(0.0, 'rgba(0, 0, 0, 0.93)');
  leftGrad.addColorStop(0.46, 'rgba(8, 18, 38, 0.74)');
  leftGrad.addColorStop(0.78, 'rgba(8, 18, 38, 0.18)');
  leftGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, W, H);

  const botGrad = ctx.createLinearGradient(0, H * 0.65, 0, H);
  botGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  botGrad.addColorStop(1, 'rgba(0, 0, 0, 0.9)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 0, W, H);

  // 3. IMPOSSIBLE® Royal Blue top accent bar & Navy left edge bar
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, W, 8);
  ctx.fillStyle = '#0d2856';
  ctx.fillRect(0, 8, 14, H - 8);

  // 4. Official IMPOSSIBLE® white split logo top-left (crisp & prominent)
  const padL = 62;
  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    const logoH = 50;
    const logoW = logoH * (logoImg.naturalWidth / logoImg.naturalHeight);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(logoImg, padL, 46, logoW, logoH);
    ctx.restore();

    // Crisp divider + WINGSUIT display tag
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(padL + logoW + 22, 50, 2, 42);
    ctx.fillStyle = '#2563eb';
    ctx.font = '700 46px "League Gothic", Impact, sans-serif';
    ctx.fillText('WINGSUIT', padL + logoW + 40, 88);
  }

  // 5. Course Location Eyebrow
  const courseName = course?.name || 'DROP ZONE';
  const courseCountry = course?.country || '';
  const courseSubtitle = course?.subtitle || '';
  const eyebrow = [
    courseCountry ? `${courseName}, ${courseCountry}` : courseName,
    courseSubtitle,
  ].filter(Boolean).join(' · ');
  ctx.fillStyle = '#93c5fd';
  ctx.font = '800 18px Inter, sans-serif';
  ctx.fillText(eyebrow.toUpperCase(), padL, 140);

  // 6. Badge Pill Row: Medal + Optional Bullseye Landing + Optional Proximity Streak
  const medalKey = String(medal || 'FINISHER').toUpperCase();
  const medalColors = {
    GOLD: { bg: '#f5c542', border: '#fff3b0', text: '#000000', label: 'GOLD MEDAL' },
    SILVER: { bg: '#e5e7eb', border: '#ffffff', text: '#000000', label: 'SILVER MEDAL' },
    BRONZE: { bg: '#d97706', border: '#fcd34d', text: '#ffffff', label: 'BRONZE MEDAL' },
    FINISHER: { bg: '#0d2856', border: '#2563eb', text: '#ffffff', label: 'FINISHER' },
    IMPOSSIBLE: { bg: '#0d2856', border: '#2563eb', text: '#ffffff', label: 'LIVE FLIGHT' },
  };
  const mc = medalColors[medalKey] || {
    bg: '#0d2856',
    border: '#2563eb',
    text: '#ffffff',
    label: `${medalKey} MEDAL`,
  };

  const pillY = 162;
  const pillH = 50;
  let pillX = padL;

  // 6a. Medal Pill
  ctx.font = '700 36px "League Gothic", Impact, sans-serif';
  const medalTextW = ctx.measureText(mc.label).width;
  const medalPillW = Math.max(168, Math.ceil(medalTextW) + 44);
  drawRoundedRect(ctx, pillX, pillY, medalPillW, pillH, 6);
  ctx.fillStyle = mc.bg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = mc.border;
  ctx.stroke();
  ctx.fillStyle = mc.text;
  ctx.fillText(mc.label, pillX + 22, pillY + 37);
  pillX += medalPillW + 14;

  // 6b. Optional Bullseye / Target Landing Pill (IMPOSSIBLE® Royal Blue / White)
  const cleanLanding = typeof landingLabel === 'string' ? landingLabel.trim() : '';
  if (cleanLanding) {
    ctx.font = '700 32px "League Gothic", Impact, sans-serif';
    const landTextW = ctx.measureText(cleanLanding).width;
    const landPillW = Math.ceil(landTextW) + 40;
    const landGrad = ctx.createLinearGradient(pillX, pillY, pillX + landPillW, pillY + pillH);
    landGrad.addColorStop(0, '#0d2856');
    landGrad.addColorStop(1, '#2563eb');
    ctx.save();
    ctx.shadowColor = 'rgba(37, 99, 235, 0.55)';
    ctx.shadowBlur = 18;
    drawRoundedRect(ctx, pillX, pillY, landPillW, pillH, 999);
    ctx.fillStyle = landGrad;
    ctx.fill();
    ctx.restore();
    drawRoundedRect(ctx, pillX, pillY, landPillW, pillH, 999);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cleanLanding, pillX + 20, pillY + 36);
    pillX += landPillW + 14;
  }

  // 6c. Optional Proximity Streak Pill (IMPOSSIBLE® White / Royal Blue / Navy)
  const safeStreak = Number.isFinite(Number(bestStreak)) ? Math.floor(Number(bestStreak)) : 0;
  if (safeStreak >= 1) {
    const streakLabel = `PROX STREAK x${safeStreak}`;
    ctx.font = '700 32px "League Gothic", Impact, sans-serif';
    const streakTextW = ctx.measureText(streakLabel).width;
    const streakPillW = Math.ceil(streakTextW) + 40;
    ctx.save();
    ctx.shadowColor = 'rgba(37, 99, 235, 0.45)';
    ctx.shadowBlur = 16;
    drawRoundedRect(ctx, pillX, pillY, streakPillW, pillH, 999);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    drawRoundedRect(ctx, pillX, pillY, streakPillW, pillH, 999);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2563eb';
    ctx.stroke();
    ctx.fillStyle = '#0d2856';
    ctx.fillText(streakLabel, pillX + 20, pillY + 36);
  }

  // 7. Hero Split Time
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 168px "League Gothic", Impact, sans-serif';
  ctx.fillText(formatTime(Number.isFinite(timeSec) ? timeSec : 0), padL - 4, 376);
  ctx.restore();

  // 8. Crisp Telemetry Stat Boxes
  const safeTopSpeed = Number.isFinite(topSpeedMph) ? Math.round(topSpeedMph) : 0;
  const safeMaxProx = Number.isFinite(maxProx) ? maxProx.toFixed(1) : '1.0';
  const safeScore = Number.isFinite(score) ? Math.round(score).toLocaleString() : '0';
  const stats = [
    { lbl: 'RINGS', val: `${ringsHit ?? 0}/${totalRings ?? 0}` },
    { lbl: 'TOP SPEED', val: `${safeTopSpeed} MPH` },
    { lbl: 'MAX PROX', val: `${safeMaxProx}x` },
    { lbl: 'SCORE', val: safeScore },
  ];

  let sx = padL;
  const sy = 426;
  stats.forEach((st) => {
    drawRoundedRect(ctx, sx, sy, 154, 94, 6);
    ctx.fillStyle = 'rgba(13, 40, 86, 0.84)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(sx, sy, 154, 4);

    ctx.fillStyle = '#999999';
    ctx.font = '700 13px Inter, sans-serif';
    ctx.fillText(st.lbl, sx + 14, sy + 30);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 44px "League Gothic", Impact, sans-serif';
    ctx.fillText(st.val, sx + 14, sy + 78);
    sx += 168;
  });

  // 9. Bottom Brand CTA Bar
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "League Gothic", Impact, sans-serif';
  ctx.fillText('CAN YOU BEAT MY GHOST?', padL, H - 56);

  ctx.fillStyle = '#999999';
  ctx.font = '700 14px Inter, sans-serif';
  ctx.fillText('PUSH YOUR LIMITS™ · DO SOMETHING IMPOSSIBLE® · IMPOSSIBLE.CO', padL, H - 28);

  return c.toDataURL('image/png');
}
