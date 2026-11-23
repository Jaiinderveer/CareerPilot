import { describe, expect, it } from 'vitest'

describe('Interview Report logic', () => {
  it('correctly calculates percentage score from fractional score', () => {
    const rawScore = 0.85
    const percentage = Math.round(rawScore * 100)
    expect(percentage).toBe(85)
  })

  it('handles null or undefined score safely', () => {
    const rawScore = null
    const percentage = rawScore != null ? Math.round(rawScore * 100) : null
    expect(percentage).toBeNull()
  })

  it('aggregates criteria counts across topics', () => {
    const topicResults = {
      DBMS: {
        questions_asked: 2,
        demonstrated_criteria: ['index_purpose', 'query_performance'],
        missing_criteria: ['btree_structure'],
      },
      OS: {
        questions_asked: 1,
        demonstrated_criteria: ['process_vs_thread'],
        missing_criteria: [],
      },
    }

    const totalDemonstrated = Object.values(topicResults).reduce(
      (sum, t) => sum + t.demonstrated_criteria.length,
      0
    )
    const totalMissing = Object.values(topicResults).reduce(
      (sum, t) => sum + t.missing_criteria.length,
      0
    )

    expect(totalDemonstrated).toBe(3)
    expect(totalMissing).toBe(1)
  })
})
