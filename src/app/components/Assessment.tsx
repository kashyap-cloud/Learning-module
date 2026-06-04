import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, CheckCircle, XCircle, AlertCircle, ArrowRight, Clock, FileText, Trophy, Download } from 'lucide-react';
import { AssessmentQuestion } from '../App';
import { useTranslation } from '../contexts/TranslationContext';

interface AssessmentProps {
  questions: AssessmentQuestion[];
  passingScore: number;
  totalQuestions: number;
  estimatedTime: string;
  courseColor: string;
  onComplete: (score: number, certificateLevel: 'Distinction' | 'Merit' | 'Pass' | null) => void;
  onViewCertificate: () => void;
  onDownloadCertificate: () => void;
  previousScore?: number;
  previousLevel?: 'Distinction' | 'Merit' | 'Pass' | null;
  hasPassed?: boolean;
}

export function Assessment({
  questions,
  passingScore,
  totalQuestions,
  estimatedTime,
  courseColor,
  onComplete,
  onViewCertificate,
  onDownloadCertificate,
  previousScore,
  previousLevel,
  hasPassed
}: AssessmentProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<'overview' | 'taking' | 'results'>('overview');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: string }>({});
  const [score, setScore] = useState(0);
  const [certificateLevel, setCertificateLevel] = useState<'Distinction' | 'Merit' | 'Pass' | null>(null);

  const currentQuestion = questions[currentQuestionIndex];

  const handleStartAssessment = () => {
    setView('taking');
    setCurrentQuestionIndex(0);
    setAnswers({});
  };

  const handleSelectAnswer = (answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: answer
    }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      calculateResults();
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const calculateResults = () => {
    let correctCount = 0;

    questions.forEach(q => {
      const userAnswer = answers[q.id];
      if (userAnswer === q.correctAnswer) {
        correctCount++;
      }
    });

    const percentage = Math.round((correctCount / totalQuestions) * 100);
    setScore(percentage);

    let level: 'Distinction' | 'Merit' | 'Pass' | null = null;
    if (percentage >= 90) {
      level = 'Distinction';
    } else if (percentage >= 80) {
      level = 'Merit';
    } else if (percentage >= 70) {
      level = 'Pass';
    }

    setCertificateLevel(level);
    setView('results');
    onComplete(percentage, level);
  };

  const getOptionLetter = (index: number) => {
    return String.fromCharCode(97 + index); // 'a', 'b', 'c', 'd'
  };

  if (view === 'overview') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-xl p-8 md:p-12"
          >
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-[#00A8CC] to-[#003B73] rounded-full mb-6">
                <FileText className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-4xl font-bold text-gray-900 mb-4">{t('course_assessment')}</h1>
              <p className="text-xl text-gray-600">{t('ready_to_test')}</p>
            </div>

            {hasPassed && (
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-green-50 border-2 border-green-200 rounded-2xl p-6 mb-8 text-center"
              >
                <Trophy className="w-10 h-10 text-yellow-500 mx-auto mb-2" />
                <h3 className="text-lg font-bold text-green-900 mb-1">{t('certification_already_earned')}</h3>
                <p className="text-sm text-green-700">
                  {t('your_current_score', { score: previousScore ?? 0, level: previousLevel ? t(previousLevel.toLowerCase()) : '' })}
                </p>
                <p className="text-xs text-green-600 mt-2">
                  {t('can_retake_anytime')}
                </p>
              </motion.div>
            )}

            <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-2xl p-8 mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('assessment_overview')}</h2>

              <div className="grid md:grid-cols-3 gap-6 mb-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <FileText className="w-6 h-6 text-[#00A8CC]" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">{t('total_questions')}</p>
                    <p className="text-2xl font-bold text-gray-900">{totalQuestions}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <Award className="w-6 h-6 text-[#00A8CC]" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">{t('passing_score')}</p>
                    <p className="text-2xl font-bold text-gray-900">{passingScore}%</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <Trophy className="w-6 h-6 text-[#00A8CC]" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">{t('question_format')}</p>
                    <p className="text-lg font-bold text-gray-900">{t('multiple_choice')}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-6">
                <h3 className="font-bold text-gray-900 mb-3">{t('scoring_guide')}</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">{t('distinction_range')}</span>
                    <span className="font-bold text-yellow-600">{t('distinction')}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">{t('merit_range')}</span>
                    <span className="font-bold text-blue-600">{t('merit')}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">{t('pass_range')}</span>
                    <span className="font-bold text-green-600">{t('pass')}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700">{t('fail_range')}</span>
                    <span className="font-bold text-red-600">{t('did_not_pass')}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mb-8">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-amber-900 mb-2">{t('important_instructions')}</h3>
                  <ul className="text-sm text-amber-800 space-y-1">
                    <li>• {t('instruction_read_carefully')}</li>
                    <li>• {t('instruction_navigate')}</li>
                    <li>• {t('instruction_no_materials')}</li>
                    <li>• {t('instruction_min_score', { score: passingScore })}</li>
                  </ul>
                </div>
              </div>
            </div>

            <motion.button
              onClick={handleStartAssessment}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-gradient-to-r from-[#00A8CC] to-[#003B73] text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
            >
              {hasPassed ? t('retake_assessment') : t('start_assessment')}
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          </motion.div>
        </div>
      </div>
    );
  }

  if (view === 'taking') {
    const progress = ((currentQuestionIndex + 1) / totalQuestions) * 100;
    const selectedAnswer = answers[currentQuestion.id];

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600">
                {t('question_of', { current: currentQuestionIndex + 1, total: totalQuestions })}
              </span>
              <span className="text-sm font-medium text-gray-600">
                {t('percent_complete', { percent: Math.round(progress) })}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
              <motion.div
                className="bg-gradient-to-r from-[#00A8CC] to-[#003B73] h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestionIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-3xl shadow-xl p-8 md:p-12 mb-6"
            >
              <div className="mb-8">
                <div className="inline-block bg-gradient-to-r from-cyan-100 to-blue-100 px-4 py-2 rounded-full mb-4">
                  <span className="text-sm font-medium text-[#003B73]">{t('module_tag', { module: currentQuestion.module })}</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 leading-relaxed">
                  {t(currentQuestion.question)}
                </h2>
              </div>

              <div className="space-y-4">
                {currentQuestion.options.map((option, index) => {
                  const letter = getOptionLetter(index);
                  const isSelected = selectedAnswer === letter;

                  return (
                    <motion.button
                      key={index}
                      onClick={() => handleSelectAnswer(letter)}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className={`w-full text-left p-6 rounded-2xl border-2 transition-all ${
                        isSelected
                          ? 'border-[#00A8CC] bg-gradient-to-r from-cyan-50 to-blue-50 shadow-md'
                          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                          isSelected
                            ? 'bg-[#00A8CC] text-white'
                            : 'bg-gray-100 text-gray-600'
                        }`}>
                          {letter.toUpperCase()}
                        </div>
                        <span className="text-gray-800 leading-relaxed pt-1">{t(option)}</span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between gap-4">
            <motion.button
              onClick={handlePrevious}
              disabled={currentQuestionIndex === 0}
              whileHover={{ scale: currentQuestionIndex === 0 ? 1 : 1.02 }}
              whileTap={{ scale: currentQuestionIndex === 0 ? 1 : 0.98 }}
              className={`px-8 py-3 rounded-xl font-medium transition-all ${
                currentQuestionIndex === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-gray-300 shadow-sm hover:shadow'
              }`}
            >
              {t('previous')}
            </motion.button>

            <motion.button
              onClick={handleNext}
              disabled={!selectedAnswer}
              whileHover={{ scale: !selectedAnswer ? 1 : 1.02 }}
              whileTap={{ scale: !selectedAnswer ? 1 : 0.98 }}
              className={`px-8 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
                !selectedAnswer
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-[#00A8CC] to-[#003B73] text-white shadow-lg hover:shadow-xl'
              }`}
            >
              {currentQuestionIndex === totalQuestions - 1 ? t('submit') : t('next')}
              {currentQuestionIndex === totalQuestions - 1 ? <CheckCircle className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'results') {
    const passed = score >= passingScore;
    const correctAnswers = Math.round((score / 100) * totalQuestions);

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 py-12">
        <div className="max-w-4xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl shadow-xl p-8 md:p-12 text-center"
          >
            {passed ? (
              <>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                  className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-green-400 to-green-600 rounded-full mb-6"
                >
                  <Trophy className="w-12 h-12 text-white" />
                </motion.div>
                <h1 className="text-4xl font-bold text-gray-900 mb-4">{t('congratulations')}</h1>
                <p className="text-xl text-gray-600 mb-8">{t('passed_assessment')}</p>
              </>
            ) : (
              <>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                  className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-red-400 to-red-600 rounded-full mb-6"
                >
                  <XCircle className="w-12 h-12 text-white" />
                </motion.div>
                <h1 className="text-4xl font-bold text-gray-900 mb-4">{t('assessment_not_passed')}</h1>
                <p className="text-xl text-gray-600 mb-8">{t('need_percent_to_pass', { score: passingScore })}</p>
              </>
            )}

            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-2xl p-6">
                <p className="text-sm text-gray-600 mb-2">{t('your_score')}</p>
                <p className="text-4xl font-bold text-[#00A8CC]">{score}%</p>
              </div>
              <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-2xl p-6">
                <p className="text-sm text-gray-600 mb-2">{t('correct_answers')}</p>
                <p className="text-4xl font-bold text-[#00A8CC]">{correctAnswers}/{totalQuestions}</p>
              </div>
              <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-2xl p-6">
                <p className="text-sm text-gray-600 mb-2">{t('certificate_level')}</p>
                <p className={`text-2xl font-bold ${
                  certificateLevel === 'Distinction' ? 'text-yellow-600' :
                  certificateLevel === 'Merit' ? 'text-blue-600' :
                  certificateLevel === 'Pass' ? 'text-green-600' :
                  'text-gray-400'
                }`}>
                  {certificateLevel ? t(certificateLevel.toLowerCase()) : 'N/A'}
                </p>
              </div>
            </div>

            {passed ? (
              <>
                <div className={`rounded-2xl p-6 mb-6 border-2 ${
                  certificateLevel === 'Distinction'
                    ? 'bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-300'
                    : certificateLevel === 'Merit'
                    ? 'bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-300'
                    : 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300'
                }`}>
                  <div className="flex items-center justify-center gap-3 mb-3">
                    {certificateLevel === 'Distinction' ? (
                      <Trophy className={`w-6 h-6 text-yellow-600`} />
                    ) : (
                      <CheckCircle className={`w-6 h-6 ${
                        certificateLevel === 'Merit' ? 'text-blue-600' : 'text-green-600'
                      }`} />
                    )}
                    <h3 className={`text-lg font-bold ${
                      certificateLevel === 'Distinction'
                        ? 'text-yellow-900'
                        : certificateLevel === 'Merit'
                        ? 'text-blue-900'
                        : 'text-green-900'
                    }`}>
                      {certificateLevel === 'Distinction'
                        ? t('outstanding_distinction')
                        : certificateLevel === 'Merit'
                        ? t('excellent_merit')
                        : t('congratulations_passed')}
                    </h3>
                  </div>
                  <p className={
                    certificateLevel === 'Distinction'
                      ? 'text-yellow-800'
                      : certificateLevel === 'Merit'
                      ? 'text-blue-800'
                      : 'text-green-800'
                  }>
                    {certificateLevel === 'Distinction'
                      ? t('distinction_message', { score })
                      : certificateLevel === 'Merit'
                      ? t('merit_message', { score })
                      : t('pass_message', { score })}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                  <motion.button
                    onClick={onViewCertificate}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 bg-gradient-to-r from-[#00A8CC] to-[#003B73] text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                  >
                    <Award className="w-5 h-5" />
                    {t('view_certificate')}
                  </motion.button>

                  <motion.button
                    onClick={onDownloadCertificate}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 bg-white text-[#003B73] border-2 border-[#003B73] py-4 rounded-xl font-bold text-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <Download className="w-5 h-5" />
                    {t('download_certificate')}
                  </motion.button>
                </div>
              </>
            ) : (
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-6">
                <div className="flex items-center justify-center gap-3 mb-3">
                  <AlertCircle className="w-6 h-6 text-amber-600" />
                  <h3 className="text-lg font-bold text-amber-900">{t('course_retake_required')}</h3>
                </div>
                <p className="text-amber-800">
                  {t('review_and_retake')}
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    );
  }

  return null;
}
