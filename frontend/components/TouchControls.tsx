import React from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Shield, Swords, Zap, Flame } from 'lucide-react';

interface Props {
  onInput: (action: string, isPressed: boolean) => void;
}

export const TouchControls: React.FC<Props> = ({ onInput }) => {
  return (
    <div className="md:hidden pointer-events-none absolute bottom-3 inset-x-0 px-4 flex justify-between items-end z-20 select-none">
      {/* D-Pad */}
      <div className="pointer-events-auto flex items-center gap-2 bg-slate-950/70 p-2 rounded-2xl border border-slate-800 backdrop-blur-sm">
        <button
          onTouchStart={() => onInput('left', true)}
          onTouchEnd={() => onInput('left', false)}
          className="w-12 h-12 bg-slate-800/80 active:bg-cyan-600 rounded-xl flex items-center justify-center text-white"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div className="flex flex-col gap-2">
          <button
            onTouchStart={() => onInput('jump', true)}
            onTouchEnd={() => onInput('jump', false)}
            className="w-12 h-12 bg-slate-800/80 active:bg-cyan-600 rounded-xl flex items-center justify-center text-white"
          >
            <ArrowUp className="w-6 h-6" />
          </button>
          <button
            onTouchStart={() => onInput('block', true)}
            onTouchEnd={() => onInput('block', false)}
            className="w-12 h-12 bg-slate-800/80 active:bg-cyan-600 rounded-xl flex items-center justify-center text-white"
          >
            <Shield className="w-6 h-6" />
          </button>
        </div>
        <button
          onTouchStart={() => onInput('right', true)}
          onTouchEnd={() => onInput('right', false)}
          className="w-12 h-12 bg-slate-800/80 active:bg-cyan-600 rounded-xl flex items-center justify-center text-white"
        >
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>

      {/* Action Buttons */}
      <div className="pointer-events-auto grid grid-cols-2 gap-2 bg-slate-950/70 p-2 rounded-2xl border border-slate-800 backdrop-blur-sm">
        <button
          onTouchStart={() => onInput('attack', true)}
          onTouchEnd={() => onInput('attack', false)}
          className="w-12 h-12 bg-emerald-600 active:bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-md"
        >
          <Swords className="w-6 h-6" />
        </button>
        <button
          onTouchStart={() => onInput('heavy', true)}
          onTouchEnd={() => onInput('heavy', false)}
          className="w-12 h-12 bg-amber-600 active:bg-amber-500 rounded-xl flex items-center justify-center text-white shadow-md"
        >
          <Flame className="w-6 h-6" />
        </button>
        <button
          onTouchStart={() => onInput('special', true)}
          onTouchEnd={() => onInput('special', false)}
          className="w-12 h-12 bg-cyan-600 active:bg-cyan-500 rounded-xl flex items-center justify-center text-white shadow-md"
        >
          <Zap className="w-6 h-6" />
        </button>
        <button
          onTouchStart={() => onInput('super', true)}
          onTouchEnd={() => onInput('super', false)}
          className="w-12 h-12 bg-purple-600 active:bg-purple-500 rounded-xl flex items-center justify-center text-white shadow-md"
        >
          <span className="font-pixel text-[10px]">ULT</span>
        </button>
      </div>
    </div>
  );
};
