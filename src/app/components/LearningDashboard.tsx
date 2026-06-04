import { useState } from 'react';
import { Course } from '../App';
import { Shield, ChevronRight, Award, BookOpen, Users, TrendingUp, X, Download, Trophy } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useTranslation } from '../contexts/TranslationContext';
import mantraCareLogo from '../../imports/MantraCareLogo__1_-1.png';

interface LearningDashboardProps {
  courses: Course[];
  onCourseSelect: (course: Course, openCertificate?: boolean) => void;
}

export function LearningDashboard({ courses, onCourseSelect }: LearningDashboardProps) {
  const { t, currentLang, setCurrentLang, languages } = useTranslation();
  const [showCertificates, setShowCertificates] = useState(false);
  const totalCompleted = courses.filter(c => c.completed).length;
  const totalProgress = Math.round(courses.reduce((acc, c) => acc + c.progress, 0) / courses.length);
  const certifiedCourses = courses.filter(c => c.completed && c.certificateLevel);

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-white to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-lg border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <motion.img
                src={mantraCareLogo}
                alt="MantraCare Logo"
                className="h-10 w-auto object-contain"
                whileHover={{ scale: 1.05 }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <div className="flex items-center gap-4">
              {/* Language Selector Dropdown */}
              <div className="relative group">
                <button className="flex items-center gap-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 px-4 py-2 rounded-full text-sm font-medium shadow-sm transition-all cursor-pointer">
                  <span>🌐</span>
                  <span>{languages.find(l => l.code === currentLang)?.name || 'Language'}</span>
                </button>
                <div className="absolute right-0 mt-2 w-48 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-gray-100 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 max-h-[300px] overflow-y-auto">
                  {languages.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => setCurrentLang(lang.code)}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gradient-to-r hover:from-cyan-50 hover:to-blue-50 transition-colors ${
                        currentLang === lang.code ? 'text-[#00A8CC] font-bold bg-cyan-50/50' : 'text-gray-700'
                      }`}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              </div>

              <motion.button
                onClick={() => setShowCertificates(true)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="hidden md:flex items-center gap-2 bg-gradient-to-r from-[#00A8CC] to-[#0091B3] text-white px-4 py-2 rounded-full text-sm cursor-pointer hover:shadow-lg transition-all"
              >
                <Award className="w-4 h-4" />
                <span>{totalCompleted} / {courses.length} {t('Certified')}</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#003B73] via-[#0055A5] to-[#0074B7] text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cGF0dGVybiBpZD0iZ3JpZCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBwYXR0ZXJuVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNIDQwIDAgTCAwIDAgMCA0MCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLW9wYWNpdHk9IjAuMSIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] opacity-20"></div>

        <div className="max-w-7xl mx-auto px-6 py-16 relative">
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full mb-6"
            >
              <Award className="w-4 h-4" />
              <span className="text-sm font-medium">{t('Professional Certification Programs')}</span>
            </motion.div>

            <h1 className="text-6xl md:text-7xl font-bold mb-4 bg-gradient-to-r from-white to-cyan-100 bg-clip-text text-transparent">
              {t('Train and Learn')}
            </h1>
            <p className="text-2xl text-cyan-100 mb-8">
              {t('Courses & Certifications for Professional Growth')}
            </p>
          </motion.div>
        </div>

        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 120L60 105C120 90 240 60 360 45C480 30 600 30 720 37.5C840 45 960 60 1080 67.5C1200 75 1320 75 1380 75L1440 75V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" fill="url(#paint0_linear)" fillOpacity="0.3"/>
            <path d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 85C1200 90 1320 90 1380 90L1440 90V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" fill="white"/>
            <defs>
              <linearGradient id="paint0_linear" x1="720" y1="30" x2="720" y2="120" gradientUnits="userSpaceOnUse">
                <stop stopColor="white" stopOpacity="0.1"/>
                <stop offset="1" stopColor="white" stopOpacity="0.5"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        {/* Section Title */}
        <motion.div
          className="mb-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-3xl font-bold text-gray-900 mb-2">{t('Available Certifications')}</h2>
          <p className="text-gray-600">{t('Choose a course to start your learning journey')}</p>
        </motion.div>

        {/* Course Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {courses.map((course, index) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              whileHover={{ y: -10 }}
              onClick={() => onCourseSelect(course)}
              className="cursor-pointer"
            >
              <div className="bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group relative h-full flex flex-col">
                {/* Glow effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-transparent to-transparent group-hover:from-[#00A8CC]/10 group-hover:to-[#003B73]/10 transition-all duration-300 rounded-3xl"></div>

                {/* Card Header with Color and Icon */}
                <div
                  className="relative h-56 flex items-center justify-center overflow-hidden flex-shrink-0"
                  style={{ backgroundColor: course.color }}
                >
                  {/* Decorative circles */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                  <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12"></div>

                  {/* Icon */}
                  <motion.div
                    className="text-8xl z-10 relative"
                    whileHover={{ scale: 1.2, rotate: 5 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    {course.icon}
                  </motion.div>

                  {/* Progress Indicator */}
                  {course.progress > 0 && (
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex items-center justify-between mb-1 text-xs text-white/90 font-medium">
                        <span>{t('Progress')}</span>
                        <span>{course.progress}%</span>
                      </div>
                      <div className="bg-white/30 rounded-full h-2.5 overflow-hidden backdrop-blur-sm">
                        <motion.div
                          className="bg-white h-full rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${course.progress}%` }}
                          transition={{ duration: 1, delay: index * 0.1 + 0.5 }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-6 bg-white relative z-10 flex-grow flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 text-center mb-2 min-h-[3.5rem] flex items-center justify-center">
                      {t(course.title)}
                    </h3>
                    <div className="min-h-[2.5rem] mb-4">
                      {course.subtitle && (
                        <p className="text-sm text-gray-600 text-center">{t(course.subtitle)}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-center gap-2 text-xs text-gray-500 mb-4">
                      <BookOpen className="w-4 h-4" />
                      <span>{course.modules.length} {t('Modules')}</span>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="flex items-center justify-center gap-2">
                    {course.completed ? (
                      <motion.span
                        className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-md"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", stiffness: 200 }}
                      >
                        <Award className="w-4 h-4 mr-2" />
                        {t('Certified')}
                      </motion.span>
                    ) : course.progress > 0 ? (
                      <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md">
                        <TrendingUp className="w-4 h-4 mr-2" />
                        {t('In Progress')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-gradient-to-r from-[#00A8CC] to-[#0091B3] text-white shadow-md group-hover:shadow-lg transition-all">
                        {t('Start Learning')} <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          className="mt-20 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <div className="inline-flex flex-col items-center gap-4 bg-gradient-to-br from-cyan-50 to-blue-50 px-12 py-8 rounded-3xl border border-cyan-200">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
              >
                <Award className="w-8 h-8 text-[#00A8CC]" />
              </motion.div>
              <h3 className="text-2xl font-bold text-gray-900">{t('Earn Your Certificate')}</h3>
            </div>
            <p className="text-gray-600 max-w-2xl">
              {t('Complete all modules in any course to earn a professional certification. Showcase your achievements and enhance your career prospects.')}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Certificates Modal */}
      <AnimatePresence>
        {showCertificates && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowCertificates(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.5 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-[#003B73] to-[#0074B7] text-white p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Trophy className="w-8 h-8" />
                  <div>
                    <h2 className="text-2xl font-bold">{t('My Certificates')}</h2>
                    <p className="text-cyan-100 text-sm">{t('{{count}} certificate{{plural}} earned', { count: certifiedCourses.length, plural: certifiedCourses.length !== 1 ? 's' : '' })}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCertificates(false)}
                  className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                {certifiedCourses.length === 0 ? (
                  <div className="text-center py-12">
                    <Trophy className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{t('No Certificates Yet')}</h3>
                    <p className="text-gray-600">{t('Complete a course to earn your first certificate!')}</p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {certifiedCourses.map((course) => (
                      <motion.div
                        key={course.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="border-2 rounded-2xl p-6 hover:shadow-lg transition-all cursor-pointer"
                        style={{ borderColor: course.color }}
                        onClick={() => {
                          setShowCertificates(false);
                          onCourseSelect(course, true);
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div
                              className="w-16 h-16 rounded-xl flex items-center justify-center text-3xl"
                              style={{ backgroundColor: course.color }}
                            >
                              {course.icon}
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-gray-900">{t(course.title)}</h3>
                              {course.subtitle && (
                                <p className="text-sm text-gray-600">{t(course.subtitle)}</p>
                              )}
                              <div className="flex items-center gap-3 mt-2">
                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                                  course.certificateLevel === 'Distinction'
                                    ? 'bg-yellow-100 text-yellow-800'
                                    : course.certificateLevel === 'Merit'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-green-100 text-green-800'
                                }`}>
                                  <Trophy className="w-3 h-3 mr-1" />
                                  {t(course.certificateLevel ?? 'Pass')}
                                </span>
                                <span className="text-sm text-gray-600">{t('Score')}: {course.assessmentScore}%</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="bg-gradient-to-r from-[#00A8CC] to-[#003B73] text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 shadow-md hover:shadow-lg transition-all"
                            >
                              <Award className="w-4 h-4" />
                              {t('View Certificate')}
                            </motion.button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
