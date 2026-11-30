import { CharacterId, FighterState, KorokSpectator, Projectile, VisualEffect } from '../types';

// Pre-cached high-quality canvas forest background matching the user's requested image
let cachedForestCanvas: HTMLCanvasElement | null = null;
let cachedWidth = 0;
let cachedHeight = 0;

export class SpriteRenderer {
  // Generate the sunlit Korok Forest meadow background matching the provided image
  private static renderKorokForestImage(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    time: number
  ) {
    // Check if we need to rebuild background canvas
    if (!cachedForestCanvas || cachedWidth !== width || cachedHeight !== height) {
      cachedForestCanvas = document.createElement('canvas');
      cachedForestCanvas.width = width;
      cachedForestCanvas.height = height;
      const bCtx = cachedForestCanvas.getContext('2d');
      if (bCtx) {
        cachedWidth = width;
        cachedHeight = height;

        // 1. Sky & Sunlit Haze
        const skyGrad = bCtx.createLinearGradient(0, 0, 0, height);
        skyGrad.addColorStop(0, '#c8dc96'); // Warm misty sun canopy
        skyGrad.addColorStop(0.3, '#9cb85c');
        skyGrad.addColorStop(0.65, '#5d8234');
        skyGrad.addColorStop(1, '#2c4a1b');
        bCtx.fillStyle = skyGrad;
        bCtx.fillRect(0, 0, width, height);

        // Distant Mountain Ridge in misty haze
        bCtx.fillStyle = 'rgba(125, 150, 105, 0.45)';
        bCtx.beginPath();
        bCtx.moveTo(0, height * 0.32);
        bCtx.lineTo(width * 0.18, height * 0.22);
        bCtx.lineTo(width * 0.42, height * 0.34);
        bCtx.lineTo(width * 0.75, height * 0.24);
        bCtx.lineTo(width, height * 0.36);
        bCtx.lineTo(width, height);
        bCtx.lineTo(0, height);
        bCtx.fill();

        // 2. Far Woodland Layer (Silhouetted deep trunks & leafy canopies)
        const farColors = ['#496827', '#3d591e', '#54752c'];
        for (let i = 0; i < 18; i++) {
          const tx = (i / 17) * width;
          const ty = height * 0.42 + (Math.sin(i * 2.3) * height * 0.04);
          const trScale = 0.45 + (i % 3) * 0.12;

          // Far trunks
          bCtx.fillStyle = '#2f3b1e';
          bCtx.fillRect(tx - 6 * trScale, ty, 12 * trScale, height * 0.3);

          // Far foliage crowns
          bCtx.fillStyle = farColors[i % farColors.length];
          bCtx.beginPath();
          bCtx.arc(tx, ty - 20 * trScale, 45 * trScale, 0, Math.PI * 2);
          bCtx.fill();
        }

        // 3. Sunlit Grassy Slope Hill (Rolling green hill from the image)
        const hillGrad = bCtx.createLinearGradient(0, height * 0.45, 0, height);
        hillGrad.addColorStop(0, '#8cb845'); // Bright sunlit grass crest
        hillGrad.addColorStop(0.35, '#6a9730');
        hillGrad.addColorStop(0.7, '#487021');
        hillGrad.addColorStop(1, '#244013');
        bCtx.fillStyle = hillGrad;
        bCtx.beginPath();
        bCtx.moveTo(0, height * 0.48);
        bCtx.bezierCurveTo(width * 0.3, height * 0.54, width * 0.65, height * 0.44, width, height * 0.52);
        bCtx.lineTo(width, height);
        bCtx.lineTo(0, height);
        bCtx.fill();

        // 4. Prominent Midground & Foreground Ancient Trees (like in the photo)
        const treeDefs = [
          { xRatio: 0.08, wRatio: 0.045, heightRatio: 0.68 },
          { xRatio: 0.24, wRatio: 0.065, heightRatio: 0.78 },
          { xRatio: 0.48, wRatio: 0.04, heightRatio: 0.62 },
          { xRatio: 0.72, wRatio: 0.085, heightRatio: 0.85 }, // Large foreground tree on right
          { xRatio: 0.86, wRatio: 0.06, heightRatio: 0.74 },
        ];

        treeDefs.forEach((tree) => {
          const tx = tree.xRatio * width;
          const tw = tree.wRatio * width;
          const ty = height * 0.18;

          // Tree trunk (textured bark)
          bCtx.fillStyle = '#4a4427';
          bCtx.beginPath();
          bCtx.moveTo(tx - tw * 0.45, height);
          bCtx.lineTo(tx - tw * 0.35, ty + height * 0.3);
          // Left branch
          bCtx.lineTo(tx - tw * 1.2, ty + height * 0.15);
          bCtx.lineTo(tx - tw * 0.8, ty + height * 0.13);
          bCtx.lineTo(tx - tw * 0.15, ty + height * 0.25);
          // Right branch
          bCtx.lineTo(tx + tw * 1.1, ty + height * 0.14);
          bCtx.lineTo(tx + tw * 1.3, ty + height * 0.18);
          bCtx.lineTo(tx + tw * 0.3, ty + height * 0.3);
          bCtx.lineTo(tx + tw * 0.45, height);
          bCtx.closePath();
          bCtx.fill();

          // Bark highlights & moss
          bCtx.fillStyle = '#657032';
          bCtx.beginPath();
          bCtx.moveTo(tx - tw * 0.3, height);
          bCtx.lineTo(tx - tw * 0.2, ty + height * 0.35);
          bCtx.lineTo(tx - tw * 0.05, height);
          bCtx.fill();

          // Canopy Leaves Clusters
          const leafColors = ['#5b8c2c', '#75a836', '#98c848', '#497321'];
          for (let c = 0; c < 7; c++) {
            const ox = (c - 3) * tw * 0.55;
            const oy = ty + (c % 3) * 18 - 25;
            const rad = tw * (0.8 + (c % 3) * 0.35);
            bCtx.fillStyle = leafColors[c % leafColors.length];
            bCtx.beginPath();
            bCtx.ellipse(tx + ox, oy, rad, rad * 0.8, (c - 3) * 0.15, 0, Math.PI * 2);
            bCtx.fill();
          }
        });

        // 5. Wild Purple / Lavender Flowers & Foreground Tall Grass Blades
        for (let g = 0; g < width; g += 7) {
          const grassHeight = 35 + ((g * 13) % 45);
          const tilt = ((g % 5) - 2) * 5;
          bCtx.strokeStyle = g % 3 === 0 ? '#638c26' : g % 2 === 0 ? '#7ca92f' : '#46681b';
          bCtx.lineWidth = 3;
          bCtx.beginPath();
          bCtx.moveTo(g, height);
          bCtx.quadraticCurveTo(g + tilt, height - grassHeight * 0.6, g + tilt * 1.8, height - grassHeight);
          bCtx.stroke();

          // Delicate Wildflowers (matching foreground purple flowers in user image)
          if (g % 38 === 0) {
            const fy = height - grassHeight * 0.85;
            bCtx.fillStyle = '#a855f7'; // Lavender purple petals
            bCtx.beginPath();
            bCtx.arc(g + tilt * 1.5 - 4, fy, 4, 0, Math.PI * 2);
            bCtx.arc(g + tilt * 1.5 + 4, fy, 4, 0, Math.PI * 2);
            bCtx.arc(g + tilt * 1.5, fy - 4, 4, 0, Math.PI * 2);
            bCtx.fill();
            bCtx.fillStyle = '#fef08a'; // Yellow center
            bCtx.beginPath();
            bCtx.arc(g + tilt * 1.5, fy - 1, 2.5, 0, Math.PI * 2);
            bCtx.fill();
          }
        }
      }
    }

    // Blit the cached scenic forest
    if (cachedForestCanvas) {
      ctx.drawImage(cachedForestCanvas, 0, 0);
    }

    // 6. Dynamic Volumetric God-Rays (Sun shafts streaming down through the foliage)
    ctx.save();
    const rayAngle = -0.38;
    ctx.rotate(rayAngle);
    for (let r = 0; r < 4; r++) {
      const rx = (width * 0.15 + r * 280) - 200;
      const alpha = 0.08 + Math.sin(time * 0.001 + r) * 0.03;
      const grad = ctx.createLinearGradient(rx, -100, rx + 140, height * 1.4);
      grad.addColorStop(0, `rgba(254, 240, 138, ${alpha * 1.4})`);
      grad.addColorStop(0.5, `rgba(217, 249, 157, ${alpha})`);
      grad.addColorStop(1, 'rgba(217, 249, 157, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx, -100, 140, height * 1.6);
    }
    ctx.restore();
  }

  // Draw the entire Korok Forest background, spectators, and fighting stage
  static drawBackground(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    time: number,
    spectators: KorokSpectator[]
  ) {
    // 1. Draw the user's requested sunlit Korok forest image
    this.renderKorokForestImage(ctx, width, height, time);

    // 2. Spectators cheering from the tree branches and grass mounds
    this.drawSpectators(ctx, spectators, time);

    // 3. Fighting Arena Platform (Ancient Sacred Stone Slab with Korok Moss)
    const groundY = height - 90;

    // Sacred Stone Arena Slab
    ctx.save();
    ctx.fillStyle = 'rgba(24, 46, 32, 0.95)';
    ctx.fillRect(0, groundY, width, 90);

    // Lush Green Moss Trim
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, groundY, width, 8);

    // Ancient Korok Runes on the Stone Floor
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(width / 2, groundY + 45, 60, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(width / 2, groundY + 45, 30, 0, Math.PI * 1.5);
    ctx.stroke();

    // Ancient Weathered Pillars at the Arena Edges
    this.drawPillar(ctx, 60, groundY - 140, 50, 140);
    this.drawPillar(ctx, width - 110, groundY - 140, 50, 140);
    ctx.restore();

    // 4. Ambient Floating Korok Spores / Fireflies
    this.drawFloatingSpores(ctx, width, height, time);
  }

  private static drawPillar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    ctx.save();
    ctx.fillStyle = '#1b3829';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(x - 6, y - 6, w + 12, 14);
    // Glowing emerald rune
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private static drawSpectators(ctx: CanvasRenderingContext2D, spectators: KorokSpectator[], time: number) {
    spectators.forEach((k) => {
      ctx.save();
      ctx.translate(k.x, k.y);

      // Bounce animation if cheering
      const bounce =
        k.cheerTimer > 0 ? Math.abs(Math.sin(time * 0.015)) * 14 : Math.sin(time * 0.003 + k.x) * 4;
      ctx.translate(0, -bounce);

      // Body (brown/wooden pear shape)
      ctx.fillStyle = k.bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 * k.scale, 14 * k.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mask (Leaf, Flower, Acorn, etc.)
      ctx.fillStyle = k.maskColor;
      if (k.maskType === 'leaf') {
        ctx.beginPath();
        ctx.moveTo(0, -14 * k.scale);
        ctx.quadraticCurveTo(12 * k.scale, -4 * k.scale, 0, 10 * k.scale);
        ctx.quadraticCurveTo(-12 * k.scale, -4 * k.scale, 0, -14 * k.scale);
        ctx.fill();
      } else if (k.maskType === 'flower') {
        ctx.beginPath();
        ctx.arc(0, -2 * k.scale, 10 * k.scale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, -2 * k.scale, 9 * k.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eye holes
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(-4 * k.scale, -4 * k.scale, 2.5 * k.scale, 3.5 * k.scale);
      ctx.fillRect(2 * k.scale, -4 * k.scale, 2.5 * k.scale, 3.5 * k.scale);

      // Propeller stick
      const propAngle = (time * 0.01 * k.propellerSpeed) % (Math.PI * 2);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2 * k.scale;
      ctx.beginPath();
      ctx.moveTo(0, -14 * k.scale);
      ctx.lineTo(0, -20 * k.scale);
      ctx.stroke();

      // Propeller blades
      ctx.fillStyle = '#fbbf24';
      ctx.save();
      ctx.translate(0, -20 * k.scale);
      ctx.rotate(propAngle);
      ctx.fillRect(-10 * k.scale, -2 * k.scale, 20 * k.scale, 4 * k.scale);
      ctx.restore();

      // Maracas
      if (k.hasMaracas) {
        const shake = Math.sin(time * 0.02) * 5;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(14 * k.scale, -6 * k.scale + shake, 5 * k.scale, 0, Math.PI * 2);
        ctx.arc(-14 * k.scale, -6 * k.scale - shake, 5 * k.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    });
  }

  private static drawFloatingSpores(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
    ctx.save();
    for (let i = 0; i < 24; i++) {
      const seed = i * 49.3;
      const x = (seed * 17 + time * 0.03) % width;
      const y = (seed * 23 + Math.sin(time * 0.001 + seed) * 40 + time * 0.01) % (height - 90);
      const rad = 2 + (i % 3);

      const alpha = 0.3 + 0.4 * Math.sin(time * 0.003 + seed);
      ctx.fillStyle = i % 2 === 0 ? `rgba(250, 204, 21, ${alpha})` : `rgba(134, 239, 172, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw Pixel Fighter & Super Smash Bros Bubble Shield
  static drawFighter(ctx: CanvasRenderingContext2D, fighter: FighterState, time: number, showHitboxes = false) {
    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing, 1);

    const isFlashing = fighter.hitFlash > 0 && Math.floor(time / 40) % 2 === 0;

    // Ground Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Render Fighter Character
    if (fighter.id === 'link') {
      this.drawLink(ctx, fighter, time, isFlashing);
    } else if (fighter.id === 'makar') {
      this.drawMakar(ctx, fighter, time, isFlashing);
    } else if (fighter.id === 'skullkid') {
      this.drawSkullKid(ctx, fighter, time, isFlashing);
    } else if (fighter.id === 'mipha') {
      this.drawMipha(ctx, fighter, time, isFlashing);
    }

    // Super Smash Bros Style Bubble Shield
    if (fighter.isBlocking && !fighter.isShieldBroken) {
      const shieldRatio = Math.max(0.15, fighter.shieldHp / fighter.maxShieldHp);
      // Radius shrinks from 46 down to ~16 as it takes damage or is held
      const radius = 46 * shieldRatio;
      const centerY = -32;

      ctx.save();
      // Shield color transitions from radiant Cyan -> Yellow -> Dangerous Crimson Red
      let fillColor = 'rgba(56, 189, 248, 0.35)';
      let strokeColor = '#38bdf8';
      let rimGlow = 'rgba(56, 189, 248, 0.8)';

      if (shieldRatio < 0.38) {
        // Critical danger (almost breaking!)
        fillColor = 'rgba(239, 68, 68, 0.55)';
        strokeColor = '#ef4444';
        rimGlow = 'rgba(239, 68, 68, 0.9)';
      } else if (shieldRatio < 0.68) {
        // Medium damage
        fillColor = 'rgba(251, 191, 36, 0.45)';
        strokeColor = '#f59e0b';
        rimGlow = 'rgba(251, 191, 36, 0.85)';
      }

      // Outer Glow & Bubble Sphere
      ctx.shadowColor = rimGlow;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3.5;
      ctx.fillStyle = fillColor;

      ctx.beginPath();
      ctx.arc(0, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Energy Specular Highlight / Hexagonal shimmer
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-radius * 0.35, centerY - radius * 0.35, radius * 0.28, radius * 0.14, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Pulsing low-shield warning crackle
      if (shieldRatio < 0.38) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.3, centerY - radius * 0.2);
        ctx.lineTo(0, centerY);
        ctx.lineTo(radius * 0.4, centerY + radius * 0.2);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Shield Break Dizzy Stars animation
    if (fighter.isShieldBroken) {
      ctx.save();
      const starsY = -74;
      const starRadius = 22;
      for (let s = 0; s < 4; s++) {
        const starAngle = time * 0.008 + (s * Math.PI) / 2;
        const sx = Math.cos(starAngle) * starRadius;
        const sy = starsY + Math.sin(starAngle) * 7;

        ctx.fillStyle = s % 2 === 0 ? '#fde047' : '#f97316';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        // Little 4-pointed star
        ctx.moveTo(sx, sy - 5);
        ctx.lineTo(sx + 2, sy - 2);
        ctx.lineTo(sx + 5, sy);
        ctx.lineTo(sx + 2, sy + 2);
        ctx.lineTo(sx, sy + 5);
        ctx.lineTo(sx - 2, sy + 2);
        ctx.lineTo(sx - 5, sy);
        ctx.lineTo(sx - 2, sy - 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Super MP Aura
    if (fighter.mp >= fighter.maxMp) {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.lineWidth = 2;
      const pulse = Math.sin(time * 0.01) * 4;
      ctx.strokeRect(-24 - pulse, -70 - pulse, 48 + pulse * 2, 70 + pulse * 2);
      ctx.restore();
    }

    ctx.restore();

    // Debug Hitbox / Hurtbox Overlay
    if (showHitboxes) {
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.8)';
      ctx.lineWidth = 2;
      ctx.strokeRect(fighter.hurtbox.x, fighter.hurtbox.y, fighter.hurtbox.w, fighter.hurtbox.h);

      if (fighter.activeHitbox) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.fillRect(
          fighter.activeHitbox.x,
          fighter.activeHitbox.y,
          fighter.activeHitbox.w,
          fighter.activeHitbox.h
        );
        ctx.strokeRect(
          fighter.activeHitbox.x,
          fighter.activeHitbox.y,
          fighter.activeHitbox.w,
          fighter.activeHitbox.h
        );
      }
    }
  }

  // 1. Link (Hero of the Wild)
  private static drawLink(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    time: number,
    flash: boolean
  ) {
    const tunicColor = flash ? '#ffffff' : '#0284c7';
    const skinColor = flash ? '#ffffff' : '#fcd34d';
    const hairColor = flash ? '#ffffff' : '#d97706';
    const pantsColor = flash ? '#ffffff' : '#e2e8f0';
    const swordSteel = flash ? '#ffffff' : '#94a3b8';

    const bob = f.isShieldBroken
      ? Math.sin(time * 0.01) * 3
      : f.state === 'run'
      ? Math.sin(time * 0.02) * 4
      : Math.sin(time * 0.005) * 2;

    // Body / Legs
    ctx.fillStyle = pantsColor;
    ctx.fillRect(-10, -18 + bob, 8, 18);
    ctx.fillRect(2, -18 + bob, 8, 18);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-12, -4 + bob, 10, 6);
    ctx.fillRect(0, -4 + bob, 10, 6);

    // Tunic Torso
    ctx.fillStyle = tunicColor;
    ctx.fillRect(-12, -42 + bob, 24, 26);

    // White Champion's Stripe
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -38 + bob, 8, 16);

    // Head
    ctx.fillStyle = skinColor;
    ctx.fillRect(-10, -58 + bob, 20, 16);

    // Hair
    ctx.fillStyle = hairColor;
    ctx.fillRect(-12, -62 + bob, 24, 8);
    ctx.fillRect(-14, -58 + bob, 6, 12);
    ctx.fillRect(8, -58 + bob, 6, 8);

    // Eyes (X eyes if shield-broken dizzy!)
    ctx.fillStyle = '#0f172a';
    if (f.isShieldBroken) {
      // Dizzy spirals / crossed eyes
      ctx.font = 'bold 8px monospace';
      ctx.fillText('x', 2, -50 + bob);
    } else {
      ctx.fillRect(2, -52 + bob, 4, 4);
    }

    // Weapons
    ctx.save();
    if (f.state === 'attack1' || f.state === 'attack2') {
      ctx.fillStyle = swordSteel;
      ctx.fillRect(10, -42 + bob, 38, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(12, -44 + bob, 36, 2);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(8, -46 + bob, 4, 14);
    } else if (f.state === 'ultimate') {
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(6, -82, 8, 48);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.fillRect(2, -90, 16, 56);
    } else if (!f.isShieldBroken) {
      ctx.fillStyle = swordSteel;
      ctx.fillRect(8, -32 + bob, 16, 4);
    }
    ctx.restore();
  }

  // 2. Makar (Korok Sage)
  private static drawMakar(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    time: number,
    flash: boolean
  ) {
    const woodColor = flash ? '#ffffff' : '#78350f';
    const leafColor = flash ? '#ffffff' : '#4ade80';
    const bob = Math.sin(time * 0.01) * 3;

    ctx.fillStyle = woodColor;
    ctx.beginPath();
    ctx.ellipse(0, -22 + bob, 20, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#451a03';
    ctx.fillRect(-12, -4 + bob, 8, 6);
    ctx.fillRect(4, -4 + bob, 8, 6);

    // Leaf Mask
    ctx.fillStyle = leafColor;
    ctx.beginPath();
    ctx.moveTo(0, -48 + bob);
    ctx.bezierCurveTo(24, -36 + bob, 22, -8 + bob, 0, 2 + bob);
    ctx.bezierCurveTo(-22, -8 + bob, -24, -36 + bob, 0, -48 + bob);
    ctx.fill();

    // Mask Eyes
    ctx.fillStyle = '#0f172a';
    if (f.isShieldBroken) {
      ctx.font = 'bold 8px monospace';
      ctx.fillText('x', -6, -23 + bob);
      ctx.fillText('x', 4, -23 + bob);
    } else {
      ctx.fillRect(-6, -26 + bob, 4, 6);
      ctx.fillRect(4, -26 + bob, 4, 6);
    }

    if (f.state === 'attack1' || f.state === 'attack2') {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(22, -24 + bob, 24, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.state === 'ultimate') {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, -26 + bob, 28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(14, -26 + bob, 14, 8, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(10, -20 + bob, 4, 14);
    }
  }

  // 3. Skull Kid (Twilight Imp)
  private static drawSkullKid(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    time: number,
    flash: boolean
  ) {
    const cloakColor = flash ? '#ffffff' : '#ea580c';
    const hatColor = flash ? '#ffffff' : '#c2410c';
    const maskPurple = flash ? '#ffffff' : '#a855f7';
    const bob = Math.sin(time * 0.012) * 3;

    ctx.fillStyle = '#78350f';
    ctx.fillRect(-6, -16 + bob, 4, 16);
    ctx.fillRect(4, -16 + bob, 4, 16);

    ctx.fillStyle = cloakColor;
    ctx.beginPath();
    ctx.moveTo(-16, -20 + bob);
    ctx.lineTo(16, -20 + bob);
    ctx.lineTo(20, 2 + bob);
    ctx.lineTo(-20, 2 + bob);
    ctx.fill();

    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.moveTo(-28, -44 + bob);
    ctx.lineTo(28, -44 + bob);
    ctx.lineTo(0, -78 + bob);
    ctx.fill();

    ctx.fillStyle = maskPurple;
    ctx.fillRect(-12, -42 + bob, 24, 20);

    ctx.fillStyle = '#fde047';
    if (f.isShieldBroken) {
      ctx.font = 'bold 8px monospace';
      ctx.fillText('x', -6, -32 + bob);
      ctx.fillText('x', 4, -32 + bob);
    } else {
      ctx.fillRect(-8, -36 + bob, 6, 6);
      ctx.fillRect(4, -36 + bob, 6, 6);
    }

    if (f.state === 'attack1' || f.state === 'attack2') {
      ctx.fillStyle = '#9333ea';
      ctx.fillRect(12, -32 + bob, 32, 6);
    }
  }

  // 4. Mipha (Zora Princess)
  private static drawMipha(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    time: number,
    flash: boolean
  ) {
    const skinRed = flash ? '#ffffff' : '#f43f5e';
    const creamWhite = flash ? '#ffffff' : '#fff1f2';
    const tridentSilver = flash ? '#ffffff' : '#e0e7ff';
    const bob = Math.sin(time * 0.008) * 2;

    ctx.fillStyle = skinRed;
    ctx.fillRect(-8, -18 + bob, 6, 18);
    ctx.fillRect(2, -18 + bob, 6, 18);

    ctx.fillStyle = skinRed;
    ctx.fillRect(-10, -42 + bob, 20, 24);
    ctx.fillStyle = creamWhite;
    ctx.fillRect(-4, -38 + bob, 8, 16);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-10, -30 + bob, 20, 4);

    ctx.fillStyle = skinRed;
    ctx.fillRect(-8, -58 + bob, 16, 16);
    ctx.beginPath();
    ctx.arc(-2, -60 + bob, 10, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    if (f.isShieldBroken) {
      ctx.font = 'bold 7px monospace';
      ctx.fillText('x', 2, -52 + bob);
    } else {
      ctx.fillRect(2, -54 + bob, 3, 3);
    }

    ctx.save();
    if (f.state === 'attack1' || f.state === 'attack2') {
      ctx.fillStyle = tridentSilver;
      ctx.fillRect(8, -36 + bob, 46, 4);
      ctx.fillRect(50, -42 + bob, 6, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(52, -44 + bob, 4, 20);
    } else if (!f.isShieldBroken) {
      ctx.fillStyle = tridentSilver;
      ctx.fillRect(10, -68 + bob, 4, 60);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(8, -76 + bob, 8, 10);
    }
    ctx.restore();
  }

  // Draw Projectiles
  static drawProjectiles(ctx: CanvasRenderingContext2D, projectiles: Projectile[], time: number) {
    projectiles.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);

      if (p.type === 'blade_beam') {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, 0, p.w, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-4, 0, p.w * 0.7, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.fill();
      } else if (p.type === 'leaf_tornado') {
        ctx.save();
        ctx.rotate(time * 0.02);
        ctx.fillStyle = '#22c55e';
        for (let i = 0; i < 4; i++) {
          ctx.rotate((Math.PI * 2) / 4);
          ctx.beginPath();
          ctx.ellipse(14, 0, 10, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (p.type === 'dark_orb') {
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(0, 0, p.w, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'water_spear') {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-p.w / 2, -4, p.w, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.w / 2 - 6, -6, 8, 12);
      }
      ctx.restore();
    });
  }

  // Draw Visual FX (Slash arcs, Hitsparks, Damage text, and Glass Shield Shards)
  static drawEffects(ctx: CanvasRenderingContext2D, effects: VisualEffect[]) {
    effects.forEach((fx) => {
      ctx.save();
      const progress = fx.life / fx.maxLife;

      if (fx.type === 'text') {
        ctx.font = 'bold 15px "Press Start 2P", monospace';
        ctx.fillStyle = fx.color;
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 4;
        ctx.fillText(fx.text || '', fx.x, fx.y);
      } else if (fx.type === 'shield_shard') {
        // Crystalline breaking shield shards
        ctx.translate(fx.x, fx.y);
        ctx.rotate((fx.rot || 0) + (1 - progress) * (fx.rotSpeed || 4));
        ctx.fillStyle = fx.color;
        ctx.beginPath();
        ctx.moveTo(0, -fx.size);
        ctx.lineTo(fx.size * 0.8, fx.size * 0.8);
        ctx.lineTo(-fx.size * 0.8, fx.size * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (fx.type === 'hitspark') {
        ctx.translate(fx.x, fx.y);
        ctx.fillStyle = fx.color;
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          const dist = (1 - progress) * fx.size;
          ctx.fillRect(Math.cos(angle) * dist, Math.sin(angle) * dist, 4, 4);
        }
      } else if (fx.type === 'slash') {
        ctx.translate(fx.x, fx.y);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 4 * progress;
        ctx.beginPath();
        ctx.arc(0, 0, fx.size, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();
      } else if (fx.type === 'shockwave') {
        ctx.translate(fx.x, fx.y);
        ctx.strokeStyle = `rgba(251, 191, 36, ${progress})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, (1 - progress) * fx.size, ((1 - progress) * fx.size) / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });
  }
}
