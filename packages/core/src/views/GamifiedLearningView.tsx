import React, { useState } from 'react';
import { Card, Button, Dialog, ChartWidget, LoadingState, SearchBar, Badge, Tabs, ConfirmDialog, EmptyState, StatCard, Select } from '@monorepo/ui';
import { useLearningCompanion } from '@monorepo/api-sdk';
import { CheckCircle, Award, Sparkles, BookOpen, Trash2, Calendar, Trophy, ChevronRight, Zap, RefreshCw } from 'lucide-react';

interface Flashcard {
  front: string;
  back: string;
}

const DEFAULT_FLASHCARDS: Flashcard[] = [
  { front: 'What is a Monorepo?', back: 'A software development strategy where code for multiple projects shares a single repository.' },
  { front: 'Explain Cloudflare D1', back: 'Cloudflare\'s serverless SQL database based on SQLite, designed to run at the edge.' },
  { front: 'What does SOLID stand for?', back: 'Single responsibility, Open-closed, Liskov substitution, Interface segregation, and Dependency inversion.' },
  { front: 'How does JWT work?', back: 'JSON Web Token is an open standard that defines a compact and self-contained way for securely transmitting information as a JSON object.' }
];

export const GamifiedLearningView: React.FC<{
  onNotify: (title: string, body: string, type: 'info' | 'warning' | 'success') => void;
}> = ({ onNotify }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const { data: modules, isLoading, completeLesson, addModule, deleteModule } = useLearningCompanion({ subject: subjectFilter });
  const [activeQuiz, setActiveQuiz] = useState<any>(null);
  
  // Custom Module Form State
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newXP, setNewXP] = useState(50);
  const [newQuestion, setNewQuestion] = useState('');
  const [newOptions, setNewOptions] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);

  // Flashcards study deck state
  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [knownCardsCount, setKnownCardsCount] = useState(0);
  
  // Filter state
  const [activeTab, setActiveTab] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleComplete = async (lessonId: string) => {
    const result = await completeLesson(lessonId);
    onNotify('Points Awarded', `Earned lesson completion points! Streak: ${result?.streakDays || 1} Days.`, 'success');
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newSubject) {
      onNotify('Validation Error', 'Title and Subject are required.', 'warning');
      return;
    }

    const opts = newOptions.split(',').map(o => o.trim()).filter(o => o.length > 0);
    const quizQuestions = newQuestion ? [{
      question: newQuestion,
      options: opts.length > 0 ? opts : ['Option A', 'Option B'],
      answerIndex: correctIndex
    }] : [];

    await addModule({
      title: newTitle,
      subject: newSubject,
      pointsEarned: newXP,
      quizQuestions
    });

    setNewTitle('');
    setNewSubject('');
    setNewQuestion('');
    setNewOptions('');
    onNotify('Module Created', 'Added a custom study module to the database.', 'success');
  };

  const handleDeleteModule = async () => {
    if (deleteTarget) {
      await deleteModule(deleteTarget);
      setDeleteTarget(null);
      onNotify('Module Deleted', 'Study module permanently removed.', 'success');
    }
  };

  const handleFlashcardAnswer = (known: boolean) => {
    if (known) {
      setKnownCardsCount(prev => prev + 1);
      onNotify('Nice Job!', 'Keep studying to master all concepts.', 'success');
    }
    setIsFlipped(false);
    setCurrentCardIdx(prev => (prev + 1) % DEFAULT_FLASHCARDS.length);
  };

  const currentFlashcard = DEFAULT_FLASHCARDS[currentCardIdx];

  const totalModules = modules?.length || 0;
  const passedCount = modules?.filter(m => m.completed).length || 0;
  const totalPointsEarned = modules?.filter(m => m.completed).reduce((sum, m) => sum + m.pointsEarned, 0) || 0;
  const subjects = [...new Set(modules?.map(m => m.subject).filter(Boolean) || [])];

  const filteredModules = modules?.filter(mod => {
    if (searchQuery && !mod.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (activeTab === 'completed') return mod.completed;
    if (activeTab === 'pending') return !mod.completed;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard label="XP Points" value={totalPointsEarned} icon={<Trophy className="w-5 h-5 text-indigo-500" />} />
        <StatCard label="Modules Enrolled" value={totalModules} icon={<BookOpen className="w-5 h-5" />} />
        <StatCard label="Passed Lessons" value={passedCount} icon={<CheckCircle className="w-5 h-5 text-emerald-500" />} />
        <StatCard label="Streak Multiplier" value={`${modules?.[0]?.streakDays || 0} Days`} icon={<Zap className="w-5 h-5 text-amber-500" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Flashcards study deck */}
          <Card className="bg-slate-50 dark:bg-slate-900 border-dashed border-2 border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-sm text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5"><Award className="w-4 h-4" /> Interactive Flashcard Deck</h3>
              <span className="text-xs font-mono bg-slate-200/50 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-500">
                Mastered: {knownCardsCount}
              </span>
            </div>

            <div 
              onClick={() => setIsFlipped(!isFlipped)}
              className="h-32 flex flex-col justify-center items-center text-center cursor-pointer border rounded-xl p-4 bg-white dark:bg-slate-950 transition-all select-none hover:shadow-md border-indigo-500/20"
            >
              {!isFlipped ? (
                <div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{currentFlashcard.front}</p>
                  <span className="text-[10px] text-slate-400 block mt-2 uppercase font-bold tracking-wider">Click to reveal answer</span>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">{currentFlashcard.back}</p>
                  <span className="text-[10px] text-indigo-500 block mt-2 uppercase font-bold tracking-wider">Click to show front</span>
                </div>
              )}
            </div>

            {isFlipped && (
              <div className="flex gap-4 mt-4">
                <Button variant="secondary" className="flex-1 py-1.5 text-xs" onClick={() => handleFlashcardAnswer(false)}>
                  Needs Study
                </Button>
                <Button variant="primary" className="flex-1 py-1.5 text-xs" onClick={() => handleFlashcardAnswer(true)}>
                  I Know This!
                </Button>
              </div>
            )}
          </Card>

          {/* Filtering */}
          <div className="flex gap-3 items-center flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search modules..." />
            </div>
            {subjects.length > 1 && (
              <Select
                value={subjectFilter}
                onChange={setSubjectFilter}
                placeholder="All Subjects"
                options={subjects.map(s => ({ value: s, label: s }))}
              />
            )}
          </div>

          <Tabs
            tabs={[
              { id: 'all', label: 'All Modules', count: totalModules },
              { id: 'pending', label: 'Pending', count: totalModules - passedCount },
              { id: 'completed', label: 'Completed', count: passedCount }
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />

          {/* Learning Modules List */}
          <div className="space-y-3">
            {isLoading ? (
              <LoadingState />
            ) : filteredModules && filteredModules.length > 0 ? (
              filteredModules.map((mod: any) => (
                <Card key={mod.lessonId} className="flex justify-between items-center group">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge variant={mod.completed ? 'success' : 'default'}>
                        {mod.subject}
                      </Badge>
                      <span className="text-[10px] text-slate-400">Reward: {mod.pointsEarned} XP</span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">{mod.title}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {mod.completed ? (
                      <span className="flex items-center gap-1 text-xs text-emerald-500 font-bold mr-2">
                        <CheckCircle className="w-4 h-4" /> Passed
                      </span>
                    ) : (
                      <>
                        {mod.quizQuestions && mod.quizQuestions.length > 0 && (
                          <Button variant="secondary" size="sm" className="px-2.5 py-1 text-xs" onClick={() => setActiveQuiz(mod)}>
                            Take Quiz
                          </Button>
                        )}
                        <Button variant="primary" size="sm" className="px-2.5 py-1 text-xs" onClick={() => handleComplete(mod.lessonId)}>
                          Complete
                        </Button>
                      </>
                    )}
                    <button
                      onClick={() => setDeleteTarget(mod.lessonId)}
                      className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Delete module"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </button>
                  </div>
                </Card>
              ))
            ) : (
              <EmptyState title="No Modules" description="No study modules found matching that filter criteria." />
            )}
          </div>
        </div>

        <div className="space-y-6">
          <ChartWidget title="XP Accumulation Engine" data={[100, 250, 400, 400, 500]} labels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} />
          
          {/* Create Custom Module */}
          <Card>
            <h3 className="font-bold text-sm mb-4">Create Study Module</h3>
            <form onSubmit={handleAddModule} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Module Title</label>
                <input 
                  type="text" 
                  placeholder="e.g. Advanced TypeScript" 
                  value={newTitle} 
                  onChange={e => setNewTitle(e.target.value)} 
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Subject / Domain</label>
                <input 
                  type="text" 
                  placeholder="e.g. Programming" 
                  value={newSubject} 
                  onChange={e => setNewSubject(e.target.value)} 
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">XP Reward</label>
                <input 
                  type="number" 
                  value={newXP} 
                  onChange={e => setNewXP(Number(e.target.value))} 
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
                />
              </div>
              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 mt-3">
                <span className="block text-xs font-bold text-slate-500 mb-2">Optional Mini-Quiz</span>
                <div className="space-y-2">
                  <input 
                    type="text" 
                    placeholder="Quiz Question Text" 
                    value={newQuestion} 
                    onChange={e => setNewQuestion(e.target.value)} 
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
                  />
                  <input 
                    type="text" 
                    placeholder="Options (comma-separated, e.g. A, B, C)" 
                    value={newOptions} 
                    onChange={e => setNewOptions(e.target.value)} 
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100" 
                  />
                  <select 
                    value={correctIndex} 
                    onChange={e => setCorrectIndex(Number(e.target.value))} 
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="0">Index 0 (First option)</option>
                    <option value="1">Index 1 (Second option)</option>
                    <option value="2">Index 2 (Third option)</option>
                  </select>
                </div>
              </div>
              <Button type="submit" variant="primary" className="w-full text-xs">Create Module</Button>
            </form>
          </Card>
        </div>
      </div>

      {activeQuiz && (
        <Dialog isOpen={true} onClose={() => setActiveQuiz(null)} title={`Quiz: ${activeQuiz.title}`}>
          <div className="space-y-4">
            <p className="text-sm font-semibold">{activeQuiz.quizQuestions[0].question}</p>
            <div className="space-y-2">
              {activeQuiz.quizQuestions[0].options.map((opt: string, idx: number) => (
                <button
                  key={idx}
                  onClick={async () => {
                    if (idx === activeQuiz.quizQuestions[0].answerIndex) {
                      await handleComplete(activeQuiz.lessonId);
                    } else {
                      onNotify('Incorrect Answer', 'Review the concept and try again!', 'warning');
                    }
                    setActiveQuiz(null);
                  }}
                  className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </Dialog>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteModule}
        title="Delete Study Module"
        description="Are you sure you want to permanently delete this study module from the companion timeline?"
        confirmLabel="Confirm Delete"
      />
    </div>
  );
};
