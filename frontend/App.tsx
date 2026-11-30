import React, { useEffect, useRef, useState } from 'react';
import {
  CharacterId,
  FighterState,
  GameMode,
  HitBox,
  KorokSpectator,
  Projectile,
  VisualEffect,
  AiDifficulty,
} from './types';
import { CHARACTERS, FighterSelect } from './components/FighterSelect';
import { GameHUD } from './components/GameHUD';
import { UnityInspector } from './components/UnityInspector';
import { TouchControls } from './components/TouchControls';
import { SpriteRenderer } from './services/spriteRenderer';
import { audio } from './services/audioService';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Game flow states
  const [gameMode, setGameMode] = useState<GameMode>('select');
  const [p1CharId, setP1CharId] = useState<CharacterId>('link');
  const [p2CharId, setP2CharId] = useState<CharacterId>('makar');
  const [isP2Ai, setIsP2Ai] = useState<boolean>(true);
  const [roundTimer, setRoundTimer] = useState<number>(99);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [winner, setWinner] = useState<string | null>(null);

  // Inspector states
  const [showHitboxes, setShowHitboxes] = useState<boolean>(false);
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('normal');

  // Input tracking
  const keysRef = useRef<{ [key: string]: boolean }>({});

  // Game Engine Entities stored in refs for 60fps mutability without React render lag
  const p1Ref = useRef<FighterState | null>(null);
  const p2Ref = useRef<FighterState | null>(null);
  const projectilesRef = useRef<Projectile[]>([]);
  const effectsRef = useRef<VisualEffect[]>([]);
  const spectatorsRef = useRef<KorokSpectator[]>([]);
  const screenShakeRef = useRef<number>(0);

  // Helper: initialize Fighter with Smash Bros style shield properties
  const createFighter = (
    id: CharacterId,
    playerId: 1 | 2,
    isAi: boolean,
    startX: number
  ): FighterState => {
    const char = CHARACTERS.find((c) => c.id === id)!;
    return {
      id,
      playerId,
      isAi,
      name: char.name,
      x: startX,
      y: 0,
      vx: 0,
      vy: 0,
      facing: playerId === 1 ? 1 : -1,
      hp: char.maxHp,
      maxHp: char.maxHp,
      mp: 25,
      maxMp: char.maxMp,
      roundsWon: 0,
      state: 'idle',
      stateFrame: 0,
      stateDuration: 0,
      isGrounded: false,
      isBlocking: false,
      canAttack: true,
      comboCount: 0,
      comboTimer: 0,
      hitFlash: 0,
      superArmor: false,
      activeHitbox: null,
      hurtbox: { x: 0, y: 0, w: 40, h: 64 },
      // Smash Bros Shield
      shieldHp: 100,
      maxShieldHp: 100,
      isShieldBroken: false,
      shieldStunTimer: 0,
    };
  };

  // Initialize Spectators on the forest meadow branches and hills
  const initSpectators = (width: number, height: number) => {
    const spectators: KorokSpectator[] = [];
    const colors = ['#86efac', '#fde047', '#f43f5e', '#38bdf8', '#c084fc'];
    const masks: ('leaf' | 'flower' | 'acorn' | 'star')[] = ['leaf', 'flower', 'acorn', 'star'];

    for (let i = 0; i < 9; i++) {
      const x = 70 + i * ((width - 140) / 8);
      const y = height * 0.44 + Math.sin(i * 1.6) * 36;
      spectators.push({
        x,
        y,
        baseY: y,
        maskType: masks[i % masks.length],
        maskColor: colors[i % colors.length],
        bodyColor: i % 2 === 0 ? '#78350f' : '#92400e',
        scale: 0.9 + Math.random() * 0.35,
        animFrame: Math.floor(Math.random() * 100),
        propellerSpeed: 1 + Math.random() * 2,
        hasMaracas: i === 2 || i === 6,
        cheerTimer: 0,
      });
    }
    spectatorsRef.current = spectators;
  };

  // Start Fight handler
  const handleStartFight = (p1Id: CharacterId, p2Id: CharacterId, p2Ai: boolean) => {
    setP1CharId(p1Id);
    setP2CharId(p2Id);
    setIsP2Ai(p2Ai);
    setWinner(null);
    setCurrentRound(1);
    setRoundTimer(99);

    const canvas = canvasRef.current;
    const width = canvas ? canvas.width : 900;
    const height = canvas ? canvas.height : 500;

    p1Ref.current = createFighter(p1Id, 1, false, width * 0.28);
    p2Ref.current = createFighter(p2Id, 2, p2Ai, width * 0.72);
    projectilesRef.current = [];
    effectsRef.current = [];
    initSpectators(width, height);

    setGameMode('fight');
  };

  const handleRematch = () => {
    handleStartFight(p1CharId, p2CharId, isP2Ai);
  };

  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Touch controls adapter
  const handleTouchInput = (action: string, isPressed: boolean) => {
    if (action === 'left') keysRef.current['KeyA'] = isPressed;
    if (action === 'right') keysRef.current['KeyD'] = isPressed;
    if (action === 'jump') keysRef.current['KeyW'] = isPressed;
    if (action === 'block') keysRef.current['KeyS'] = isPressed;
    if (action === 'attack') keysRef.current['KeyJ'] = isPressed;
    if (action === 'heavy') keysRef.current['KeyK'] = isPressed;
    if (action === 'special') keysRef.current['KeyL'] = isPressed;
    if (action === 'super') keysRef.current['Space'] = isPressed;
  };

  // Main 60 FPS Game Loop
  useEffect(() => {
    let animationFrameId: number;
    let lastTime = performance.now();
    let timerTick = 0;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || 900;
      canvas.height = canvas.parentElement?.clientHeight || 500;
      if (spectatorsRef.current.length === 0) {
        initSpectators(canvas.width, canvas.height);
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Break Shield Function (Triggers when shield HP reaches 0)
    const triggerShieldBreak = (f: FighterState) => {
      f.isShieldBroken = true;
      f.isBlocking = false;
      f.state = 'shieldbreak';
      // 3.5 seconds stun at 60 FPS = 210 frames
      f.shieldStunTimer = 210;
      f.stateDuration = 210;
      f.canAttack = false;
      f.activeHitbox = null;
      // Launch player slightly into the air from the explosion
      f.vy = -7.5;
      f.shieldHp = 25; // Recharges slowly after waking up

      audio.playShieldBreak();
      screenShakeRef.current = 18;

      // Spawn burst of crystalline shield shards
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 7;
        effectsRef.current.push({
          id: Math.random(),
          type: 'shield_shard',
          x: f.x,
          y: f.y - 32,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          life: 30 + Math.random() * 15,
          maxLife: 45,
          color: i % 2 === 0 ? '#38bdf8' : '#f87171',
          size: 5 + Math.random() * 6,
          rot: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 8,
        });
      }

      // Large shockwave
      effectsRef.current.push({
        id: Math.random(),
        type: 'shockwave',
        x: f.x,
        y: f.y - 32,
        vx: 0,
        vy: 0,
        life: 25,
        maxLife: 25,
        color: '#ef4444',
        size: 90,
      });

      // Text alert
      effectsRef.current.push({
        id: Math.random(),
        type: 'text',
        text: 'SHIELD BREAK!',
        x: f.x - 45,
        y: f.y - 75,
        vx: 0,
        vy: -1.0,
        life: 45,
        maxLife: 45,
        color: '#ef4444',
        size: 14,
      });

      // Spectators react to dramatic shield pop
      spectatorsRef.current.forEach((k) => (k.cheerTimer = 50));
    };

    const updatePhysics = (
      f: FighterState,
      opp: FighterState,
      groundY: number,
      canvasWidth: number
    ) => {
      // 1. Smash Shield Mechanics (Decay, Break, & Regeneration)
      if (f.isShieldBroken) {
        f.shieldStunTimer--;
        f.state = 'shieldbreak';
        f.canAttack = false;
        f.isBlocking = false;

        // Occasional dizzy star chime
        if (f.shieldStunTimer % 35 === 0 && f.shieldStunTimer > 0) {
          audio.playDizzyChirp();
        }

        if (f.shieldStunTimer <= 0) {
          // Stun wears off!
          f.isShieldBroken = false;
          f.state = 'idle';
          f.stateDuration = 0;
          f.canAttack = true;
          f.shieldHp = 35; // Start with partial shield
        }
      } else if (f.isBlocking) {
        // Shield shrinks steadily over time while held!
        // At 0.45 per frame, a full shield lasts about ~3.7 seconds before shattering
        f.shieldHp = Math.max(0, f.shieldHp - 0.45);
        if (f.shieldHp <= 0) {
          triggerShieldBreak(f);
        }
      } else {
        // Passive shield regeneration when NOT holding shield down
        if (f.shieldHp < f.maxShieldHp) {
          f.shieldHp = Math.min(f.maxShieldHp, f.shieldHp + 0.22);
        }
      }

      // Update state duration & frame
      f.stateFrame++;
      if (f.stateDuration > 0 && f.stateFrame >= f.stateDuration && !f.isShieldBroken) {
        f.state = 'idle';
        f.stateDuration = 0;
        f.canAttack = true;
        f.activeHitbox = null;
        f.superArmor = false;
      }

      // Hit flash decay
      if (f.hitFlash > 0) f.hitFlash--;

      // Combo timer decay
      if (f.comboTimer > 0) {
        f.comboTimer--;
        if (f.comboTimer === 0) f.comboCount = 0;
      }

      // Gravity
      f.vy += 0.8;
      f.x += f.vx;
      f.y += f.vy;

      // Ground collision
      if (f.y >= groundY) {
        f.y = groundY;
        f.vy = 0;
        f.isGrounded = true;
        if (f.state === 'jump' || f.state === 'fall') {
          f.state = 'idle';
        }
      } else {
        f.isGrounded = false;
        if ((f.state === 'idle' || f.state === 'run') && !f.isShieldBroken) {
          f.state = f.vy > 0 ? 'fall' : 'jump';
        }
      }

      // Arena Boundaries
      f.x = Math.max(50, Math.min(canvasWidth - 50, f.x));

      // Friction
      f.vx *= 0.82;

      // Hurtbox positioning
      f.hurtbox = {
        x: f.x - 20,
        y: f.y - 64,
        w: 40,
        h: 64,
      };

      // Passive MP Regen
      if (f.mp < f.maxMp) {
        f.mp += 0.04;
      }
    };

    // AI Decision System with Smash Shield awareness
    const updateAI = (ai: FighterState, player: FighterState) => {
      if (ai.state === 'hit' || ai.state === 'knockdown' || ai.isShieldBroken) return;

      const dist = Math.abs(ai.x - player.x);
      ai.facing = player.x > ai.x ? 1 : -1;

      const reaction =
        aiDifficulty === 'easy' ? 0.02 : aiDifficulty === 'normal' ? 0.05 : aiDifficulty === 'hard' ? 0.09 : 0.14;

      // Release shield if it's getting dangerously low!
      if (ai.isBlocking && ai.shieldHp < 25) {
        ai.isBlocking = false;
        ai.state = 'idle';
      }

      if (Math.random() < reaction) {
        if (dist > 180) {
          if (ai.mp >= 25 && Math.random() < 0.35) {
            triggerSpecial(ai);
          } else {
            ai.vx = ai.facing * 3.8;
            ai.state = 'run';
          }
        } else if (dist < 80) {
          if (player.state === 'attack1' && Math.random() < 0.6 && ai.shieldHp > 30) {
            ai.isBlocking = true;
            ai.state = 'block';
            ai.stateDuration = 20;
          } else if (ai.mp >= ai.maxMp && Math.random() < 0.5) {
            triggerUltimate(ai);
          } else if (Math.random() < 0.6) {
            triggerAttack(ai, 'attack1');
          } else {
            triggerAttack(ai, 'attack2');
          }
        } else {
          if (Math.random() < 0.3 && ai.isGrounded) {
            ai.vy = -12;
            audio.playJump();
          }
        }
      }
    };

    // Trigger Attacks
    const triggerAttack = (f: FighterState, type: 'attack1' | 'attack2') => {
      if (!f.canAttack || f.state === 'hit' || f.isShieldBroken) return;

      f.state = type;
      f.stateFrame = 0;
      f.stateDuration = type === 'attack1' ? 18 : 26;
      f.canAttack = false;

      const isHeavy = type === 'attack2';
      const dmg = isHeavy ? 16 : 9;
      const reach = isHeavy ? 56 : 42;

      f.activeHitbox = {
        x: f.facing === 1 ? f.x : f.x - reach,
        y: f.y - 48,
        w: reach,
        h: 36,
        damage: dmg,
        knockbackX: f.facing * (isHeavy ? 9 : 5),
        knockbackY: isHeavy ? -6 : -3,
        hitstun: isHeavy ? 18 : 12,
      };

      audio.playSwing();

      effectsRef.current.push({
        id: Math.random(),
        type: 'slash',
        x: f.x + f.facing * 24,
        y: f.y - 32,
        vx: 0,
        vy: 0,
        life: 14,
        maxLife: 14,
        color: isHeavy ? '#f59e0b' : '#38bdf8',
        size: reach,
      });
    };

    // Trigger Special Projectile Attack
    const triggerSpecial = (f: FighterState) => {
      if (f.mp < 25 || !f.canAttack || f.isShieldBroken) return;
      f.mp -= 25;
      f.state = 'special';
      f.stateFrame = 0;
      f.stateDuration = 24;
      f.canAttack = false;

      audio.playSpecial();

      let projType: 'blade_beam' | 'leaf_tornado' | 'dark_orb' | 'water_spear' = 'blade_beam';
      if (f.id === 'makar') projType = 'leaf_tornado';
      else if (f.id === 'skullkid') projType = 'dark_orb';
      else if (f.id === 'mipha') projType = 'water_spear';

      projectilesRef.current.push({
        id: Math.random(),
        ownerId: f.playerId,
        type: projType,
        x: f.x + f.facing * 26,
        y: f.y - 32,
        vx: f.facing * 8,
        vy: 0,
        w: 24,
        h: 24,
        damage: 18,
        life: 60,
        maxLife: 60,
        color: '#38bdf8',
        glow: 'rgba(56, 189, 248, 0.5)',
      });
    };

    // Trigger Ultimate Attack
    const triggerUltimate = (f: FighterState) => {
      if (f.mp < f.maxMp || !f.canAttack || f.isShieldBroken) return;
      f.mp = 0;
      f.state = 'ultimate';
      f.stateFrame = 0;
      f.stateDuration = 45;
      f.superArmor = true;
      f.canAttack = false;

      screenShakeRef.current = 24;
      audio.playUltimate();

      spectatorsRef.current.forEach((k) => (k.cheerTimer = 60));

      effectsRef.current.push({
        id: Math.random(),
        type: 'shockwave',
        x: f.x,
        y: f.y,
        vx: 0,
        vy: 0,
        life: 30,
        maxLife: 30,
        color: '#fbbf24',
        size: 160,
      });

      f.activeHitbox = {
        x: f.x - 90,
        y: f.y - 90,
        w: 180,
        h: 90,
        damage: 35,
        knockbackX: f.facing * 14,
        knockbackY: -11,
        hitstun: 30,
        isSuper: true,
      };
    };

    // Handle Input for Player 1 & Local Player 2
    const handleInputs = () => {
      const p1 = p1Ref.current;
      const p2 = p2Ref.current;
      if (!p1) return;

      // P1 Inputs (only if not hit or shield-broken)
      if (p1.state !== 'hit' && p1.state !== 'knockdown' && !p1.isShieldBroken) {
        if (p2) p1.facing = p2.x > p1.x ? 1 : -1;

        if (keysRef.current['KeyA']) {
          p1.vx = -4.8;
          if (p1.isGrounded && p1.state === 'idle') p1.state = 'run';
        } else if (keysRef.current['KeyD']) {
          p1.vx = 4.8;
          if (p1.isGrounded && p1.state === 'idle') p1.state = 'run';
        }

        if (keysRef.current['KeyW'] && p1.isGrounded) {
          p1.vy = -14;
          audio.playJump();
        }

        // P1 Bubble Shield
        p1.isBlocking = Boolean(keysRef.current['KeyS']);
        if (p1.isBlocking && p1.isGrounded) p1.state = 'block';

        if (keysRef.current['KeyJ']) triggerAttack(p1, 'attack1');
        if (keysRef.current['KeyK']) triggerAttack(p1, 'attack2');
        if (keysRef.current['KeyL']) triggerSpecial(p1);
        if (keysRef.current['Space']) triggerUltimate(p1);
      }

      // P2 Inputs (Local 2P)
      if (p2 && !p2.isAi && p2.state !== 'hit' && !p2.isShieldBroken) {
        p2.facing = p1.x > p2.x ? 1 : -1;

        if (keysRef.current['ArrowLeft']) {
          p2.vx = -4.8;
          if (p2.isGrounded && p2.state === 'idle') p2.state = 'run';
        } else if (keysRef.current['ArrowRight']) {
          p2.vx = 4.8;
          if (p2.isGrounded && p2.state === 'idle') p2.state = 'run';
        }

        if (keysRef.current['ArrowUp'] && p2.isGrounded) {
          p2.vy = -14;
          audio.playJump();
        }

        p2.isBlocking = Boolean(keysRef.current['ArrowDown']);
        if (p2.isBlocking && p2.isGrounded) p2.state = 'block';

        if (keysRef.current['Numpad1'] || keysRef.current['Digit1']) triggerAttack(p2, 'attack1');
        if (keysRef.current['Numpad2'] || keysRef.current['Digit2']) triggerAttack(p2, 'attack2');
        if (keysRef.current['Numpad3'] || keysRef.current['Digit3']) triggerSpecial(p2);
        if (keysRef.current['Enter'] || keysRef.current['Numpad0']) triggerUltimate(p2);
      }
    };

    // Collision Detection & Smash Shield Damage
    const checkCollisions = () => {
      const p1 = p1Ref.current;
      const p2 = p2Ref.current;
      if (!p1 || !p2) return;

      const applyHit = (attacker: FighterState, defender: FighterState, hit: HitBox) => {
        // If Defender is holding Bubble Shield and not already broken
        if (defender.isBlocking && !defender.isShieldBroken) {
          // Attacking the shield drains shield HP based on the attack damage!
          const shieldDamage = hit.damage * 1.5;
          defender.shieldHp -= shieldDamage;
          defender.vx = hit.knockbackX * 0.45; // Shield pushback

          audio.playBlock();

          // Spawn shield impact sparks
          effectsRef.current.push({
            id: Math.random(),
            type: 'hitspark',
            x: defender.x,
            y: defender.y - 32,
            vx: 0,
            vy: 0,
            life: 12,
            maxLife: 12,
            color: '#38bdf8',
            size: 20,
          });

          // Did this hit completely shatter the shield?
          if (defender.shieldHp <= 0) {
            triggerShieldBreak(defender);
          }
        } else {
          // Full Direct Hit (unshielded or in shield break stun!)
          let finalDamage = hit.damage;
          // Punish multiplier: extra 25% damage if caught in Shield Break stun!
          if (defender.isShieldBroken) {
            finalDamage = Math.floor(finalDamage * 1.25);
          }

          defender.hp = Math.max(0, defender.hp - finalDamage);
          defender.vx = hit.knockbackX;
          defender.vy = hit.knockbackY;
          defender.state = defender.isShieldBroken ? 'shieldbreak' : 'hit';
          defender.stateFrame = 0;
          if (!defender.isShieldBroken) {
            defender.stateDuration = hit.hitstun;
          }
          defender.hitFlash = 12;

          attacker.mp = Math.min(attacker.maxMp, attacker.mp + 12);
          defender.mp = Math.min(defender.maxMp, defender.mp + 8);

          // Combo tracking
          attacker.comboCount++;
          attacker.comboTimer = 70;

          audio.playHit(hit.isSuper);
          screenShakeRef.current = hit.isSuper ? 16 : 6;

          // Damage pop text
          effectsRef.current.push({
            id: Math.random(),
            type: 'text',
            text: `${finalDamage}`,
            x: defender.x + (Math.random() * 20 - 10),
            y: defender.y - 65,
            vx: 0,
            vy: -1.2,
            life: 25,
            maxLife: 25,
            color: hit.isSuper ? '#fbbf24' : '#ef4444',
            size: 14,
          });

          // Hitspark
          effectsRef.current.push({
            id: Math.random(),
            type: 'hitspark',
            x: defender.x,
            y: defender.y - 35,
            vx: 0,
            vy: 0,
            life: 14,
            maxLife: 14,
            color: '#facc15',
            size: 24,
          });

          if (attacker.comboCount >= 2) {
            spectatorsRef.current.forEach((k) => (k.cheerTimer = 40));
          }
        }
      };

      // Check P1 melee hitbox on P2
      if (p1.activeHitbox) {
        const h = p1.activeHitbox;
        const b = p2.hurtbox;
        if (h.x < b.x + b.w && h.x + h.w > b.x && h.y < b.y + b.h && h.y + h.h > b.y) {
          applyHit(p1, p2, h);
          p1.activeHitbox = null;
        }
      }

      // Check P2 melee hitbox on P1
      if (p2.activeHitbox) {
        const h = p2.activeHitbox;
        const b = p1.hurtbox;
        if (h.x < b.x + b.w && h.x + h.w > b.x && h.y < b.y + b.h && h.y + h.h > b.y) {
          applyHit(p2, p1, h);
          p2.activeHitbox = null;
        }
      }

      // Check Projectiles
      projectilesRef.current.forEach((p) => {
        p.x += p.vx;
        p.life--;

        const target = p.ownerId === 1 ? p2 : p1;
        const attacker = p.ownerId === 1 ? p1 : p2;
        const b = target.hurtbox;

        if (p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) {
          applyHit(attacker, target, {
            x: p.x,
            y: p.y,
            w: p.w,
            h: p.h,
            damage: p.damage,
            knockbackX: (p.vx > 0 ? 1 : -1) * 7,
            knockbackY: -4,
            hitstun: 16,
          });
          p.life = 0;
        }
      });
      projectilesRef.current = projectilesRef.current.filter((p) => p.life > 0);

      // Check KO
      if (p1.hp <= 0 || p2.hp <= 0) {
        if (!winner) {
          const roundWinner = p1.hp > 0 ? p1.name : p2.name;
          if (p1.hp > 0) p1.roundsWon++;
          else p2.roundsWon++;

          if (p1.roundsWon >= 2 || p2.roundsWon >= 2) {
            setWinner(roundWinner);
            audio.playYahaha();
          } else {
            setCurrentRound((r) => r + 1);
            p1.hp = p1.maxHp;
            p2.hp = p2.maxHp;
            p1.shieldHp = p1.maxShieldHp;
            p2.shieldHp = p2.maxShieldHp;
            p1.isShieldBroken = false;
            p2.isShieldBroken = false;
            p1.x = canvas.width * 0.28;
            p2.x = canvas.width * 0.72;
            setRoundTimer(99);
          }
        }
      }
    };

    // The Master Loop
    const renderLoop = (time: number) => {
      const dt = time - lastTime;
      lastTime = time;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      const groundY = height - 90;

      timerTick += dt;
      if (timerTick >= 1000) {
        timerTick = 0;
        setRoundTimer((t) => (t > 0 ? t - 1 : 0));
      }

      spectatorsRef.current.forEach((k) => {
        if (k.cheerTimer > 0) k.cheerTimer--;
      });

      if (gameMode === 'fight' && !winner) {
        handleInputs();
        if (p1Ref.current && p2Ref.current) {
          updatePhysics(p1Ref.current, p2Ref.current, groundY, width);
          updatePhysics(p2Ref.current, p1Ref.current, groundY, width);
          if (p2Ref.current.isAi) updateAI(p2Ref.current, p1Ref.current);
          checkCollisions();
        }
      }

      // Update VFX particles
      effectsRef.current.forEach((fx) => {
        fx.x += fx.vx;
        fx.y += fx.vy;
        fx.life--;
      });
      effectsRef.current = effectsRef.current.filter((fx) => fx.life > 0);

      // Screen Shake
      ctx.save();
      if (screenShakeRef.current > 0) {
        const shakeX = (Math.random() - 0.5) * screenShakeRef.current;
        const shakeY = (Math.random() - 0.5) * screenShakeRef.current;
        ctx.translate(shakeX, shakeY);
        screenShakeRef.current *= 0.88;
        if (screenShakeRef.current < 0.5) screenShakeRef.current = 0;
      }

      // 1. Draw Forest Background & Spectators
      SpriteRenderer.drawBackground(ctx, width, height, time, spectatorsRef.current);

      // 2. Draw Fighters & Bubble Shields
      if (p1Ref.current) SpriteRenderer.drawFighter(ctx, p1Ref.current, time, showHitboxes);
      if (p2Ref.current) SpriteRenderer.drawFighter(ctx, p2Ref.current, time, showHitboxes);

      // 3. Draw Projectiles
      SpriteRenderer.drawProjectiles(ctx, projectilesRef.current, time);

      // 4. Draw Hitsparks, Shards & Visual Effects
      SpriteRenderer.drawEffects(ctx, effectsRef.current);

      ctx.restore();

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    animationFrameId = requestAnimationFrame(renderLoop);
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [gameMode, winner, showHitboxes, aiDifficulty]);

  // Refill Cheat
  const handleRefillMeter = () => {
    if (p1Ref.current) {
      p1Ref.current.mp = p1Ref.current.maxMp;
      p1Ref.current.shieldHp = p1Ref.current.maxShieldHp;
      p1Ref.current.isShieldBroken = false;
    }
    if (p2Ref.current) {
      p2Ref.current.mp = p2Ref.current.maxMp;
      p2Ref.current.shieldHp = p2Ref.current.maxShieldHp;
      p2Ref.current.isShieldBroken = false;
    }
    audio.playYahaha();
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden flex flex-col font-pixel">
      {/* Unity Engine Inspector */}
      <UnityInspector
        showHitboxes={showHitboxes}
        setShowHitboxes={setShowHitboxes}
        aiDifficulty={aiDifficulty}
        setAiDifficulty={setAiDifficulty}
        onRefillMeter={handleRefillMeter}
      />

      {/* Main Pixel Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block cursor-crosshair" />

      {/* Game HUD Overlay */}
      {gameMode === 'fight' && p1Ref.current && p2Ref.current && (
        <>
          <GameHUD
            p1={p1Ref.current}
            p2={p2Ref.current}
            roundTimer={roundTimer}
            currentRound={currentRound}
            winner={winner}
            onRematch={handleRematch}
            onExit={() => {
              setGameMode('select');
              audio.stopBGM();
            }}
          />
          <TouchControls onInput={handleTouchInput} />
        </>
      )}

      {/* Fighter Select Screen */}
      {gameMode === 'select' && (
        <div className="absolute inset-0 z-20">
          <FighterSelect onStartFight={handleStartFight} />
        </div>
      )}
    </div>
  );
}
