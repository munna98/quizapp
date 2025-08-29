"use client";

import React, { useState, useEffect } from "react";
import {
  Clock, BookOpen, Target, TrendingUp, Award, ChevronRight,
  Play, RotateCcw, CheckCircle, XCircle, AlertTriangle, Brain,
  BarChart3, Filter, Shuffle, ArrowLeft
} from "lucide-react";
import { allQuestions } from "../data/questions";
import { subjects } from "../data/subjects";

const QuizApp = () => {
  const [currentView, setCurrentView] = useState('dashboard');
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [quizResults, setQuizResults] = useState([]);
  const [userAnswers, setUserAnswers] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const [mistakeBank, setMistakeBank] = useState([]);
  const [topicPerformance, setTopicPerformance] = useState({});
  const [stats, setStats] = useState({
    totalQuizzes: 0,
    averageScore: 0,
    bestScore: 0,
    totalTimeSpent: 0
  });

  useEffect(() => {
    let timer;
    if (timeLeft > 0 && currentQuiz && !showResults) {
      timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    } else if (timeLeft === 0 && currentQuiz && !showResults) {
      handleQuizComplete();
    }
    return () => clearTimeout(timer);
  }, [timeLeft, currentQuiz, showResults]);

  // Get random questions from a specific topic
  const getRandomQuestions = (subjectId, topicName, count = 10) => {
    const subjectQuestions = allQuestions[subjectId];
    if (!subjectQuestions || !subjectQuestions[topicName]) {
      console.warn(`Questions not found for ${subjectId} - ${topicName}`);
      return [];
    }
    
    const topicQuestions = subjectQuestions[topicName];
    const shuffled = [...topicQuestions].sort(() => 0.5 - Math.random());
    
    // If requesting more questions than available, use all available questions
    const questionsToReturn = shuffled.slice(0, Math.min(count, shuffled.length));
    
    // If we have fewer questions than requested, repeat questions if needed
    if (questionsToReturn.length < count && questionsToReturn.length > 0) {
      while (questionsToReturn.length < count) {
        const additionalQuestions = shuffled.slice(0, Math.min(count - questionsToReturn.length, shuffled.length));
        questionsToReturn.push(...additionalQuestions);
      }
    }
    
    return questionsToReturn.slice(0, count);
  };

  const startQuiz = (subject, topic = null, questionCount = 10, quizType = 'normal') => {
    let questions = [];
    let quizTitle = subject.name;
    
    if (quizType === 'mistakes') {
      // Get questions from mistake bank
      const subjectMistakes = mistakeBank.filter(q => q.subject === subject.name);
      questions = subjectMistakes.slice(0, questionCount);
      quizTitle = `${subject.name} - Mistake Review`;
      
      if (questions.length === 0) {
        alert('No mistakes to review for this subject yet!');
        return;
      }
    } else if (topic) {
      questions = getRandomQuestions(subject.id, topic, questionCount);
      quizTitle = `${subject.name} - ${topic}`;
    } else {
      // Mixed questions from all topics of the subject
      const allTopics = subject.topics;
      questions = [];
      
      // First, collect all available questions from all topics
      const allAvailableQuestions = [];
      allTopics.forEach(topicName => {
        const subjectQuestions = allQuestions[subject.id];
        if (subjectQuestions && subjectQuestions[topicName]) {
          allAvailableQuestions.push(...subjectQuestions[topicName]);
        }
      });
      
      if (allAvailableQuestions.length === 0) {
        console.warn(`No questions found for subject: ${subject.name}`);
        return;
      }
      
      // Shuffle and select the requested number of questions
      const shuffled = [...allAvailableQuestions].sort(() => 0.5 - Math.random());
      questions = shuffled.slice(0, Math.min(questionCount, shuffled.length));
      
      // If we need more questions than available, repeat some randomly
      if (questions.length < questionCount && allAvailableQuestions.length > 0) {
        while (questions.length < questionCount) {
          const additionalQuestions = shuffled.slice(0, Math.min(questionCount - questions.length, shuffled.length));
          questions.push(...additionalQuestions);
        }
      }
    }
    
    // Final check - don't start quiz if no questions available
    if (questions.length === 0) {
      alert(`No questions available for ${quizTitle}. Please try a different topic or subject.`);
      return;
    }
    
    const quiz = {
      subject: subject,
      topic: topic,
      questions: questions,
      timePerQuestion: 90,
      title: quizTitle,
      type: quizType
    };
    
    setCurrentQuiz(quiz);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setUserAnswers([]);
    setTimeLeft(quiz.questions.length * quiz.timePerQuestion);
    setShowResults(false);
    setCurrentView('quiz');
  };

  const handleAnswerSelect = (answerIndex) => {
    setSelectedAnswer(answerIndex);
  };

  const handleNextQuestion = () => {
    const newAnswers = [...userAnswers];
    newAnswers[currentQuestion] = selectedAnswer;
    setUserAnswers(newAnswers);

    // Track mistake if answer is wrong
    if (selectedAnswer !== currentQuiz.questions[currentQuestion].correct) {
      const mistake = {
        ...currentQuiz.questions[currentQuestion],
        subject: currentQuiz.subject.name,
        topic: currentQuiz.topic || 'Mixed',
        userAnswer: selectedAnswer,
        timestamp: new Date(),
        attempts: 1
      };
      
      // Check if question already exists in mistake bank
      const existingIndex = mistakeBank.findIndex(q => 
        q.question === mistake.question && q.subject === mistake.subject
      );
      
      if (existingIndex >= 0) {
        const updatedMistakes = [...mistakeBank];
        updatedMistakes[existingIndex].attempts += 1;
        updatedMistakes[existingIndex].timestamp = new Date();
        setMistakeBank(updatedMistakes);
      } else {
        setMistakeBank([...mistakeBank, mistake]);
      }
    }

    if (currentQuestion < currentQuiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setSelectedAnswer(null);
    } else {
      handleQuizComplete();
    }
  };

  const handleQuizComplete = () => {
    const finalAnswers = [...userAnswers];
    finalAnswers[currentQuestion] = selectedAnswer;
    
    const score = finalAnswers.reduce((total, answer, index) => {
      return total + (answer === currentQuiz.questions[index].correct ? 1 : 0);
    }, 0);

    const result = {
      subject: currentQuiz.subject.name,
      topic: currentQuiz.topic || 'Mixed',
      score: score,
      total: currentQuiz.questions.length,
      percentage: Math.round((score / currentQuiz.questions.length) * 100),
      timeSpent: (currentQuiz.questions.length * currentQuiz.timePerQuestion) - timeLeft,
      date: new Date(),
      type: currentQuiz.type || 'normal'
    };

    setQuizResults([...quizResults, result]);
    updateStats([...quizResults, result]);
    updateTopicPerformance(result);
    setShowResults(true);
  };

  const updateStats = (results) => {
    const total = results.length;
    const avgScore = results.reduce((sum, r) => sum + r.percentage, 0) / total;
    const bestScore = Math.max(...results.map(r => r.percentage));
    const totalTime = results.reduce((sum, r) => sum + r.timeSpent, 0);

    setStats({
      totalQuizzes: total,
      averageScore: Math.round(avgScore),
      bestScore: bestScore,
      totalTimeSpent: totalTime
    });
  };

  const updateTopicPerformance = (result) => {
    const key = `${result.subject}-${result.topic}`;
    const existing = topicPerformance[key] || { attempts: 0, totalScore: 0, bestScore: 0 };
    
    setTopicPerformance({
      ...topicPerformance,
      [key]: {
        subject: result.subject,
        topic: result.topic,
        attempts: existing.attempts + 1,
        totalScore: existing.totalScore + result.percentage,
        bestScore: Math.max(existing.bestScore, result.percentage),
        averageScore: Math.round((existing.totalScore + result.percentage) / (existing.attempts + 1)),
        lastAttempt: result.date
      }
    });
  };

  const getWeakAreas = () => {
    return Object.values(topicPerformance)
      .filter(perf => perf.attempts >= 2 && perf.averageScore < 60)
      .sort((a, b) => a.averageScore - b.averageScore);
  };

  const getMostMistakenQuestions = () => {
    return mistakeBank
      .sort((a, b) => b.attempts - a.attempts)
      .slice(0, 10);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDashboard = () => (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Kerala PSC Excise Inspector</h1>
          <p className="text-xl text-gray-600">Advanced Quiz Practice Platform</p>
          <div className="flex justify-center items-center mt-4 space-x-6 text-sm text-gray-500">
            <span>Total Marks: 100</span>
            <span>•</span>
            <span>{subjects.length} Subjects</span>
            <span>•</span>
            <span>Topic-wise Practice</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-white rounded-lg p-1 shadow-lg">
            {['dashboard', 'weak-areas', 'mistakes'].map((tab) => (
              <button
                key={tab}
                onClick={() => setCurrentView(tab)}
                className={`px-6 py-2 rounded-md transition-colors ${
                  currentView === tab
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                {tab === 'dashboard' && 'Dashboard'}
                {tab === 'weak-areas' && 'Weak Areas'}
                {tab === 'mistakes' && 'Mistake Bank'}
              </button>
            ))}
          </div>
        </div>

        {currentView === 'dashboard' && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-xl p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Quizzes Taken</p>
                    <p className="text-2xl font-bold text-gray-800">{stats.totalQuizzes}</p>
                  </div>
                  <BookOpen className="w-8 h-8 text-blue-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-xl p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Average Score</p>
                    <p className="text-2xl font-bold text-gray-800">{stats.averageScore}%</p>
                  </div>
                  <Target className="w-8 h-8 text-green-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-xl p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Mistakes to Review</p>
                    <p className="text-2xl font-bold text-gray-800">{mistakeBank.length}</p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-red-500" />
                </div>
              </div>
              
              <div className="bg-white rounded-xl p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">Weak Areas</p>
                    <p className="text-2xl font-bold text-gray-800">{getWeakAreas().length}</p>
                  </div>
                  <Brain className="w-8 h-8 text-purple-500" />
                </div>
              </div>
            </div>

            {/* Subject Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {subjects.map((subject) => (
                <div key={subject.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                  <div className={`${subject.color} h-2`}></div>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">{subject.name}</h3>
                        <p className="text-sm text-gray-500">{subject.marks} Marks • {subject.topics.length} Topics</p>
                      </div>
                      <div className={`${subject.color} text-white px-3 py-1 rounded-full text-sm font-medium`}>
                        {subject.marks}M
                      </div>
                    </div>
                    
                    <div className="space-y-3 mb-4">
                      <button
                        onClick={() => startQuiz(subject)}
                        className="w-full bg-gray-800 text-white py-2 px-4 rounded-lg hover:bg-gray-700 transition-colors flex items-center justify-center space-x-2"
                      >
                        <Shuffle className="w-4 h-4" />
                        <span>Mixed Quiz</span>
                      </button>
                      
                      <button
                        onClick={() => {
                          setSelectedSubject(subject);
                          setCurrentView('topic-selection');
                        }}
                        className="w-full border-2 border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:border-gray-400 transition-colors flex items-center justify-center space-x-2"
                      >
                        <Filter className="w-4 h-4" />
                        <span>Topic-wise Quiz</span>
                      </button>
                      
                      {mistakeBank.filter(q => q.subject === subject.name).length > 0 && (
                        <button
                          onClick={() => startQuiz(subject, null, 10, 'mistakes')}
                          className="w-full border-2 border-red-300 text-red-600 py-2 px-4 rounded-lg hover:border-red-400 transition-colors flex items-center justify-center space-x-2"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Review Mistakes</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {currentView === 'weak-areas' && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center space-x-2">
              <Brain className="w-6 h-6 text-purple-500" />
              <span>Areas That Need Attention</span>
            </h2>
            
            {getWeakAreas().length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Take more quizzes to identify weak areas!</p>
                <p className="text-sm text-gray-400 mt-2">Areas with average score below 60% will appear here</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {getWeakAreas().map((area, index) => (
                  <div key={index} className="border border-red-200 rounded-lg p-4 bg-red-50">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold text-gray-800">{area.subject} - {area.topic}</h3>
                        <p className="text-sm text-gray-600">
                          {area.attempts} attempts • Average: {area.averageScore}% • Best: {area.bestScore}%
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          const subject = subjects.find(s => s.name === area.subject);
                          if (subject) startQuiz(subject, area.topic);
                        }}
                        className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors text-sm"
                      >
                        Practice More
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {currentView === 'mistakes' && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center space-x-2">
              <AlertTriangle className="w-6 h-6 text-red-500" />
              <span>Frequently Mistaken Questions</span>
            </h2>
            
            {mistakeBank.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No mistakes recorded yet!</p>
                <p className="text-sm text-gray-400 mt-2">Wrong answers will be tracked here for review</p>
              </div>
            ) : (
              <div className="space-y-4">
                {getMostMistakenQuestions().map((mistake, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <p className="font-medium text-gray-800">{mistake.question}</p>
                        <p className="text-sm text-gray-500 mt-1">
                          {mistake.subject} - {mistake.topic} • Mistakes: {mistake.attempts}
                        </p>
                      </div>
                      <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-sm">
                        {mistake.attempts}x wrong
                      </span>
                    </div>
                    <div className="text-sm">
                      <p className="text-green-600">
                        <strong>Correct:</strong> {mistake.options[mistake.correct]}
                      </p>
                      {mistake.explanation && (
                        <p className="text-gray-600 mt-1 italic">{mistake.explanation}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  const getTopicSelectionView = () => (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center mb-6">
          <button
            onClick={() => setCurrentView('dashboard')}
            className="mr-4 p-2 hover:bg-white rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">{selectedSubject?.name}</h1>
            <p className="text-gray-600">Select a topic for focused practice</p>
          </div>
        </div>

        <div className="grid gap-4">
          {selectedSubject?.topics.map((topic, index) => {
            const performanceKey = `${selectedSubject.name}-${topic}`;
            const performance = topicPerformance[performanceKey];
            
            // Check if this topic has questions available
            const subjectQuestions = allQuestions[selectedSubject.id];
            const topicQuestions = subjectQuestions?.[topic] || [];
            const hasQuestions = topicQuestions.length > 0;
            
            return (
              <div key={index} className={`bg-white rounded-lg shadow-md p-4 transition-shadow ${
                hasQuestions ? 'hover:shadow-lg' : 'opacity-60'
              }`}>
                <div className="flex justify-between items-center">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 flex items-center space-x-2">
                      <span>{topic}</span>
                      {!hasQuestions && (
                        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded">
                          Coming Soon
                        </span>
                      )}
                      {hasQuestions && (
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                          {topicQuestions.length} questions
                        </span>
                      )}
                    </h3>
                    {performance && (
                      <div className="flex space-x-4 text-sm text-gray-500 mt-1">
                        <span>{performance.attempts} attempts</span>
                        <span>Avg: {performance.averageScore}%</span>
                        <span>Best: {performance.bestScore}%</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex space-x-2">
                    {hasQuestions ? (
                      <>
                        <button
                          onClick={() => startQuiz(selectedSubject, topic, Math.min(5, topicQuestions.length))}
                          className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors"
                        >
                          Quick ({Math.min(5, topicQuestions.length)}Q)
                        </button>
                        <button
                          onClick={() => startQuiz(selectedSubject, topic, Math.min(10, topicQuestions.length))}
                          className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600 transition-colors"
                        >
                          Standard ({Math.min(10, topicQuestions.length)}Q)
                        </button>
                        {topicQuestions.length > 10 && (
                          <button
                            onClick={() => startQuiz(selectedSubject, topic, Math.min(20, topicQuestions.length))}
                            className="bg-purple-500 text-white px-3 py-1 rounded text-sm hover:bg-purple-600 transition-colors"
                          >
                            Extended ({Math.min(20, topicQuestions.length)}Q)
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="text-sm text-gray-500 px-3 py-1">
                        No questions available
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const getQuizView = () => (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Quiz Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-800">{currentQuiz.title}</h2>
              <p className="text-gray-600">Question {currentQuestion + 1} of {currentQuiz.questions.length}</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-red-600">
                <Clock className="w-5 h-5" />
                <span className="font-mono text-lg">{formatTime(timeLeft)}</span>
              </div>
            </div>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestion + 1) / currentQuiz.questions.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-6 leading-relaxed flex-1">
              {currentQuiz.questions[currentQuestion].question}
            </h3>
            {currentQuiz.questions[currentQuestion].difficulty && (
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                currentQuiz.questions[currentQuestion].difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                currentQuiz.questions[currentQuestion].difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {currentQuiz.questions[currentQuestion].difficulty}
              </span>
            )}
          </div>
          
          <div className="space-y-3">
            {currentQuiz.questions[currentQuestion].options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(index)}
                className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                  selectedAnswer === index
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    selectedAnswer === index
                      ? 'border-blue-500 bg-blue-500'
                      : 'border-gray-300'
                  }`}>
                    {selectedAnswer === index && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                  <span className="text-gray-700">{option}</span>
                </div>
              </button>
            ))}
          </div>
          
          <div className="flex justify-between mt-8">
            <button
              onClick={() => setCurrentView('dashboard')}
              className="px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Exit Quiz
            </button>
            
            <button
              onClick={handleNextQuestion}
              disabled={selectedAnswer === null}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              <span>{currentQuestion === currentQuiz.questions.length - 1 ? 'Finish' : 'Next'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const getResultsView = () => {
    const lastResult = quizResults[quizResults.length - 1];
    const finalAnswers = [...userAnswers];
    if (selectedAnswer !== null) {
      finalAnswers[currentQuestion] = selectedAnswer;
    }

    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-100 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Results Header */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-6 text-center">
            <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
              lastResult.percentage >= 80 ? 'bg-green-100' :
              lastResult.percentage >= 60 ? 'bg-yellow-100' : 'bg-red-100'
            }`}>
              {lastResult.percentage >= 60 ? (
                <CheckCircle className={`w-8 h-8 ${
                  lastResult.percentage >= 80 ? 'text-green-500' : 'text-yellow-500'
                }`} />
              ) : (
                <XCircle className="w-8 h-8 text-red-500" />
              )}
            </div>
            
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Quiz Complete!</h2>
            <p className="text-gray-600 mb-4">{currentQuiz.title}</p>
            
            <div className="flex justify-center space-x-8">
              <div className="text-center">
                <p className="text-3xl font-bold text-gray-800">{lastResult.score}</p>
                <p className="text-sm text-gray-500">Correct Answers</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-gray-800">{lastResult.percentage}%</p>
                <p className="text-sm text-gray-500">Score</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-gray-800">{Math.round(lastResult.timeSpent / 60)}m</p>
                <p className="text-sm text-gray-500">Time Taken</p>
              </div>
            </div>

            {/* Performance Insights */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Performance Insights</h3>
              <div className="text-sm text-gray-600 space-y-1">
                {lastResult.percentage >= 80 && <p className="text-green-600">Excellent performance! You're well-prepared for this topic.</p>}
                {lastResult.percentage >= 60 && lastResult.percentage < 80 && <p className="text-yellow-600">Good performance! A bit more practice will help you excel.</p>}
                {lastResult.percentage < 60 && <p className="text-red-600">This topic needs more attention. Review the explanations below.</p>}
                {lastResult.timeSpent / currentQuiz.questions.length > 120 && <p className="text-blue-600">Consider practicing time management for faster responses.</p>}
              </div>
            </div>
          </div>

          {/* Detailed Results */}
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Review Answers</h3>
            <div className="space-y-4">
              {currentQuiz.questions.map((question, index) => {
                const userAnswer = finalAnswers[index];
                const isCorrect = userAnswer === question.correct;
                
                return (
                  <div key={index} className={`border-l-4 pl-4 ${
                    isCorrect ? 'border-green-500' : 'border-red-500'
                  }`}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-medium text-gray-800">{index + 1}. {question.question}</p>
                        {question.difficulty && (
                          <span className={`inline-block mt-1 px-2 py-1 rounded text-xs font-medium ${
                            question.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                            question.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {question.difficulty}
                          </span>
                        )}
                      </div>
                      {isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 ml-2" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 ml-2" />
                      )}
                    </div>
                    
                    <div className="text-sm space-y-1">
                      <p>
                        <span className="text-gray-600">Your answer: </span>
                        <span className={userAnswer !== undefined ? (isCorrect ? 'text-green-600' : 'text-red-600') : 'text-gray-400'}>
                          {userAnswer !== undefined ? question.options[userAnswer] : 'Not answered'}
                        </span>
                      </p>
                      {!isCorrect && (
                        <p>
                          <span className="text-gray-600">Correct answer: </span>
                          <span className="text-green-600">{question.options[question.correct]}</span>
                        </p>
                      )}
                      {question.explanation && (
                        <p className="text-gray-600 mt-2 italic">{question.explanation}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center space-x-4">
            <button
              onClick={() => startQuiz(currentQuiz.subject, currentQuiz.topic)}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center space-x-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Quiz</span>
            </button>
            
            {mistakeBank.filter(q => q.subject === currentQuiz.subject.name).length > 0 && (
              <button
                onClick={() => startQuiz(currentQuiz.subject, null, 10, 'mistakes')}
                className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center space-x-2"
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Review Mistakes</span>
              </button>
            )}
            
            <button
              onClick={() => setCurrentView('dashboard')}
              className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Main render logic
  if (showResults) {
    return getResultsView();
  } else if (currentView === 'quiz' && currentQuiz) {
    return getQuizView();
  } else if (currentView === 'topic-selection' && selectedSubject) {
    return getTopicSelectionView();
  } else {
    return getDashboard();
  }
};

export default QuizApp;