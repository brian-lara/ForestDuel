import React from 'react';
import { FighterState } from '../types';
import { ShieldAlert } from 'lucide-react';

interface Props {
  p1: FighterState;
  p2: FighterState;
  roundTimer: number;
  currentRound: number;
  winner: string | null;
  onRematch: () => void;
  onExit: () => void;
}

export const GameHUD: React.FC<Props> = ({
  p1,
  p2,
  roundTimer,
  currentRound,
  winner,
  onRematch,
  onExit,
}) => {
  const p1HpPercent = Math.max(0, (p1.hp / p1.maxHp) * 100);
  const p2HpPercent = Math.max(0, (p2.hp / p2.maxHp) * 100);
  const p1MpPercent = Math.min(100, (p1.mp / p1.maxMp) * 100);
  const p2MpPercent = Math.min(100, (p2.mp / p2.maxMp) * 100);

  const p1ShieldPercent = Math.max(0, Math.min(100, (p1.shieldHp / p1.maxShieldHp) * 100));
  const p2ShieldPercent = Math.max(0, Math.min(100, (p2.shieldHp / p2.maxShieldHp) * 100));

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 md:p-6 z-10 select-none">
      {/* Top Header: Health Bars, Shield Indicators & Timer */}
      <div className="flex items-center justify-between gap-2 md:gap-4 w-full max-w-6xl mx-auto">
        {/* P1 Bar */}
        <div className="flex-1 flex flex-col items-start gap-1">
          <div className="flex items-center justify-between w-full px-1">
            <span className="text-xs md:text-sm font-pixel text-cyan-300 drop-shadow">
              {p1.name}
            </span>
            <div className="flex gap-1">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className={`w-3 h-3 rounded-full border border-cyan-400 ${
                    p1.roundsWon > idx ? 'bg-cyan-400 shadow-sm shadow-cyan-300' : 'bg-slate-900'
                  }`}
                />
              ))}
            </div>
          </div>
          {/* Health track */}
          <div className="w-full h-5 md:h-6 bg-slate-900/90 rounded border-2 border-cyan-500/60 overflow-hidden relative p-0.5">
            <div
              className="h-full bg-gradient-to-r from-cyan-600 to-emerald-400 rounded transition-all duration-100"
              style={{ width: `${p1HpPercent}%` }}
            />
          </div>
          {/* Shield & Super Meters Row */}
          <div className="flex items-center gap-2 w-full">
            {/* Bubble Shield Meter */}
            <div
              className="w-1/2 h-2 bg-slate-950 rounded border border-cyan-500/50 overflow-hidden relative"
              title="Bubble Shield Health"
            >
              <div
                className={`h-full transition-all duration-75 ${
                  p1.isShieldBroken
                    ? 'bg-rose-600 animate-ping'
                    : p1ShieldPercent < 35
                    ? 'bg-rose-500 animate-pulse'
                    : p1ShieldPercent < 65
                    ? 'bg-amber-400'
                    : 'bg-cyan-400'
                }`}
                style={{ width: `${p1ShieldPercent}%` }}
              />
            </div>
            {/* Super Meter (MP) */}
            <div className="w-1/2 h-2 bg-slate-900 rounded border border-amber-500/40 overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ${
                  p1MpPercent >= 100 ? 'bg-amber-400 animate-pulse' : 'bg-amber-500'
                }`}
                style={{ width: `${p1MpPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Center Round Timer */}
        <div className="flex flex-col items-center justify-center px-3 py-1 bg-slate-950/90 border-2 border-emerald-500/50 rounded-xl shadow-lg min-w-[70px] md:min-w-[90px]">
          <span className="text-[10px] font-pixel text-emerald-400">ROUND {currentRound}</span>
          <span className="text-xl md:text-3xl font-pixel text-white font-bold tracking-wider">
            {roundTimer}
          </span>
        </div>

        {/* P2 Bar */}
        <div className="flex-1 flex flex-col items-end gap-1">
          <div className="flex items-center justify-between w-full px-1">
            <div className="flex gap-1">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className={`w-3 h-3 rounded-full border border-rose-400 ${
                    p2.roundsWon > idx ? 'bg-rose-400 shadow-sm shadow-rose-300' : 'bg-slate-900'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs md:text-sm font-pixel text-rose-300 drop-shadow">
              {p2.name}
            </span>
          </div>
          {/* Health track */}
          <div className="w-full h-5 md:h-6 bg-slate-900/90 rounded border-2 border-rose-500/60 overflow-hidden relative p-0.5">
            <div
              className="h-full bg-gradient-to-l from-rose-600 to-amber-400 rounded transition-all duration-100 ml-auto"
              style={{ width: `${p2HpPercent}%` }}
            />
          </div>
          {/* Shield & Super Meters Row */}
          <div className="flex items-center gap-2 w-full justify-end">
            {/* Super Meter (MP) */}
            <div className="w-1/2 h-2 bg-slate-900 rounded border border-amber-500/40 overflow-hidden">
              <div
                className={`h-full transition-all duration-75 ml-auto ${
                  p2MpPercent >= 100 ? 'bg-amber-400 animate-pulse' : 'bg-amber-500'
                }`}
                style={{ width: `${p2MpPercent}%` }}
              />
            </div>
            {/* Bubble Shield Meter */}
            <div
              className="w-1/2 h-2 bg-slate-950 rounded border border-rose-500/50 overflow-hidden relative"
              title="Bubble Shield Health"
            >
              <div
                className={`h-full transition-all duration-75 ml-auto ${
                  p2.isShieldBroken
                    ? 'bg-rose-600 animate-ping'
                    : p2ShieldPercent < 35
                    ? 'bg-rose-500 animate-pulse'
                    : p2ShieldPercent < 65
                    ? 'bg-amber-400'
                    : 'bg-rose-400'
                }`}
                style={{ width: `${p2ShieldPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Notifications: Shield Break Stun alerts */}
      <div className="flex justify-between items-start w-full px-8 mt-2">
        {p1.isShieldBroken ? (
          <div className="animate-pulse bg-rose-950/90 border border-rose-500 px-3 py-1.5 rounded-lg flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 animate-bounce" />
            <div>
              <div className="text-xs font-pixel text-rose-300">SHIELD BROKEN!</div>
              <div className="text-[9px] font-pixel text-amber-300">STUNNED & VULNERABLE</div>
            </div>
          </div>
        ) : p1.comboCount > 1 ? (
          <div className="animate-bounce">
            <div className="text-xl md:text-2xl font-pixel text-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.8)]">
              {p1.comboCount} HITS!
            </div>
            <div className="text-[10px] font-pixel text-emerald-400">GREAT COMBO</div>
          </div>
        ) : <div />}

        {p2.isShieldBroken ? (
          <div className="animate-pulse bg-rose-950/90 border border-rose-500 px-3 py-1.5 rounded-lg flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 animate-bounce" />
            <div>
              <div className="text-xs font-pixel text-rose-300">SHIELD BROKEN!</div>
              <div className="text-[9px] font-pixel text-amber-300">STUNNED & VULNERABLE</div>
            </div>
          </div>
        ) : p2.comboCount > 1 ? (
          <div className="animate-bounce text-right">
            <div className="text-xl md:text-2xl font-pixel text-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.8)]">
              {p2.comboCount} HITS!
            </div>
            <div className="text-[10px] font-pixel text-rose-400">GREAT COMBO</div>
          </div>
        ) : <div />}
      </div>

      {/* Game Over / Victory Modal */}
      {winner && (
        <div className="pointer-events-auto m-auto bg-slate-950/95 border-2 border-emerald-400 p-6 md:p-8 rounded-2xl shadow-2xl flex flex-col items-center gap-4 text-center max-w-md animate-scaleUp">
          <span className="text-xs font-pixel text-emerald-300 tracking-widest">
            KOROK FOREST CHAMPION
          </span>
          <h2 className="text-2xl md:text-3xl font-pixel text-amber-400 drop-shadow">
            {winner.toUpperCase()} WINS!
          </h2>
          <p className="text-xs font-retro text-slate-300">
            The Koroks rejoice and the Great Deku Tree showers the victor in golden leaves!
          </p>
          <div className="flex gap-4 mt-2">
            <button
              onClick={onRematch}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-pixel text-xs rounded-xl shadow-lg transition-all"
            >
              REMATCH
            </button>
            <button
              onClick={onExit}
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-pixel text-xs rounded-xl transition-all"
            >
              CHARACTER SELECT
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
