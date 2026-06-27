import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const ConfigureInterviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, loadUserAndProfile, loading: authLoading } = useAuth();
  
  const queryParams = new URLSearchParams(window.location.search);
  const companyParam = queryParams.get('company') || 'Standard';
  
  const validCompanies = [
    'Standard', 'Google', 'Microsoft', 'Meta', 'Apple', 'Netflix', 'Amazon', 
    'TCS', 'Infosys', 'Wipro', 'Accenture', 'Cognizant', 'Capgemini', 'IBM', 
    'Oracle', 'Salesforce', 'Flipkart', 'Paytm', 'Zomato', 'Swiggy', 
    'Ola', 'Uber', 'Razorpay', 'CRED', 'Zepto'
  ];
  
  const initialCompany = validCompanies.includes(companyParam) ? companyParam : 'Standard';

  const [targetCompany, setTargetCompany] = useState(initialCompany);
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [type, setType] = useState('Full Mock'); // Default to Full Mock 3-Rounds
  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(9); // Default to 9 for 3 per round
  const [voiceMode, setVoiceMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [techCount, setTechCount] = useState(3);
  const [hrCount, setHrCount] = useState(3);
  const [aptCount, setAptCount] = useState(3);

  const isThreeRounds = type === 'Full Mock' || targetCompany !== 'Standard';

  const [cameraStatus, setCameraStatus] = useState<'checking' | 'available' | 'missing'>('checking');

  const checkWebcam = async () => {
    setCameraStatus('checking');
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasVideo = devices.some(d => d.kind === 'videoinput');
        
        // Some browsers hide labels/IDs until permission is granted, but kind is usually populated.
        // If we have any video input device, let's treat it as available if it's already allowed.
        if (hasVideo && devices.some(d => d.kind === 'videoinput' && d.deviceId !== '')) {
          setCameraStatus('available');
          return;
        }
      }
    } catch (e) {
      console.warn('Enumerate devices check failed:', e);
    }

    // Try getUserMedia fallback to prompt for permissions and confirm hardware presence
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        setCameraStatus('available');
        stream.getTracks().forEach(track => track.stop());
      } else {
        setCameraStatus('missing');
      }
    } catch (err) {
      console.warn('Webcam permission / getUserMedia check failed:', err);
      setCameraStatus('missing');
    }
  };

  React.useEffect(() => {
    checkWebcam();
  }, []);

  // Resume upload states
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [showUploadPanel, setShowUploadPanel] = useState(false);

  if (authLoading) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center text-slate-100">
        <div className="flex flex-col items-center gap-3">
          <span className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></span>
          <span className="text-xs text-slate-400 font-medium">Verifying active resume credentials...</span>
        </div>
      </div>
    );
  }


  const handleResumeUpload = async (selectedFile: File) => {
    setUploading(true);
    setUploadError('');
    setUploadSuccess('');
    
    try {
      const formData = new FormData();
      formData.append('resume', selectedFile);
      
      const res = await api.post('/resume/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (res.data.success) {
        setUploadSuccess('Resume uploaded and processed successfully!');
        await loadUserAndProfile(); // refresh context user profile
        setShowUploadPanel(false);
      } else {
        setUploadError(res.data.message || 'Upload failed.');
      }
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || 'Failed to upload resume PDF.');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (cameraStatus === 'missing') {
      setError('Security Block: No webcam was detected. A working camera is strictly required to pass the proctoring checks for this mock interview session.');
      return;
    }
    
    if (!profile?.resumeUrl) {
      setError('Please upload your resume PDF before launching the mock interview session.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const payload: any = {
        targetCompany,
        targetRole,
        type,
        difficulty,
        voiceMode
      };

      if (isThreeRounds) {
        payload.techQuestionsCount = Number(techCount);
        payload.hrQuestionsCount = Number(hrCount);
        payload.aptQuestionsCount = Number(aptCount);
        payload.numQuestions = Number(techCount) + Number(hrCount) + Number(aptCount);
      } else {
        payload.numQuestions = Number(numQuestions);
      }

      const res = await api.post('/interview/configure', payload);

      if (res.data.success) {
        const { sessionId } = res.data.data;
        navigate(`/interview/session/${sessionId}`);
      } else {
        setError(res.data.message);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to start interview session.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="glass-panel p-6 rounded-3xl">
        <h1 className="text-3xl font-bold font-sans">🚀 Configure Mock Interview</h1>
        <p className="text-sm text-slate-400 mt-1">Configure parameters to generate a custom adaptive assessment.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-xs text-red-400 font-medium text-center">
          ⚠️ {error}
        </div>
      )}

      {cameraStatus === 'missing' && (
        <div className="p-4 bg-rose-950/20 border border-rose-500/30 rounded-2xl text-xs text-rose-400 font-semibold leading-relaxed flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 animate-pulse">
          <div>
            ⚠️ Webcam Proctoring Notice: No active web camera was detected on this device. Please connect a webcam or enable camera access in your system settings to proceed.
          </div>
          <button
            type="button"
            onClick={checkWebcam}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold transition-all whitespace-nowrap"
          >
            🔄 Retry Detection
          </button>
        </div>
      )}

      <div className="glass-panel p-8 rounded-3xl">
        <form onSubmit={handleStart} className="space-y-6">
          {/* RESUME REQUIREMENT SECTION */}
          <div className="p-6 bg-slate-900/30 border border-slate-800 rounded-3xl space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">Resume Context Selection</h3>
            
            {profile?.resumeUrl ? (
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 bg-emerald-950/15 border border-emerald-500/20 rounded-2xl">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📄</span>
                  <div>
                    <h4 className="text-xs font-bold text-emerald-400">Resume Active & Configured</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5 font-medium">AI will tailor interview questions to your active profile projects and skills.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowUploadPanel(prev => !prev)}
                  className="px-4 py-1.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-[10px] font-semibold text-slate-300 transition-all"
                >
                  {showUploadPanel ? 'Cancel' : 'Change Resume'}
                </button>
              </div>
            ) : (
              <div className="p-4 bg-rose-950/15 border border-rose-500/20 rounded-2xl">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div>
                    <h4 className="text-xs font-bold text-rose-400">Resume Required</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Please upload your resume PDF to customize mock interview questions based on your skills and experience.</p>
                  </div>
                </div>
              </div>
            )}

            {(showUploadPanel || !profile?.resumeUrl) && (
              <div className="p-5 border border-dashed border-slate-700 hover:border-indigo-500/50 rounded-2xl text-center cursor-pointer transition-all relative">
                <input
                  type="file"
                  accept=".pdf"
                  disabled={uploading}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleResumeUpload(e.target.files[0]);
                    }
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                {uploading ? (
                  <div className="flex flex-col items-center justify-center gap-2">
                    <span className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></span>
                    <span className="text-xs font-semibold text-indigo-400">Processing resume text...</span>
                  </div>
                ) : (
                  <>
                    <span className="text-3xl block mb-2">📁</span>
                    <span className="text-xs font-semibold text-slate-300">
                      Click to choose or drop Resume PDF
                    </span>
                    <p className="text-[10px] text-slate-500 mt-1">Accepts only PDF up to 5MB</p>
                  </>
                )}
              </div>
            )}

            {uploadError && <p className="text-[10px] text-rose-400 font-semibold text-center mt-1">❌ {uploadError}</p>}
            {uploadSuccess && <p className="text-[10px] text-emerald-400 font-semibold text-center mt-1">✅ {uploadSuccess}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Target Company</label>
              <select
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
              >
                <option value="Standard">Standard / Standard track</option>
                <option value="Google">Google</option>
                <option value="Microsoft">Microsoft</option>
                <option value="Meta">Meta</option>
                <option value="Apple">Apple</option>
                <option value="Netflix">Netflix</option>
                <option value="Amazon">Amazon</option>
                <option value="TCS">TCS</option>
                <option value="Infosys">Infosys</option>
                <option value="Wipro">Wipro</option>
                <option value="Accenture">Accenture</option>
                <option value="Cognizant">Cognizant</option>
                <option value="Capgemini">Capgemini</option>
                <option value="IBM">IBM</option>
                <option value="Oracle">Oracle</option>
                <option value="Salesforce">Salesforce</option>
                <option value="Flipkart">Flipkart</option>
                <option value="Paytm">Paytm</option>
                <option value="Zomato">Zomato</option>
                <option value="Swiggy">Swiggy</option>
                <option value="Ola">Ola</option>
                <option value="Uber">Uber</option>
                <option value="Razorpay">Razorpay</option>
                <option value="CRED">CRED</option>
                <option value="Zepto">Zepto</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Target Job Role</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
              >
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Round Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
              >
                <option value="Full Mock">Full Mock (3-Rounds: Tech, HR, Aptitude)</option>
                <option value="Technical">Technical Round Only</option>
                <option value="HR">HR & Behavioral Only</option>
                <option value="Aptitude">Quantitative Aptitude Only</option>
                <option value="DSA">DSA Practice Only</option>
                <option value="System Design">System Design Only</option>
              </select>
            </div>


            <div>
              <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Initial Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            {!isThreeRounds && (
              <div>
                <label className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mb-2">Number of Questions</label>
                <input
                  type="number"
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  min={1}
                  max={15}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm text-slate-100"
                  required
                />
              </div>
            )}
          </div>

          {isThreeRounds && (
            <div className="p-5 bg-slate-900/35 border border-slate-800/80 rounded-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <span className="text-xs uppercase tracking-wider font-bold text-indigo-400">Configure Round Questions</span>
                <span className="text-xs text-slate-400 font-semibold">Total: <span className="text-white font-bold">{techCount + hrCount + aptCount}</span> questions</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] text-slate-400 font-semibold mb-1.5">💻 Technical Round Questions</label>
                  <input
                    type="number"
                    value={techCount}
                    onChange={(e) => setTechCount(Math.max(0, Number(e.target.value)))}
                    min={0}
                    max={10}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500 text-xs text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 font-semibold mb-1.5">🤝 HR & Behavioral Questions</label>
                  <input
                    type="number"
                    value={hrCount}
                    onChange={(e) => setHrCount(Math.max(0, Number(e.target.value)))}
                    min={0}
                    max={10}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500 text-xs text-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 font-semibold mb-1.5">🧮 Aptitude Questions</label>
                  <input
                    type="number"
                    value={aptCount}
                    onChange={(e) => setAptCount(Math.max(0, Number(e.target.value)))}
                    min={0}
                    max={10}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/60 focus:outline-none focus:border-indigo-500 text-xs text-slate-100"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* VOICE MODE */}
          <div className="flex items-center gap-3 p-4 bg-slate-900/25 border border-slate-800 rounded-2xl">
            <input
              type="checkbox"
              id="voice-mode"
              checked={voiceMode}
              onChange={(e) => setVoiceMode(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
            />
            <label htmlFor="voice-mode" className="text-xs text-slate-300 font-semibold cursor-pointer">
              🎙️ Enable Speech-to-Text Mode (verbal voice answering via browser Speech API)
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 hover:scale-[1.01] transition-all text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
            ) : '🚀 Launch Secure Mock Session'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ConfigureInterviewPage;
