const InterviewSession = require('../models/InterviewSession');
const Question = require('../models/Question');
const Response = require('../models/Response');
const Evaluation = require('../models/Evaluation');
const FeedbackReport = require('../models/FeedbackReport');
const PracticePlan = require('../models/PracticePlan');
const Roadmap = require('../models/Roadmap');
const ATSReport = require('../models/ATSReport');
const aiService = require('../services/aiService');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const CandidateProfile = require('../models/CandidateProfile');

// @desc    Get interview templates/tracks config list
// @route   GET /api/interview/templates
// @access  Private
exports.getTemplates = async (req, res) => {
  try {
    const templates = [
      { id: 'web-dev', title: 'Web Developer Standard Track', role: 'web-developer', type: 'Technical', difficulty: 'medium' },
      { id: 'sde', title: 'Software Engineer FAANG Track', role: 'software-engineer', type: 'Technical', difficulty: 'hard' },
      { id: 'data-analyst', title: 'Data Analyst BI Track', role: 'data-analyst', type: 'Technical', difficulty: 'medium' },
      { id: 'hr-behavioral', title: 'Standard Behavioral & HR Track', role: 'software-engineer', type: 'HR', difficulty: 'easy' }
    ];
    return res.status(200).json({ success: true, data: templates });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current session status and active question
// @route   GET /api/interview/session/:sessionId
// @access  Private
exports.getSession = async (req, res) => {
  try {
    const session = await InterviewSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const currentIdx = parseInt(session.metadata.get('currentQIndex') || '0', 10);
    const activeQId = session.metadata.get('activeQId');
    
    if (!activeQId) {
      return res.status(400).json({ success: false, message: 'No active question found for this session.' });
    }

    const question = await Question.findById(activeQId);
    if (!question) {
      return res.status(404).json({ success: false, message: 'Active question details not found' });
    }

    return res.status(200).json({
      success: true,
      data: {
        sessionId: session._id,
        currentQuestionIndex: currentIdx,
        totalQuestions: session.customization.numQuestions,
        roundKey: question.roundKey,
        integrityScore: session.integrityScore !== undefined ? session.integrityScore : 100,
        question: {
          id: question._id,
          text: question.text,
          type: question.type,
          difficulty: question.difficulty,
          roundKey: question.roundKey
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Configure & Start new interview session with 3 rounds
// @route   POST /api/interview/start
// @access  Private
exports.startInterview = async (req, res) => {
  try {
    const { targetCompany, targetRole, type, difficulty, numQuestions, voiceMode, techQuestionsCount, hrQuestionsCount, aptQuestionsCount } = req.body;

    let finalNumQ = numQuestions || 9;
    let finalTechCount = 0;
    let finalHrCount = 0;
    let finalAptCount = 0;

    const isThreeRounds = type === 'Full Mock' || targetCompany !== 'Standard';

    if (isThreeRounds) {
      finalTechCount = techQuestionsCount !== undefined ? Number(techQuestionsCount) : Math.ceil(finalNumQ / 3);
      finalHrCount = hrQuestionsCount !== undefined ? Number(hrQuestionsCount) : Math.floor(finalNumQ / 3);
      finalAptCount = aptQuestionsCount !== undefined ? Number(aptQuestionsCount) : (finalNumQ - finalTechCount - finalHrCount);
      finalNumQ = finalTechCount + finalHrCount + finalAptCount;
    }

    // 1. Verify candidate has uploaded a resume
    const candidateProfile = await CandidateProfile.findOne({ user: req.user.id });
    if (!candidateProfile || !candidateProfile.resumeUrl) {
      return res.status(400).json({
        success: false,
        message: 'No resume found. Please upload a resume PDF before starting a mock interview.'
      });
    }

    const parsedSkills = (candidateProfile.skills && candidateProfile.skills.length > 0)
      ? candidateProfile.skills
      : ['JavaScript', 'System Design', 'Algorithms'];

    // Create session placeholder
    const session = await InterviewSession.create({
      user: req.user.id,
      customization: {
        targetCompany: targetCompany || 'Standard',
        targetRole: targetRole || 'software-engineer',
        type: type || 'Technical',
        difficulty: difficulty || 'medium',
        numQuestions: finalNumQ,
        voiceMode: !!voiceMode
      },
      status: 'ongoing'
    });

    const getQuestionsForRound = async (roundKey, count) => {
      if (count <= 0) return [];
      
      let list = [];
      // Only fetch from generic database seeds if it's a Standard track.
      // If it's a company-specific track (Google, Amazon, TCS, etc.), always generate tailored questions via AI.
      if (!targetCompany || targetCompany === 'Standard') {
        list = await Question.find({
          roleId: targetRole || 'software-engineer',
          roundKey: roundKey,
          status: 'active'
        });
      }

      // Generate customized questions via AI if database has no matches or if we're on a specific company track
      if (list.length === 0) {
        const aiQuestions = await aiService.generateQuestions(
          targetRole || 'Software Engineer',
          parsedSkills,
          roundKey,
          difficulty || 'medium',
          count,
          targetCompany || 'Standard'
        );

        const newQuestions = [];
        for (const q of aiQuestions) {
          const newQ = await Question.create({
            text: q.text,
            roleId: targetRole || 'software-engineer',
            roundKey: roundKey,
            difficulty: q.difficulty || difficulty || 'medium',
            type: q.type || (roundKey === 'technical' ? 'Coding' : roundKey === 'hr' ? 'Behavioral' : 'Quantitative'),
            expectedAnswerPoints: q.expectedAnswerPoints || [],
            rubric: q.rubric || '',
            createdBy: req.user.id
          });
          newQuestions.push(newQ);
        }
        return newQuestions;
      }

      const shuffled = list.sort(() => 0.5 - Math.random());
      return shuffled.slice(0, count);
    };

    let combinedPool = [];

    // Check if 3-Round sequence
    if (isThreeRounds) {
      const techPool = await getQuestionsForRound('technical', finalTechCount);
      const hrPool = await getQuestionsForRound('hr', finalHrCount);
      const aptPool = await getQuestionsForRound('aptitude', finalAptCount);

      combinedPool = [...techPool, ...hrPool, ...aptPool];
    } else {
      // Single round selection
      let roundKey = 'technical';
      if (type === 'HR' || type === 'Behavioral') {
        roundKey = 'hr';
      } else if (type === 'Aptitude' || type === 'Quantitative') {
        roundKey = 'aptitude';
      }
      combinedPool = await getQuestionsForRound(roundKey, finalNumQ);
    }


    if (combinedPool.length === 0) {
      return res.status(404).json({ success: false, message: 'Could not assemble any questions for this configuration.' });
    }

    const firstQuestion = combinedPool[0];

    session.metadata.set('currentQIndex', '0');
    session.metadata.set('questionsPool', JSON.stringify(combinedPool.map(q => q._id)));
    session.metadata.set('askedQuestionIds', JSON.stringify([firstQuestion._id]));
    session.metadata.set('activeQId', String(firstQuestion._id));
    session.metadata.set('difficulty', difficulty || 'medium');
    await session.save();

    // Track analytics
    await AnalyticsEvent.create({
      user: req.user.id,
      eventType: 'interview_started',
      metadata: { sessionId: String(session._id) }
    });

    return res.status(200).json({
      success: true,
      message: 'Interview session initialized successfully',
      data: {
        sessionId: session._id,
        currentQuestionIndex: 0,
        totalQuestions: combinedPool.length,
        question: {
          id: firstQuestion._id,
          text: firstQuestion.text,
          type: firstQuestion.type,
          difficulty: firstQuestion.difficulty,
          roundKey: firstQuestion.roundKey
        }
      }
    });

  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Submit candidate answer & fetch adaptive follow-up
// @route   POST /api/interview/answer
// @access  Private
exports.submitAnswer = async (req, res) => {
  try {
    const { sessionId, questionId, textAnswer, audioUrl, videoUrl, duration, integrityScore } = req.body;

    const session = await InterviewSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    if (integrityScore !== undefined) {
      session.integrityScore = Number(integrityScore);
    }

    let question = null;
    if (questionId) {
      question = await Question.findById(questionId);
    }
    
    // If we receive an integrity violation answer or if questionId is missing
    if (!question) {
      // If we don't have a valid question but need to save proctor incident, save and return
      await session.save();
      return res.status(200).json({ success: true, message: 'Integrity status updated successfully' });
    }

    // Call AI evaluator
    const evalData = await aiService.evaluateAnswer(question.text, textAnswer, question.rubric);

    // Save Response
    const responseObj = await Response.create({
      session: session._id,
      question: question._id,
      questionText: question.text,
      textAnswer,
      audioUrl: audioUrl || '',
      videoUrl: videoUrl || '',
      duration: duration || 0,
      createdBy: req.user.id
    });

    // Save Evaluation
    await Evaluation.create({
      response: responseObj._id,
      ...evalData,
      createdBy: req.user.id
    });

    // Track analytics
    await AnalyticsEvent.create({
      user: req.user.id,
      eventType: 'answer_submitted',
      metadata: { sessionId: String(session._id), score: String(evalData.score) }
    });

    const currentIdx = parseInt(session.metadata.get('currentQIndex') || '0', 10);
    const nextIdx = currentIdx + 1;
    session.metadata.set('currentQIndex', String(nextIdx));

    // Dynamic difficulty adjustment
    let currentDifficulty = session.metadata.get('difficulty') || 'medium';
    if (evalData.score >= 75) {
      currentDifficulty = currentDifficulty === 'easy' ? 'medium' : 'hard';
    } else if (evalData.score < 55) {
      currentDifficulty = currentDifficulty === 'hard' ? 'medium' : 'easy';
    }
    session.metadata.set('difficulty', currentDifficulty);

    const poolIds = JSON.parse(session.metadata.get('questionsPool') || '[]');
    const totalQ = session.customization.numQuestions || 5;

    // Check if session completed based on pool length or index
    if (nextIdx >= poolIds.length || nextIdx >= totalQ) {
      session.status = 'completed';
      await session.save();

      return res.status(200).json({
        success: true,
        message: 'Final answer received. Interview complete.',
        data: {
          completed: true,
          evaluation: {
            score: evalData.score,
            strengths: evalData.strengths,
            weaknesses: evalData.weaknesses,
            improvedAnswer: evalData.improvedAnswer
          }
        }
      });
    }

    // Get next question ID from combined pool
    const nextQId = poolIds[nextIdx];
    const nextQuestion = await Question.findById(nextQId);

    if (!nextQuestion) {
      // Fallback: If for some reason next question in pool is missing, mark complete
      session.status = 'completed';
      await session.save();
      return res.status(200).json({
        success: true,
        message: 'Final answer received. Interview complete (pool limit reached).',
        data: {
          completed: true,
          evaluation: {
            score: evalData.score,
            strengths: evalData.strengths,
            weaknesses: evalData.weaknesses,
            improvedAnswer: evalData.improvedAnswer
          }
        }
      });
    }

    const askedIds = JSON.parse(session.metadata.get('askedQuestionIds') || '[]');
    askedIds.push(String(nextQuestion._id));
    session.metadata.set('askedQuestionIds', JSON.stringify(askedIds));
    session.metadata.set('activeQId', String(nextQuestion._id));
    await session.save();

    return res.status(200).json({
      success: true,
      message: 'Evaluation generated. Loading next question.',
      data: {
        completed: false,
        currentQuestionIndex: nextIdx,
        evaluation: {
          score: evalData.score,
          strengths: evalData.strengths,
          weaknesses: evalData.weaknesses,
          improvedAnswer: evalData.improvedAnswer,
          followUpQuestion: evalData.followUpQuestion
        },
        nextQuestion: {
          id: nextQuestion._id,
          text: nextQuestion.text,
          type: nextQuestion.type,
          difficulty: nextQuestion.difficulty,
          roundKey: nextQuestion.roundKey
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Complete interview session, generate Feedback Report, Roadmap, and Practice Plan
// @route   POST /api/interview/complete
// @access  Private
exports.completeInterview = async (req, res) => {
  try {
    const { sessionId } = req.body;

    const session = await InterviewSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const responses = await Response.find({ session: session._id });
    if (responses.length === 0) {
      session.status = 'cancelled';
      await session.save();
      return res.status(200).json({
        success: true,
        message: 'Interview ended early with no answers submitted. Redirecting to dashboard.',
        data: { cancelled: true }
      });
    }

    const responseIds = responses.map(r => r._id);
    const evaluations = await Evaluation.find({ response: { $in: responseIds } })
      .populate({
        path: 'response',
        populate: { path: 'question' }
      });

    const avg = (arr) => arr.length > 0 ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : 0;
    
    const communication = avg(evaluations.map(e => e.communication));
    const confidence = avg(evaluations.map(e => e.confidence));
    const overallScore = avg(evaluations.map(e => e.score));

    // Calculate round-specific scores
    const getRoundScore = (roundKey) => {
      const roundEvals = evaluations.filter(e => e.response && e.response.question && e.response.question.roundKey === roundKey);
      return roundEvals.length > 0 ? avg(roundEvals.map(e => e.score)) : 0;
    };

    const technicalScore = getRoundScore('technical');
    const hrScore = getRoundScore('hr');
    const aptitudeScore = getRoundScore('aptitude');

    session.overallScore = overallScore;
    session.technicalScore = technicalScore;
    session.hrScore = hrScore;
    session.aptitudeScore = aptitudeScore;
    session.communicationScore = communication;
    session.confidenceScore = confidence;
    session.problemSolvingScore = Math.round((technicalScore + aptitudeScore) / 2);
    session.completed = true;
    session.completedAt = Date.now();
    session.status = 'completed';
    await session.save();

    const strengths = [...new Set(evaluations.flatMap(e => e.strengths).filter(Boolean))].slice(0, 5);
    const weaknesses = [...new Set(evaluations.flatMap(e => e.weaknesses).filter(Boolean))].slice(0, 5);
    const suggestions = [...new Set(evaluations.flatMap(e => e.missingPoints).filter(Boolean))].slice(0, 5);

    const ats = await ATSReport.findOne({ user: req.user.id });
    const atsScore = ats ? ats.atsScore : 70;
    const placementReadiness = Math.round((overallScore * 0.6) + (atsScore * 0.4));

    const report = await FeedbackReport.create({
      session: session._id,
      user: req.user.id,
      overallScore,
      technicalScore,
      hrScore,
      aptitudeScore,
      communicationScore: communication,
      confidenceScore: confidence,
      problemSolvingScore: session.problemSolvingScore,
      integrityScore: session.integrityScore !== undefined ? session.integrityScore : 100,
      strengths,
      weaknesses,
      suggestions,
      placementReadinessScore: placementReadiness,
      createdBy: req.user.id
    });

    const planInputs = weaknesses.length > 0 ? weaknesses : ['System Design concepts', 'Behavioral framing'];
    const practiceSyllabus = await aiService.generatePracticePlan(planInputs);
    await PracticePlan.create({
      user: req.user.id,
      weakAreas: planInputs,
      planStructure: practiceSyllabus.planStructure,
      createdBy: req.user.id
    });

    const candidateProfile = await CandidateProfile.findOne({ user: req.user.id });
    const currentSkills = (candidateProfile && candidateProfile.skills && candidateProfile.skills.length > 0)
      ? candidateProfile.skills
      : ['JavaScript', 'System Design', 'Algorithms'];

    const targetRole = session.customization.targetRole || (candidateProfile ? candidateProfile.targetRole : 'software-engineer');
    const roadmapMilestones = await aiService.generateRoadmap(targetRole, currentSkills, planInputs);
    await Roadmap.create({
      user: req.user.id,
      targetRole,
      currentSkills,
      missingSkills: planInputs,
      milestones: roadmapMilestones.milestones,
      createdBy: req.user.id
    });

    // Track analytics
    await AnalyticsEvent.create({
      user: req.user.id,
      eventType: 'evaluation_completed',
      metadata: { sessionId: String(session._id), overallScore: String(overallScore) }
    });

    return res.status(200).json({
      success: true,
      message: 'Feedback report and roadmaps generated successfully',
      data: report
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Skip current interview round
// @route   POST /api/interview/skip-round
// @access  Private
exports.skipRound = async (req, res) => {
  try {
    const { sessionId, integrityScore } = req.body;
    const session = await InterviewSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    if (integrityScore !== undefined) {
      session.integrityScore = Number(integrityScore);
    }

    const currentIdx = parseInt(session.metadata.get('currentQIndex') || '0', 10);
    const poolIds = JSON.parse(session.metadata.get('questionsPool') || '[]');
    const activeQId = session.metadata.get('activeQId');
    
    if (!activeQId) {
      return res.status(400).json({ success: false, message: 'No active question found.' });
    }

    const currentQuestion = await Question.findById(activeQId);
    if (!currentQuestion) {
      return res.status(404).json({ success: false, message: 'Active question details not found' });
    }

    const currentRoundKey = currentQuestion.roundKey;

    // Find the next question in the pool that belongs to a different round
    let nextIdx = currentIdx;
    let nextQuestion = null;

    while (nextIdx < poolIds.length) {
      const qId = poolIds[nextIdx];
      const q = await Question.findById(qId);
      if (q && q.roundKey !== currentRoundKey) {
        nextQuestion = q;
        break;
      }
      nextIdx++;
    }

    // Update session index in database
    session.metadata.set('currentQIndex', String(nextIdx));

    // If no next round question found, complete the session
    const totalQ = session.customization.numQuestions || 9;
    if (nextIdx >= poolIds.length || nextIdx >= totalQ || !nextQuestion) {
      session.status = 'completed';
      await session.save();

      return res.status(200).json({
        success: true,
        data: {
          completed: true
        }
      });
    }

    // Else update active question to the next round question
    const askedIds = JSON.parse(session.metadata.get('askedQuestionIds') || '[]');
    askedIds.push(String(nextQuestion._id));
    session.metadata.set('askedQuestionIds', JSON.stringify(askedIds));
    session.metadata.set('activeQId', String(nextQuestion._id));
    await session.save();

    return res.status(200).json({
      success: true,
      data: {
        completed: false,
        currentQuestionIndex: nextIdx,
        nextQuestion: {
          id: nextQuestion._id,
          text: nextQuestion.text,
          type: nextQuestion.type,
          difficulty: nextQuestion.difficulty,
          roundKey: nextQuestion.roundKey
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

