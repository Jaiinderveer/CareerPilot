import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Play,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Award,
  Clock,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  RotateCcw,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  FastForward,
  Keyboard,
  FileText,
  StopCircle,
} from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import AudioVisualizer, { VOICE_VISUALIZER_STATUSES } from '../components/AudioVisualizer'
import VoiceTranscript from '../components/VoiceTranscript'
import { useAuth } from '../context/AuthContext'
import {
  fetchInterview,
  startInterview,
  submitInterviewAnswer,
  finishInterview,
  fetchInterviewReport,
  isMockInterviewId,
} from '../services/interviewService'
import { useVoiceInterview, VOICE_MODES, VOICE_STATES } from '../hooks/useVoiceInterview'

export default function InterviewRoom() {
  const { interviewId } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()

  const [interview, setInterview] = useState(null)
  const [currentTurn, setCurrentTurn] = useState(null)
  const [turnsHistory, setTurnsHistory] = useState([])
  const [answerText, setAnswerText] = useState('')
  const [spokenFeedback, setSpokenFeedback] = useState('')

  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [loadingReport, setLoadingReport] = useState(false)

  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [showTextInput, setShowTextInput] = useState(false)

  const [lastEvaluation, setLastEvaluation] = useState(null)
  const [report, setReport] = useState(null)

  const isMock = isMockInterviewId(interviewId)
  const spokenTurnRef = useRef(null)

  // Voice transcript ready callback (triggered automatically by VAD silence or "Done Speaking")
  const handleVoiceTranscriptReady = useCallback(
    (transcript) => {
      if (!transcript?.trim()) return
      setAnswerText(transcript)
      // Automatically submit transcript
      handleSubmitAnswerInternal(transcript)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [interviewId, currentTurn, isMock, session?.access_token]
  )

  const handleVoiceError = useCallback((err) => {
    console.warn('[InterviewRoom] Voice error:', err)
  }, [])

  const voice = useVoiceInterview({
    mode: isMock ? VOICE_MODES.DEMO : VOICE_MODES.LIVE,
    interviewId: isMock ? null : interviewId,
    accessToken: session?.access_token,
    autoAdvance: true,
    onTranscriptReady: handleVoiceTranscriptReady,
    onError: handleVoiceError,
  })

  // 1. Load interview session
  useEffect(() => {
    let isMounted = true

    const loadSession = async () => {
      if (isMock) {
        if (!isMounted) return
        setLoading(false)
        setInterview({
          __mock: true,
          id: interviewId,
          status: 'planned',
          role: 'Full-Stack Software Engineer (Demo)',
          round: 'Technical Round 1',
          duration_minutes: 30,
          job_description: 'General system design, database indexing, and backend architectures.',
          created_at: new Date().toISOString(),
        })
        return
      }

      if (!session?.access_token) {
        if (!isMounted) return
        setLoading(false)
        setError('Authentication session required for live interviews.')
        return
      }

      try {
        setLoading(true)
        setError(null)
        const data = await fetchInterview(session.access_token, interviewId)
        if (!isMounted) return
        setInterview(data)
        if (data.current_turn && data.status === 'active') {
          setCurrentTurn(data.current_turn)
        }
        if (data.status === 'completed') {
          setLoadingReport(true)
          try {
            const rep = await fetchInterviewReport(session.access_token, interviewId)
            if (isMounted) setReport(rep)
          } catch (repErr) {
            // Report fetched on demand
          } finally {
            if (isMounted) setLoadingReport(false)
          }
        }
      } catch (err) {
        if (!isMounted) return
        setError(err.message || 'Unable to load interview session.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    loadSession()
    return () => {
      isMounted = false
    }
  }, [interviewId, session?.access_token, isMock])

  // Automatically speak question when a new turn arrives
  useEffect(() => {
    if (
      interview?.status === 'active' &&
      currentTurn?.question_text &&
      spokenTurnRef.current !== currentTurn.id
    ) {
      spokenTurnRef.current = currentTurn.id
      voice.speak(currentTurn.question_text, currentTurn.id)
    }
  }, [interview?.status, currentTurn, voice])

  // Sync candidate transcript to answerText state
  useEffect(() => {
    if (voice.transcript) {
      setAnswerText(voice.transcript)
    }
  }, [voice.transcript])

  // 2. Start Interview
  const handleStartInterview = async () => {
    if (starting) return

    if (isMock) {
      setStarting(true)
      await new Promise((resolve) => setTimeout(resolve, 600))
      const mockFirstTurn = {
        id: 'mock-turn-1',
        sequence_num: 1,
        question_text:
          'Welcome to your technical interview. Could you explain how database indexing works under the hood, and how you would diagnose a slow-running SQL query in production?',
        is_follow_up: false,
        asked_at: new Date().toISOString(),
      }
      setInterview((prev) => ({ ...prev, status: 'active' }))
      setCurrentTurn(mockFirstTurn)
      setStarting(false)
      return
    }

    try {
      setStarting(true)
      setError(null)
      const res = await startInterview(session.access_token, interviewId)
      setInterview((prev) => ({ ...prev, status: 'active', started_at: res.started_at }))
      setCurrentTurn(res.first_turn)
    } catch (err) {
      setError(err.message || 'Failed to start interview session.')
    } finally {
      setStarting(false)
    }
  }

  // 3. Submit Answer Internal (called by VAD silence or manual button)
  const handleSubmitAnswerInternal = async (transcriptToSubmit) => {
    const text = (transcriptToSubmit || answerText).trim()
    if (submitting || !text || !currentTurn) return

    if (isMock) {
      setSubmitting(true)
      setActionError(null)
      await new Promise((resolve) => setTimeout(resolve, 900))

      const mockEvaluation = {
        id: 'mock-eval-' + Date.now(),
        overall_score: 0.85,
        criterion_results: [
          {
            criterion_id: 'technical_depth',
            status: 'demonstrated',
            score: 3,
            evidence_quote: text.slice(0, 80) + '…',
            explanation: 'Accurately covered B-Trees and indexing overhead.',
          },
          {
            criterion_id: 'communication',
            status: 'demonstrated',
            score: 4,
            evidence_quote: 'Structured and clear explanation.',
            explanation: 'Logical and well-paced delivery.',
          },
        ],
      }

      const isFirstTurn = currentTurn.sequence_num === 1
      const isSecondTurn = currentTurn.sequence_num === 2
      const action = isFirstTurn ? 'probe' : isSecondTurn ? 'select_question' : 'finish'

      const feedback =
        action === 'probe'
          ? 'Great breakdown of indexing structures. Let us probe slightly deeper.'
          : 'Thank you for that thorough explanation.'

      setSpokenFeedback(feedback)
      setLastEvaluation(mockEvaluation)
      setTurnsHistory((prev) => [
        ...prev,
        {
          turn: currentTurn,
          answer: { transcript_text: text, submitted_at: new Date().toISOString() },
          evaluation: mockEvaluation,
          spoken_feedback: feedback,
        },
      ])

      setAnswerText('')

      if (action === 'probe') {
        setCurrentTurn({
          id: 'mock-turn-2',
          sequence_num: 2,
          question_text:
            'How do composite indexes differ from single-column indexes, and what is the left-prefix rule?',
          is_follow_up: true,
          target_criterion_id: 'technical_depth',
          asked_at: new Date().toISOString(),
        })
      } else if (action === 'select_question') {
        setCurrentTurn({
          id: 'mock-turn-3',
          sequence_num: 3,
          question_text:
            'Moving to systems: how would you design a distributed rate-limiting service to prevent API abuse?',
          is_follow_up: false,
          asked_at: new Date().toISOString(),
        })
      } else if (action === 'finish') {
        setCurrentTurn(null)
        await handleFinishInterview(null, true)
      }
      setSubmitting(false)
      return
    }

    try {
      setSubmitting(true)
      setActionError(null)

      const res = await submitInterviewAnswer(
        session.access_token,
        interviewId,
        currentTurn.id,
        { transcript_text: text }
      )

      if (res.spoken_feedback) {
        setSpokenFeedback(res.spoken_feedback)
      }

      setLastEvaluation(res.evaluation)
      setTurnsHistory((prev) => [
        ...prev,
        {
          turn: currentTurn,
          answer: { transcript_text: text, submitted_at: new Date().toISOString() },
          evaluation: res.evaluation,
          spoken_feedback: res.spoken_feedback,
        },
      ])
      setAnswerText('')

      if (res.next_action === 'finish') {
        setCurrentTurn(null)
        await handleFinishInterview()
      } else if (res.next_turn) {
        setCurrentTurn(res.next_turn)
      }
    } catch (err) {
      setActionError(err.message || 'Failed to submit answer.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleManualFormSubmit = (e) => {
    e.preventDefault()
    voice.stopListening()
    handleSubmitAnswerInternal(answerText)
  }

  // 4. Finish Interview & Fetch Report
  const handleFinishInterview = async (e, skipMockDelay = false) => {
    if (e) e.preventDefault()
    if (finishing) return

    voice.resetVoice()

    if (isMock) {
      setFinishing(true)
      if (!skipMockDelay) await new Promise((resolve) => setTimeout(resolve, 800))
      setInterview((prev) => ({ ...prev, status: 'completed', ended_at: new Date().toISOString() }))
      setReport({
        id: 'mock-report-1',
        interview_id: interviewId,
        overall_summary:
          'Demonstrated strong software engineering fundamentals and clear technical communication throughout the interview session.',
        overall_score: 0.85,
        topic_results: {
          'Database Architecture': {
            questions_asked: 2,
            average_score: 0.88,
            demonstrated_criteria: ['indexing', 'query_optimization'],
            missing_criteria: [],
          },
          'Distributed Systems': {
            questions_asked: 1,
            average_score: 0.82,
            demonstrated_criteria: ['rate_limiting', 'scalability'],
            missing_criteria: [],
          },
        },
        strengths: ['Clear architecture explanations', 'Structured problem solving'],
        weaknesses: ['Could elaborate more on distributed cache invalidation'],
        recommendations: ['Practice deep-dive system design trade-offs'],
        generated_at: new Date().toISOString(),
      })
      setCurrentTurn(null)
      setFinishing(false)
      return
    }

    try {
      setFinishing(true)
      setError(null)
      const res = await finishInterview(session.access_token, interviewId)
      setInterview((prev) => ({ ...prev, status: 'completed', ended_at: res.ended_at }))
      setReport(res.report)
      setCurrentTurn(null)
    } catch (err) {
      setError(err.message || 'Failed to finish interview session.')
    } finally {
      setFinishing(false)
    }
  }

  // Derive visualizer status
  const currentVisualizerStatus = submitting
    ? VOICE_VISUALIZER_STATUSES.THINKING
    : voice.voiceState === VOICE_STATES.AI_SPEAKING || voice.voiceState === VOICE_STATES.SPEAKING
    ? VOICE_VISUALIZER_STATUSES.AI_SPEAKING
    : voice.voiceState === VOICE_STATES.LISTENING
    ? VOICE_VISUALIZER_STATUSES.LISTENING
    : voice.voiceState === VOICE_STATES.PROCESSING
    ? VOICE_VISUALIZER_STATUSES.PROCESSING
    : VOICE_VISUALIZER_STATUSES.CONNECTING

  // Conversation history for VoiceTranscript
  const conversationHistory = turnsHistory.flatMap((th) => [
    { speaker: 'interviewer', text: th.turn.question_text },
    { speaker: 'candidate', text: th.answer.transcript_text },
  ])

  const totalTurnsEstimated = 5
  const currentTurnNum = currentTurn?.sequence_num || turnsHistory.length + 1
  const progressPercent = Math.min(100, Math.round((currentTurnNum / totalTurnsEstimated) * 100))

  return (
    <div className="min-h-screen bg-[#070B16] text-slate-100 flex flex-col">
      {/* Top Bar for Room */}
      <header className="border-b border-slate-800/80 bg-[#0B1020]/90 backdrop-blur-md sticky top-0 z-30 px-4 py-3 sm:px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                voice.resetVoice()
                navigate('/dashboard')
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#070B16] px-3 py-1.5 text-xs text-slate-400 hover:text-white hover:border-slate-700 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
            <div className="h-4 w-px bg-slate-800" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-white">
                  {interview?.role || 'Technical Voice Interview'}
                </span>
                <Badge tone={isMock ? 'warning' : 'primary'} className="text-[10px]">
                  {isMock ? 'Demo Mode' : 'Live ElevenLabs'}
                </Badge>
              </div>
            </div>
          </div>

          {interview?.status === 'active' && (
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs text-slate-400">
                  Question {currentTurnNum} of ~{totalTurnsEstimated}
                </span>
                <div className="w-28 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={finishing}
                onClick={handleFinishInterview}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                {finishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <StopCircle className="w-3.5 h-3.5" />}
                <span>End Interview</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Loading state */}
        {loading ? (
          <Card className="p-16 text-center" hover={false}>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-violet-500 mb-3" />
            <p className="text-sm text-slate-400">Loading interview session…</p>
          </Card>
        ) : error ? (
          /* Error state */
          <Card className="p-8 text-center" hover={false}>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/10 text-red-400 mb-3">
              <AlertCircle className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-red-300 mb-4">{error}</p>
            <button
              type="button"
              onClick={() => navigate('/interview/setup')}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
            >
              Back to Setup
            </button>
          </Card>
        ) : interview?.status === 'planned' ? (
          /* Planned State / Start Interview */
          <Card className="p-8 md:p-12 space-y-8" hover={false}>
            <div className="text-center max-w-lg mx-auto space-y-3">
              <div className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 text-violet-400 mb-2">
                <Mic className="w-8 h-8" />
              </div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-bold text-white">
                Live Conversational Voice Interview
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Connect your microphone and speak naturally. The AI interviewer will ask questions, listen to your answers, and adapt in real time using conversational intelligence.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0B1020] p-5 space-y-3 max-w-lg mx-auto text-xs text-slate-300">
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-500">Role</span>
                <span className="font-semibold text-white">{interview.role || 'Software Engineer'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-500">Round Type</span>
                <span className="text-violet-300 font-medium">{interview.round || 'Technical'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/80">
                <span className="text-slate-500">Duration</span>
                <span>{interview.duration_minutes || 30} minutes</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Voice Engine</span>
                <span className="text-cyan-400 font-medium">{isMock ? 'Browser Web Speech' : 'ElevenLabs Realtime'}</span>
              </div>
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={starting}
                onClick={handleStartInterview}
                className="inline-flex items-center gap-2.5 rounded-xl bg-violet-600 px-8 py-3.5 text-base font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50 shadow-xl shadow-violet-600/30"
              >
                {starting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Connecting Voice Channel…</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 fill-current" />
                    <span>Begin Voice Interview</span>
                  </>
                )}
              </button>
            </div>
          </Card>
        ) : interview?.status === 'active' && currentTurn ? (
          /* Active Voice Interview Room */
          <div className="space-y-6">
            {/* Action error alert */}
            {actionError && (
              <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
                <p>{actionError}</p>
              </div>
            )}

            {/* Central Visualizer */}
            <AudioVisualizer
              status={currentVisualizerStatus}
              audioVolume={voice.audioVolume}
              isMuted={voice.isMuted}
            />

            {/* Active Question Display */}
            <Card
              className="p-6 md:p-7 space-y-3 border-violet-500/30 bg-gradient-to-b from-[#0e1629] to-[#070B16]"
              hover={false}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge tone={currentTurn.is_follow_up ? 'warning' : 'primary'}>
                    {currentTurn.is_follow_up
                      ? 'Probing Follow-up'
                      : `Question ${currentTurn.sequence_num}`}
                  </Badge>
                  {currentTurn.target_criterion_id && (
                    <span className="text-xs text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-md">
                      Competency: {currentTurn.target_criterion_id}
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500">
                  {new Date(currentTurn.asked_at || Date.now()).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <div className="text-base sm:text-lg font-medium text-slate-100 leading-relaxed">
                {currentTurn.question_text}
              </div>
            </Card>

            {/* Hands-Free Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#0B1020] border border-slate-800">
              <div className="flex items-center gap-2">
                {/* Mute button */}
                <button
                  type="button"
                  onClick={voice.toggleMute}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
                    voice.isMuted
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                      : 'border-slate-800 bg-[#070B16] text-slate-300 hover:text-white hover:border-slate-700'
                  }`}
                >
                  {voice.isMuted ? <MicOff className="w-4 h-4 text-amber-400" /> : <Mic className="w-4 h-4 text-emerald-400" />}
                  <span>{voice.isMuted ? 'Unmute Mic' : 'Mute Mic'}</span>
                </button>

                {/* Replay Question */}
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => voice.replayQuestion(currentTurn.question_text, currentTurn.id)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-800 bg-[#070B16] text-slate-300 hover:text-white hover:border-slate-700 transition disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4 text-violet-400" />
                  <span>Replay</span>
                </button>

                {/* Barge-in / Skip AI speech */}
                {(voice.voiceState === VOICE_STATES.AI_SPEAKING ||
                  voice.voiceState === VOICE_STATES.SPEAKING) && (
                  <button
                    type="button"
                    onClick={voice.interrupt}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white transition shadow-sm"
                  >
                    <FastForward className="w-4 h-4" />
                    <span>Skip to Speak</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {/* "Done Speaking" manual trigger */}
                {voice.voiceState === VOICE_STATES.LISTENING && (
                  <button
                    type="button"
                    onClick={voice.finishSpeaking}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-md shadow-emerald-600/20"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Done Speaking</span>
                  </button>
                )}

                {/* Toggle Text Input Mode */}
                <button
                  type="button"
                  onClick={() => setShowTextInput((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
                    showTextInput
                      ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                      : 'border-slate-800 bg-[#070B16] text-slate-400 hover:text-white hover:border-slate-700'
                  }`}
                >
                  <Keyboard className="w-4 h-4" />
                  <span>{showTextInput ? 'Hide Text Input' : 'Type Response'}</span>
                </button>
              </div>
            </div>

            {/* Optional Text Input Drawer for Quiet Environments */}
            {showTextInput && (
              <Card className="p-5 md:p-6 space-y-4 border-cyan-500/25 bg-[#0B1020]" hover={false}>
                <form onSubmit={handleManualFormSubmit} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-cyan-300">
                      Written Response Fallback
                    </label>
                    <span className="text-[11px] text-slate-500">
                      Review or edit transcribed text before submitting
                    </span>
                  </div>
                  <textarea
                    rows="4"
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    disabled={submitting}
                    placeholder="Type or edit your response here..."
                    className="w-full rounded-xl border border-slate-800 bg-[#070B16] p-3.5 text-sm text-slate-100 placeholder-slate-600 outline-none transition focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 disabled:opacity-50"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting || !answerText.trim()}
                      className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Submitting…</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit Text</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </Card>
            )}

            {/* Live Transcript and History */}
            <VoiceTranscript
              currentInterviewerSentence={currentTurn.question_text}
              candidateTranscript={voice.transcript || answerText}
              interimTranscript={voice.interimTranscript}
              spokenFeedback={spokenFeedback}
              conversationHistory={conversationHistory}
            />
          </div>
        ) : interview?.status === 'completed' || report ? (
          /* Completed View */
          <div className="space-y-6">
            <Card
              className="p-8 md:p-10 space-y-6 border-emerald-500/30 bg-gradient-to-b from-[#0e1629] to-[#070B16]"
              hover={false}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
                    <Award className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Interview Completed!</h2>
                    <p className="text-xs text-slate-400">
                      Your answers were evaluated against core competency rubrics.
                    </p>
                  </div>
                </div>
                {report?.overall_score !== undefined && report?.overall_score !== null && (
                  <div className="text-right">
                    <span className="block text-xs text-slate-400">Overall Score</span>
                    <span className="font-[family-name:var(--font-display)] text-2xl font-bold text-emerald-300">
                      {Math.round((report.overall_score || 0) * 100)}%
                    </span>
                  </div>
                )}
              </div>

              {report?.overall_summary && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Summary Assessment
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {report.overall_summary}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B1020] px-5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
                >
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/interview/${interviewId}/report`)}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 shadow-lg shadow-violet-600/25"
                >
                  <span>View Full Evaluation Report</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </Card>
          </div>
        ) : (
          /* Empty / Fallback */
          <Card className="p-12 text-center" hover={false}>
            <p className="text-sm text-slate-400 mb-4">Interview session is not active or ready.</p>
            <button
              type="button"
              onClick={() => navigate('/interview/setup')}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
            >
              Start New Interview
            </button>
          </Card>
        )}
      </main>
    </div>
  )
}
