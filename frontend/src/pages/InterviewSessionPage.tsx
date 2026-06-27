import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import api from '../services/api';

interface QuestionNode {
  id: string;
  text: string;
  type: string;
  difficulty: string;
  roundKey?: string;
}

interface RunResult {
  success: boolean;
  output: string;
  status: string;
}

const loadScript = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.body.appendChild(script);
  });
};

const InterviewSessionPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  
  const [question, setQuestion] = useState<QuestionNode | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [totalQ, setTotalQ] = useState(5);
  
  // Response States
  const [answer, setAnswer] = useState(''); // text / voice answer
  const [codeAnswer, setCodeAnswer] = useState(''); // code editor answer
  const [language, setLanguage] = useState('javascript');
  const [answerMode, setAnswerMode] = useState<'text' | 'code'>('text');
  
  const [listening, setListening] = useState(false);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Interstitial Round Transition States
  const [showRoundTransition, setShowRoundTransition] = useState(false);
  const [nextRoundData, setNextRoundData] = useState<{ nextQuestion: any; roundKey: string; currentQuestionIndex?: number } | null>(null);

  // Stdin Sandbox Code execution inside Interview states
  const [runInput, setRunInput] = useState('');
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [runLoading, setRunLoading] = useState(false);

  // Scratchpad calculations state (for Aptitude round)
  const [scratchpadText, setScratchpadText] = useState('');

  // Telemetry references
  const videoRef = useRef<HTMLVideoElement>(null);
  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<any>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [hasCamera, setHasCamera] = useState(true);
  const proctorIntervalRef = useRef<any>(null);
  const lastFrameRef = useRef<Uint8ClampedArray | null>(null);
  const lastWarningTimeRef = useRef<number>(0);
  const consecutiveFaceDetectionsRef = useRef<number>(0);
  const [faceDetected, setFaceDetected] = useState(true);
  const [multipleFacesDetected, setMultipleFacesDetected] = useState(false);
  const [handDetectedOrCovered, setHandDetectedOrCovered] = useState(false);
  const [integrityScore, setIntegrityScore] = useState(100);

  // Secure Lobby Check-in States
  const [isLobbyActive, setIsLobbyActive] = useState(true);
  const [lobbyCamera, setLobbyCamera] = useState<'pending' | 'checking' | 'success' | 'failed'>('pending');
  const [lobbyMic, setLobbyMic] = useState<'pending' | 'checking' | 'success' | 'failed'>('pending');
  const [lobbyNetwork, setLobbyNetwork] = useState<'pending' | 'checking' | 'success' | 'failed'>('pending');
  const [lobbyFullscreen, setLobbyFullscreen] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [tabsClosedChecked, setTabsClosedChecked] = useState(false);
  const [micVolume, setMicVolume] = useState(0);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [isFullscreenLockActive, setIsFullscreenLockActive] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);

  // Initialize Web Camera Mirror
  const startWebcam = async () => {
    try {
      setLobbyCamera('checking');
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      webcamStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasCamera(true);
      setLobbyCamera('success');
    } catch (err) {
      console.warn('Webcam access was blocked by candidate or camera missing:', err);
      setHasCamera(false);
      setLobbyCamera('failed');
      const timeStr = new Date().toLocaleTimeString();
      setWarnings(prev => [...prev, `[${timeStr}] Critical Error: Webcam missing or access blocked!`]);
      setIntegrityScore(0);
    }
  };

  const startMicrophone = async () => {
    try {
      setLobbyMic('checking');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      audioStreamRef.current = stream;
      
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        const ctx = new AudioContextClass();
        audioContextRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const updateVolume = () => {
          if (!audioStreamRef.current) return;
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < bufferLength; i++) {
            sum += dataArray[i];
          }
          const average = sum / bufferLength;
          setMicVolume(Math.min(Math.round((average / 255) * 100), 100));
          requestAnimationFrame(updateVolume);
        };
        updateVolume();
      }
      setLobbyMic('success');
    } catch (err) {
      console.warn('Microphone access blocked or missing:', err);
      setLobbyMic('failed');
    }
  };

  const checkNetwork = async () => {
    try {
      setLobbyNetwork('checking');
      const start = Date.now();
      await api.get('/interview/templates');
      const latency = Date.now() - start;
      setPingMs(latency);
      setLobbyNetwork('success');
    } catch (err) {
      console.warn('Network speed check failed:', err);
      setLobbyNetwork('failed');
    }
  };

  const enterFullscreen = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setLobbyFullscreen(true);
      }
    } catch (err) {
      console.warn('Fullscreen request failed:', err);
      alert('Browser blocked fullscreen entry. Please click the button again or allow fullscreen access.');
    }
  };

  // Initialize Speech recognition hook
  const setupSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (e: any) => {
        const transcript = e.results[e.results.length - 1][0].transcript;
        setAnswer(prev => prev ? `${prev} ${transcript}` : transcript);
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setError('Web Speech API is not supported in this browser.');
      return;
    }

    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      recognitionRef.current.start();
      setListening(true);
    }
  };

  // Text-To-Speech (TTS) logic to read questions aloud
  const speakQuestion = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;

      const getAndSetVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        const englishVoice = voices.find(v => v.lang.startsWith('en-US')) ||
                             voices.find(v => v.lang.startsWith('en-GB')) ||
                             voices.find(v => v.lang.startsWith('en')) ||
                             voices[0];
        if (englishVoice) {
          utterance.voice = englishVoice;
        }
      };

      getAndSetVoice();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = getAndSetVoice;
      }

      window.speechSynthesis.speak(utterance);
    }
  };

  // Trigger TTS voice announcement when question loads or changes
  useEffect(() => {
    if (question && question.text) {
      const timer = setTimeout(() => {
        speakQuestion(question.text);
      }, 300);
      return () => {
        clearTimeout(timer);
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      };
    }
  }, [question?.id, question?.text]);

  // Cancel any active speech when component unmounts
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Helper to handle interview completion response
  const handleCompleteResponse = (completeRes: any) => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(err => console.warn('Exit fullscreen failed:', err));
    }
    if (completeRes.data.success) {
      if (completeRes.data.data && completeRes.data.data.cancelled) {
        alert("Interview ended. No answers were submitted, so no report was generated.");
        navigate('/dashboard');
      } else {
        const reportId = completeRes.data.data._id;
        navigate(`/report/${reportId}`);
      }
    }
  };

  // End Interview option
  const handleEndInterview = async () => {
    const confirmEnd = window.confirm(
      "Are you sure you want to end the interview? Your submitted answers will be evaluated, and your performance report will be generated."
    );
    if (!confirmEnd) return;

    setLoading(true);
    setError('');
    try {
      const completeRes = await api.post('/interview/complete', { sessionId });
      handleCompleteResponse(completeRes);
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || 'Failed to end interview.');
    } finally {
      setLoading(false);
    }
  };
  // Monitor fullscreen change events globally
  useEffect(() => {
    const handleFsChange = () => {
      const isFs = !!document.fullscreenElement;
      setLobbyFullscreen(isFs);
      if (!isFs && !isLobbyActive) {
        // Exit fullscreen during active interview!
        setIsFullscreenLockActive(true);
        const timeStr = new Date().toLocaleTimeString();
        const msg = `[${timeStr}] Warning: Exit from fullscreen proctoring detected!`;
        setWarnings(prev => [...prev, msg]);
        setIntegrityScore(prev => {
          const nextScore = Math.max(prev - 15, 0);
          api.post('/interview/answer', {
            sessionId,
            questionId: '',
            textAnswer: '[Integrity Incident: Exit from fullscreen proctoring detected]',
            duration: 0,
            integrityScore: nextScore
          }).catch(err => {});
          return nextScore;
        });
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, [isLobbyActive, sessionId]);

  // Re-attach camera stream to videoRef whenever lobby layout toggles/re-renders
  useEffect(() => {
    if (webcamStreamRef.current && videoRef.current) {
      videoRef.current.srcObject = webcamStreamRef.current;
    }
  }, [isLobbyActive]);

  // Track integrity boundaries: warn on tab switching and copy/cut/paste attempts
  useEffect(() => {
    if (isLobbyActive) return; // Do not register proctoring listeners while in the check-in lobby

    const handleVisibilityChange = () => {
      if (document.hidden) {
        const timeStr = new Date().toLocaleTimeString();
        const msg = `[${timeStr}] Warning: Tab switch detected during exam!`;
        setWarnings(prev => [...prev, msg]);
        setIntegrityScore(prev => {
          const nextScore = Math.max(prev - 15, 0);
          api.post('/interview/answer', {
            sessionId,
            questionId: '',
            textAnswer: '[Integrity Incident: User switched browser tabs]',
            duration: 0,
            integrityScore: nextScore
          }).catch(err => {});
          return nextScore;
        });
      }
    };

    const handleCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      alert('⚠️ Security Action Blocked: Copy, cut, and paste operations are strictly disabled during this mock interview session!');
      
      const timeStr = new Date().toLocaleTimeString();
      const msg = `[${timeStr}] Warning: Attempted copy/paste action detected!`;
      setWarnings(prev => [...prev, msg]);
      setIntegrityScore(prev => {
        const nextScore = Math.max(prev - 10, 0);
        api.post('/interview/answer', {
          sessionId,
          questionId: '',
          textAnswer: '[Integrity Incident: User attempted copy/paste action]',
          duration: 0,
          integrityScore: nextScore
        }).catch(err => {});
        return nextScore;
      });
    };

    const handleWindowBlur = () => {
      const timeStr = new Date().toLocaleTimeString();
      const msg = `[${timeStr}] Warning: Lost window focus (split screen or click outside detected)!`;
      setWarnings(prev => [...prev, msg]);
      setIntegrityScore(prev => {
        const nextScore = Math.max(prev - 10, 0); // deduct 10 points for focus loss
        api.post('/interview/answer', {
          sessionId,
          questionId: '',
          textAnswer: '[Integrity Incident: Candidate window lost focus]',
          duration: 0,
          integrityScore: nextScore
        }).catch(err => {});
        return nextScore;
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('cut', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('cut', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
    };
  }, [sessionId, isLobbyActive]);

  // Launch initial session configuration on mount
  useEffect(() => {
    const loadFirstQuestion = async () => {
      try {
        const res = await api.get(`/interview/session/${sessionId}`);
        if (res.data.success) {
          const { question: q, totalQuestions, currentQuestionIndex, integrityScore: dbIntegrityScore } = res.data.data;
          const loadedQ = {
            id: q.id || q._id,
            text: q.text,
            type: q.type,
            difficulty: q.difficulty,
            roundKey: q.roundKey
          };
          setQuestion(loadedQ);
          setTotalQ(totalQuestions);
          setCurrentIdx(currentQuestionIndex);
          if (dbIntegrityScore !== undefined) {
            setIntegrityScore(dbIntegrityScore);
          }
          
          // Auto choose answer mode based on type
          const isCoding = q.roundKey === 'technical' && (q.type === 'Coding' || q.type === 'Practical' || q.type === 'Problem Solving');
          setAnswerMode(isCoding ? 'code' : 'text');
          
          // Set default boilerplates
          if (isCoding) {
            setDefaultBoilerplate(loadedQ, language);
          }
        }
      } catch (err) {
        console.error('Failed to load session questions:', err);
        setError('Failed to load active session. Redirecting to dashboard...');
        setTimeout(() => navigate('/dashboard'), 3000);
      }
    };

    loadFirstQuestion();
    startWebcam();
    startMicrophone();
    checkNetwork();
    setupSpeechRecognition();

    const initMLProctor = async () => {
      try {
        await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs');
        await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/blazeface');
        const tf = (window as any).tf;
        const blazeface = (window as any).blazeface;
        if (tf && blazeface) {
          const model = await blazeface.load();
          (window as any).blazefaceModel = model;
          console.log('✅ TensorFlow.js & BlazeFace ML model loaded successfully.');
        }
      } catch (err) {
        console.error('Failed to load ML proctor scripts:', err);
      }
    };
    initMLProctor();

    // Clean up Web Audio refs on unmount
    return () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(err => {});
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      if (webcamStreamRef.current) {
        webcamStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [sessionId, navigate]);

  // Active Interview Proctoring & Timer loop
  useEffect(() => {
    if (isLobbyActive) return; // Do not run proctoring loops during lobby diagnostics check-in

    // Start timer increment
    timerRef.current = setInterval(() => {
      setDuration(prev => prev + 1);
    }, 1000);

    // Start proctoring check interval (every 6 seconds)
    proctorIntervalRef.current = setInterval(async () => {
      const timeStr = new Date().toLocaleTimeString();
      
      // 1. Check if stream track is active
      let trackActive = false;
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && videoTrack.enabled && videoTrack.readyState === 'live') {
          trackActive = true;
        }
      }

      if (!trackActive) {
        setFaceDetected(false);
        setWarnings(prev => [...prev, `[${timeStr}] Anomaly: Webcam feed was disconnected or disabled!`]);
        setIntegrityScore(prev => {
          const nextScore = Math.max(prev - 20, 0);
          api.post('/interview/answer', {
            sessionId,
            questionId: '',
            textAnswer: '[Integrity Incident: Webcam stream disabled/disconnected]',
            duration: 0,
            integrityScore: nextScore
          }).catch(err => {});
          return nextScore;
        });
        return;
      }

      // 2. Canvas Brightness, Skin Tone & Motion Heuristics
      let isBlack = false;
      let skinRatio = 0;
      let centerSkinRatio = 0;
      let motionRatio = 0;
      let minY = 999;
      let maxY = -1;
      let avgTopWidth = 0;
      let totalY = 0;
      let totalYSq = 0;
      let skinCountForVar = 0;
      let centerSkinPixels = 0;

      try {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        if (ctx && videoRef.current) {
          ctx.drawImage(videoRef.current, 0, 0, 64, 48);
          const imgData = ctx.getImageData(0, 0, 64, 48).data;
          
          let totalBrightness = 0;
          let skinPixels = 0;
          centerSkinPixels = 0;
          let motionPixels = 0;
          const totalPixels = 64 * 48;

          for (let i = 0; i < imgData.length; i += 4) {
            const r = imgData[i];
            const g = imgData[i+1];
            const b = imgData[i+2];
            
            // Brightness
            totalBrightness += (r + g + b) / 3;

            // Skin color detection in YCbCr
            const y = 0.299 * r + 0.587 * g + 0.114 * b;
            const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
            const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
            const isSkinYCbCr = (y > 30 && cb > 70 && cb < 135 && cr > 130 && cr < 180);

            // RGB skin color detection (standard rules adjusted for varying light)
            const isSkinRGB = (r > 60 && g > 40 && b > 20 && 
                               r > g && r > b && 
                               Math.abs(r - g) > 10 && 
                               (Math.max(r, g, b) - Math.min(r, g, b) > 10));

            if (isSkinYCbCr || isSkinRGB) {
              skinPixels++;
              
              const pixelIdx = i / 4;
              const x = pixelIdx % 64;
              const yRow = Math.floor(pixelIdx / 64);
              // Center columns check (x between 20 and 43)
              if (x >= 20 && x < 44) {
                centerSkinPixels++;
                if (yRow < minY) minY = yRow;
                if (yRow > maxY) maxY = yRow;
                
                // Accumulate brightness values for variance calculation
                const brightnessY = 0.299 * r + 0.587 * g + 0.114 * b;
                totalY += brightnessY;
                totalYSq += brightnessY * brightnessY;
                skinCountForVar++;
              }
            }

            // Motion detection against previous frame
            if (lastFrameRef.current && lastFrameRef.current.length === imgData.length) {
              const diff = Math.abs(r - lastFrameRef.current[i]) +
                           Math.abs(g - lastFrameRef.current[i+1]) +
                           Math.abs(b - lastFrameRef.current[i+2]);
              if (diff > 30) {
                motionPixels++;
              }
            }
          }

          lastFrameRef.current = imgData;

          const avgBrightness = totalBrightness / totalPixels;
          skinRatio = skinPixels / totalPixels;
          centerSkinRatio = centerSkinPixels / (24 * 48);
          motionRatio = motionPixels / totalPixels;

          // Calculate average width of the skin block in its very top portion (top 6 rows starting from minY)
          if (minY !== 999 && maxY !== -1) {
            let topSkinWidthSum = 0;
            let topSkinRowCount = 0;
            const topLimit = Math.min(maxY, minY + 5);
            for (let yVal = minY; yVal <= topLimit; yVal++) {
              let rowSkinCount = 0;
              for (let xVal = 0; xVal < 64; xVal++) {
                const pixelIdx = yVal * 64 + xVal;
                const r = imgData[pixelIdx * 4];
                const g = imgData[pixelIdx * 4 + 1];
                const b = imgData[pixelIdx * 4 + 2];
                
                const y = 0.299 * r + 0.587 * g + 0.114 * b;
                const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
                const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
                const isSkinYCbCr = (y > 30 && cb > 70 && cb < 135 && cr > 130 && cr < 180);
                const isSkinRGB = (r > 60 && g > 40 && b > 20 && 
                                   r > g && r > b && 
                                   Math.abs(r - g) > 10 && 
                                   (Math.max(r, g, b) - Math.min(r, g, b) > 10));
                
                if (isSkinYCbCr || isSkinRGB) {
                  rowSkinCount++;
                }
              }
              topSkinWidthSum += rowSkinCount;
              topSkinRowCount++;
            }
            avgTopWidth = topSkinRowCount > 0 ? (topSkinWidthSum / topSkinRowCount) : 0;
          }

          // If average brightness is extremely low, the camera is covered or pitch black
          if (avgBrightness < 10) {
            isBlack = true;
          }
        }
      } catch (cErr) {
        console.warn('Frame verification failed:', cErr);
      }

      if (isBlack) {
        setFaceDetected(false);
        setWarnings(prev => [...prev, `[${timeStr}] Anomaly: Pitch black/covered camera feed detected!`]);
        setIntegrityScore(prev => {
          const nextScore = Math.max(prev - 10, 0);
          api.post('/interview/answer', {
            sessionId,
            questionId: '',
            textAnswer: '[Integrity Incident: Camera feed blocked/covered]',
            duration: 0,
            integrityScore: nextScore
          }).catch(err => {});
          return nextScore;
        });
        return;
      }

      // 3. Face Presence Check using TensorFlow.js BlazeFace ML Model
      let faceFound = false;
      let multipleFaces = false;
      let useFallback = true;
      // Calculate variance and density for skin region
      const verticalSpan = maxY >= minY ? (maxY - minY + 1) : 0;
      const centerSkinDensity = (minY !== 999 && maxY !== -1 && verticalSpan > 0)
        ? (centerSkinPixels / (24 * verticalSpan))
        : 0;

      let skinVariance = 0;
      if (skinCountForVar > 10) {
        const meanY = totalY / skinCountForVar;
        skinVariance = (totalYSq / skinCountForVar) - (meanY * meanY);
      }

      // Hand/palm/covered face heuristic indicators
      const isHandOrCovered = (centerSkinDensity > 0.85 && verticalSpan >= 12) ||
                              (skinCountForVar > 30 && skinVariance < 180) ||
                              (skinRatio > 0.50);

      // Face heuristics check (fallback or additional check)
      const isWidthOk = minY > 8 || avgTopWidth >= 15;
      const isSkinHealthy = skinRatio >= 0.08 &&
                            minY <= 12 &&
                            isWidthOk &&
                            verticalSpan >= 12 &&
                            skinVariance >= 200 &&
                            !isHandOrCovered;

      const isBackgroundSkinToned = skinRatio > 0.80;
      const fallbackFaceFound = isBackgroundSkinToned
        ? (isSkinHealthy && motionRatio > 0.001)
        : isSkinHealthy;

      const model = (window as any).blazefaceModel;

      if (model && videoRef.current) {
        try {
          const predictions = await model.estimateFaces(videoRef.current, false);
          useFallback = false;
          
          const validFaces = predictions.filter((p: any) => {
            const topLeft = p.topLeft;
            const bottomRight = p.bottomRight;
            if (!topLeft || !bottomRight) return false;
            
            const boxWidth = bottomRight[0] - topLeft[0];
            const boxHeight = bottomRight[1] - topLeft[1];
            const centerX = topLeft[0] + boxWidth / 2;
            const centerY = topLeft[1] + boxHeight / 2;
            
            const videoWidth = videoRef.current ? videoRef.current.videoWidth : 640;
            const videoHeight = videoRef.current ? videoRef.current.videoHeight : 480;
            
            const widthRatio = boxWidth / (videoWidth || 640);
            const centerXRatio = centerX / (videoWidth || 640);
            const centerYRatio = centerY / (videoHeight || 480);
            
            // Candidate must be centered, close enough (large enough), and at reasonable height
            const isCentered = centerXRatio >= 0.20 && centerXRatio <= 0.80;
            const isLargeEnough = widthRatio >= 0.15;
            const isHeightReasonable = centerYRatio >= 0.15 && centerYRatio <= 0.85;
            
            return isCentered && isLargeEnough && isHeightReasonable;
          });

          if (validFaces.length === 1) {
            // Double-check with our hand/covered face heuristics to reject false positives
            if (isHandOrCovered) {
              faceFound = false;
            } else {
              faceFound = true;
            }
          } else if (validFaces.length > 1) {
            faceFound = true;
            multipleFaces = true;
          }
        } catch (mlErr: any) {
          console.warn('ML Face Detection failed, utilizing skin heuristics fallback:', mlErr.message);
          useFallback = true;
        }
      }

      if (useFallback) {
        faceFound = fallbackFaceFound;
      }

      if (multipleFaces) {
        setMultipleFacesDetected(true);
        setFaceDetected(true); // Don't trigger standard face missing warning
        setHandDetectedOrCovered(false);
        consecutiveFaceDetectionsRef.current = 0;
        
        const now = Date.now();
        if (now - lastWarningTimeRef.current > 8000) {
          lastWarningTimeRef.current = now;
          setWarnings(prev => [...prev, `[${timeStr}] Anomaly: Multiple faces detected in camera frame!`]);
          setIntegrityScore(prev => {
            const nextScore = Math.max(prev - 15, 0); // deduct 15 points for collusion
            api.post('/interview/answer', {
              sessionId,
              questionId: '',
              textAnswer: '[Integrity Incident: Multiple faces detected in camera frame]',
              duration: 0,
              integrityScore: nextScore
            }).catch(err => {});
            return nextScore;
          });
        }
      } else if (!faceFound) {
        setMultipleFacesDetected(false);
        consecutiveFaceDetectionsRef.current = 0;
        setFaceDetected(false);
        setHandDetectedOrCovered(isHandOrCovered);
        
        const now = Date.now();
        if (now - lastWarningTimeRef.current > 8000) {
          lastWarningTimeRef.current = now;
          if (isHandOrCovered) {
            setWarnings(prev => [...prev, `[${timeStr}] Anomaly: Face covered or hand/palm detected!`]);
            setIntegrityScore(prev => {
              const nextScore = Math.max(prev - 8, 0); // deduct 8 points
              api.post('/interview/answer', {
                sessionId,
                questionId: '',
                textAnswer: '[Integrity Incident: Face covered or hand/palm detected]',
                duration: 0,
                integrityScore: nextScore
              }).catch(err => {});
              return nextScore;
            });
          } else {
            setWarnings(prev => [...prev, `[${timeStr}] Warning: Face not detected in camera frame!`]);
            setIntegrityScore(prev => {
              const nextScore = Math.max(prev - 5, 0);
              api.post('/interview/answer', {
                sessionId,
                questionId: '',
                textAnswer: '[Integrity Incident: Candidate face not detected]',
                duration: 0,
                integrityScore: nextScore
              }).catch(err => {});
              return nextScore;
            });
          }
        }
      } else {
        consecutiveFaceDetectionsRef.current += 1;
        if (consecutiveFaceDetectionsRef.current >= 3) {
          setFaceDetected(true);
          setMultipleFacesDetected(false);
          setHandDetectedOrCovered(false);
        }
      }
    }, 1500);

    return () => {
      clearInterval(timerRef.current);
      clearInterval(proctorIntervalRef.current);
    };
  }, [isLobbyActive, sessionId]);

  const setDefaultBoilerplate = (qNode: QuestionNode, lang: string) => {
    if (lang === 'javascript') {
      setCodeAnswer(`// JavaScript Solution\nfunction solve() {\n  // Write your code here\n}\nsolve();`);
    } else if (lang === 'python') {
      setCodeAnswer(`# Python Solution\ndef solve():\n    # Write your code here\n    pass\n\nif __name__ == '__main__':\n    solve()`);
    } else if (lang === 'cpp') {
      setCodeAnswer(`// C++ Solution\n#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}`);
    } else if (lang === 'c') {
      setCodeAnswer(`// C Solution\n#include <stdio.h>\n\nint main() {\n    // Write your code here\n    return 0;\n}`);
    } else if (lang === 'java') {
      setCodeAnswer(`// Java Solution\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}`);
    }
  };

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    if (question) {
      setDefaultBoilerplate(question, lang);
    }
  };

  // Run Sandbox code within simulator
  const handleRunCode = async () => {
    setRunResult(null);
    setRunLoading(true);
    try {
      const res = await api.post('/coding/run', {
        code: codeAnswer,
        language,
        input: runInput
      });
      if (res.data.success) {
        setRunResult(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Sandbox compiler error occurred.');
    } finally {
      setRunLoading(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalAnswer = answerMode === 'code' ? codeAnswer : answer;

    if (!finalAnswer.trim()) {
      setError('Please type, write code, or record an answer before submitting.');
      return;
    }

    setLoading(true);
    setError('');
    setRunResult(null);

    try {
      const res = await api.post('/interview/answer', {
        sessionId,
        questionId: question?.id || '',
        textAnswer: finalAnswer,
        duration,
        integrityScore
      });

      if (res.data.success) {
        const { completed, nextQuestion } = res.data.data;
        if (completed) {
          const completeRes = await api.post('/interview/complete', { sessionId });
          handleCompleteResponse(completeRes);
        } else {
          // Check for Round Transition: if roundKey changes, show the transition screen
          if (question && nextQuestion.roundKey && nextQuestion.roundKey !== question.roundKey) {
            setNextRoundData({ nextQuestion, roundKey: nextQuestion.roundKey, currentQuestionIndex: res.data.data.currentQuestionIndex });
            setShowRoundTransition(true);
          } else {
            // Load next question immediately
            loadNextQuestion(nextQuestion, res.data.data.currentQuestionIndex);
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || 'Failed to submit answer. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Skip single question
  const handleSkipQuestion = async () => {
    setLoading(true);
    setError('');
    setRunResult(null);
    try {
      const res = await api.post('/interview/answer', {
        sessionId,
        questionId: question?.id || '',
        textAnswer: '[Candidate skipped this question]',
        duration,
        integrityScore
      });

      if (res.data.success) {
        const { completed, nextQuestion } = res.data.data;
        if (completed) {
          const completeRes = await api.post('/interview/complete', { sessionId });
          handleCompleteResponse(completeRes);
        } else {
          // Check for Round Transition
          if (question && nextQuestion.roundKey && nextQuestion.roundKey !== question.roundKey) {
            setNextRoundData({ nextQuestion, roundKey: nextQuestion.roundKey, currentQuestionIndex: res.data.data.currentQuestionIndex });
            setShowRoundTransition(true);
          } else {
            loadNextQuestion(nextQuestion, res.data.data.currentQuestionIndex);
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || 'Failed to skip question.');
    } finally {
      setLoading(false);
    }
  };

  // Skip entire active round
  const handleSkipRound = async () => {
    setLoading(true);
    setError('');
    setRunResult(null);
    try {
      const res = await api.post('/interview/skip-round', { sessionId, integrityScore });
      if (res.data.success) {
        const { completed, nextQuestion } = res.data.data;
        if (completed) {
          const completeRes = await api.post('/interview/complete', { sessionId });
          handleCompleteResponse(completeRes);
        } else {
          // Check for Round Transition
          if (question && nextQuestion.roundKey && nextQuestion.roundKey !== question.roundKey) {
            setNextRoundData({ nextQuestion, roundKey: nextQuestion.roundKey, currentQuestionIndex: res.data.data.currentQuestionIndex });
            setShowRoundTransition(true);
          } else {
            loadNextQuestion(nextQuestion, res.data.data.currentQuestionIndex);
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || 'Failed to skip round.');
    } finally {
      setLoading(false);
    }
  };

  const loadNextQuestion = (nextQ: any, newIdx?: number) => {
    setQuestion({
      id: nextQ.id || nextQ._id,
      text: nextQ.text,
      type: nextQ.type,
      difficulty: nextQ.difficulty,
      roundKey: nextQ.roundKey
    });
    
    // Choose appropriate default mode
    const isCoding = nextQ.roundKey === 'technical' && (nextQ.type === 'Coding' || nextQ.type === 'Practical' || nextQ.type === 'Problem Solving');
    setAnswerMode(isCoding ? 'code' : 'text');
    
    setAnswer('');
    setCodeAnswer('');
    if (isCoding) {
      setDefaultBoilerplate(nextQ, language);
    }
    
    if (newIdx !== undefined) {
      setCurrentIdx(newIdx);
    } else {
      setCurrentIdx(prev => prev + 1);
    }
    setDuration(0);
    setError('');
  };

  const handleProceedToNextRound = () => {
    if (nextRoundData) {
      loadNextQuestion(nextRoundData.nextQuestion, nextRoundData.currentQuestionIndex);
      setShowRoundTransition(false);
      setNextRoundData(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0b14] text-slate-100 p-8 animate-in">
      {isFullscreenLockActive && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md animate-in">
          <div className="w-full max-w-md p-8 glass-panel border border-rose-500/30 bg-[#0f1020]/90 rounded-3xl text-center space-y-6 shadow-2xl">
            <span className="text-5xl block animate-bounce">🚨</span>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-rose-400 font-sans">Security Action Required</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                You have exited fullscreen mode! This mock interview session is conducted under secure proctoring guidelines and requires constant fullscreen access.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await document.documentElement.requestFullscreen();
                  setIsFullscreenLockActive(false);
                } catch (err) {
                  console.warn('Re-enable fullscreen failed:', err);
                }
              }}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-all shadow-md"
            >
              🖥️ Re-enable Fullscreen to Resume
            </button>
          </div>
        </div>
      )}

      {isLobbyActive ? (
        /* PRE-FLIGHT DIAGNOSTICS LOBBY */
        <div className="max-w-4xl mx-auto space-y-8 py-4">
          <div className="glass-panel p-8 rounded-3xl text-center space-y-2 border border-dark-border">
            <span className="text-4xl block animate-pulse">🔒</span>
            <h1 className="text-2xl font-black font-sans bg-clip-text text-transparent bg-grad-primary">Secure Assessment Lobby</h1>
            <p className="text-xs text-slate-400 max-w-lg mx-auto">
              Please complete all system diagnostics and consent requests before launching the proctored mock interview.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* LEFT COLUMN: LIVE FEED & VOLUME METER */}
            <div className="space-y-6">
              <div className="p-4 glass-panel rounded-3xl overflow-hidden relative border border-dark-border">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-56 bg-slate-900 object-cover rounded-2xl scale-x-[-1]"
                />
                <div className="absolute top-6 left-6 px-3 py-1 bg-indigo-600 rounded-full text-[10px] font-bold tracking-widest text-white flex items-center gap-1.5 shadow-md font-mono">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  DIAGNOSTIC FEED
                </div>
              </div>

              {/* AUDIO & MICROPHONE ANALYSER */}
              <div className="p-6 glass-panel rounded-3xl space-y-4 border border-dark-border">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-sans">🎙️ Microphone Test</h3>
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Speak into your microphone to verify audio signal capture. Visual feedback is displayed on the volume meter below.
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] text-slate-400 font-bold uppercase font-mono">
                    <span>Input Level</span>
                    <span>{micVolume}%</span>
                  </div>
                  <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800 font-mono">
                    <div 
                      className="h-full bg-indigo-500 rounded-full transition-all duration-75"
                      style={{ width: `${micVolume}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: DIAGNOSTIC CHECKLIST */}
            <div className="space-y-6">
              <div className="p-6 glass-panel rounded-3xl space-y-4 border border-dark-border">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-sans">⚙️ Diagnostic Checklist</h3>
                
                <div className="space-y-3 font-mono">
                  {/* CAMERA STATUS */}
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900/40 border border-slate-800 text-xs">
                    <span className="font-medium text-slate-300">📷 Camera Hardware</span>
                    <span className={`font-bold ${
                      lobbyCamera === 'success' ? 'text-emerald-400' :
                      lobbyCamera === 'checking' ? 'text-indigo-400 animate-pulse' : 'text-rose-400'
                    }`}>
                      {lobbyCamera === 'success' ? 'Ready ✓' :
                       lobbyCamera === 'checking' ? 'Checking... ⏳' : 'Not Found ❌'}
                    </span>
                  </div>

                  {/* MICROPHONE STATUS */}
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900/40 border border-slate-800 text-xs">
                    <span className="font-medium text-slate-300">🎙️ Microphone Hardware</span>
                    <span className={`font-bold ${
                      lobbyMic === 'success' ? 'text-emerald-400' :
                      lobbyMic === 'checking' ? 'text-indigo-400 animate-pulse' : 'text-rose-400'
                    }`}>
                      {lobbyMic === 'success' ? 'Ready ✓' :
                       lobbyMic === 'checking' ? 'Checking... ⏳' : 'Not Found ❌'}
                    </span>
                  </div>

                  {/* NETWORK STATUS */}
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900/40 border border-slate-800 text-xs">
                    <span className="font-medium text-slate-300">🌐 Server Latency</span>
                    <span className={`font-bold ${
                      lobbyNetwork === 'success' ? 'text-emerald-400' :
                      lobbyNetwork === 'checking' ? 'text-indigo-400 animate-pulse' : 'text-rose-400'
                    }`}>
                      {lobbyNetwork === 'success' ? `${pingMs}ms ✓` :
                       lobbyNetwork === 'checking' ? 'Testing... ⏳' : 'Failed ❌'}
                    </span>
                  </div>
                </div>
              </div>

              {/* CONSENT FORM & LAUNCH ACTION */}
              <div className="p-6 glass-panel rounded-3xl space-y-4 border border-dark-border">
                <div className="flex items-start gap-3 p-4 bg-slate-900/25 border border-slate-800 rounded-2xl">
                  <input
                    type="checkbox"
                    id="consent-check"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="h-4 w-4 mt-0.5 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <label htmlFor="consent-check" className="text-[11px] text-slate-400 leading-relaxed cursor-pointer select-none">
                    I agree to the secure assessment guidelines. I understand that my face must remain visible, switching tabs or exiting fullscreen mode will trigger proctor penalties, and copying/pasting is prohibited.
                  </label>
                </div>

                <div className="flex items-start gap-3 p-4 bg-slate-900/25 border border-slate-800 rounded-2xl">
                  <input
                    type="checkbox"
                    id="tabs-check"
                    checked={tabsClosedChecked}
                    onChange={(e) => setTabsClosedChecked(e.target.checked)}
                    className="h-4 w-4 mt-0.5 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <label htmlFor="tabs-check" className="text-[11px] text-slate-400 leading-relaxed cursor-pointer select-none font-semibold text-amber-300 animate-pulse">
                    ⚠️ I confirm that I have closed all other active browser tabs, background messaging windows (WhatsApp, Discord, Slack, etc.), and reference tools to prevent accidental loss-of-focus penalties.
                  </label>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      if (document.documentElement.requestFullscreen) {
                        await document.documentElement.requestFullscreen();
                      }
                    } catch (err) {
                      console.warn('Launch fullscreen failed:', err);
                    }
                    if (audioStreamRef.current) {
                      audioStreamRef.current.getTracks().forEach(track => track.stop());
                      audioStreamRef.current = null;
                    }
                    if (audioContextRef.current) {
                      audioContextRef.current.close();
                      audioContextRef.current = null;
                    }
                    setIsLobbyActive(false);
                  }}
                  disabled={
                    lobbyCamera !== 'success' ||
                    lobbyMic !== 'success' ||
                    !consentChecked ||
                    !tabsClosedChecked
                  }
                  className="w-full py-3.5 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-lg disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm flex items-center justify-center gap-2"
                >
                  🚀 Start Proctored Assessment ➔
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ORIGINAL ACTIVE INTERVIEW CONTENT */
        <>
          {handDetectedOrCovered && (
            <div className="mb-6 p-4 bg-rose-950/20 border border-rose-500/30 rounded-2xl text-xs text-rose-400 font-semibold leading-relaxed animate-pulse flex items-center gap-3">
              <span className="text-lg">⚠️</span>
              <span>Security Warning: Face covered or hand/palm detected! Please keep your hands away from your face and ensure your face is fully visible in the camera frame.</span>
            </div>
          )}
          {!handDetectedOrCovered && !faceDetected && (
            <div className="mb-6 p-4 bg-rose-950/20 border border-rose-500/30 rounded-2xl text-xs text-rose-400 font-semibold leading-relaxed animate-pulse flex items-center gap-3">
              <span className="text-lg">⚠️</span>
              <span>Security Warning: Face not detected in camera! Please align your face in the center of the webcam frame and ensure your camera is not covered or disabled.</span>
            </div>
          )}
          {multipleFacesDetected && (
            <div className="mb-6 p-4 bg-rose-950/20 border border-rose-500/30 rounded-2xl text-xs text-rose-400 font-semibold leading-relaxed animate-pulse flex items-center gap-3">
              <span className="text-lg">🚨</span>
              <span>Security Violation: Multiple faces detected in camera frame! Only the registered candidate is permitted inside the assessment area.</span>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT PANEL: WEBCAM Mirror, Proctor, progress checklist, calculations */}
        <div className="lg:col-span-1 space-y-6">
          {/* WEBCAM VIEW */}
          <div className="p-4 glass-panel rounded-3xl overflow-hidden relative border border-dark-border">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-48 bg-slate-900 object-cover rounded-2xl scale-x-[-1]"
            />
            <div className="absolute top-6 left-6 px-3 py-1 bg-red-600 rounded-full text-[10px] font-bold tracking-widest text-white flex items-center gap-1.5 animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-white"></span>
              REC ACTIVE
            </div>
          </div>

          {/* ROUND PROGRESS CHECKLIST */}
          <div className="p-6 glass-panel rounded-3xl space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-sans">Interview Progress</h3>
            
            <div className="space-y-3">
              {/* TECHNICAL ROUND */}
              <div className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                question?.roundKey === 'technical' ? 'bg-indigo-500/10 border-indigo-500/30 text-white font-semibold' :
                (question?.roundKey === 'hr' || question?.roundKey === 'aptitude') ? 'bg-slate-900/40 border-emerald-500/20 text-emerald-400 opacity-60' : 'bg-slate-950/20 border-slate-900 text-slate-500 opacity-40'
              }`}>
                <div className="flex items-center gap-2 text-xs">
                  <span>💻</span>
                  <span>Technical Round</span>
                </div>
                <span className="text-[10px] font-bold uppercase">
                  {question?.roundKey === 'technical' ? 'Active' :
                   (question?.roundKey === 'hr' || question?.roundKey === 'aptitude') ? 'Completed ✓' : 'Pending'}
                </span>
              </div>

              {/* HR ROUND */}
              <div className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                question?.roundKey === 'hr' ? 'bg-indigo-500/10 border-indigo-500/30 text-white font-semibold' :
                question?.roundKey === 'aptitude' ? 'bg-slate-900/40 border-emerald-500/20 text-emerald-400 opacity-60' : 'bg-slate-950/20 border-slate-900 text-slate-500 opacity-40'
              }`}>
                <div className="flex items-center gap-2 text-xs">
                  <span>🎙️</span>
                  <span>HR & Behavioral</span>
                </div>
                <span className="text-[10px] font-bold uppercase">
                  {question?.roundKey === 'hr' ? 'Active' :
                   question?.roundKey === 'aptitude' ? 'Completed ✓' : 'Pending'}
                </span>
              </div>

              {/* APTITUDE ROUND */}
              <div className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                question?.roundKey === 'aptitude' ? 'bg-indigo-500/10 border-indigo-500/30 text-white font-semibold' : 'bg-slate-950/20 border-slate-900 text-slate-500 opacity-40'
              }`}>
                <div className="flex items-center gap-2 text-xs">
                  <span>📊</span>
                  <span>Quantitative Aptitude</span>
                </div>
                <span className="text-[10px] font-bold uppercase">
                  {question?.roundKey === 'aptitude' ? 'Active' : 'Pending'}
                </span>
              </div>
            </div>
          </div>

          {/* INTEGRITY PROCTOR */}
          <div className="p-6 glass-panel rounded-3xl space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">Integrity Proctor</h3>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Integrity Rating:</span>
              <span className={`font-bold ${integrityScore >= 70 ? 'text-emerald-400' : 'text-rose-400'}`}>{integrityScore}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-grad-success" style={{ width: `${integrityScore}%`, background: integrityScore < 70 ? 'var(--grad-danger)' : undefined }}></div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-800/60 max-h-24 overflow-y-auto text-[10px] text-slate-500 font-mono space-y-1">
              {warnings.map((w, i) => (
                <div key={i} className="text-rose-400">⚠️ {w}</div>
              ))}
              {warnings.length === 0 && <div className="text-slate-500">No anomalies detected. Proctor running clean.</div>}
            </div>
          </div>

          {/* CALCULATION SCRATCHPAD (Aptitude round exclusive) */}
          {question?.roundKey === 'aptitude' && (
            <div className="p-6 glass-panel rounded-3xl space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 font-sans">📝 Calculations Scratchpad</h3>
              <p className="text-[10px] text-slate-500">Solve calculations, note scratch work here. Scratchpad is not submitted.</p>
              <textarea
                value={scratchpadText}
                onChange={(e) => setScratchpadText(e.target.value)}
                rows={4}
                className="w-full p-3 bg-slate-900/40 border border-slate-800 rounded-xl text-xs focus:outline-none focus:border-indigo-500/50"
                placeholder="e.g. 60 * 5/18 = 16.67 m/s..."
              />
            </div>
          )}
        </div>

        {/* RIGHT PANEL: SIMULATOR WORKSPACE OR ROUND TRANSITION SCREEN */}
        <div className="lg:col-span-2 space-y-6">
          {showRoundTransition ? (
            <div className="p-8 glass-panel rounded-3xl text-center space-y-6 border border-indigo-500/30 shadow-2xl animate-in">
              <span className="text-5xl block animate-bounce">🏆</span>
              <h2 className="text-2xl font-black font-sans bg-clip-text text-transparent bg-grad-primary">Round Transition</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Congratulations! You have completed the previous assessment phase. 
                The system is now preparing to transition you to the next evaluation round.
              </p>
              
              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl">
                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Upcoming Round</span>
                <span className="text-lg font-black text-slate-100 capitalize">
                  {nextRoundData?.roundKey === 'technical' ? 'Technical Round (Coding & Systems)' :
                   nextRoundData?.roundKey === 'hr' ? 'HR & Behavioral Interview' :
                   nextRoundData?.roundKey === 'aptitude' ? 'Quantitative Aptitude Assessment' : nextRoundData?.roundKey}
                </span>
              </div>

              <button
                onClick={handleProceedToNextRound}
                className="w-full py-3 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-lg transition-all"
              >
                🚀 Enter Next Round ➔
              </button>
            </div>
          ) : (
            <>
              {/* Face warning rendered globally at top of screen */}

              {/* PROGRESS BAR */}
              <div className="flex justify-between items-center px-6 py-4 glass-panel rounded-2xl text-xs gap-4">
                <div className="text-slate-400">
                  Round: <span className="font-semibold text-slate-200 capitalize">{question?.roundKey}</span> | Question <span className="font-semibold text-white">{currentIdx + 1}</span> of <span className="font-semibold text-white">{totalQ}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-slate-400">
                    Timer: <span className="font-bold text-indigo-400">{Math.floor(duration / 60)}m {duration % 60}s</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleEndInterview}
                    className="px-3.5 py-1.5 bg-rose-600/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/20 hover:border-transparent rounded-xl text-[11px] font-bold transition-all shadow-sm flex items-center gap-1"
                    title="End active interview session early"
                  >
                    <span>⏹</span> End Interview
                  </button>
                </div>
              </div>

              {/* QUESTION DISPLAY */}
              <div className="p-8 glass-panel rounded-3xl relative">
                <div className="flex flex-wrap gap-2 items-center mb-4">
                  <span className="text-xs uppercase tracking-widest font-bold px-2.5 py-1 bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 rounded-md">
                    {question?.type || 'Conceptual'}
                  </span>
                  {question?.roundKey && (
                    <span className="text-xs uppercase tracking-widest font-bold px-2.5 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 rounded-md">
                      {question.roundKey === 'technical' ? 'Technical Round' :
                       question.roundKey === 'hr' ? 'HR & Behavioral Round' :
                       question.roundKey === 'aptitude' ? 'Quantitative Aptitude Round' : question.roundKey}
                    </span>
                  )}
                  <span className="text-xs uppercase tracking-widest font-bold px-2.5 py-1 bg-amber-500/10 text-amber-300 border border-amber-500/25 rounded-md">
                    {question?.difficulty || 'medium'}
                  </span>
                </div>
                <div className="flex justify-between items-start mt-4 gap-4">
                  <h2 className="text-xl font-bold leading-relaxed text-slate-100 flex-1">
                    {question?.text || 'Loading adaptive interview question...'}
                  </h2>
                  {question?.text && (
                    <button
                      type="button"
                      onClick={() => speakQuestion(question.text)}
                      className="p-2.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 hover:border-indigo-500/40 rounded-xl transition-all shadow-sm flex items-center justify-center text-sm"
                      title="Speak question out loud"
                    >
                      🔊
                    </button>
                  )}
                </div>
                {error && <div className="mt-4 text-xs text-rose-400 font-semibold">❌ {error}</div>}
              </div>

              {/* INTERACTION MODE SWITCHER (Technical round only) */}
              {question?.roundKey === 'technical' && (
                <div className="flex border-b border-slate-800 pb-px gap-4">
                  <button
                    type="button"
                    onClick={() => setAnswerMode('text')}
                    className={`pb-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                      answerMode === 'text' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400'
                    }`}
                  >
                    📝 Text / Voice Answer
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnswerMode('code')}
                    className={`pb-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                      answerMode === 'code' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-slate-400'
                    }`}
                  >
                    💻 Write Code (IDE)
                  </button>
                </div>
              )}

              {/* RESPONSE WORKSPACE */}
              {answerMode === 'code' ? (
                /* IDE & RUN TERMINAL WORKSPACE */
                <div className="flex flex-col glass-panel rounded-3xl overflow-hidden border border-dark-border">
                  {/* SELECTORS */}
                  <div className="bg-[#0f1020]/60 p-4 border-b border-dark-border flex flex-wrap justify-between items-center gap-2">
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Playground Editor</span>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">Language:</span>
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
                      </select>
                    </div>
                  </div>

                  {/* MONACO IDE */}
                  <div className="h-64 relative bg-[#1e1e1e]">
                    <Editor
                      height="100%"
                      language={language === 'cpp' ? 'cpp' : language === 'c' ? 'c' : language === 'java' ? 'java' : language === 'python' ? 'python' : 'javascript'}
                      theme="vs-dark"
                      value={codeAnswer}
                      onChange={(val) => setCodeAnswer(val || '')}
                      options={{
                        minimap: { enabled: false },
                        fontSize: 12,
                        automaticLayout: true,
                        scrollBeyondLastLine: false,
                        wordWrap: 'on',
                      }}
                    />
                  </div>

                  {/* SUB RUN CONSOLE */}
                  <div className="p-4 border-t border-slate-800/80 bg-slate-950/20 space-y-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={runInput}
                        onChange={(e) => setRunInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs focus:outline-none"
                        placeholder="Sandbox stdin (e.g. abcabcbb)"
                      />
                      <button
                        type="button"
                        onClick={handleRunCode}
                        disabled={runLoading}
                        className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-lg text-slate-200"
                      >
                        {runLoading ? 'Running...' : 'Run Code'}
                      </button>
                    </div>

                    <div className="p-3 bg-black/40 border border-slate-900 rounded-lg text-xs font-mono text-slate-400 min-h-16 max-h-24 overflow-y-auto">
                      {runResult ? (
                        <div>
                          Status: <span className={runResult.success ? 'text-emerald-400' : 'text-rose-400'}>{runResult.status}</span>
                          <div className="text-slate-200 mt-1 whitespace-pre-line">{runResult.output}</div>
                        </div>
                      ) : (
                        <span className="text-slate-600">Terminal console logs...</span>
                      )}
                    </div>
                  </div>

                  {/* SUBMIT BUTTON & SKIPS */}
                  <div className="p-4 border-t border-dark-border bg-[#0f1020]/40 flex flex-wrap justify-between items-center gap-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleSkipQuestion}
                        disabled={loading}
                        className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition-all"
                      >
                        ⏭ Skip Question
                      </button>
                      <button
                        type="button"
                        onClick={handleSkipRound}
                        disabled={loading}
                        className="px-4 py-2.5 border border-rose-500/20 hover:bg-rose-950/20 text-rose-400 rounded-xl text-xs font-semibold transition-all"
                      >
                        ⏩ Skip Round
                      </button>
                    </div>
                    
                    <button
                      type="button"
                      onClick={() => handleSubmit()}
                      disabled={loading || !codeAnswer.trim()}
                      className="px-6 py-2.5 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-md text-xs transition-all flex items-center gap-1.5"
                    >
                      {loading ? (
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                      ) : 'Submit Solution ➔'}
                    </button>
                  </div>
                </div>
              ) : (
                /* STANDARD TEXT & VOICE WORKSPACE */
                <div className="p-6 glass-panel rounded-3xl">
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Your Answer</label>
                        <button
                          type="button"
                          onClick={toggleListening}
                          className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            listening ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                          }`}
                        >
                          {listening ? '🛑 Stop Recording' : '🎙️ Record Answer'}
                        </button>
                      </div>

                      <textarea
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        rows={6}
                        className="w-full p-4 rounded-2xl bg-slate-900/40 border border-slate-700/60 focus:outline-none focus:border-indigo-500/80 text-sm leading-relaxed"
                        placeholder="Type or record your answer here. Be detailed and thorough..."
                        required
                      />
                    </div>

                    <div className="flex flex-wrap justify-between items-center gap-4 pt-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleSkipQuestion}
                          disabled={loading}
                          className="px-4 py-2.5 border border-slate-700 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition-all"
                        >
                          ⏭ Skip Question
                        </button>
                        <button
                          type="button"
                          onClick={handleSkipRound}
                          disabled={loading}
                          className="px-4 py-2.5 border border-rose-500/20 hover:bg-rose-950/20 text-rose-400 rounded-xl text-xs font-semibold transition-all"
                        >
                          ⏩ Skip Round
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={loading || !answer.trim()}
                        className="px-6 py-3 bg-grad-primary hover:opacity-95 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 hover:scale-[1.01] transition-all text-sm flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                        ) : 'Submit Answer & Next Question ➔'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      {/* CAMERA ACCESS BLOCKADE OVERLAY */}
      {!hasCamera && !isLobbyActive && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md animate-in">
          <div className="w-full max-w-md p-8 glass-panel border border-rose-500/30 bg-[#0f1020]/90 rounded-3xl text-center space-y-6 shadow-2xl">
            <span className="text-5xl block animate-bounce">⚠️</span>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-rose-400 font-sans">Camera Proctoring Required</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                This mock interview session is conducted under secure proctoring guidelines. A working web camera is required to monitor face presence and verify candidate integrity.
              </p>
            </div>
            <div className="p-4 bg-black/40 rounded-2xl border border-slate-800 text-[10px] text-slate-400 font-mono text-left space-y-1">
              <div>[SYSTEM STATUS] checking mediaDevices...</div>
              <div className="text-rose-400 font-semibold">[ERROR] Web camera stream could not be initialized.</div>
              <div className="text-slate-500">[REMEDY] Please connect a web camera, allow camera permission in your browser, and refresh this page.</div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition-all shadow-md"
            >
              🔄 Retry Connection & Refresh
            </button>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};

export default InterviewSessionPage;
