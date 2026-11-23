/**
 * Conversational Voice Interview hook for CareerPilot.
 *
 * Hands-free conversational loop:
 *   connecting -> ai_speaking -> listening -> processing -> ai_speaking (until finished)
 *
 * Features:
 * - Auto-advancing hands-free loop (AI finishes speaking -> mic auto-opens)
 * - Auto-listen + Silence Detection (VAD: ~2.2s silence auto-commits response)
 * - Real-time audio volume analysis (0-100) powering the visualizer orb
 * - Full barge-in / interrupt support (stops AI speech, opens mic)
 * - Mute/unmute microphone
 * - Replay question
 * - ElevenLabs Realtime STT via backend token in LIVE mode
 * - Web Speech API fallback in DEMO mode
 */

import { useState, useCallback, useRef, useEffect } from 'react'
import { fetchSttToken } from '../services/interviewService'

// Check browser support for Web Speech API
const isSpeechSynthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
const isSpeechRecognitionSupported =
  typeof window !== 'undefined' &&
  ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

/**
 * Voice interview states
 */
export const VOICE_STATES = Object.freeze({
  IDLE: 'idle',
  CONNECTING: 'connecting',
  AI_SPEAKING: 'ai_speaking',
  SPEAKING: 'speaking', // Alias for backwards compatibility
  LISTENING: 'listening',
  PROCESSING: 'processing',
  TRANSCRIBING: 'transcribing',
  THINKING: 'thinking',
  ERROR: 'error',
})

/**
 * Voice mode configuration
 */
export const VOICE_MODES = Object.freeze({
  DEMO: 'demo', // Browser Web Speech API
  LIVE: 'live', // ElevenLabs via backend
})

/**
 * Get the best available voice for speech synthesis
 */
function getBestVoice() {
  if (!isSpeechSynthesisSupported) return null

  const voices = window.speechSynthesis.getVoices()
  if (voices.length === 0) return null

  const englishVoices = voices.filter(
    (v) => v.lang.startsWith('en-') && !v.name.toLowerCase().includes('novelty')
  )

  const femaleVoice = englishVoices.find(
    (v) =>
      v.name.toLowerCase().includes('female') ||
      v.name.toLowerCase().includes('samantha') ||
      v.name.toLowerCase().includes('victoria') ||
      v.name.toLowerCase().includes('karen') ||
      v.name.toLowerCase().includes('moira')
  )

  return femaleVoice || englishVoices[0] || voices[0]
}

/**
 * Create a SpeechRecognition instance
 */
function createSpeechRecognition() {
  if (!isSpeechRecognitionSupported) return null

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  const recognition = new SpeechRecognition()

  recognition.continuous = true
  recognition.interimResults = true
  recognition.lang = 'en-US'
  recognition.maxAlternatives = 1

  return recognition
}

export function buildRealtimeSttUrl(websocketUrl, token) {
  const wsUrl = new URL(
    websocketUrl || 'wss://api.elevenlabs.io/v1/speech-to-text/realtime'
  )
  wsUrl.searchParams.set('token', token)
  wsUrl.searchParams.set('model_id', 'scribe_v3_live')
  wsUrl.searchParams.set('language_code', 'en')
  wsUrl.searchParams.set('audio_format', 'pcm_16000')
  wsUrl.searchParams.set('commit_strategy', 'manual')
  return wsUrl.toString()
}

export function buildRealtimeAudioMessage(audioBase64, commit = false) {
  return {
    message_type: 'input_audio_chunk',
    audio_base_64: audioBase64,
    commit,
    sample_rate: 16000,
  }
}

export function isAutoplayBlockedError(error) {
  return error?.name === 'NotAllowedError'
}

/**
 * Conversational Voice Interview hook
 */
export function useVoiceInterview({
  mode = VOICE_MODES.DEMO,
  interviewId,
  accessToken,
  autoAdvance = true,
  onTranscriptReady,
  onError,
} = {}) {
  const [voiceState, setVoiceState] = useState(VOICE_STATES.IDLE)
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [audioVolume, setAudioVolume] = useState(0) // 0-100 for visualizer
  const [isMuted, setIsMuted] = useState(false)
  const [isSupported, setIsSupported] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  // DEMO refs
  const recognitionRef = useRef(null)
  const utteranceRef = useRef(null)
  const voiceRef = useRef(null)

  // LIVE refs
  const audioRef = useRef(null)
  const audioUrlRef = useRef(null)
  const livePlaybackRef = useRef(null)
  const livePlaybackCancelRef = useRef(null)
  const liveTtsAbortRef = useRef(null)
  const wsRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const audioContextRef = useRef(null)
  const analyserRef = useRef(null)
  const processorRef = useRef(null)
  const animFrameRef = useRef(null)
  const aiPulseIntervalRef = useRef(null)

  // Silence detection / VAD refs
  const silenceTimerRef = useRef(null)
  const hasSpokenRef = useRef(false)
  const transcriptBufferRef = useRef('')
  const currentTurnIdRef = useRef(null)
  const currentQuestionTextRef = useRef('')
  const isMountedRef = useRef(true)

  // Callbacks refs to avoid stale closures
  const onTranscriptReadyRef = useRef(onTranscriptReady)
  onTranscriptReadyRef.current = onTranscriptReady
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError

  // Check support on mount
  useEffect(() => {
    isMountedRef.current = true

    if (mode === VOICE_MODES.DEMO) {
      const supported = isSpeechSynthesisSupported && isSpeechRecognitionSupported
      setIsSupported(supported)

      if (isSpeechSynthesisSupported) {
        const loadVoices = () => {
          voiceRef.current = getBestVoice()
        }
        loadVoices()
        window.speechSynthesis.onvoiceschanged = loadVoices
      }
    } else {
      setIsSupported(true)
    }

    return () => {
      isMountedRef.current = false
      cleanupAllAudio()
    }
  }, [mode])

  // Stop pulse interval
  const stopAiPulse = useCallback(() => {
    if (aiPulseIntervalRef.current) {
      clearInterval(aiPulseIntervalRef.current)
      aiPulseIntervalRef.current = null
    }
  }, [])

  // Start smooth simulated pulse for AI speech visualizer
  const startAiPulse = useCallback(() => {
    stopAiPulse()
    aiPulseIntervalRef.current = setInterval(() => {
      if (!isMountedRef.current) return
      // Oscillate volume between 35 and 85 with natural variation
      const time = Date.now() / 180
      const pulse = 45 + Math.sin(time) * 25 + (Math.random() * 15 - 7)
      setAudioVolume(Math.round(Math.max(10, Math.min(100, pulse))))
    }, 80)
  }, [stopAiPulse])

  // Cleanup LIVE TTS audio
  const cleanupLiveAudio = useCallback(() => {
    stopAiPulse()
    if (liveTtsAbortRef.current) {
      liveTtsAbortRef.current.abort()
      liveTtsAbortRef.current = null
    }
    livePlaybackRef.current = null
    if (livePlaybackCancelRef.current) {
      livePlaybackCancelRef.current()
      livePlaybackCancelRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.onplaying = null
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.pause()
      audioRef.current.removeAttribute('src')
      audioRef.current.load()
      audioRef.current = null
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current)
      audioUrlRef.current = null
    }
    setAudioVolume(0)
  }, [stopAiPulse])

  // Cleanup STT and mic analyzer
  const cleanupLiveSTT = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN) {
        try {
          wsRef.current.close(1000, 'Turn completed')
        } catch (e) {
          // Ignore close error
        }
      }
      wsRef.current = null
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
    }
    if (processorRef.current) {
      try {
        processorRef.current.disconnect()
      } catch (e) {}
      processorRef.current = null
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect()
      } catch (e) {}
      analyserRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    setAudioVolume(0)
  }, [])

  const cleanupAllAudio = useCallback(() => {
    cleanupLiveAudio()
    cleanupLiveSTT()
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (e) {}
      recognitionRef.current = null
    }
    if (isSpeechSynthesisSupported) {
      window.speechSynthesis.cancel()
    }
  }, [cleanupLiveAudio, cleanupLiveSTT])

  /**
   * Turn Control: Candidate Finished Speaking (VAD or manual click)
   */
  const finishSpeaking = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }
    hasSpokenRef.current = false

    const finalAnswer = transcriptBufferRef.current.trim()

    // Send final commit if websocket is active
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify(buildRealtimeAudioMessage('', true)))
      } catch (e) {
        // Ignore
      }
    }

    cleanupLiveSTT()
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (e) {}
      recognitionRef.current = null
    }

    if (isMountedRef.current) {
      setVoiceState(VOICE_STATES.PROCESSING)
      setAudioVolume(0)
    }

    if (finalAnswer && onTranscriptReadyRef.current) {
      onTranscriptReadyRef.current(finalAnswer)
    }
  }, [cleanupLiveSTT])

  /**
   * Start Listening (mic auto-opens with VAD silence detection)
   */
  const startListening = useCallback(async () => {
    setErrorMessage(null)
    setTranscript('')
    setInterimTranscript('')
    transcriptBufferRef.current = ''
    hasSpokenRef.current = false

    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current)
      silenceTimerRef.current = null
    }

    if (mode === VOICE_MODES.DEMO) {
      if (!isSpeechRecognitionSupported) {
        setErrorMessage('Speech recognition not supported in this browser')
        setVoiceState(VOICE_STATES.ERROR)
        onErrorRef.current?.('Speech recognition not supported')
        return
      }

      const recognition = createSpeechRecognition()
      if (!recognition) {
        setErrorMessage('Failed to create speech recognition')
        setVoiceState(VOICE_STATES.ERROR)
        onErrorRef.current?.('Failed to create speech recognition')
        return
      }

      recognitionRef.current = recognition
      let collectedFinal = ''

      // Setup audio analyzer for volume display in demo mode as well
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        })
        mediaStreamRef.current = stream

        const audioCtx = new (window.AudioContext || window.webkitAudioContext)()
        audioContextRef.current = audioCtx
        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 256
        analyserRef.current = analyser
        const source = audioCtx.createMediaStreamSource(stream)
        source.connect(analyser)

        const pcmData = new Uint8Array(analyser.frequencyBinCount)
        const checkVolume = () => {
          if (!isMountedRef.current || !analyserRef.current) return
          analyserRef.current.getByteFrequencyData(pcmData)
          let sum = 0
          for (let i = 0; i < pcmData.length; i++) sum += pcmData[i]
          const avg = sum / pcmData.length
          const volume = Math.min(100, Math.round((avg / 128) * 100))
          setAudioVolume(volume)

          // VAD silence detection
          if (volume > 15) {
            hasSpokenRef.current = true
            if (silenceTimerRef.current) {
              clearTimeout(silenceTimerRef.current)
              silenceTimerRef.current = null
            }
          } else if (hasSpokenRef.current && volume < 10 && !silenceTimerRef.current) {
            silenceTimerRef.current = setTimeout(() => {
              if (hasSpokenRef.current && transcriptBufferRef.current.trim().length > 0) {
                finishSpeaking()
              }
            }, 2200)
          }

          animFrameRef.current = requestAnimationFrame(checkVolume)
        }
        checkVolume()
      } catch (micErr) {
        // Audio visualization non-fatal in demo mode
      }

      recognition.onresult = (event) => {
        let interim = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i]
          if (res.isFinal) {
            collectedFinal += res[0].transcript + ' '
            transcriptBufferRef.current = collectedFinal.trim()
            setTranscript(collectedFinal.trim())
            hasSpokenRef.current = true
          } else {
            interim += res[0].transcript
          }
        }
        setInterimTranscript(interim)
        if (interim.trim().length > 0) {
          hasSpokenRef.current = true
        }

        // Reset silence timer on fresh speech
        if (hasSpokenRef.current) {
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current)
            silenceTimerRef.current = null
          }
          silenceTimerRef.current = setTimeout(() => {
            if (hasSpokenRef.current && transcriptBufferRef.current.trim().length > 0) {
              finishSpeaking()
            }
          }, 2200)
        }
      }

      recognition.onerror = (event) => {
        if (event.error === 'no-speech' || event.error === 'aborted') return
        setErrorMessage(`Recognition error: ${event.error}`)
        setVoiceState(VOICE_STATES.ERROR)
        onErrorRef.current?.(event.error)
      }

      recognition.onend = () => {
        if (voiceState === VOICE_STATES.LISTENING && recognitionRef.current) {
          try {
            recognitionRef.current.start()
          } catch (e) {}
        }
      }

      try {
        recognition.start()
        setVoiceState(VOICE_STATES.LISTENING)
      } catch (e) {
        setErrorMessage('Failed to start speech recognition')
        setVoiceState(VOICE_STATES.ERROR)
        onErrorRef.current?.('Failed to start speech recognition')
      }
    } else {
      // LIVE mode: ElevenLabs real-time STT via WebSocket
      if (!accessToken) {
        setErrorMessage('Authentication required for live STT')
        setVoiceState(VOICE_STATES.ERROR)
        onErrorRef.current?.('Authentication required')
        return
      }

      try {
        // 1. Microphone permission
        let stream
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              sampleRate: 16000,
            },
          })
        } catch (micErr) {
          setErrorMessage('Microphone access denied')
          setVoiceState(VOICE_STATES.ERROR)
          onErrorRef.current?.('Microphone permission denied')
          return
        }
        mediaStreamRef.current = stream

        // 2. Fetch STT token
        let tokenData
        try {
          tokenData = await fetchSttToken(accessToken)
        } catch (tokenErr) {
          cleanupLiveSTT()
          setErrorMessage('Failed to get STT token')
          setVoiceState(VOICE_STATES.ERROR)
          onErrorRef.current?.('STT token fetch failed')
          return
        }

        if (!tokenData?.token) {
          cleanupLiveSTT()
          setErrorMessage('Invalid STT token received')
          setVoiceState(VOICE_STATES.ERROR)
          onErrorRef.current?.('Invalid STT token')
          return
        }

        // 3. Connect ElevenLabs WebSocket
        const ws = new WebSocket(
          buildRealtimeSttUrl(tokenData.websocket_url, tokenData.token)
        )
        wsRef.current = ws

        let committedTranscript = ''

        ws.onopen = () => {
          if (!isMountedRef.current) {
            ws.close()
            return
          }
          setVoiceState(VOICE_STATES.LISTENING)

          // 4. Setup AudioContext and AnalyserNode
          const audioContext = new (window.AudioContext || window.webkitAudioContext)({
            sampleRate: 16000,
          })
          audioContextRef.current = audioContext

          const analyser = audioContext.createAnalyser()
          analyser.fftSize = 256
          analyserRef.current = analyser

          const source = audioContext.createMediaStreamSource(stream)
          source.connect(analyser)

          const processor = audioContext.createScriptProcessor(4096, 1, 1)
          processorRef.current = processor

          // Send PCM chunks
          processor.onaudioprocess = (e) => {
            if (ws.readyState !== WebSocket.OPEN) return
            const inputData = e.inputBuffer.getChannelData(0)
            const pcmData = new Int16Array(inputData.length)
            for (let i = 0; i < inputData.length; i++) {
              const s = Math.max(-1, Math.min(1, inputData[i]))
              pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7fff
            }
            const base64Audio = btoa(
              String.fromCharCode(...new Uint8Array(pcmData.buffer))
            )
            ws.send(JSON.stringify(buildRealtimeAudioMessage(base64Audio)))
          }

          source.connect(processor)
          processor.connect(audioContext.destination)

          // Volume animation & VAD
          const freqData = new Uint8Array(analyser.frequencyBinCount)
          const checkVolume = () => {
            if (!isMountedRef.current || !analyserRef.current) return
            analyserRef.current.getByteFrequencyData(freqData)
            let sum = 0
            for (let i = 0; i < freqData.length; i++) sum += freqData[i]
            const avg = sum / freqData.length
            const vol = Math.min(100, Math.round((avg / 128) * 100))
            setAudioVolume(vol)

            if (vol > 14) {
              hasSpokenRef.current = true
              if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current)
                silenceTimerRef.current = null
              }
            } else if (hasSpokenRef.current && vol < 10 && !silenceTimerRef.current) {
              silenceTimerRef.current = setTimeout(() => {
                if (hasSpokenRef.current && transcriptBufferRef.current.trim().length > 0) {
                  finishSpeaking()
                }
              }, 2200)
            }

            animFrameRef.current = requestAnimationFrame(checkVolume)
          }
          checkVolume()
        }

        ws.onmessage = (event) => {
          if (!isMountedRef.current) return
          try {
            const msg = JSON.parse(event.data)
            if (msg.message_type === 'partial_transcript') {
              setInterimTranscript(msg.text || '')
              if ((msg.text || '').trim().length > 0) {
                hasSpokenRef.current = true
              }
            } else if (
              msg.message_type === 'committed_transcript' ||
              msg.message_type === 'committed_transcript_with_timestamps'
            ) {
              committedTranscript += (msg.text || '') + ' '
              const final = committedTranscript.trim()
              transcriptBufferRef.current = final
              setTranscript(final)
              setInterimTranscript('')
              hasSpokenRef.current = true

              // Reset silence timer on committed speech chunk
              if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current)
                silenceTimerRef.current = null
              }
              silenceTimerRef.current = setTimeout(() => {
                if (hasSpokenRef.current && transcriptBufferRef.current.trim().length > 0) {
                  finishSpeaking()
                }
              }, 2200)
            } else if (typeof msg.error === 'string') {
              setErrorMessage(`STT error: ${msg.error}`)
              onErrorRef.current?.(msg.error)
            }
          } catch (e) {
            // Ignore parse errors
          }
        }

        ws.onerror = () => {
          if (!isMountedRef.current) return
          setErrorMessage('Real-time STT WebSocket connection failed')
          setVoiceState(VOICE_STATES.ERROR)
          onErrorRef.current?.('STT WebSocket failed')
        }
      } catch (err) {
        cleanupLiveSTT()
        setErrorMessage(err.message || 'Failed to start live STT')
        setVoiceState(VOICE_STATES.ERROR)
        onErrorRef.current?.(err.message || 'STT initialization failed')
      }
    }
  }, [mode, accessToken, finishSpeaking, cleanupLiveSTT])

  /**
   * Speak Question via TTS
   */
  const speak = useCallback(
    async (text, turnId) => {
      if (!text?.trim()) return

      currentQuestionTextRef.current = text
      currentTurnIdRef.current = turnId

      // Stop any current STT or playback
      cleanupLiveSTT()
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch (e) {}
      }

      setVoiceState(VOICE_STATES.AI_SPEAKING)
      setErrorMessage(null)
      startAiPulse()

      if (mode === VOICE_MODES.DEMO) {
        if (!isSpeechSynthesisSupported) {
          setErrorMessage('Speech synthesis not supported in this browser')
          setVoiceState(VOICE_STATES.ERROR)
          onErrorRef.current?.('Speech synthesis not supported')
          stopAiPulse()
          return
        }

        return new Promise((resolve, reject) => {
          window.speechSynthesis.cancel()

          const utterance = new SpeechSynthesisUtterance(text)
          utteranceRef.current = utterance

          if (voiceRef.current) {
            utterance.voice = voiceRef.current
          }
          utterance.rate = 1.0
          utterance.pitch = 1.0
          utterance.volume = 1.0

          utterance.onend = () => {
            stopAiPulse()
            setAudioVolume(0)
            if (isMountedRef.current) {
              setVoiceState(VOICE_STATES.IDLE)
              if (autoAdvance) {
                startListening()
              }
            }
            resolve()
          }

          utterance.onerror = (event) => {
            stopAiPulse()
            setAudioVolume(0)
            if (event.error === 'canceled') {
              if (isMountedRef.current) setVoiceState(VOICE_STATES.IDLE)
              resolve()
              return
            }
            if (isMountedRef.current) {
              setErrorMessage(`Speech error: ${event.error}`)
              setVoiceState(VOICE_STATES.ERROR)
            }
            onErrorRef.current?.(event.error)
            reject(new Error(event.error))
          }

          window.speechSynthesis.speak(utterance)
        })
      } else {
        // LIVE mode: ElevenLabs via backend TTS endpoint
        if (!interviewId || !turnId || !accessToken) {
          setErrorMessage('Missing interview context for live TTS')
          setVoiceState(VOICE_STATES.ERROR)
          onErrorRef.current?.('Missing interview context')
          stopAiPulse()
          return
        }

        cleanupLiveAudio()
        currentTurnIdRef.current = turnId
        const abortController = new AbortController()
        liveTtsAbortRef.current = abortController

        const playbackAttempt = { turnId, promise: null }
        livePlaybackRef.current = playbackAttempt

        const playbackPromise = (async () => {
          try {
            const apiBaseUrl =
              String(import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '') ||
              (import.meta.env.DEV ? 'http://localhost:8000' : '')

            const response = await fetch(
              `${apiBaseUrl}/api/interviews/${interviewId}/turns/${turnId}/audio`,
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  Accept: 'audio/mpeg',
                },
                signal: abortController.signal,
              }
            )

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({}))
              throw new Error(errorData.detail || `TTS request failed: ${response.status}`)
            }

            if (currentTurnIdRef.current !== turnId || !isMountedRef.current) return

            const audioBlob = await response.blob()
            const audioUrl = URL.createObjectURL(audioBlob)
            if (currentTurnIdRef.current !== turnId || !isMountedRef.current) {
              URL.revokeObjectURL(audioUrl)
              return
            }
            audioUrlRef.current = audioUrl

            const audio = new Audio(audioUrl)
            audioRef.current = audio

            await new Promise((resolve, reject) => {
              const settle = (callback, value) => {
                if (livePlaybackCancelRef.current === cancelPlayback) {
                  livePlaybackCancelRef.current = null
                }
                callback(value)
              }
              const cancelPlayback = () => resolve()
              livePlaybackCancelRef.current = cancelPlayback

              audio.onplaying = () => {
                if (isMountedRef.current && currentTurnIdRef.current === turnId) {
                  setErrorMessage(null)
                  setVoiceState(VOICE_STATES.AI_SPEAKING)
                }
              }
              audio.onended = () => settle(resolve)
              audio.onerror = () => settle(reject, new Error('Failed to play audio'))

              audio.play().catch((error) => settle(reject, error))
            })

            const isCurrentTurn = currentTurnIdRef.current === turnId
            cleanupLiveAudio()
            if (isMountedRef.current && isCurrentTurn) {
              setVoiceState(VOICE_STATES.IDLE)
              if (autoAdvance) {
                startListening()
              }
            }
          } catch (err) {
            if (err?.name === 'AbortError') return
            if (isAutoplayBlockedError(err)) {
              cleanupLiveAudio()
              if (isMountedRef.current && currentTurnIdRef.current === turnId) {
                setErrorMessage(null)
                setVoiceState(VOICE_STATES.IDLE)
              }
              return
            }
            cleanupLiveAudio()
            if (isMountedRef.current && currentTurnIdRef.current === turnId) {
              setErrorMessage(err.message || 'Failed to play audio')
              setVoiceState(VOICE_STATES.ERROR)
            }
            onErrorRef.current?.(err.message || 'Audio playback failed')
          } finally {
            if (liveTtsAbortRef.current === abortController) {
              liveTtsAbortRef.current = null
            }
            if (livePlaybackRef.current === playbackAttempt) {
              livePlaybackRef.current = null
            }
          }
        })()

        playbackAttempt.promise = playbackPromise
        return playbackPromise
      }
    },
    [
      mode,
      interviewId,
      accessToken,
      autoAdvance,
      startListening,
      startAiPulse,
      stopAiPulse,
      cleanupLiveAudio,
      cleanupLiveSTT,
    ]
  )

  /**
   * Stop Speaking
   */
  const stopSpeaking = useCallback(() => {
    stopAiPulse()
    if (mode === VOICE_MODES.DEMO && isSpeechSynthesisSupported) {
      window.speechSynthesis.cancel()
    } else if (mode === VOICE_MODES.LIVE) {
      cleanupLiveAudio()
    }
    setVoiceState(VOICE_STATES.IDLE)
    setAudioVolume(0)
  }, [mode, stopAiPulse, cleanupLiveAudio])

  /**
   * Barge-in / Interrupt (Stops AI speech immediately & opens mic)
   */
  const interrupt = useCallback(() => {
    stopSpeaking()
    startListening()
  }, [stopSpeaking, startListening])

  /**
   * Toggle Microphone Mute
   */
  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = !next
        })
      }
      return next
    })
  }, [])

  /**
   * Replay Current Question
   */
  const replayQuestion = useCallback(
    (text, turnId) => {
      const qText = text || currentQuestionTextRef.current
      const tId = turnId || currentTurnIdRef.current
      if (qText) {
        speak(qText, tId)
      }
    },
    [speak]
  )

  /**
   * Stop Listening
   */
  const stopListening = useCallback(() => {
    cleanupLiveSTT()
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch (e) {}
      recognitionRef.current = null
    }
    setVoiceState(VOICE_STATES.IDLE)
    setAudioVolume(0)
  }, [cleanupLiveSTT])

  /**
   * Reset entire voice state
   */
  const resetVoice = useCallback(() => {
    cleanupAllAudio()
    setVoiceState(VOICE_STATES.IDLE)
    setTranscript('')
    setInterimTranscript('')
    setAudioVolume(0)
    setErrorMessage(null)
  }, [cleanupAllAudio])

  return {
    voiceState,
    status: voiceState, // Convenient alias for visualizer
    transcript,
    interimTranscript,
    audioVolume,
    isMuted,
    isSupported,
    errorMessage,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
    finishSpeaking,
    interrupt,
    toggleMute,
    replayQuestion,
    resetVoice,
  }
}

export default useVoiceInterview
