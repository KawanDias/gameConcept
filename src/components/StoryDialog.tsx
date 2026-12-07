import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Heart, Sparkles } from 'lucide-react'
import { storyData, type StoryPlace } from '../data/storyData'
import { sound } from '../utils/sound'

interface StoryDialogProps {
  place: StoryPlace
  onComplete: () => void
}

export default function StoryDialog({ place, onComplete }: StoryDialogProps) {
  const [questionIndex, setQuestionIndex] = useState(0)
  const [visibleText, setVisibleText] = useState('')
  const [answerFeedback, setAnswerFeedback] = useState('')
  const [solved, setSolved] = useState(false)
  const questions = storyData.quiz.questions
  const question = questions[questionIndex]
  const isLastQuestion = questionIndex === questions.length - 1

  useEffect(() => {
    let index = 0
    setVisibleText('')
    const timer = window.setInterval(() => {
      index += 1
      setVisibleText(question.question.slice(0, index))
      if (index >= question.question.length) window.clearInterval(timer)
    }, 28)
    return () => window.clearInterval(timer)
  }, [question])

  const selectAnswer = (index: number) => {
    if (solved) return
    sound.play('click')
    if (index === question.correctIndex) {
      setAnswerFeedback(isLastQuestion ? storyData.quiz.complete : storyData.quiz.correct)
      setSolved(true)
      return
    }
    setAnswerFeedback(storyData.quiz.tryAgain)
  }

  const continueQuiz = () => {
    if (isLastQuestion) {
      onComplete()
      return
    }
    sound.play('click')
    setQuestionIndex((current) => current + 1)
    setAnswerFeedback('')
    setSolved(false)
  }

  return (
    <div className="dialog-challenge">
      <div className="dialog-speaker">
        <motion.div className="dialog-avatar" initial={{ y: 8 }} animate={{ y: [0, -4, 0] }} transition={{ duration: 2, repeat: Infinity }}>
          🧑🏻‍🚀
          <span><Heart size={11} fill="currentColor" /></span>
        </motion.div>
        <div><span className="eyebrow">{storyData.ui.dialogueEyebrow}</span><p>{place.intro}</p></div>
      </div>
      <div className="dialog-window">
        <div className="dialog-top">
          <span className="dialog-dots" aria-label={`Pergunta ${questionIndex + 1} de ${questions.length}`}>
            {questions.map((item, index) => <i className={index === questionIndex ? 'active' : ''} key={item.question} />)}
          </span>
          <span>{storyData.quiz.label} · {questionIndex + 1}/{questions.length}</span>
          <Sparkles size={14} />
        </div>
        <p className="typewriter-text">{visibleText}<i className="typing-cursor" /></p>
        {visibleText.length === question.question.length && (
          <div className="answer-list">
            {question.answers.map((answer, index) => (
              <button type="button" className={`answer-option ${solved && index === question.correctIndex ? 'answer-correct' : ''}`} key={answer} onClick={() => selectAnswer(index)} disabled={solved}>
                <span>{String.fromCharCode(65 + index)}</span>{answer}<b>↗</b>
              </button>
            ))}
          </div>
        )}
        {answerFeedback && <motion.p className={`answer-feedback ${solved ? 'feedback-correct' : ''}`} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>{answerFeedback}</motion.p>}
        {solved && <button className="button button-gold dialog-claim" type="button" onClick={continueQuiz}>{isLastQuestion ? storyData.quiz.finishQuiz : storyData.quiz.nextQuestion} <span>↗</span></button>}
      </div>
    </div>
  )
}
