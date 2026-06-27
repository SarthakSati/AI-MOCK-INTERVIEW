import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import api from '../services/api';

interface Problem {
  id: string;
  title: string;
  difficulty: string;
  description: string;
  testCases: Array<{ input: string; expected: string }>;
  boilerplates: Record<string, string>;
}

interface RunResult {
  success: boolean;
  output: string;
  status: string;
}

interface ReviewResult {
  status: string;
  complexityAnalysis: {
    timeComplexity: string;
    spaceComplexity: string;
  };
  aiReview: {
    correctness: number;
    readability: number;
    optimization: number;
    suggestions: string[];
    optimizedSolution: string;
  };
}

interface SecurityVulnerability {
  type: string;
  severity: string;
  description: string;
  location: string;
  remediation: string;
}

interface SecurityReport {
  secure: boolean;
  vulnerabilitiesCount: number;
  vulnerabilitiesList: SecurityVulnerability[];
}

const CodingPage: React.FC = () => {
  const navigate = useNavigate();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [problemsList, setProblemsList] = useState<any[]>([]);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  
  const [runInput, setRunInput] = useState('');
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitOutcome, setSubmitOutcome] = useState<any>(null);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [error, setError] = useState('');
  
  // Solution reveal states
  const [showSolutionModal, setShowSolutionModal] = useState(false);
  const [solutionCode, setSolutionCode] = useState('');
  const [loadingSolution, setLoadingSolution] = useState(false);

  // AI Copilot Tutor states
  const [showHintModal, setShowHintModal] = useState(false);
  const [hintText, setHintText] = useState('');
  const [loadingHint, setLoadingHint] = useState(false);
  
  const [showExplainModal, setShowExplainModal] = useState(false);
  const [explainText, setExplainText] = useState('');
  const [loadingExplain, setLoadingExplain] = useState(false);

  // AI Security Scanner states
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [securityReport, setSecurityReport] = useState<SecurityReport | null>(null);
  const [loadingSecurity, setLoadingSecurity] = useState(false);
  const [securityWarning, setSecurityWarning] = useState('');

  // AI Plagiarism Detector states
  const [showPlagiarismModal, setShowPlagiarismModal] = useState(false);
  const [plagiarismReport, setPlagiarismReport] = useState<any | null>(null);
  const [loadingPlagiarism, setLoadingPlagiarism] = useState(false);
  const [plagiarismWarning, setPlagiarismWarning] = useState('');

  const handleGetHint = async () => {
    if (!problem) return;
    setShowHintModal(true);
    setLoadingHint(true);
    setHintText('');
    setError('');
    try {
      const res = await api.post('/coding/hint', {
        problemTitle: problem.title,
        problemDescription: problem.description,
        code,
        language
      });
      if (res.data.success) {
        setHintText(res.data.data.hint);
      } else {
        setHintText('Could not retrieve a hint. Please try again.');
      }
    } catch (err: any) {
      console.error(err);
      if (err?.response?.data?.isSecurityBlock) {
        setHintText(`⚠️ Security Block: Potential prompt injection or instructions override attempt detected.`);
        setError(`Security Guardrail Alert: Input violates safety guidelines.`);
      } else {
        setHintText('Failed to reach AI Coding Tutor. Please check your connection.');
      }
    } finally {
      setLoadingHint(false);
    }
  };

  const handleExplainCode = async () => {
    if (!problem) return;
    setShowExplainModal(true);
    setLoadingExplain(true);
    setExplainText('');
    setError('');
    try {
      const res = await api.post('/coding/explain', {
        problemTitle: problem.title,
        code,
        language
      });
      if (res.data.success) {
        setExplainText(res.data.data.explanation);
      } else {
        setExplainText('Could not generate an explanation. Please try again.');
      }
    } catch (err: any) {
      console.error(err);
      if (err?.response?.data?.isSecurityBlock) {
        setExplainText(`⚠️ Security Block: Potential prompt injection or instructions override attempt detected.`);
        setError(`Security Guardrail Alert: Input violates safety guidelines.`);
      } else {
        setExplainText('Failed to reach AI Reviewer. Please check your connection.');
      }
    } finally {
      setLoadingExplain(false);
    }
  };

  const handleScanSecurity = async () => {
    if (!problem) return;
    setShowSecurityModal(true);
    setLoadingSecurity(true);
    setSecurityReport(null);
    setSecurityWarning('');
    setError('');
    try {
      const res = await api.post('/coding/scan-security', {
        code,
        language
      });
      if (res.data.success) {
        setSecurityReport(res.data.data);
      } else {
        setSecurityWarning('Could not complete security audit. Please try again.');
      }
    } catch (err: any) {
      console.error(err);
      if (err?.response?.data?.isSecurityBlock) {
        setSecurityWarning(`Security Guardrail Triggered: ${err.response.data.reason || 'Input violates safety guidelines.'}`);
      } else {
        setSecurityWarning('Failed to contact AI Security Auditor. Please check your connection.');
      }
    } finally {
      setLoadingSecurity(false);
    }
  };

  const handleCheckPlagiarism = async () => {
    if (!problem) return;
    setShowPlagiarismModal(true);
    setLoadingPlagiarism(true);
    setPlagiarismReport(null);
    setPlagiarismWarning('');
    setError('');
    try {
      const res = await api.post('/coding/check-plagiarism', {
        problemTitle: problem.title,
        code,
        language
      });
      if (res.data.success) {
        setPlagiarismReport(res.data.data);
      } else {
        setPlagiarismWarning('Could not complete originality check. Please try again.');
      }
    } catch (err: any) {
      console.error(err);
      if (err?.response?.data?.isSecurityBlock) {
        setPlagiarismWarning(`Security Guardrail Triggered: ${err.response.data.reason || 'Input violates safety guidelines.'}`);
      } else {
        setPlagiarismWarning('Failed to contact AI Originality Proctor. Please check your connection.');
      }
    } finally {
      setLoadingPlagiarism(false);
    }
  };

  // Fetch problems list and load active problem on mount
  useEffect(() => {
    const fetchProblemsAndLoadSelected = async () => {
      try {
        // 1. Fetch available problems
        const listRes = await api.get('/coding/problems');
        if (listRes.data.success) {
          setProblemsList(listRes.data.data);
        }

        // 2. Load problem from query param or default
        const queryParams = new URLSearchParams(window.location.search);
        const urlProblemId = queryParams.get('problemId') || 'longest-substring';
        
        const res = await api.post('/coding/start', { problemId: urlProblemId });
        if (res.data.success) {
          setProblem(res.data.data);
          const isSql = urlProblemId.includes('sql') || res.data.data.id.includes('sql') || res.data.data.boilerplates.sql !== undefined;
          const defaultLang = isSql ? 'sql' : 'javascript';
          setLanguage(defaultLang);
          const rawCode = res.data.data.boilerplates[defaultLang] || res.data.data.boilerplates.javascript || '';
          setCode(rawCode.replace(/\\n/g, '\n'));
          // set default run input based on first test case
          if (res.data.data.testCases && res.data.data.testCases.length > 0) {
            setRunInput(res.data.data.testCases[0].input);
          }
        }
      } catch (err: any) {
        console.error('Failed to load coding problem details:', err);
        setError('Failed to fetch coding round data from server.');
      } finally {
        setLoading(false);
      }
    };
    fetchProblemsAndLoadSelected();
  }, []);

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    if (problem) {
      const rawCode = problem.boilerplates[lang] || '';
      setCode(rawCode.replace(/\\n/g, '\n'));
    }
  };

  const handleProblemChange = async (problemId: string) => {
    setLoading(true);
    setRunResult(null);
    setSubmitOutcome(null);
    setReviewResult(null);
    setError('');
    
    // Update route URL query
    navigate(`/coding?problemId=${problemId}`, { replace: true });

    try {
      const res = await api.post('/coding/start', { problemId });
      if (res.data.success) {
        setProblem(res.data.data);
        const isSql = problemId.includes('sql') || res.data.data.id.includes('sql') || res.data.data.boilerplates.sql !== undefined;
        const defaultLang = isSql ? 'sql' : 'javascript';
        setLanguage(defaultLang);
        const rawCode = res.data.data.boilerplates[defaultLang] || res.data.data.boilerplates.javascript || '';
        setCode(rawCode.replace(/\\n/g, '\n'));
        if (res.data.data.testCases && res.data.data.testCases.length > 0) {
          setRunInput(res.data.data.testCases[0].input);
        }
      }
    } catch (err: any) {
      console.error('Failed to switch coding problem:', err);
      setError('Failed to load selected coding problem.');
    } finally {
      setLoading(false);
    }
  };

  const handleRun = async () => {
    setRunResult(null);
    setError('');
    try {
      const res = await api.post('/coding/run', {
        code,
        language,
        input: runInput
      });
      if (res.data.success) {
        setRunResult(res.data.data);
      } else {
        setError(res.data.message || 'Execution failed.');
      }
    } catch (err: any) {
      console.error(err);
      if (err?.response?.data?.isSecurityBlock) {
        setError(`Security Guardrail Alert: ${err.response.data.message}`);
      } else {
        setError(err?.response?.data?.message || 'Network error: failed to run code in sandbox.');
      }
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitOutcome(null);
    setReviewResult(null);
    setError('');
    
    try {
      // 1. Submit against test cases
      const submitRes = await api.post('/coding/submit', {
        code,
        language,
        problemTitle: problem?.title || ''
      });

      if (submitRes.data.success) {
        setSubmitOutcome(submitRes.data.data);
        if (!submitRes.data.data.passedAll) {
          setError('Some test cases failed. Review details below.');
        }
      } else {
        setError(submitRes.data.message || 'Online submission failed.');
        setSubmitting(false);
        return;
      }

      // 2. Request AI Review
      const reviewRes = await api.post('/coding/review', {
        code,
        language,
        problemTitle: problem?.title || ''
      });

      if (reviewRes.data.success) {
        setReviewResult(reviewRes.data.data);
      } else {
        setError(reviewRes.data.message || 'Failed to generate AI review.');
      }
    } catch (err: any) {
      console.error(err);
      if (err?.response?.data?.isSecurityBlock) {
        setError(`Security Guardrail Alert: ${err.response.data.message}`);
      } else {
        setError(err?.response?.data?.message || 'Network error: failed to complete online submission.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevealSolution = async () => {
    if (!problem) return;
    setShowSolutionModal(true);
    setLoadingSolution(true);
    setSolutionCode('');
    setError('');

    try {
      const res = await api.post('/coding/solution', {
        problemTitle: problem.title,
        language
      });
      if (res.data.success) {
        setSolutionCode(res.data.data.solution.replace(/\\n/g, '\n'));
      } else {
        setSolutionCode('// Solution could not be retrieved.');
      }
    } catch (err: any) {
      console.error(err);
      setSolutionCode('// Failed to load reference solution.');
    } finally {
      setLoadingSolution(false);
    }
  };

  const handleLoadSolutionToEditor = () => {
    if (window.confirm("This will overwrite your current code in the editor. Do you want to proceed?")) {
      setCode(solutionCode);
      setShowSolutionModal(false);
    }
  };

  const handleCopySolution = () => {
    navigator.clipboard.writeText(solutionCode);
    alert('Code copied to clipboard!');
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center bg-[#0a0b14] text-white">
        <div className="flex flex-col items-center gap-4">
          <span className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></span>
          <p className="text-xs text-slate-400 font-medium">Loading coding editor workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[calc(100vh-120px)]">
      {/* LEFT PANEL: DESCRIPTION, INPUTS & RUN LOGS */}
      <div className="flex flex-col gap-6 overflow-y-auto pr-2">
        {/* PROBLEM DESCRIPTION */}
        <div className="p-6 glass-panel rounded-3xl space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold font-sans">{problem?.title}</h2>
            <span className={`px-2.5 py-1 rounded text-xs font-semibold uppercase ${
              problem?.difficulty === 'Easy' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}>
              {problem?.difficulty}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
            {problem?.description}
          </p>
        </div>

        {/* INPUT AND LOGS */}
        <div className="p-6 glass-panel rounded-3xl space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">Run Sandbox</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={runInput}
              onChange={(e) => setRunInput(e.target.value)}
              className="flex-1 px-4 py-2 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-xs"
              placeholder="Test input (e.g. abcabcbb)"
            />
            <button
              onClick={handleRun}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-xl text-slate-300 transition-all"
            >
              Run Code
            </button>
          </div>

          <div className="bg-black/40 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-400 h-28 overflow-y-auto">
            {runResult ? (
              <div className="space-y-1">
                <div>Status: <span className={`font-bold ${runResult.status === 'Accepted' ? 'text-emerald-400' : 'text-rose-400'}`}>{runResult.status}</span></div>
                <div className="whitespace-pre-line text-slate-200 mt-2">{runResult.output}</div>
              </div>
            ) : (
              <span className="text-slate-600">Console logs will output here...</span>
            )}
          </div>
        </div>

        {/* ERROR BOX */}
        {error && (
          <div className="p-4 bg-rose-950/20 border border-rose-500/30 rounded-2xl text-xs text-rose-400 font-semibold leading-relaxed">
            ⚠️ {error}
          </div>
        )}

        {/* SUBMISSION OUTCOME DISPLAY */}
        {submitOutcome && (
          <div className={`p-6 glass-panel rounded-3xl space-y-4 border ${submitOutcome.passedAll ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-rose-500/20 bg-rose-500/5'} animate-in`}>
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-sans">Submission Result</h3>
              <span className={`px-2.5 py-1 rounded text-xs font-semibold uppercase ${submitOutcome.passedAll ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                {submitOutcome.status}
              </span>
            </div>

            {submitOutcome.results && (
              <div className="space-y-3 mt-4">
                {submitOutcome.results.map((res: any, idx: number) => (
                  <div key={idx} className="p-3 bg-slate-900/30 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                    <div className="space-y-1">
                      <div>Input: <code className="font-mono text-indigo-400">{res.input}</code></div>
                      <div>Expected: <code className="font-mono text-emerald-400">{res.expected}</code></div>
                      <div>Actual: <code className="font-mono text-rose-400">{res.actual || '[No Output]'}</code></div>
                    </div>
                    <span className={`font-bold uppercase text-[10px] ${res.passed ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {res.passed ? '✓ Passed' : '✗ Failed'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI REVIEW DISPLAY */}
        {reviewResult && (
          <div className="p-6 glass-panel rounded-3xl space-y-4 border border-indigo-500/20 bg-indigo-500/5 animate-in">
            <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-400 font-sans">AI Code Review</h3>
            
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Correctness</span>
                <span className="text-lg font-black text-indigo-400">{reviewResult.aiReview.correctness}%</span>
              </div>
              <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Readability</span>
                <span className="text-lg font-black text-indigo-400">{reviewResult.aiReview.readability}%</span>
              </div>
              <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block uppercase">Optimization</span>
                <span className="text-lg font-black text-indigo-400">{reviewResult.aiReview.optimization}%</span>
              </div>
            </div>

            <div className="text-xs text-slate-300 space-y-1">
              <div>Complexity: <span className="font-semibold text-slate-100 font-mono">Time {reviewResult.complexityAnalysis.timeComplexity} | Space {reviewResult.complexityAnalysis.spaceComplexity}</span></div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-slate-200">Suggestions:</h4>
              <ul className="list-disc pl-5 text-xs text-slate-400 space-y-1">
                {reviewResult.aiReview.suggestions.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-200 mb-2">Optimized Code Suggestion:</h4>
              <pre className="bg-black/60 rounded-xl p-4 font-mono text-[10px] text-emerald-400 overflow-x-auto whitespace-pre">
                {reviewResult.aiReview.optimizedSolution}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT PANEL: MONACO EDITOR */}
      <div className="flex flex-col glass-panel rounded-3xl overflow-hidden border border-dark-border">
        {/* HEADER SELECT */}
        <div className="bg-[#0f1020]/60 p-4 border-b border-dark-border flex flex-wrap justify-between items-center gap-2">
          {/* PROBLEM SELECTOR DROPDOWN */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Problem:</span>
            <select
              value={problem?.id || ''}
              onChange={(e) => handleProblemChange(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-xl text-xs text-slate-200 focus:outline-none max-w-[200px]"
            >
              {problemsList.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>

          {/* LANGUAGE SELECTOR */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Language:</span>
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="px-3 py-1.5 bg-slate-900 border border-slate-700/60 rounded-xl text-xs text-slate-200 focus:outline-none"
            >
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
              <option value="cpp">C++</option>
              <option value="c">C</option>
              <option value="java">Java</option>
              <option value="sql">SQL</option>
            </select>
          </div>
        </div>

        {/* EDITOR AREA */}
        <div className="flex-1 relative bg-[#1e1e1e]">
          <Editor
            height="100%"
            language={language === 'cpp' ? 'cpp' : language === 'c' ? 'c' : language === 'java' ? 'java' : language === 'python' ? 'python' : language === 'sql' ? 'sql' : 'javascript'}
            theme="vs-dark"
            value={code}
            onChange={(val) => setCode(val || '')}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              automaticLayout: true,
              scrollBeyondLastLine: false,
              wordWrap: 'on',
            }}
          />
        </div>

        {/* FOOTER ACTIONS */}
        <div className="p-4 border-t border-dark-border bg-[#0f1020]/40 flex justify-end gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleGetHint}
            className="px-4 py-2.5 border border-amber-500/30 hover:border-amber-500/50 bg-amber-500/5 text-amber-300 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
          >
            💡 Ask AI Hint
          </button>
          <button
            type="button"
            onClick={handleExplainCode}
            className="px-4 py-2.5 border border-indigo-500/30 hover:border-indigo-500/50 bg-indigo-500/5 text-indigo-300 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
          >
            📝 Explain Code
          </button>
          <button
            type="button"
            onClick={handleScanSecurity}
            className="px-4 py-2.5 border border-rose-500/30 hover:border-rose-500/50 bg-rose-500/5 text-rose-300 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
          >
            🔒 Scan Security
          </button>
          <button
            type="button"
            onClick={handleCheckPlagiarism}
            className="px-4 py-2.5 border border-cyan-500/30 hover:border-cyan-500/50 bg-cyan-500/5 text-cyan-300 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
          >
            🛡️ Check Originality
          </button>
          <button
            type="button"
            onClick={handleRevealSolution}
            className="px-4 py-2.5 border border-slate-700 hover:border-slate-500 bg-slate-900/40 text-slate-300 font-semibold rounded-xl text-xs transition-all flex items-center gap-1.5"
          >
            🔑 Reveal Solution
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2.5 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-md text-xs transition-all flex items-center gap-1.5"
          >
            {submitting ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
            ) : 'Submit Solution ➔'}
          </button>
        </div>
      </div>

      {/* SOLUTION MODAL OVERLAY */}
      {showSolutionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in">
          <div className="w-full max-w-2xl bg-[#0b0c16] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[70vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-200">💡 Reference Solution</h3>
                <p className="text-xs text-slate-400 mt-0.5">{problem?.title} ({language})</p>
              </div>
              <button 
                onClick={() => setShowSolutionModal(false)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1 transition-all"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 p-6 overflow-y-auto font-mono text-xs relative bg-black/40">
              {loadingSolution ? (
                <div className="absolute inset-0 flex items-center justify-center bg-[#0b0c16]/80 z-10">
                  <div className="flex flex-col items-center gap-3">
                    <span className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-500 border-t-transparent"></span>
                    <p className="text-[10px] text-slate-400 font-medium">Generating reference solution code...</p>
                  </div>
                </div>
              ) : null}

              <pre className="text-emerald-400 whitespace-pre overflow-x-auto select-text p-4 rounded-2xl bg-black/60 border border-slate-900 h-full scrollbar-thin">
                {solutionCode}
              </pre>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-[#0f1020]/60 flex justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopySolution}
                disabled={loadingSolution}
                className="px-4 py-2 border border-slate-700 hover:border-slate-500 bg-slate-900/40 text-slate-300 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
              >
                📋 Copy Code
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleLoadSolutionToEditor}
                  disabled={loadingSolution}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
                >
                  🚀 Load Into Editor
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolutionModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI HINT MODAL */}
      {showHintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in">
          <div className="w-full max-w-lg bg-[#0b0c16] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]">
            <div className="p-5 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                  <span>💡</span> AI Coding Hint
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{problem?.title}</p>
              </div>
              <button 
                onClick={() => setShowHintModal(false)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1 transition-all"
              >
                &times;
              </button>
            </div>
            <div className="p-6 overflow-y-auto relative min-h-24 bg-black/40">
              {loadingHint && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#0b0c16]/80 z-10">
                  <div className="flex flex-col items-center gap-3">
                    <span className="h-8 w-8 animate-spin rounded-full border-3 border-amber-500 border-t-transparent animate-pulse"></span>
                    <p className="text-[10px] text-slate-400 font-medium">Formulating conceptual hint...</p>
                  </div>
                </div>
              )}
              <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                {hintText || "Thinking..."}
              </p>
            </div>
            <div className="p-4 border-t border-slate-800 bg-[#0f1020]/60 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowHintModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all"
              >
                Got it, thanks!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI EXPLAIN CODE MODAL */}
      {showExplainModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in">
          <div className="w-full max-w-2xl bg-[#0b0c16] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[70vh]">
            <div className="p-5 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                  <span>📝</span> AI Code Explanation
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Line-by-line review of your current draft</p>
              </div>
              <button 
                onClick={() => setShowExplainModal(false)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1 transition-all"
              >
                &times;
              </button>
            </div>
            <div className="flex-1 p-6 overflow-y-auto relative bg-black/40 text-slate-300 scrollbar-thin">
              {loadingExplain && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#0b0c16]/80 z-10">
                  <div className="flex flex-col items-center gap-3">
                    <span className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-500 border-t-transparent animate-pulse"></span>
                    <p className="text-[10px] text-slate-400 font-medium">Deconstructing code logic...</p>
                  </div>
                </div>
              )}
              <div className="text-xs leading-relaxed whitespace-pre-line font-sans space-y-4">
                {explainText || "Analyzing code..."}
              </div>
            </div>
            <div className="p-4 border-t border-slate-800 bg-[#0f1020]/60 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowExplainModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all"
              >
                Close Explanation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI SECURITY SCANNER MODAL */}
      {showSecurityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in">
          <div className="w-full max-w-2xl bg-[#0b0c16] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[70vh]">
            <div className="p-5 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                  <span>🔒</span> DevSecOps AI Code Scanner
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Real-time vulnerability & vulnerability threat audit</p>
              </div>
              <button 
                onClick={() => setShowSecurityModal(false)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1 transition-all"
              >
                &times;
              </button>
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto relative bg-black/40 text-slate-300 scrollbar-thin">
              {loadingSecurity && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#0b0c16]/85 z-10">
                  <div className="flex flex-col items-center gap-3">
                    <span className="h-8 w-8 animate-spin rounded-full border-3 border-rose-500 border-t-transparent animate-pulse"></span>
                    <p className="text-[10px] text-slate-400 font-medium">Scanning code for vulnerabilities and backdoors...</p>
                  </div>
                </div>
              )}

              {securityWarning ? (
                <div className="p-4 bg-rose-950/20 border border-rose-500/30 rounded-2xl text-xs text-rose-400 font-semibold leading-relaxed mb-4">
                  ⚠️ {securityWarning}
                </div>
              ) : null}

              {securityReport ? (
                <div className="space-y-6">
                  {/* Status Banner */}
                  <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                    securityReport.secure 
                      ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' 
                      : 'bg-rose-500/5 border-rose-500/20 text-rose-400'
                  }`}>
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{securityReport.secure ? '🛡️' : '🚨'}</span>
                      <div>
                        <div className="font-bold text-sm">
                          {securityReport.secure ? 'No Critical Vulnerabilities Found' : 'Security Vulnerabilities Detected'}
                        </div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          {securityReport.secure ? 'Your code complies with standard security guidelines.' : `Found ${securityReport.vulnerabilitiesCount} issues that require review.`}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Vulnerabilities List */}
                  {securityReport.vulnerabilitiesList && securityReport.vulnerabilitiesList.length > 0 ? (
                    <div className="space-y-4">
                      {securityReport.vulnerabilitiesList.map((vuln, idx) => (
                        <div key={idx} className="p-4 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-3">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <span className="text-xs font-bold text-slate-200">{vuln.type}</span>
                              <span className="text-[10px] text-slate-500 block mt-0.5 font-mono">{vuln.location}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              vuln.severity === 'Critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                              vuln.severity === 'High' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                              vuln.severity === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                              'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                            }`}>
                              {vuln.severity}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 leading-relaxed">{vuln.description}</p>
                          <div className="p-3 bg-black/30 rounded-xl border border-slate-900/60">
                            <span className="text-[10px] text-slate-400 font-bold block mb-1">Remediation:</span>
                            <span className="text-xs text-emerald-400 leading-relaxed block">{vuln.remediation}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-500 text-xs">
                      ✨ Great job! No security vulnerabilities identified in the audit.
                    </div>
                  )}
                </div>
              ) : (
                !loadingSecurity && <div className="text-center py-8 text-slate-500 text-xs">Waiting for scan audit...</div>
              )}
            </div>
            
            <div className="p-4 border-t border-slate-800 bg-[#0f1020]/60 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowSecurityModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI PLAGIARISM DETECTOR MODAL */}
      {showPlagiarismModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in">
          <div className="w-full max-w-2xl bg-[#0b0c16] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[70vh]">
            <div className="p-5 border-b border-slate-800 bg-slate-950/40 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                  <span>🛡️</span> Academic Integrity AI Proctor
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Originality & AI generation diagnostics</p>
              </div>
              <button 
                onClick={() => setShowPlagiarismModal(false)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1 transition-all"
              >
                &times;
              </button>
            </div>
            
            <div className="flex-1 p-6 overflow-y-auto relative bg-black/40 text-slate-300 scrollbar-thin">
              {loadingPlagiarism && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#0b0c16]/85 z-10">
                  <div className="flex flex-col items-center gap-3">
                    <span className="h-8 w-8 animate-spin rounded-full border-3 border-cyan-500 border-t-transparent animate-pulse"></span>
                    <p className="text-[10px] text-slate-400 font-medium">Auditing code originality & scanning for AI patterns...</p>
                  </div>
                </div>
              )}

              {plagiarismWarning ? (
                <div className="p-4 bg-rose-950/20 border border-rose-500/30 rounded-2xl text-xs text-rose-400 font-semibold leading-relaxed mb-4">
                  ⚠️ {plagiarismWarning}
                </div>
              ) : null}

              {plagiarismReport ? (
                <div className="space-y-6">
                  {/* Status Banner */}
                  <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                    plagiarismReport.plagiarized 
                      ? 'bg-rose-500/5 border-rose-500/20 text-rose-400' 
                      : 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400'
                  }`}>
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{plagiarismReport.plagiarized ? '🚨' : '✅'}</span>
                      <div>
                        <div className="font-bold text-sm">
                          {plagiarismReport.plagiarized ? 'Integrity Warning: Copied Code Signature' : 'Integrity Verified'}
                        </div>
                        <div className="text-[10px] opacity-80 mt-0.5">
                          {plagiarismReport.plagiarized 
                            ? 'Warning: High similarity detected with external sources or standard solutions.' 
                            : 'Code matches original authorship guidelines.'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Circular Score Rings / Bars */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Originality Score Ring */}
                    <div className="p-4 bg-slate-900/40 border border-slate-800 rounded-2xl flex flex-col items-center justify-center text-center">
                      <span className="text-xs text-slate-400 font-bold mb-3 uppercase tracking-wider">Originality Score</span>
                      <div className="relative flex items-center justify-center h-28 w-28">
                        {/* Circular SVG Progress Ring */}
                        <svg className="w-full h-full transform -rotate-90">
                          <circle
                            cx="56"
                            cy="56"
                            r="48"
                            stroke="#1e293b"
                            strokeWidth="8"
                            fill="transparent"
                          />
                          <circle
                            cx="56"
                            cy="56"
                            r="48"
                            stroke={plagiarismReport.originalityScore >= 80 ? '#10b981' : plagiarismReport.originalityScore >= 50 ? '#f59e0b' : '#ef4444'}
                            strokeWidth="8"
                            fill="transparent"
                            strokeDasharray={2 * Math.PI * 48}
                            strokeDashoffset={2 * Math.PI * 48 * (1 - plagiarismReport.originalityScore / 100)}
                            className="transition-all duration-1000 ease-out"
                          />
                        </svg>
                        <span className="absolute text-xl font-black text-slate-100">{plagiarismReport.originalityScore}%</span>
                      </div>
                      <span className="text-[10px] text-slate-500 mt-2">High scores indicate high originality and low similarity.</span>
                    </div>

                    {/* AI Generation Probability Bar */}
                    <div className="p-4 bg-slate-900/40 border border-slate-800 rounded-2xl flex flex-col justify-center">
                      <span className="text-xs text-slate-400 font-bold mb-3 uppercase tracking-wider">AI Generation Probability</span>
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-400">Probability Level:</span>
                          <span className={`font-bold ${
                            plagiarismReport.aiProbability > 70 ? 'text-rose-400' : plagiarismReport.aiProbability > 40 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {plagiarismReport.aiProbability}%
                          </span>
                        </div>
                        <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-1000 ease-out ${
                              plagiarismReport.aiProbability > 70 ? 'bg-rose-500' : plagiarismReport.aiProbability > 40 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${plagiarismReport.aiProbability}%` }}
                          />
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500 mt-4 leading-relaxed">
                        Measures syntactic markers, commenting consistency, and structural tropes common to AI models like ChatGPT/GitHub Copilot.
                      </span>
                    </div>
                  </div>

                  {/* Structural Audit Narrative */}
                  <div className="p-4 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-2">
                    <span className="text-xs font-bold text-slate-200 block uppercase tracking-wider">Proctor Narrative Analysis</span>
                    <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-line">{plagiarismReport.analysis}</p>
                  </div>

                  {/* Copy-Paste Flagged Segments */}
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-slate-200 block uppercase tracking-wider">Flagged Code Segments</span>
                    {plagiarismReport.flaggedSegments && plagiarismReport.flaggedSegments.length > 0 ? (
                      <div className="space-y-3">
                        {plagiarismReport.flaggedSegments.map((seg: any, idx: number) => (
                          <div key={idx} className="p-4 bg-slate-900/60 border border-rose-500/20 rounded-2xl space-y-2">
                            <div className="flex justify-between items-start gap-2">
                              <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                                <span>⚠️</span> Fragment Match #{idx + 1}
                              </span>
                              <span className="text-[10px] bg-rose-500/10 text-rose-300 border border-rose-500/20 px-2 py-0.5 rounded uppercase font-semibold">
                                {seg.likelySource}
                              </span>
                            </div>
                            <pre className="bg-black/50 p-3 rounded-xl border border-slate-900/80 font-mono text-[10px] text-slate-400 overflow-x-auto whitespace-pre scrollbar-thin">
                              {seg.segment}
                            </pre>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-slate-500 text-xs border border-dashed border-slate-800 rounded-2xl">
                        No specific plagiarized fragments or external code templates found.
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                !loadingPlagiarism && <div className="text-center py-8 text-slate-500 text-xs">Waiting for proctor check...</div>
              )}
            </div>
            
            <div className="p-4 border-t border-slate-800 bg-[#0f1020]/60 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowPlagiarismModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-all"
              >
                Close Proctor Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CodingPage;
