import React from 'react'
import { Volume2, Mic, Sparkles, Loader2, Radio } from 'lucide-react'

export const VOICE_VISUALIZER_STATUSES = {
  CONNECTING: 'connecting',
  AI_SPEAKING: 'ai_speaking',
  SPEAKING: 'speaking',
  LISTENING: 'listening',
  PROCESSING: 'processing',
  TRANSCRIBING: 'transcribing',
  THINKING: 'thinking',
}

export default function AudioVisualizer({ status = 'listening', audioVolume = 0, isMuted = false }) {
  // Volume scaling for dynamic pulse (clamped between 1.0 and 1.45)
  const clampedVol = Math.max(0, Math.min(100, audioVolume))
  const scale = 1 + (clampedVol / 100) * 0.45
  const glowOpacity = Math.min(1, 0.25 + (clampedVol / 100) * 0.75)

  const isAiSpeaking = status === 'ai_speaking' || status === 'speaking'
  const isListening = status === 'listening'
  const isThinking = status === 'thinking'
  const isProcessing = status === 'processing' || status === 'transcribing'

  const getStatusBadge = () => {
    if (isAiSpeaking) {
      return {
        label: 'Interviewer Speaking…',
        color: 'text-violet-300',
        bg: 'bg-violet-500/15',
        border: 'border-violet-500/30',
        dot: 'bg-violet-400 animate-pulse',
        icon: <Volume2 className="w-4 h-4 text-violet-400" />,
      }
    }
    if (isListening) {
      if (isMuted) {
        return {
          label: 'Microphone Muted',
          color: 'text-amber-300',
          bg: 'bg-amber-500/15',
          border: 'border-amber-500/30',
          dot: 'bg-amber-400',
          icon: <Mic className="w-4 h-4 text-amber-400" />,
        }
      }
      return {
        label: clampedVol > 12 ? 'Listening to You…' : 'Your Turn to Speak',
        color: 'text-emerald-300',
        bg: 'bg-emerald-500/15',
        border: 'border-emerald-500/30',
        dot: clampedVol > 12 ? 'bg-emerald-400 animate-ping' : 'bg-emerald-400 animate-pulse',
        icon: <Mic className="w-4 h-4 text-emerald-400" />,
      }
    }
    if (isThinking) {
      return {
        label: 'Analyzing Response…',
        color: 'text-amber-300',
        bg: 'bg-amber-500/15',
        border: 'border-amber-500/30',
        dot: 'bg-amber-400 animate-pulse',
        icon: <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />,
      }
    }
    if (isProcessing) {
      return {
        label: 'Processing Speech…',
        color: 'text-cyan-300',
        bg: 'bg-cyan-500/15',
        border: 'border-cyan-500/30',
        dot: 'bg-cyan-400',
        icon: <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />,
      }
    }
    return {
      label: 'Connecting Voice…',
      color: 'text-slate-400',
      bg: 'bg-slate-800/80',
      border: 'border-slate-700',
      dot: 'bg-slate-500',
      icon: <Radio className="w-4 h-4 text-slate-400" />,
    }
  }

  const badge = getStatusBadge()

  return (
    <div className="relative flex flex-col items-center justify-center py-8 px-6 rounded-2xl bg-gradient-to-b from-[#0c1222] via-[#070B16] to-[#0c1222] border border-slate-800/80 overflow-hidden shadow-2xl">
      {/* Background ambient lighting */}
      <div
        className="absolute w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-500"
        style={{
          background: isAiSpeaking
            ? `radial-gradient(circle, rgba(139,92,246,${0.25 + glowOpacity * 0.25}) 0%, transparent 70%)`
            : isListening
            ? `radial-gradient(circle, rgba(16,185,129,${glowOpacity * 0.35}) 0%, transparent 70%)`
            : isThinking
            ? 'radial-gradient(circle, rgba(245,158,11,0.2) 0%, transparent 70%)'
            : isProcessing
            ? 'radial-gradient(circle, rgba(6,182,212,0.25) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)',
        }}
      />

      {/* Top Status Pill */}
      <div className="relative z-10 mb-6">
        <div
          className={`inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full text-xs font-semibold border ${badge.bg} ${badge.border} ${badge.color} shadow-sm backdrop-blur-md`}
        >
          <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
          {badge.icon}
          <span>{badge.label}</span>
        </div>
      </div>

      {/* Central Visualizer Orb / Soundwave */}
      <div className="relative z-10 flex items-center justify-center my-2 h-44 w-44">
        {/* Outer Ring 1 */}
        <div
          className="absolute inset-0 rounded-full border border-violet-500/20 transition-transform duration-150"
          style={{ transform: `scale(${scale * 1.15})` }}
        />
        {/* Outer Ring 2 */}
        <div
          className="absolute inset-4 rounded-full border border-cyan-500/25 transition-transform duration-100"
          style={{ transform: `scale(${scale * 1.05})` }}
        />

        {/* Core Animated Orb */}
        <div
          className="relative w-28 h-28 rounded-full flex items-center justify-center shadow-2xl transition-all duration-150"
          style={{
            transform: `scale(${isListening || isAiSpeaking ? scale : 1})`,
            background: isAiSpeaking
              ? 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)'
              : isListening
              ? clampedVol > 12
                ? 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)'
                : 'linear-gradient(135deg, #059669 0%, #0284c7 100%)'
              : isThinking
              ? 'linear-gradient(135deg, #f59e0b 0%, #8b5cf6 100%)'
              : isProcessing
              ? 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)'
              : 'linear-gradient(135deg, #475569 0%, #334155 100%)',
            boxShadow: isAiSpeaking
              ? '0 0 45px rgba(139,92,246,0.65)'
              : isListening && clampedVol > 12
              ? '0 0 50px rgba(16,185,129,0.7)'
              : '0 0 30px rgba(99,102,241,0.3)',
          }}
        >
          {/* Animated soundbars inside orb */}
          <div className="flex items-center gap-1.5 h-10">
            {[40, 75, 100, 85, 45].map((baseHeight, idx) => {
              const barHeight = isAiSpeaking
                ? Math.max(14, baseHeight * (0.3 + (clampedVol / 100) * 0.7))
                : isListening
                ? Math.max(10, clampedVol * 0.9 * (baseHeight / 100))
                : 10

              return (
                <div
                  key={idx}
                  className="w-1.5 rounded-full bg-white/90 transition-all duration-75"
                  style={{ height: `${barHeight}px` }}
                />
              )
            })}
          </div>
        </div>
      </div>

      {/* Subtext description */}
      <p className="relative z-10 mt-5 text-xs text-slate-400 font-medium text-center max-w-sm">
        {isAiSpeaking && 'Interviewer is speaking. Speak or click Skip to interrupt anytime.'}
        {isListening &&
          (isMuted
            ? 'Your microphone is muted. Unmute to respond.'
            : 'Speak naturally. CareerPilot will auto-detect when you finish speaking.')}
        {isThinking && 'Evaluating your response against technical rubrics…'}
        {isProcessing && 'Finalizing speech transcription…'}
        {status === 'connecting' && 'Establishing live conversational voice channel…'}
      </p>
    </div>
  )
}
