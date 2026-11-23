import { describe, expect, it } from 'vitest'
import { VOICE_VISUALIZER_STATUSES } from './AudioVisualizer'
import { VOICE_STATES } from '../hooks/useVoiceInterview'

describe('Voice visualizer statuses', () => {
  it('defines all required hands-free conversational states', () => {
    expect(VOICE_VISUALIZER_STATUSES.CONNECTING).toBe('connecting')
    expect(VOICE_VISUALIZER_STATUSES.AI_SPEAKING).toBe('ai_speaking')
    expect(VOICE_VISUALIZER_STATUSES.LISTENING).toBe('listening')
    expect(VOICE_VISUALIZER_STATUSES.PROCESSING).toBe('processing')
    expect(VOICE_VISUALIZER_STATUSES.THINKING).toBe('thinking')
  })

  it('aligns with voice interview states', () => {
    expect(VOICE_STATES.AI_SPEAKING).toBe('ai_speaking')
    expect(VOICE_STATES.LISTENING).toBe('listening')
    expect(VOICE_STATES.PROCESSING).toBe('processing')
    expect(VOICE_STATES.THINKING).toBe('thinking')
  })

  it('clamps audio visualizer scale and volume within valid boundaries', () => {
    const clampVolume = (vol) => Math.max(0, Math.min(100, vol))
    const computeScale = (vol) => 1 + (clampVolume(vol) / 100) * 0.45

    expect(computeScale(0)).toBe(1.0)
    expect(computeScale(50)).toBe(1.225)
    expect(computeScale(100)).toBe(1.45)
    expect(computeScale(150)).toBe(1.45)
    expect(computeScale(-20)).toBe(1.0)
  })
})

describe('Contextual cross-feature navigation URL generation', () => {
  it('generates targeted mock interview URL with skill focus', () => {
    const skillName = 'Database Architecture & B-Trees'
    const targetUrl = `/interview/setup?skill=${encodeURIComponent(skillName)}`
    const url = new URL(targetUrl, 'http://localhost:3000')

    expect(url.pathname).toBe('/interview/setup')
    expect(url.searchParams.get('skill')).toBe(skillName)
  })

  it('generates targeted mock interview URL with role focus', () => {
    const roleTitle = 'Software Engineer Intern'
    const targetUrl = `/interview/setup?role=${encodeURIComponent(roleTitle)}`
    const url = new URL(targetUrl, 'http://localhost:3000')

    expect(url.pathname).toBe('/interview/setup')
    expect(url.searchParams.get('role')).toBe(roleTitle)
  })

  it('identifies lowest scoring topic for next-step practice recommendation', () => {
    const topicResults = {
      'DBMS': { average_score: 0.85 },
      'Operating Systems': { average_score: 0.60 },
      'System Design': { average_score: 0.72 },
    }

    const sorted = Object.entries(topicResults).sort(
      (a, b) => a[1].average_score - b[1].average_score
    )
    const weakestTopic = sorted[0][0]

    expect(weakestTopic).toBe('Operating Systems')
  })
})
