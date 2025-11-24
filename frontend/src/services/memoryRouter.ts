//block1 - Simple keyword router to reuse Saksham's canonical answers
import { sakshamAnswerMemory, type MemoryAnswer } from '../data/answerMemory'

const normalize = (text: string) => text.toLowerCase().trim()

export const findMemoryAnswer = (question: string): MemoryAnswer | null => {
  const normalizedQuestion = normalize(question)

  for (const memory of sakshamAnswerMemory) {
    const matched = memory.keywords.some((keyword) => normalizedQuestion.includes(keyword))
    if (matched) {
      return memory
    }
  }

  return null
}
