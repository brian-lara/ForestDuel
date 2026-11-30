import React, { useState } from 'react';
import { AiDifficulty } from '../types';
import { audio } from '../services/audioService';
import { Sliders, Volume2, VolumeX, Eye, Sparkles, Cpu, Layers, Music, Radio } from 'lucide-react';

interface Props {
  showHitboxes: boolean;
  setShowHitboxes: (val: boolean) => void;
  aiDifficulty: AiDifficulty;
  setAiDifficulty: (val: AiDifficulty) => void;
  onRefillMeter: () => void;
}

export const UnityInspector: React.FC<Props> = ({
  showHitboxes,
  setShowHitboxes,
  aiDifficulty,
  setAiDifficulty,
  onRefillMeter,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [reverbOn, setReverbOn] = useState(true);
  const [volume, setVolume] = useState(85);

  const toggleSound = () => {
    const state = audio.toggleMute();
    setSoundOn(state);
  };

  const toggleReverb = () => {
    const state = audio.toggleReverb();
    setReverbOn(state);
  };

  const handleVolumeChange = (newVal: number) => {
    setVolume(newVal);
    audio.setVolume(newVal / 100);
  };

  return (
    <div className="absolute top-4 right-4 z-30 font-retro">
      {/* Toggle Inspector Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 text-emerald-400 border border-emerald-500/40 px-3 py-1.5 rounded-lg text-xs font-pixel shadow-md backdrop-blur transition-all"
        title="Toggle Unity Game Inspector"
      >
        <Sliders className="w-3.5 h-3.5" />
        <span>INSPECTOR</span>
      </button>

      {/* Floating Unity Style Inspector Panel */}
      {isOpen && (
        <div className="absolute top-10 right-0 w-84 bg-slate-950/95 border-2 border-emerald-700/60 rounded-xl p-4 shadow-2xl backdrop-blur-md text-slate-200 text-xs space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-800/50 pb-2">
            <span className="font-pixel text-[11px] text-emerald-400 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-300" />
              UNITY ENGINE 2D
            </span>
            <span className="text-[10px] font-pixel text-slate-400">v2025.1.0</span>
          </div>

          {/* Current Music Track Card */}
          <div className="bg-emerald-950/60 border border-emerald-600/40 rounded-lg p-2.5 space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-300 font-pixel text-[10px]">
              <Music className="w-3.5 h-3.5 animate-pulse text-amber-400" />
              <span>SOUNDTRACK</span>
            </div>
            <div className="text-white text-xs font-bold truncate">Tom Odell – Another Love</div>
            <div className="text-[10px] text-emerald-300/80">
              Acoustic Grand Piano • Concert Hall Ambience
            </div>
          </div>

          {/* Hitbox Debug Toggle */}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-slate-300">
              <Eye className="w-4 h-4 text-cyan-400" />
              <span>Show Hit/Hurtboxes</span>
            </label>
            <input
              type="checkbox"
              checked={showHitboxes}
              onChange={(e) => setShowHitboxes(e.target.checked)}
              className="accent-emerald-500 w-4 h-4 rounded cursor-pointer"
            />
          </div>

          {/* AI Difficulty Selector */}
          <div>
            <div className="flex items-center gap-2 text-slate-300 mb-1.5">
              <Cpu className="w-4 h-4 text-amber-400" />
              <span>CPU Intelligence:</span>
            </div>
            <div className="grid grid-cols-4 gap-1 text-[10px] font-pixel">
              {(['easy', 'normal', 'hard', 'master'] as AiDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  onClick={() => setAiDifficulty(diff)}
                  className={`py-1 rounded border capitalize ${
                    aiDifficulty === diff
                      ? 'border-emerald-400 bg-emerald-950 text-emerald-300 font-bold'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          {/* High-Fidelity Audio Controls */}
          <div className="border-t border-slate-800 pt-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                {soundOn ? (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                )}
                <span>Grand Piano Master</span>
              </span>
              <button
                onClick={toggleSound}
                className={`px-3 py-1 rounded text-[10px] font-pixel border ${
                  soundOn
                    ? 'border-emerald-500 bg-emerald-950/80 text-emerald-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {soundOn ? 'ACTIVE' : 'MUTED'}
              </button>
            </div>

            {/* Concert Hall Reverb Toggle */}
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Radio className="w-3.5 h-3.5 text-cyan-400" />
                <span>Hall Reverb Space</span>
              </span>
              <button
                onClick={toggleReverb}
                className={`px-3 py-1 rounded text-[10px] font-pixel border ${
                  reverbOn
                    ? 'border-cyan-500 bg-cyan-950/80 text-cyan-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {reverbOn ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Volume Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Output Gain</span>
                <span>{volume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />
            </div>
          </div>

          {/* Quick Cheats / Debug triggers */}
          <div className="border-t border-slate-800 pt-2">
            <button
              onClick={onRefillMeter}
              className="w-full flex items-center justify-center gap-2 py-1.5 bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/50 rounded text-amber-300 text-[10px] font-pixel transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              REFILL ALL SUPER METERS
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
