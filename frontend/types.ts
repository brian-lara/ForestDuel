export type CharacterId = 'link' | 'makar' | 'skullkid' | 'mipha';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  weapon: string;
  color: string;
  glowColor: string;
  description: string;
  maxHp: number;
  maxMp: number;
  speed: number;
  jumpForce: number;
  specialName: string;
  specialDesc: string;
  ultimateName: string;
}

export type ActionState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'fall'
  | 'attack1'
  | 'attack2'
  | 'special'
  | 'ultimate'
  | 'block'
  | 'hit'
  | 'shieldbreak'
  | 'knockdown'
  | 'victory';

export interface HitBox {
  x: number;
  y: number;
  w: number;
  h: number;
  damage: number;
  knockbackX: number;
  knockbackY: number;
  hitstun: number;
  isSuper?: boolean;
}

export interface HurtBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FighterState {
  id: CharacterId;
  playerId: 1 | 2;
  isAi: boolean;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1; // 1 = right, -1 = left
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  roundsWon: number;
  state: ActionState;
  stateFrame: number;
  stateDuration: number;
  isGrounded: boolean;
  isBlocking: boolean;
  canAttack: boolean;
  comboCount: number;
  comboTimer: number;
  hitFlash: number;
  superArmor: boolean;
  activeHitbox: HitBox | null;
  hurtbox: HurtBox;
  // Super Smash Bros style bubble shield
  shieldHp: number;
  maxShieldHp: number;
  isShieldBroken: boolean;
  shieldStunTimer: number;
}

export interface Projectile {
  id: number;
  ownerId: 1 | 2;
  type: 'blade_beam' | 'leaf_tornado' | 'dark_orb' | 'water_spear';
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
  glow: string;
  isSuper?: boolean;
}

export interface VisualEffect {
  id: number;
  type: 'slash' | 'hitspark' | 'smoke' | 'spore' | 'leaf' | 'text' | 'shockwave' | 'shield_shard';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  text?: string;
  rot?: number;
  rotSpeed?: number;
}

export interface KorokSpectator {
  x: number;
  y: number;
  maskType: 'leaf' | 'flower' | 'acorn' | 'star';
  maskColor: string;
  bodyColor: string;
  scale: number;
  animFrame: number;
  propellerSpeed: number;
  hasMaracas: boolean;
  cheerTimer: number;
  baseY: number;
}

export type GameMode = 'select' | 'fight' | 'gameover';
export type AiDifficulty = 'easy' | 'normal' | 'hard' | 'master';
