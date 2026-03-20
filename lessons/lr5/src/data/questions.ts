import { Question } from '../types/quiz'

export const mockQuestions: Question[] = [
  {
    id: 1,
    type: 'multiple-select',
    question: 'Что выведет console.log(typeof null)?',
    options: ['null', 'undefined', 'object', 'number'],
    correctAnswer: 2,
    difficulty: 'easy',
  },
  {
    id: 2,
    type: 'multiple-select',
    question: 'Какой метод НЕ изменяет исходный массив?',
    options: ['push()', 'pop()', 'map()', 'sort()'],
    correctAnswer: 2,
    difficulty: 'medium',
  },
  {
    id: 3,
    type: 'multiple-select',
    question: 'Что такое замыкание (closure)?',
    options: [
      'Функция внутри функции',
      'Функция с доступом к внешним переменным',
      'Закрытая функция',
      'Анонимная функция',
    ],
    correctAnswer: 1,
    difficulty: 'hard',
  },
  {
    id: 4,
    type: 'multiple-select',
    question: "Чему равно '2' + 2?",
    options: ["'22'", '4', 'NaN', 'Error'],
    correctAnswer: 0,
    difficulty: 'easy',
  },
  {
    id: 5,
    type: 'multiple-select',
    question: 'Что выведет console.log([] == ![])?',
    options: ['true', 'false', 'undefined', 'Error'],
    correctAnswer: 0,
    difficulty: 'hard',
  },
]