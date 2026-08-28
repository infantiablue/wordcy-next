import { AI_MODELS, DEFAULT_AI_MODEL, DEFAULT_REASONING_EFFORT, isValidModel, isValidReasoningEffort } from '@/lib/constants/ai-models'

test('defaults to the latest flagship model and allows the GPT-5.6 family', () => {
  expect(DEFAULT_AI_MODEL).toBe('gpt-5.6-sol')
  expect(AI_MODELS.map((model) => model.id)).toEqual([
    'gpt-5.6-sol',
    'gpt-5.6-terra',
    'gpt-5.6-luna',
  ])
  expect(isValidModel('gpt-5.6-sol')).toBe(true)
  expect(DEFAULT_REASONING_EFFORT).toBe('medium')
  expect(isValidReasoningEffort('medium')).toBe(true)
})
