import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

interface PlanWeek {
  week: number;
  topic: string;
  tasks: string[];
  completed: boolean;
}

interface PracticePlanData {
  weakAreas: string[];
  planStructure: PlanWeek[];
}

interface CodingProblem {
  id: string;
  title: string;
  difficulty: string;
  description: string;
}

interface Question {
  _id: string;
  text: string;
  roleId: string;
  roundKey: string;
  difficulty: string;
  type: string;
  expectedAnswerPoints: string[];
  rubric: string;
}

const COMPANY_RESOURCES = [
  {
    company: 'Google',
    logo: '🔍',
    focus: 'DSA, System Design, Googlyness',
    difficulty: 'Hard',
    resources: [
      { name: 'Google PYQs & Placement Papers (GeeksforGeeks)', link: 'https://www.geeksforgeeks.org/google-interview-preparation/' },
      { name: 'Google Top 50 LeetCode Questions List', link: 'https://leetcode.com/discuss/interview-question/pages/google/' },
      { name: 'Google System Design Interview Prep Guide', link: 'https://github.com/donnemartin/system-design-primer' }
    ]
  },
  {
    company: 'Microsoft',
    logo: '💻',
    focus: 'Data Structures, Algorithms, OS & DBMS',
    difficulty: 'Medium-Hard',
    resources: [
      { name: 'Microsoft Interview Prep Guide & PYQs', link: 'https://www.geeksforgeeks.org/microsoft-interview-preparation/' },
      { name: 'Microsoft Top Coding Questions (LeetCode)', link: 'https://leetcode.com/discuss/interview-question/pages/microsoft/' },
      { name: 'OS & Memory Management Prep Guide', link: 'https://www.tutorialspoint.com/operating_system/index.htm' }
    ]
  },
  {
    company: 'Amazon',
    logo: '📦',
    focus: 'Leadership Principles, DSA, OOP Design',
    difficulty: 'Hard',
    resources: [
      { name: 'Amazon 16 Leadership Principles Cheat Sheet', link: 'https://www.levels.fyi/blog/amazon-leadership-principles.html' },
      { name: 'Amazon PYQ Archives & Experience Reports', link: 'https://www.geeksforgeeks.org/amazon-interview-preparation/' },
      { name: 'Object-Oriented Design (OOD) Questions', link: 'https://github.com/tssovi/grokking-the-object-oriented-design-interview' }
    ]
  },
  {
    company: 'Meta',
    logo: '👥',
    focus: 'Fast DSA Coding, System Design, Product Sense',
    difficulty: 'Hard',
    resources: [
      { name: 'Meta (Facebook) PYQs Prep Guide', link: 'https://www.geeksforgeeks.org/facebook-interview-preparation/' },
      { name: 'Meta Top 100 Coding Questions (LeetCode)', link: 'https://leetcode.com/discuss/interview-question/pages/facebook/' }
    ]
  },
  {
    company: 'Netflix',
    logo: '🎬',
    focus: 'High Scalability, Core System Design, Culture Fit',
    difficulty: 'Hard',
    resources: [
      { name: 'Netflix Interview Guide & System Design PYQs', link: 'https://www.geeksforgeeks.org/netflix-interview-experience/' },
      { name: 'Netflix Tech Blog on High-Throughput Architectures', link: 'https://netflixtechblog.com/' }
    ]
  },
  {
    company: 'Apple',
    logo: '🍎',
    focus: 'Low Level Design, C/C++, Hardware/Software Integration',
    difficulty: 'Hard',
    resources: [
      { name: 'Apple Technical Interview Prep & PYQs', link: 'https://www.geeksforgeeks.org/apple-interview-preparation/' },
      { name: 'Low-Level System Programming & C++ Guide', link: 'https://www.learncpp.com/' }
    ]
  },
  {
    company: 'TCS',
    logo: '🏢',
    focus: 'Aptitude, Verbal Ability, Coding Basics',
    difficulty: 'Easy-Medium',
    resources: [
      { name: 'TCS NQT Past Years PYQs & Syllabus Guide', link: 'https://www.geeksforgeeks.org/tcs-nqt-recruitment-process/' },
      { name: 'TCS Placement Papers & Quantitative Aptitude Practice', link: 'https://www.indiabix.com/' },
      { name: 'TCS Basic Coding round PYQs (C/Java/Python)', link: 'https://prepinsta.com/tcs/coding-questions/' }
    ]
  },
  {
    company: 'Infosys',
    logo: '🔷',
    focus: 'Aptitude, DBMS, basic DSA',
    difficulty: 'Easy-Medium',
    resources: [
      { name: 'Infosys SP/DSE Hiring Prep Guide & PYQs', link: 'https://www.geeksforgeeks.org/infosys-interview-preparation/' },
      { name: 'Infosys InfyTQ Mock Tests & Syllabus', link: 'https://prepinsta.com/infosys-infytq/' }
    ]
  },
  {
    company: 'Wipro',
    logo: '🌐',
    focus: 'Basic CS Concepts, Quantitative Aptitude',
    difficulty: 'Easy',
    resources: [
      { name: 'Wipro NLTH PYQs & Past Papers Guide', link: 'https://www.geeksforgeeks.org/wipro-interview-preparation/' },
      { name: 'Aptitude and Logical Reasoning Questions', link: 'https://www.fresherslive.com/placement-papers/wipro' }
    ]
  },
  {
    company: 'Flipkart',
    logo: '🛒',
    focus: 'Machine Coding, DSA, LLD',
    difficulty: 'Hard',
    resources: [
      { name: 'Flipkart Machine Coding Round Practice Exercises', link: 'https://workat.tech/machine-coding/article/how-to-crack-machine-coding-round-myet49u24km1' },
      { name: 'Flipkart PYQ Archives & DSA Problems', link: 'https://www.geeksforgeeks.org/flipkart-interview-preparation/' }
    ]
  },
  {
    company: 'Zomato & Swiggy',
    logo: '🛵',
    focus: 'System Design, Concurrency, High Throughput API Design',
    difficulty: 'Medium-Hard',
    resources: [
      { name: 'Zomato SDE Interview Preparation Guide', link: 'https://www.geeksforgeeks.org/zomato-interview-experience/' },
      { name: 'Swiggy Technical Round Prep & PYQs', link: 'https://www.geeksforgeeks.org/swiggy-interview-experience/' }
    ]
  },
  {
    company: 'Uber & Ola',
    logo: '🚖',
    focus: 'High Concurrency, Algorithms, System Architecture',
    difficulty: 'Hard',
    resources: [
      { name: 'Uber SDE Interview Questions & PYQs', link: 'https://www.geeksforgeeks.org/uber-interview-preparation/' },
      { name: 'System Design for Ridesharing Apps (Uber/Ola)', link: 'https://systemdesignprimer.com/uber-system-design/' }
    ]
  },
  {
    company: 'Razorpay',
    logo: '💳',
    focus: 'Backend Development, Concurrency, Payment Gateways Design',
    difficulty: 'Medium-Hard',
    resources: [
      { name: 'Razorpay Interview Prep Guide & PYQs', link: 'https://www.geeksforgeeks.org/razorpay-interview-experience/' }
    ]
  },
  {
    company: 'CRED',
    logo: '💎',
    focus: 'Frontend/Backend Tech Stack, LLD, Scalability',
    difficulty: 'Hard',
    resources: [
      { name: 'CRED Software Engineer Prep Guide & PYQs', link: 'https://www.geeksforgeeks.org/cred-interview-experience/' }
    ]
  },
  {
    company: 'Zepto',
    logo: '⚡',
    focus: 'Fast APIs, Concurrency, DBMS Optimizations',
    difficulty: 'Medium-Hard',
    resources: [
      { name: 'Zepto Software Developer Prep & Interview Insights', link: 'https://www.geeksforgeeks.org/zepto-interview-experience/' }
    ]
  }
];

const PracticePlanPage: React.FC = () => {
  const navigate = useNavigate();
  
  // Tab State: 'plan' | 'coding' | 'qa' | 'company'
  const [activeTab, setActiveTab] = useState<'plan' | 'coding' | 'qa' | 'company'>('plan');
  
  // Tab 1: AI Study Plan States
  const [plan, setPlan] = useState<PracticePlanData | null>(null);
  const [planLoading, setPlanLoading] = useState(true);
  const [toggledTasks, setToggledTasks] = useState<Record<string, boolean>>({});

  // Tab 2: Coding Practice States
  const [codingProblems, setCodingProblems] = useState<CodingProblem[]>([]);
  const [codingLoading, setCodingLoading] = useState(false);

  // Tab 3: Q&A Bank States
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qaLoading, setQaLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState('');
  const [roundFilter, setRoundFilter] = useState('');
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);

  // Fetch Personalized Plan on Mount
  useEffect(() => {
    const fetchPlan = async () => {
      try {
        const res = await api.get('/reports/practice-plan');
        if (res.data.success && res.data.data) {
          setPlan(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load practice plan details:', err);
      } finally {
        setPlanLoading(false);
      }
    };
    fetchPlan();
  }, []);

  // Fetch Coding Problems on Tab Click
  const loadCodingProblems = async () => {
    if (codingProblems.length > 0) return;
    setCodingLoading(true);
    try {
      const res = await api.get('/coding/problems');
      if (res.data.success) {
        setCodingProblems(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load coding problems:', err);
    } finally {
      setCodingLoading(false);
    }
  };

  // Fetch Questions on Tab Click
  const loadQuestions = async () => {
    if (questions.length > 0) return;
    setQaLoading(true);
    try {
      const res = await api.get('/questions');
      if (res.data.success) {
        setQuestions(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load interview questions:', err);
    } finally {
      setQaLoading(false);
    }
  };

  const handleToggleTask = (taskKey: string) => {
    setToggledTasks(prev => ({
      ...prev,
      [taskKey]: !prev[taskKey]
    }));
  };

  const filteredQuestions = questions.filter(q => {
    const matchRole = roleFilter 
      ? (q.roleId?.toLowerCase().replace(/[^a-z0-9]/g, '') === roleFilter.toLowerCase().replace(/[^a-z0-9]/g, ''))
      : true;
    const matchRound = roundFilter ? q.roundKey === roundFilter : true;
    return matchRole && matchRound;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* HEADER PANELS */}
      <div className="glass-panel p-6 rounded-3xl">
        <h1 className="text-3xl font-bold font-sans">🎯 Practice Center</h1>
        <p className="text-sm text-slate-400 mt-1">Accelerate your learning using custom study curriculums, standard coding challenges, and mock interview question banks.</p>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex border-b border-slate-800 pb-px">
        <button
          onClick={() => { setActiveTab('plan'); }}
          className={`px-6 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === 'plan' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          🎯 AI Study Plan
        </button>
        <button
          onClick={() => { setActiveTab('coding'); loadCodingProblems(); }}
          className={`px-6 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === 'coding' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          💻 Coding Practice
        </button>
        <button
          onClick={() => { setActiveTab('qa'); loadQuestions(); }}
          className={`px-6 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === 'qa' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          ❓ Interview Q&A Bank
        </button>
        <button
          onClick={() => { setActiveTab('company'); }}
          className={`px-6 py-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all ${
            activeTab === 'company' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          🏛️ Company PYQs & Prep
        </button>
      </div>

      {/* TAB CONTENT 1: AI STUDY PLAN */}
      {activeTab === 'plan' && (
        <div className="space-y-6">
          {planLoading ? (
            <div className="text-center py-12 text-xs text-slate-400">Loading your customized study syllabus...</div>
          ) : plan ? (
            <div className="space-y-6">
              {/* WEAK AREAS */}
              <div className="p-6 glass-panel rounded-3xl">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Focused Weak Areas</h4>
                <div className="flex flex-wrap gap-2">
                  {plan.weakAreas.map((area, i) => (
                    <span key={i} className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-950/20 text-rose-300 border border-rose-500/20">
                      {area}
                    </span>
                  ))}
                </div>
              </div>

              {/* WEEKS ACCORDION */}
              <div className="space-y-4">
                {plan.planStructure.map((weekData) => (
                  <div key={weekData.week} className="p-6 glass-panel rounded-3xl space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider">Week {weekData.week}</span>
                        <h3 className="text-lg font-bold font-sans text-slate-100">{weekData.topic}</h3>
                      </div>
                      <span className="px-2.5 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 rounded text-[10px] font-bold uppercase">
                        In Progress
                      </span>
                    </div>

                    <div className="space-y-3">
                      {weekData.tasks.map((task, idx) => {
                        const taskKey = `${weekData.week}-${idx}`;
                        const isChecked = toggledTasks[taskKey] || false;
                        return (
                          <div
                            key={idx}
                            onClick={() => handleToggleTask(taskKey)}
                            className={`flex items-start gap-3 p-3 rounded-xl border border-slate-800/40 bg-slate-900/10 cursor-pointer transition-all hover:bg-slate-800/20 ${
                              isChecked ? 'opacity-50 line-through border-indigo-500/20' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}} // handled by div click
                              className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 mt-0.5 focus:ring-indigo-500"
                            />
                            <span className="text-xs text-slate-300 leading-relaxed">{task}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 glass-panel rounded-3xl border border-dashed border-slate-800 text-xs text-slate-500 italic">
              No personalized study plan exists yet. Complete a mock interview first to identify weak areas.
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 2: CODING PRACTICE */}
      {activeTab === 'coding' && (
        <div className="space-y-6">
          {codingLoading ? (
            <div className="text-center py-12 text-xs text-slate-400">Loading code challenges...</div>
          ) : codingProblems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {codingProblems.map(problem => (
                <div key={problem.id} className="p-6 glass-panel rounded-3xl space-y-4 flex flex-col justify-between hover:border-slate-700/60 transition-all">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        problem.difficulty === 'Easy' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                      }`}>
                        {problem.difficulty}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-100">{problem.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">{problem.description}</p>
                  </div>

                  <button
                    onClick={() => { navigate(`/coding?problemId=${problem.id}`); }}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all mt-4"
                  >
                    💻 Solve Challenge ➔
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 glass-panel rounded-3xl border border-dashed border-slate-800 text-slate-500 text-xs">
              No coding problems available.
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 3: Q&A BANK */}
      {activeTab === 'qa' && (
        <div className="space-y-6">
          {/* FILTERS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 glass-panel rounded-2xl">
            <div>
              <label className="block text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-1">Filter by Role</label>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-850 rounded-xl text-xs text-slate-200 focus:outline-none"
              >
                <option value="">All Roles</option>
                <option value="Software Engineer">Software Engineer</option>
                <option value="Web Developer">Web Developer</option>
                <option value="Full Stack Developer">Full Stack Developer</option>
                <option value="Frontend Developer">Frontend Developer</option>
                <option value="Backend Developer">Backend Developer</option>
                <option value="DevOps Engineer">DevOps Engineer</option>
                <option value="Mobile App Developer">Mobile App Developer</option>
                <option value="Data Analyst">Data Analyst</option>
                <option value="Data Scientist">Data Scientist</option>
                <option value="Machine Learning Engineer">Machine Learning Engineer</option>
                <option value="Cloud Architect">Cloud Architect</option>
                <option value="Product Manager">Product Manager</option>
                <option value="QA Engineer / SDET">QA Engineer / SDET</option>
                <option value="Cybersecurity Analyst">Cybersecurity Analyst</option>
                <option value="UI/UX Designer">UI/UX Designer</option>
                <option value="Database Administrator (DBA)">Database Administrator (DBA)</option>
                <option value="Systems Administrator">Systems Administrator</option>
                <option value="Network Engineer">Network Engineer</option>
                <option value="Embedded Systems/IoT Engineer">Embedded Systems/IoT Engineer</option>
                <option value="Blockchain Developer">Blockchain Developer</option>
                <option value="Game Developer">Game Developer</option>
                <option value="Business Analyst">Business Analyst</option>
                <option value="Technical Writer">Technical Writer</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 uppercase tracking-wider font-semibold mb-1">Filter by Round</label>
              <select
                value={roundFilter}
                onChange={(e) => setRoundFilter(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-850 rounded-xl text-xs text-slate-200 focus:outline-none"
              >
                <option value="">All Rounds</option>
                <option value="technical">Technical</option>
                <option value="hr">HR & Behavioral</option>
                <option value="aptitude">Quantitative Aptitude</option>
              </select>
            </div>
          </div>

          {/* QUESTIONS LIST */}
          {qaLoading ? (
            <div className="text-center py-12 text-xs text-slate-400">Loading interview Q&As...</div>
          ) : filteredQuestions.length > 0 ? (
            <div className="space-y-4">
              {filteredQuestions.map(q => {
                const isExpanded = expandedQuestionId === q._id;
                return (
                  <div key={q._id} className="glass-panel p-5 rounded-2xl hover:border-slate-800 transition-all space-y-4">
                    <div
                      onClick={() => setExpandedQuestionId(isExpanded ? null : q._id)}
                      className="flex justify-between items-start gap-4 cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/15">
                            {q.roundKey === 'technical' ? 'Technical' : q.roundKey === 'hr' ? 'HR / Behavioral' : 'Aptitude'}
                          </span>
                          <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {q.type}
                          </span>
                          <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded ${
                            q.difficulty === 'easy' ? 'bg-emerald-500/10 text-emerald-400' :
                            q.difficulty === 'medium' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'
                          }`}>
                            {q.difficulty}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold leading-relaxed text-slate-200">{q.text}</h4>
                      </div>
                      <span className="text-slate-500 text-xs mt-1">{isExpanded ? '▲' : '▼'}</span>
                    </div>

                    {isExpanded && (
                      <div className="pt-4 border-t border-slate-800/60 space-y-4 animate-in">
                        {q.expectedAnswerPoints && q.expectedAnswerPoints.length > 0 && (
                          <div className="space-y-1">
                            <h5 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Key Talking Points to Mention</h5>
                            <ul className="list-disc pl-5 text-xs text-slate-300 space-y-1">
                              {q.expectedAnswerPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                            </ul>
                          </div>
                        )}
                        {q.rubric && (
                          <div className="space-y-1">
                            <h5 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">AI Evaluation Rubric</h5>
                            <p className="text-xs text-slate-400 leading-relaxed italic">"{q.rubric}"</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 glass-panel rounded-3xl border border-dashed border-slate-800 text-slate-500 text-xs">
              No conceptual questions found matching your filter selections.
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 4: COMPANY PYQs & PREP */}
      {activeTab === 'company' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in">
          {COMPANY_RESOURCES.map((comp) => (
            <div key={comp.company} className="p-6 glass-panel rounded-3xl space-y-4 flex flex-col justify-between hover:border-indigo-500/30 transition-all border border-slate-800/60 bg-[#0f1020]/40">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{comp.logo}</span>
                    <h3 className="text-base font-bold text-slate-100 font-sans">{comp.company}</h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                    comp.difficulty === 'Easy' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                    comp.difficulty === 'Easy-Medium' || comp.difficulty === 'Medium-Hard' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                    'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                  }`}>
                    {comp.difficulty}
                  </span>
                </div>
                
                <div>
                  <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Key Focus Areas:</span>
                  <p className="text-xs text-slate-300 font-medium mt-0.5">{comp.focus}</p>
                </div>

                <div className="space-y-1.5 pt-2">
                  <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider block">Past Papers & PYQ Guides:</span>
                  {comp.resources.map((res, i) => (
                    <a
                      key={i}
                      href={res.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-indigo-400 hover:text-indigo-300 hover:underline flex items-center gap-1.5"
                    >
                      📄 {res.name} ➔
                    </a>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/interview/configure?company=${comp.company}`)}
                className="w-full py-2.5 bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 text-indigo-300 font-bold rounded-xl text-xs transition-all mt-4 flex items-center justify-center gap-2"
              >
                🚀 Start {comp.company} Mock Interview
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PracticePlanPage;
