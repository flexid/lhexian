import type { QuestionKind } from '#shared/exercises/questions'

/** What a lesson practises, and which data the questions are drawn from. */
export interface ExercisePlan {
  /** The kinds of question, asked in turns. */
  kinds: QuestionKind[]
  /** The word list for the vocabulary. Without it: the core words. */
  words?: 'core' | 'regional'
  /** The sentences to translate: those of the lesson (the default), all of them, or the phrasebook. */
  sentences?: 'lesson' | 'all' | 'phrasebook'
}

/** How many questions make a round. */
export const QUESTIONS_PER_ROUND = 6

/** The exercises at the end of each lesson, by the slug of the lesson. A lesson that is not listed has none. */
export const LESSON_EXERCISES: Record<string, ExercisePlan> = {
  'sound-and-spelling': { kinds: ['word'] },
  'first-aid': { kinds: ['sentence'], sentences: 'phrasebook' },
  'nouns': { kinds: ['article', 'word'] },
  'postpositions-and-possession': { kinds: ['chain', 'sentence', 'word'] },
  'verbs': { kinds: ['present', 'sentence'] },
  'tenses': { kinds: ['tense', 'sentence'] },
  'moods': { kinds: ['mood', 'sentence'] },
  'sentences': { kinds: ['sentence', 'word'] },
  'clauses': { kinds: ['sentence', 'word'] },
  'qualities-colours-numbers': { kinds: ['number', 'sentence', 'word'] },
  'word-formation': { kinds: ['word'] },
  'word-by-word': { kinds: ['sentence'], sentences: 'all' },
  'practice': { kinds: ['present', 'article', 'chain', 'number', 'word', 'sentence'], sentences: 'all' },
  'from-nearby': { kinds: ['word'], words: 'regional' },
  'loose-talk': { kinds: ['sentence'] },
}
