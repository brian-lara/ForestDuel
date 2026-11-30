import React, { useState } from 'react';
import { CharacterDef, CharacterId } from '../types';
import { audio } from '../services/audioService';
import { Swords, Sparkles, Shield, Zap, Play, Bot, Users } from 'lucide-react';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'link',
    name: 'Link',
    title: 'Hero of the Wild',
    weapon: 'Master Sword & Deku Shield',
    color: '#0284c7',
    glowColor: 'rgba(56, 189, 248, 0.6)',
    description: 'Master swordsman with rapid 3-hit combos, agile rolls, and the radiant Master Sword Blade Beam.',
    maxHp: 100,
    maxMp: 100,
    speed: 5.4,
    jumpForce: 13.5,
    specialName: 'Blade Beam',
    specialDesc: 'Unleashes a sweeping crescent of pure light across the battlefield.',
    ultimateName: 'Master Sword Judgement',
  },
  {
    id: 'makar',
    name: 'Makar',
    title: 'Korok Sage',
    weapon: 'Golden Maracas & Deku Fan',
    color: '#16a34a',
    glowColor: 'rgba(34, 197, 94, 0.6)',
    description: 'Playful Korok maestro who summons whirlwinds and commands the Great Deku Tree roots.',
    maxHp: 95,
    maxMp: 110,
    speed: 4.8,
    jumpForce: 14.5,
    specialName: 'Leaf Tornado',
    specialDesc: 'Fires a swirling vortex of razor leaves that juggles opponents.',
    ultimateName: 'Deku Tree Wrath',
  },
  {
    id: 'skullkid',
    name: 'Skull Kid',
    title: 'Forest Trickster',
    weapon: 'Twilight Flute & Needles',
    color: '#ea580c',
    glowColor: 'rgba(234, 88, 12, 0.6)',
    description: 'High-speed elusive imp with dark magic orbs and erratic aerial acrobatics.',
    maxHp: 90,
    maxMp: 120,
    speed: 6.0,
    jumpForce: 15.0,
    specialName: 'Twilight Fireball',
    specialDesc: 'Hurls an explosive dark flame sphere that bounces off the ground.',
    ultimateName: 'Majora Eclipse',
  },
  {
    id: 'mipha',
    name: 'Mipha',
    title: 'Zora Princess',
    weapon: 'Lightscale Trident',
    color: '#e11d48',
    glowColor: 'rgba(225, 29, 72, 0.6)',
    description: 'Long-range spear fighter with multi-hit thrusts and torrential water cascades.',
    maxHp: 105,
    maxMp: 90,
    speed: 5.0,
    jumpForce: 13.0,
    specialName: 'Water Piercer',
    specialDesc: 'Launches a high-velocity hydro spear that pierces straight through defenses.',
    ultimateName: "Mipha's Grace Flood",
  },
];

interface Props {
  onStartFight: (p1: CharacterId, p2: CharacterId, isP2Ai: boolean) => void;
}

export const FighterSelect: React.FC<Props> = ({ onStartFight }) => {
  const [p1Selection, setP1Selection] = useState<CharacterId>('link');
  const [p2Selection, setP2Selection] = useState<CharacterId>('makar');
  const [isP2Ai, setIsP2Ai] = useState<boolean>(true);

  const p1Char = CHARACTERS.find((c) => c.id === p1Selection)!;
  const p2Char = CHARACTERS.find((c) => c.id === p2Selection)!;

  const handleStart = () => {
    audio.playYahaha();
    audio.startBGM();
    onStartFight(p1Selection, p2Selection, isP2Ai);
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-6 bg-slate-950/90 backdrop-blur-md overflow-y-auto">
      {/* Title Header */}
      <div className="text-center mt-2 z-10">
        <div className="flex items-center justify-center gap-3">
          <Sparkles className="w-6 h-6 text-emerald-400 animate-spin" />
          <h1 className="text-2xl md:text-4xl font-pixel text-emerald-400 drop-shadow-[0_4px_12px_rgba(52,211,153,0.5)] tracking-wider">
            KOROK DUEL
          </h1>
          <Sparkles className="w-6 h-6 text-emerald-400 animate-spin" />
        </div>
        <p className="text-xs md:text-sm font-retro text-emerald-200/80 mt-1">
          CHOOSE YOUR CHAMPION • 1v1 FOREST ARENA
        </p>
      </div>

      {/* Mode Selector */}
      <div className="flex items-center gap-4 bg-slate-900/80 p-2 rounded-xl border border-emerald-900/60 my-2">
        <button
          onClick={() => {
            setIsP2Ai(true);
            audio.playSwing();
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-pixel transition-all ${
            isP2Ai
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Bot className="w-4 h-4" /> 1P VS CPU
        </button>
        <button
          onClick={() => {
            setIsP2Ai(false);
            audio.playSwing();
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-pixel transition-all ${
            !isP2Ai
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" /> 1P VS 2P (LOCAL)
        </button>
      </div>

      {/* Main Selection Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl my-auto">
        {/* PLAYER 1 CARD */}
        <div className="bg-slate-900/70 border-2 border-cyan-500/40 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-cyan-900/40 pb-2">
              <span className="text-xs font-pixel text-cyan-400 flex items-center gap-2">
                <Swords className="w-4 h-4" /> PLAYER 1
              </span>
              <span className="text-sm font-retro text-cyan-300 font-bold">{p1Char.title}</span>
            </div>

            <div className="grid grid-cols-4 gap-2 mb-4">
              {CHARACTERS.map((char) => (
                <button
                  key={char.id}
                  onClick={() => {
                    setP1Selection(char.id);
                    audio.playHit();
                  }}
                  className={`p-2 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1 ${
                    p1Selection === char.id
                      ? 'border-cyan-400 bg-cyan-950/80 scale-105 shadow-md shadow-cyan-500/40'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center font-pixel text-base"
                    style={{ backgroundColor: char.color }}
                  >
                    {char.name[0]}
                  </div>
                  <span className="text-[10px] font-pixel text-slate-300 truncate w-full text-center">
                    {char.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <h3 className="text-base font-pixel text-cyan-300">{p1Char.name}</h3>
              <p className="text-xs font-retro text-slate-300 leading-relaxed">{p1Char.description}</p>
              <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[11px] font-pixel text-slate-400">
                <div>
                  WEAPON: <span className="text-white">{p1Char.weapon}</span>
                </div>
                <div>
                  SPECIAL: <span className="text-cyan-400">{p1Char.specialName}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PLAYER 2 / CPU CARD */}
        <div className="bg-slate-900/70 border-2 border-rose-500/40 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 border-b border-rose-900/40 pb-2">
              <span className="text-xs font-pixel text-rose-400 flex items-center gap-2">
                {isP2Ai ? <Bot className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                {isP2Ai ? 'CPU OPPONENT' : 'PLAYER 2'}
              </span>
              <span className="text-sm font-retro text-rose-300 font-bold">{p2Char.title}</span>
            </div>

            <div className="grid grid-cols-4 gap-2 mb-4">
              {CHARACTERS.map((char) => (
                <button
                  key={char.id}
                  onClick={() => {
                    setP2Selection(char.id);
                    audio.playHit();
                  }}
                  className={`p-2 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1 ${
                    p2Selection === char.id
                      ? 'border-rose-400 bg-rose-950/80 scale-105 shadow-md shadow-rose-500/40'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center font-pixel text-base"
                    style={{ backgroundColor: char.color }}
                  >
                    {char.name[0]}
                  </div>
                  <span className="text-[10px] font-pixel text-slate-300 truncate w-full text-center">
                    {char.name}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <h3 className="text-base font-pixel text-rose-300">{p2Char.name}</h3>
              <p className="text-xs font-retro text-slate-300 leading-relaxed">{p2Char.description}</p>
              <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[11px] font-pixel text-slate-400">
                <div>
                  WEAPON: <span className="text-white">{p2Char.weapon}</span>
                </div>
                <div>
                  SPECIAL: <span className="text-rose-400">{p2Char.specialName}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Control Instruction Cheat Sheet */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2 my-2 text-center text-[10px] md:text-xs font-pixel text-slate-400 max-w-2xl">
        <span className="text-cyan-400">P1:</span> A/D (Move) • W (Jump) • S (Block) • J (Attack) • K (Heavy) • L (Special) • SPACE (Super)
        {!isP2Ai && (
          <span className="block mt-1 text-rose-400">
            P2: Arrows (Move/Jump/Block) • Num1 (Attack) • Num2 (Heavy) • Num3 (Special) • Enter (Super)
          </span>
        )}
      </div>

      {/* Start Button */}
      <button
        onClick={handleStart}
        className="group relative px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-sm md:text-base font-bold rounded-xl shadow-lg shadow-emerald-500/40 hover:shadow-emerald-500/60 transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-3 mb-2"
      >
        <Play className="w-5 h-5 fill-current" />
        ENTER KOROK ARENA
      </button>
    </div>
  );
};
