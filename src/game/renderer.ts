import { PinballEngine } from './physics';
import { BONUS_LADDER_VALUES, PLUNGER_REST_Y, PLUNGER_X, TABLE_HEIGHT, TABLE_WIDTH } from './tableLayout';

const PLAYFIELD_ART_URL = '/src/assets/images/astral_playfield_art_1797765410977.jpg';

const BUMPER_STYLES = [
  { cap: '#F25444', ring: '#FFD166', skirt: '#F6EBD4' }, // Coral + Champagne Gold
  { cap: '#36C9C6', ring: '#F6EBD4', skirt: '#FFD166' }, // Atomic Turquoise + Ivory
  { cap: '#FFD166', ring: '#F25444', skirt: '#F6EBD4' }, // Tungsten Gold + Coral
  { cap: '#F6EBD4', ring: '#36C9C6', skirt: '#F25444' }, // Cream Ivory + Turquoise
];

let playfieldArt: HTMLImageElement | null = null;
let playfieldArtLoaded = false;

if (typeof window !== 'undefined') {
  const img = new Image();
  img.onload = () => {
    playfieldArtLoaded = true;
  };
  img.onerror = () => {
    playfieldArtLoaded = false;
  };
  img.src = PLAYFIELD_ART_URL;
  playfieldArt = img;
}

// Deterministic subtle sparkle stars (zero flicker jitter)
const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 149.3) % 430) + 32,
  y: ((i * 211.7) % 740) + 46,
  r: (i % 3) * 0.55 + 0.7,
  alpha: 0.16 + (i % 4) * 0.05,
  twinklePhase: i * 1.25,
}));

function drawRadialGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: string,
  alpha: number
): void {
  if (alpha <= 0.01) return;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  grad.addColorStop(0.45, `rgba(${rgb}, ${alpha * 0.42})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  fill: string
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx + rx, cy);
  ctx.lineTo(cx, cy + ry);
  ctx.lineTo(cx - rx, cy);
  ctx.closePath();
}

export function renderPinballTable(
  ctx: CanvasRenderingContext2D,
  engine: PinballEngine,
  timeSec: number
): void {
  ctx.save();

  const isAttract = engine.gameState === 'TITLE_MENU';
  const isMultiball = engine.balls.length >= 2;
  const isOverdrive = engine.overdriveTimer > 0;

  // Mechanical nudge / jet bumper kick shake
  ctx.translate(engine.shakeX, engine.shakeY);

  // 1. Playfield Base: Velvet Plum Lacquer + Painted 1960s Comic Illustration
  const bgGrad = ctx.createLinearGradient(0, 0, 0, TABLE_HEIGHT);
  bgGrad.addColorStop(0, '#160E28');
  bgGrad.addColorStop(0.52, '#211536');
  bgGrad.addColorStop(1, '#120C1F');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  if (playfieldArt && playfieldArtLoaded) {
    ctx.save();
    // Cover main playfield cleanly while leaving shooter lane painted separately
    ctx.beginPath();
    ctx.rect(18, 20, 452, TABLE_HEIGHT - 20);
    ctx.clip();
    ctx.globalAlpha = engine.isTilted ? 0.36 : 0.72;
    ctx.drawImage(playfieldArt, 0, 0, 488, TABLE_HEIGHT);
    ctx.restore();

    // Subtle warm darkening vignette over playfield center so chrome ball & inserts pop effortlessly
    const scrim = ctx.createRadialGradient(244, 430, 80, 244, 430, 390);
    scrim.addColorStop(0, 'rgba(18, 13, 29, 0.25)');
    scrim.addColorStop(1, 'rgba(12, 8, 22, 0.58)');
    ctx.fillStyle = scrim;
    ctx.fillRect(18, 20, 452, TABLE_HEIGHT - 20);
  } else {
    // Styled vector comic fallback orbital arcs
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(244, 430, 195, 290, 0.14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Warm tungsten GI general illumination pool (dims richly on TILT)
  if (!engine.isTilted) {
    const giAlpha = isOverdrive ? 0.18 : isMultiball ? 0.16 : 0.11;
    const giRgb = isOverdrive ? '54, 201, 198' : isMultiball ? '255, 209, 102' : '255, 214, 153';
    drawRadialGlow(ctx, 244, 385, 340, giRgb, giAlpha);
  }

  // Subtle twinkling atomic sparks
  if (!engine.isTilted) {
    for (const s of STARS) {
      const twinkle = 0.65 + 0.35 * Math.sin(timeSec * 2.1 + s.twinklePhase);
      ctx.fillStyle = `rgba(255, 232, 179, ${s.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Painted Deck Artwork, Center Medallion & 1960s Bonus Ladder Diamonds
  drawDeckArtwork(ctx, engine, timeSec, isAttract);

  // 3. Shooter Lane Track, Brass Chasing Lamps & Pull-Rod Plunger
  drawPlungerAndLane(ctx, engine, timeSec, isAttract);

  // 4. Warm Tungsten Incandescent Light Pools (Additive)
  if (!engine.isTilted) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // A-B-C Top Rollovers & Skill Shot pulsing warm bulb
    for (let i = 0; i < engine.rollovers.length; i++) {
      const lane = engine.rollovers[i];
      const attractLit = isAttract && Math.floor(timeSec * 4) % 3 === i;
      const isSkillTarget =
        !isAttract &&
        i === engine.skillShotLane &&
        (engine.balls.some((b) => b.inShooterLane) || engine.skillShotTimer > 0);

      if (lane.lit || attractLit) {
        drawRadialGlow(ctx, lane.x, lane.y, 34, '255, 209, 102', 0.32);
      }
      if (isSkillTarget) {
        const pulse = 0.22 + 0.2 * Math.sin(timeSec * 10);
        drawRadialGlow(ctx, lane.x, lane.y, 44, '242, 84, 68', pulse);
      }
    }

    // JET / LUX Star Rollovers glow
    for (let i = 0; i < engine.starRollovers.length; i++) {
      const sr = engine.starRollovers[i];
      const attractLit = isAttract && Math.floor(timeSec * 3 + i) % 2 === 0;
      if (sr.lit || sr.hitFlash > 0 || isOverdrive || attractLit) {
        const a = sr.hitFlash > 0 ? 0.5 : isOverdrive ? 0.34 : 0.24;
        drawRadialGlow(ctx, sr.x, sr.y, 38, '54, 201, 198', a);
      }
    }

    // Jet Pop Bumper bulb glow
    for (let i = 0; i < engine.bumpers.length; i++) {
      const b = engine.bumpers[i];
      const idleAlpha = isAttract
        ? Math.floor(timeSec * 5) % 3 === i
          ? 0.34
          : 0.08
        : 0.12 + b.hitFlash * 0.52;
      const rgb =
        b.level === 1
          ? '242, 84, 68'
          : b.level === 2
            ? '54, 201, 198'
            : b.level === 3
              ? '255, 209, 102'
              : '246, 235, 212';
      drawRadialGlow(ctx, b.x, b.y, b.radius * (2.2 + b.hitFlash * 1.15), rgb, idleAlpha);
    }

    // Lunar Lounge Saucer glow
    drawRadialGlow(
      ctx,
      engine.saucer.x,
      engine.saucer.y,
      50 + engine.saucer.activeGlow * 30,
      '54, 201, 198',
      0.26 + engine.saucer.activeGlow * 0.42
    );

    // Kickback, Shoot Again, Up-Post
    if (engine.kickbackLit) {
      drawRadialGlow(ctx, 37, 682, 30, '54, 201, 198', 0.26);
    }
    if (engine.ballSaverTimer > 0) {
      drawRadialGlow(ctx, 244, 722, 40, '255, 209, 102', 0.26);
    }
    if (engine.centerPostTimer > 0) {
      drawRadialGlow(ctx, 244, 796, 36, '255, 209, 102', 0.36);
    }

    // Subtle specular halo around chrome steel balls
    for (const ball of engine.balls) {
      if (ball.capturedTimer > 0) continue;
      drawRadialGlow(
        ctx,
        ball.x,
        ball.y,
        36,
        isOverdrive ? '54, 201, 198' : '255, 243, 214',
        0.18
      );
    }

    // Active flasher bursts
    for (const fl of engine.flashers) {
      const ratio = Math.max(0, fl.life / fl.maxLife);
      const rgb = hexToRgb(fl.color);
      drawRadialGlow(ctx, fl.x, fl.y, fl.radius * (1.2 - ratio * 0.2), rgb, fl.intensity * ratio * 0.55);
    }

    ctx.restore();
  }

  // 5. A-B-C Top Rollover Lanes (Cream/Brass Illuminated Plastic Inserts)
  for (let i = 0; i < engine.rollovers.length; i++) {
    const lane = engine.rollovers[i];
    const attractLit = isAttract && Math.floor(timeSec * 4) % 3 === i;
    const isSkillTarget =
      !isAttract &&
      i === engine.skillShotLane &&
      (engine.balls.some((b) => b.inShooterLane) || engine.skillShotTimer > 0);
    const active = lane.lit || attractLit;

    ctx.save();
    ctx.beginPath();
    ctx.arc(lane.x, lane.y, lane.radius, 0, Math.PI * 2);
    ctx.fillStyle = isSkillTarget
      ? '#F25444'
      : active
        ? '#FFD166'
        : 'rgba(32, 23, 48, 0.85)';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = isSkillTarget ? '#FFF3C4' : '#E6B85C';
    ctx.stroke();

    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isSkillTarget ? '#FFF9EC' : active ? '#1D1026' : '#E6B85C';
    ctx.fillText(lane.label, lane.x, lane.y + 1);
    ctx.restore();
  }

  // 5b. JET / LUX Atomic Star Rollovers
  for (let i = 0; i < engine.starRollovers.length; i++) {
    const sr = engine.starRollovers[i];
    const attractLit = isAttract && Math.floor(timeSec * 3 + i) % 2 === 0;
    const lit = sr.lit || isOverdrive || attractLit;

    ctx.save();
    ctx.translate(sr.x, sr.y);
    ctx.rotate(timeSec * (lit ? 1.4 : 0.3));
    ctx.beginPath();
    for (let p = 0; p < 8; p++) {
      const r = p % 2 === 0 ? sr.radius + 1 : sr.radius * 0.52;
      const a = (p * Math.PI) / 4;
      if (p === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = sr.hitFlash > 0 ? '#FFF9EC' : lit ? '#36C9C6' : '#241936';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = lit ? '#E6F9F8' : '#E6B85C';
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = lit ? '#120D1D' : '#E6B85C';
    ctx.fillText(sr.label, sr.x, sr.y + 0.5);
    ctx.restore();
  }

  // 6. Lunar Lounge Saucer Kick-Out Hole
  drawSaucer(ctx, engine, timeSec);

  // 7. Left Orbit Brass Wire Spinner
  drawSpinner(ctx, engine);

  // 8. Painted 1960s Cream & Coral Slingshot Plastics
  drawSlingshotBodies(ctx, engine);

  // 9. Center Brass Up-Post (classic 1960s physical post between flippers!)
  if (engine.centerPostTimer > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
    ctx.save();
    ctx.beginPath();
    ctx.arc(244, 796, 14, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 209, 102, ${0.22 + pulse * 0.24})`;
    ctx.fill();

    // Rubber collar ring
    ctx.beginPath();
    ctx.arc(244, 796, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = '#F25444';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#F6EBD4';
    ctx.stroke();

    // Polished brass center screw cap
    ctx.beginPath();
    ctx.arc(244, 796, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD166';
    ctx.fill();
    ctx.restore();
  }

  // 10. Corner Cabinet Chrome Jewel Flashers
  drawCornerFlasherDome(ctx, 64, 74, engine, timeSec, isAttract);
  drawCornerFlasherDome(ctx, 430, 74, engine, timeSec, isAttract);

  // 11. Brass Rails, Cream Rubber Guides & One-Way Gate
  for (const wall of engine.walls) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wall.x1, wall.y1);
    ctx.lineTo(wall.x2, wall.y2);

    if (wall.isOneWay) {
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#FFD166';
    } else if (wall.isSlingshot) {
      ctx.lineWidth = wall.thickness * 2.2;
      ctx.strokeStyle = wall.hitFlash && wall.hitFlash > 0 ? '#FFF9EC' : '#F25444';
    } else if (wall.color === '#94A3B8') {
      // Polished brass wire inlane guides
      ctx.lineWidth = wall.thickness * 2;
      ctx.strokeStyle = '#E6B85C';
    } else if (wall.color === '#64748B') {
      ctx.lineWidth = wall.thickness * 2;
      ctx.strokeStyle = '#C99B49';
    } else {
      ctx.lineWidth = wall.thickness * 2;
      ctx.strokeStyle = '#6B527A';
    }
    ctx.stroke();

    // Subtle specular highlight along top edge of main rails
    if (!wall.isOneWay && !wall.isSlingshot) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 243, 214, 0.32)';
      ctx.stroke();
    }
    ctx.restore();
  }

  // 12. Coral Drop Targets, Turquoise Shield Standups & Gold Reserve Target
  for (const t of engine.targets) {
    if (!t.active) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y1);
      ctx.lineTo(t.x2, t.y2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(230, 184, 92, 0.28)';
      ctx.stroke();
      ctx.restore();
      continue;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t.x1, t.y1);
    ctx.lineTo(t.x2, t.y2);
    ctx.lineWidth = 6.5;
    if (t.bank === 'dropLeft') {
      ctx.strokeStyle = t.hitFlash > 0 ? '#FFF9EC' : '#F25444';
    } else if (t.bank === 'fuelTop') {
      ctx.strokeStyle = t.hitFlash > 0 ? '#FFF9EC' : '#FFD166';
    } else {
      ctx.strokeStyle = t.hitFlash > 0 ? '#FFF9EC' : t.lit ? '#36C9C6' : '#1E6E74';
    }
    ctx.stroke();

    ctx.lineWidth = 2;
    ctx.strokeStyle =
      t.bank === 'dropLeft'
        ? '#FFE4D6'
        : t.bank === 'fuelTop'
          ? '#FFF9EC'
          : t.lit
            ? '#E0FBF9'
            : '#68B6B4';
    ctx.stroke();
    ctx.restore();
  }

  // 13. Brass & Ivory Rubber Posts
  for (const post of engine.posts) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(post.x, post.y, post.radius + 1, 0, Math.PI * 2);
    ctx.fillStyle = '#F6EBD4';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(post.x, post.y, post.radius * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = post.color === '#F59E0B' ? '#F25444' : '#E6B85C';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#120D1D';
    ctx.stroke();
    ctx.restore();
  }

  // 14. 1960s Atomic Starburst Mushroom Jet Bumpers
  for (let i = 0; i < engine.bumpers.length; i++) {
    const bumper = engine.bumpers[i];
    const style = BUMPER_STYLES[(bumper.level - 1) % BUMPER_STYLES.length];
    const attractFlash = isAttract && Math.floor(timeSec * 5) % 3 === i ? 0.65 : 0;
    const flash = Math.max(bumper.hitFlash, attractFlash);
    const scale = 1 + bumper.hitFlash * 0.14;

    ctx.save();
    ctx.translate(bumper.x, bumper.y);
    ctx.scale(scale, scale);

    if (bumper.hitFlash > 0.05) {
      ctx.beginPath();
      ctx.arc(0, 0, bumper.radius + (1 - bumper.hitFlash) * 20, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 209, 102, ${bumper.hitFlash * 0.85})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Scalloped chrome/ivory bumper skirt
    ctx.beginPath();
    ctx.arc(0, 0, bumper.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#1A1128';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = flash > 0.25 ? '#FFF9EC' : style.skirt;
    ctx.stroke();

    // Inner painted ring
    ctx.beginPath();
    ctx.arc(0, 0, bumper.radius * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = flash > 0.25 ? '#FFF3C4' : style.cap;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = style.ring;
    ctx.stroke();

    // Painted 1960s atomic starburst center cap
    drawFourPointStar(ctx, 0, 0, bumper.radius * 0.56, bumper.radius * 0.2, flash > 0.25 ? '#FFFFFF' : style.skirt);

    // Brass center nut + level indicator
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#120D1D';
    ctx.fill();
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFD166';
    ctx.fillText(`${bumper.level}`, 0, 0.5);

    ctx.restore();
  }

  // 15. Classic 1960s Cream-Ivory Flipper Bats with Vermilion-Coral Rubber Bands
  for (const f of engine.flippers) {
    drawFlipper(ctx, f.px, f.py, f.angle, f.length, f.baseRadius, f.tipRadius, engine.isTilted);
  }

  // 16. Chrome Steel Pinballs with Warm Incandescent Reflection
  for (const ball of engine.balls) {
    if (ball.capturedTimer > 0) continue;

    for (let i = ball.trail.length - 1; i >= 0; i--) {
      const pt = ball.trail[i];
      const alpha = ((ball.trail.length - i) / ball.trail.length) * (isOverdrive ? 0.24 : 0.16);
      const r = ball.radius * (1 - i * 0.08);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = isOverdrive
        ? `rgba(54, 201, 198, ${alpha})`
        : `rgba(255, 224, 155, ${alpha})`;
      ctx.fill();
    }

    // Grounded contact shadow
    ctx.beginPath();
    ctx.arc(ball.x + 2.5, ball.y + 3.5, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8, 4, 15, 0.55)';
    ctx.fill();

    // Polished chrome steel gradient with warm brass bottom bounce
    const ballGrad = ctx.createRadialGradient(
      ball.x - ball.radius * 0.35,
      ball.y - ball.radius * 0.38,
      ball.radius * 0.08,
      ball.x,
      ball.y,
      ball.radius
    );
    ballGrad.addColorStop(0, '#FFFFFF');
    ballGrad.addColorStop(0.32, '#EFE8D8');
    ballGrad.addColorStop(0.68, '#8E8499');
    ballGrad.addColorStop(1, '#2D203B');

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ballGrad;
    ctx.fill();

    // Bright tungsten pinball glass specular glint
    ctx.beginPath();
    ctx.arc(ball.x - ball.radius * 0.32, ball.y - ball.radius * 0.32, ball.radius * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 250, 232, 0.92)';
    ctx.fill();
  }

  // 17. Painted Bottom Chrome Drain Apron Accent
  drawBottomApron(ctx);

  // 18. Spark Particles & Score Popups
  for (const p of engine.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const fs of engine.floatingScores) {
    const alpha = Math.min(1, (fs.life / fs.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#120D1D';
    ctx.fillText(fs.text, fs.x + 1.2, fs.y + 1.2);
    ctx.fillStyle = fs.color;
    ctx.fillText(fs.text, fs.x, fs.y);
    ctx.restore();
  }

  // 19. Authentic 1960s Frosted-Glass TILT Overlay
  if (engine.isTilted) {
    ctx.fillStyle = 'rgba(10, 5, 18, 0.5)';
    ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
    ctx.save();
    ctx.fillStyle = 'rgba(242, 84, 68, 0.25)';
    ctx.fillRect(20, 442, 448, 76);
    ctx.strokeStyle = '#F25444';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 442, 448, 76);
    ctx.font = '400 42px "Limelight", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFF3C4';
    ctx.fillText('TILT', 244, 482);
    ctx.restore();
  }

  // 20. Multiball Rim Pulse & Glass Reflection Sheen
  if (isMultiball && !engine.isTilted) {
    const rimPulse = 0.08 + 0.08 * Math.sin(timeSec * 8);
    ctx.strokeStyle = `rgba(255, 209, 102, ${rimPulse * 3.2})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, TABLE_WIDTH - 4, TABLE_HEIGHT - 4);
  }

  const glassGrad = ctx.createLinearGradient(0, 0, TABLE_WIDTH, TABLE_HEIGHT * 0.55);
  glassGrad.addColorStop(0, 'rgba(255, 244, 214, 0.06)');
  glassGrad.addColorStop(0.42, 'rgba(255, 244, 214, 0.015)');
  glassGrad.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

  ctx.restore();
}

function drawDeckArtwork(
  ctx: CanvasRenderingContext2D,
  engine: PinballEngine,
  timeSec: number,
  isAttract: boolean
): void {
  ctx.save();

  const cx = 244;
  const cy = 485;
  const isOverdrive = engine.overdriveTimer > 0;

  // Center glamorous Art-Deco sunburst ring (opaque backing neatly masks central artwork detail)
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(22, 14, 38, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 184, 92, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.strokeStyle = isOverdrive ? 'rgba(54, 201, 198, 0.7)' : 'rgba(242, 84, 68, 0.42)';
  ctx.lineWidth = isOverdrive ? 2.5 : 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 60, 0, Math.PI * 2);
  ctx.stroke();

  // Overdrive rotating atomic arcs
  if (isOverdrive) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * 2.2);
    ctx.strokeStyle = '#36C9C6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 72, Math.PI, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();
  }

  // Opaque Center Multiplier Medallion (1960s cream-enamel painted insert)
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fillStyle = isOverdrive ? '#1A3E44' : engine.multiplier > 1 ? '#3A1F28' : '#1E1430';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = isOverdrive ? '#36C9C6' : '#E6B85C';
  ctx.stroke();

  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isOverdrive ? '#C5FAF8' : '#FFD166';
  ctx.fillText(isOverdrive ? `${engine.multiplier * 2}X` : `${engine.multiplier}X`, cx, cy - 2);
  ctx.font = '700 8px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(246, 235, 212, 0.72)';
  ctx.fillText('BONUS', cx, cy + 16);

  // Authentic 1960s Diamond Step-Up Bonus Ladder Marching Down Center Playfield!
  const stepPositions = [
    { x: 244, y: 656 }, // 1K
    { x: 214, y: 628 }, // 2K
    { x: 274, y: 628 }, // 3K
    { x: 244, y: 604 }, // 5K
    { x: 204, y: 582 }, // 8K
    { x: 284, y: 582 }, // 10K
    { x: 244, y: 558 }, // 12K
    { x: 184, y: 534 }, // 15K
    { x: 304, y: 534 }, // 20K
    { x: 244, y: 382 }, // 25K Top Star!
  ];
  for (let i = 0; i < stepPositions.length; i++) {
    const pos = stepPositions[i];
    const stepNum = i + 1;
    const isLit =
      !engine.isTilted &&
      (isAttract
        ? (Math.floor(timeSec * 5) + i) % 5 === 0
        : engine.bonusLadderStep >= stepNum);
    const isCurrent =
      !engine.isTilted && !isAttract && engine.bonusLadderStep === stepNum;

    ctx.save();
    drawDiamond(ctx, pos.x, pos.y, 13, 11);
    ctx.fillStyle = isCurrent
      ? '#FFD166'
      : isLit
        ? stepNum >= 8
          ? '#F25444'
          : stepNum >= 5
            ? '#36C9C6'
            : '#E6B85C'
        : 'rgba(30, 20, 46, 0.85)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = isLit || isCurrent ? '#FFF9EC' : 'rgba(230, 184, 92, 0.45)';
    ctx.stroke();

    const label = `${Math.round(BONUS_LADDER_VALUES[i] / 1000)}K`;
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isLit || isCurrent ? '#140D22' : 'rgba(246, 235, 212, 0.52)';
    ctx.fillText(label, pos.x, pos.y + 0.5);
    ctx.restore();
  }

  // Painted SPECIAL insert above bumpers when replay/5X earned
  ctx.save();
  ctx.font = '400 11px "Limelight", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = engine.specialLit ? '#FFD166' : 'rgba(246, 235, 212, 0.35)';
  ctx.fillText(engine.specialLit ? '★ SPECIAL LIT ★' : 'SPECIAL', cx, 174);
  ctx.restore();

  // Subtle Painted Feature Labels
  const mIdx = engine.mission.index;
  ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = mIdx === 3 ? '#C5FAF8' : 'rgba(246, 235, 212, 0.58)';
  ctx.fillText('ORBIT', 47, 392);
  ctx.fillStyle = mIdx === 1 || mIdx === 3 ? '#C5FAF8' : 'rgba(246, 235, 212, 0.58)';
  ctx.fillText('LOUNGE', 130, 206);
  ctx.fillStyle = mIdx === 1 ? '#FFBEB3' : 'rgba(246, 235, 212, 0.58)';
  ctx.fillText('CORAL', 124, 305);
  ctx.fillStyle = mIdx === 2 ? '#C5FAF8' : 'rgba(246, 235, 212, 0.58)';
  ctx.fillText('UP-POST', 408, 470);
  ctx.fillStyle = 'rgba(255, 209, 102, 0.78)';
  ctx.fillText('RESERVE', 360, 244);

  // Kickback insert in left outlane
  ctx.save();
  ctx.beginPath();
  ctx.arc(37, 682, 11, 0, Math.PI * 2);
  ctx.fillStyle = engine.kickbackLit ? '#36C9C6' : '#211536';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = engine.kickbackLit ? '#FFF9EC' : 'rgba(230, 184, 92, 0.4)';
  ctx.stroke();
  ctx.font = '700 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = engine.kickbackLit ? '#120D1D' : 'rgba(246, 235, 212, 0.42)';
  ctx.fillText('KICK', 37, 683);
  ctx.restore();

  // Classic 1960s "SHOOT AGAIN" / Ball Saver insert between flippers
  const saverActive = engine.ballSaverTimer > 0;
  const blink = saverActive ? (engine.ballSaverTimer < 3.5 ? Math.sin(timeSec * 16) > 0 : true) : false;
  ctx.save();
  ctx.beginPath();
  ctx.arc(244, 722, 18, 0, Math.PI * 2);
  ctx.fillStyle = blink ? '#FFD166' : 'rgba(30, 20, 46, 0.85)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = blink ? '#FFF9EC' : 'rgba(230, 184, 92, 0.4)';
  ctx.stroke();
  ctx.font = '700 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = blink ? '#120D1D' : 'rgba(246, 235, 212, 0.45)';
  ctx.fillText('SAVE', 244, 723);
  ctx.restore();

  ctx.restore();
}

function drawBottomApron(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  // Left painted cream/plum lower corner apron triangle
  ctx.beginPath();
  ctx.moveTo(20, 742);
  ctx.lineTo(132, 836);
  ctx.lineTo(132, 860);
  ctx.lineTo(20, 860);
  ctx.closePath();
  ctx.fillStyle = '#2A1B3D';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E6B85C';
  ctx.stroke();

  // Right painted cream/plum lower corner apron triangle
  ctx.beginPath();
  ctx.moveTo(466, 742);
  ctx.lineTo(354, 836);
  ctx.lineTo(354, 860);
  ctx.lineTo(466, 860);
  ctx.closePath();
  ctx.fillStyle = '#2A1B3D';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#E6B85C';
  ctx.stroke();
  ctx.restore();
}

function drawPlungerAndLane(
  ctx: CanvasRenderingContext2D,
  engine: PinballEngine,
  timeSec: number,
  isAttract: boolean
): void {
  ctx.save();
  // Lacquered plum shooter channel with brass trim
  ctx.fillStyle = '#171024';
  ctx.fillRect(469, 175, 34, 657);

  // Subtle upward chasing warm tungsten bulbs in shooter lane
  const ballWaiting = engine.balls.some((b) => b.inShooterLane);
  if ((ballWaiting || isAttract) && !engine.isTilted) {
    const activeIdx = Math.floor(timeSec * 6.5) % 6;
    for (let i = 0; i < 6; i++) {
      const ly = 640 - i * 62;
      const lit = activeIdx === i;
      ctx.beginPath();
      ctx.moveTo(PLUNGER_X - 7, ly + 5);
      ctx.lineTo(PLUNGER_X, ly - 4);
      ctx.lineTo(PLUNGER_X + 7, ly + 5);
      ctx.strokeStyle = lit ? '#FFD166' : 'rgba(230, 184, 92, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  const headY = PLUNGER_REST_Y + engine.plungerPull * 30;
  const bottomY = 830;

  // Exposed steel coiled spring
  ctx.beginPath();
  const coils = 8;
  const springSpan = Math.max(4, bottomY - headY - 6);
  for (let i = 0; i <= coils; i++) {
    const sy = headY + 6 + (springSpan * i) / coils;
    const sx = PLUNGER_X + (i % 2 === 0 ? -7 : 7);
    if (i === 0) ctx.moveTo(PLUNGER_X, headY + 6);
    else ctx.lineTo(sx, sy);
  }
  ctx.strokeStyle = '#F6EBD4';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vermilion-coral rubber plunger tip with brass collar
  ctx.fillStyle = engine.plungerPull > 0.1 ? '#FFD166' : '#F25444';
  ctx.fillRect(PLUNGER_X - 11, headY, 22, 8);
  ctx.fillStyle = '#E6B85C';
  ctx.fillRect(PLUNGER_X - 11, headY + 6, 22, 2);
  ctx.restore();
}

function drawCornerFlasherDome(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  engine: PinballEngine,
  timeSec: number,
  isAttract: boolean
): void {
  const hasFlash = engine.flashers.length > 0;
  const attractBlink = isAttract && Math.sin(timeSec * 6 + x) > 0.3;
  const active = !engine.isTilted && (hasFlash || attractBlink || engine.overdriveTimer > 0);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = active ? '#FFF3C4' : '#261A38';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = active ? '#FFD166' : '#C99B49';
  ctx.stroke();
  ctx.restore();
}

function drawSaucer(ctx: CanvasRenderingContext2D, engine: PinballEngine, timeSec: number): void {
  const { x, y, radius, activeGlow } = engine.saucer;
  ctx.save();
  ctx.translate(x, y);

  ctx.rotate(timeSec * 1.4);
  ctx.strokeStyle = activeGlow > 0.1 ? '#C5FAF8' : '#36C9C6';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 3.5, 0, Math.PI * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius + 3.5, Math.PI, Math.PI * 1.7);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius - 2, 0, Math.PI * 2);
  ctx.fillStyle = activeGlow > 0.1 ? '#2A7C7B' : '#0E0916';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#E6B85C';
  ctx.stroke();

  drawFourPointStar(ctx, 0, 0, 7, 2.5, activeGlow > 0.1 ? '#FFF9EC' : '#FFD166');
  ctx.restore();
}

function drawSpinner(ctx: CanvasRenderingContext2D, engine: PinballEngine): void {
  const { x1, x2, cy, angle } = engine.spinner;
  const scaleY = Math.cos(angle);
  ctx.save();
  ctx.strokeStyle = '#E6B85C';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x1, cy);
  ctx.lineTo(x2, cy);
  ctx.stroke();

  ctx.fillStyle = '#36C9C6';
  const h = Math.max(2, Math.abs(scaleY) * 10);
  ctx.fillRect(x1 + 6, cy - h / 2, x2 - x1 - 12, h);
  ctx.strokeStyle = '#F6EBD4';
  ctx.lineWidth = 1;
  ctx.strokeRect(x1 + 6, cy - h / 2, x2 - x1 - 12, h);
  ctx.restore();
}

function drawSlingshotBodies(ctx: CanvasRenderingContext2D, engine: PinballEngine): void {
  const leftFace = engine.walls.find((w) => w.isSlingshot === 'left');
  const rightFace = engine.walls.find((w) => w.isSlingshot === 'right');

  ctx.save();
  // Left painted cream/coral slingshot plastic
  ctx.beginPath();
  ctx.moveTo(88, 554);
  ctx.lineTo(144, 694);
  ctx.lineTo(88, 666);
  ctx.closePath();
  ctx.fillStyle = leftFace?.hitFlash && leftFace.hitFlash > 0 ? '#FFD166' : '#F6EBD4';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#F25444';
  ctx.stroke();
  drawFourPointStar(ctx, 106, 640, 10, 3.5, '#F25444');

  // Right painted cream/coral slingshot plastic
  ctx.beginPath();
  ctx.moveTo(400, 554);
  ctx.lineTo(344, 694);
  ctx.lineTo(400, 666);
  ctx.closePath();
  ctx.fillStyle = rightFace?.hitFlash && rightFace.hitFlash > 0 ? '#FFD166' : '#F6EBD4';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#F25444';
  ctx.stroke();
  drawFourPointStar(ctx, 382, 640, 10, 3.5, '#F25444');
  ctx.restore();
}

function drawFlipper(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  angle: number,
  length: number,
  baseR: number,
  tipR: number,
  isTilted: boolean
): void {
  const tipX = px + Math.cos(angle) * length;
  const tipY = py + Math.sin(angle) * length;
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);

  ctx.save();
  // Shadow
  ctx.beginPath();
  ctx.moveTo(px + nx * baseR, py + ny * baseR + 3);
  ctx.lineTo(tipX + nx * tipR, tipY + ny * tipR + 3);
  ctx.arc(tipX, tipY + 3, tipR, angle + Math.PI / 2, angle - Math.PI / 2, true);
  ctx.lineTo(px - nx * baseR, py - ny * baseR + 3);
  ctx.arc(px, py + 3, baseR, angle - Math.PI / 2, angle + Math.PI / 2, true);
  ctx.closePath();
  ctx.fillStyle = 'rgba(8, 4, 15, 0.5)';
  ctx.fill();

  // Vermilion-coral outer rubber band (iconic 1960s EM flipper!)
  ctx.beginPath();
  ctx.moveTo(px + nx * baseR, py + ny * baseR);
  ctx.lineTo(tipX + nx * tipR, tipY + ny * tipR);
  ctx.arc(tipX, tipY, tipR, angle + Math.PI / 2, angle - Math.PI / 2, true);
  ctx.lineTo(px - nx * baseR, py - ny * baseR);
  ctx.arc(px, py, baseR, angle - Math.PI / 2, angle + Math.PI / 2, true);
  ctx.closePath();
  ctx.fillStyle = isTilted ? '#5B4E6B' : '#F25444';
  ctx.fill();

  // Cream-ivory lacquered bat core
  const innerBase = baseR * 0.66;
  const innerTip = tipR * 0.6;
  ctx.beginPath();
  ctx.moveTo(px + nx * innerBase, py + ny * innerBase);
  ctx.lineTo(tipX + nx * innerTip, tipY + ny * innerTip);
  ctx.arc(tipX, tipY, innerTip, angle + Math.PI / 2, angle - Math.PI / 2, true);
  ctx.lineTo(px - nx * innerBase, py - ny * innerBase);
  ctx.arc(px, py, innerBase, angle - Math.PI / 2, angle + Math.PI / 2, true);
  ctx.closePath();
  ctx.fillStyle = isTilted ? '#9C92A8' : '#F6EBD4';
  ctx.fill();

  // Brass pivot cap
  ctx.beginPath();
  ctx.arc(px, py, baseR * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = '#E6B85C';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#120D1D';
  ctx.stroke();

  ctx.restore();
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '255, 209, 102';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}
