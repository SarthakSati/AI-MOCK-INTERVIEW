const fs = require('fs');
const pdfParse = require('pdf-parse');
const Resume = require('../models/Resume');
const ATSReport = require('../models/ATSReport');
const CandidateProfile = require('../models/CandidateProfile');
const aiService = require('../services/aiService');
const mediaService = require('../services/mediaService');
const AnalyticsEvent = require('../models/AnalyticsEvent');

// @desc    Upload resume PDF
// @route   POST /api/resume/upload
// @access  Private
exports.uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF file' });
    }

    // Parse PDF to extract text first (before upload, since uploading may delete/unlink the local file)
    let extractedText = '';
    let parser;
    try {
      const dataBuffer = fs.readFileSync(req.file.path);
      parser = new pdfParse.PDFParse({ data: dataBuffer });
      const pdfData = await parser.getText();
      extractedText = pdfData.text || '';
    } catch (err) {
      console.warn('⚠️ PDF text extraction failed:', err.message);
    } finally {
      if (parser) {
        try {
          await parser.destroy();
        } catch (e) {
          console.warn('⚠️ PDF parser destroy failed:', e.message);
        }
      }
    }

    // Upload file locally or to Cloudinary
    const fileUrl = await mediaService.uploadFile(req.file.path, 'raw');

    // Create or update Resume entry
    let resume = await Resume.findOne({ user: req.user.id });
    if (resume) {
      resume.filename = req.file.originalname;
      resume.url = fileUrl;
      if (extractedText) {
        resume.extractedText = extractedText;
      }
      await resume.save();
    } else {
      resume = await Resume.create({
        user: req.user.id,
        filename: req.file.originalname,
        url: fileUrl,
        extractedText: extractedText || ''
      });
    }

    // Update CandidateProfile resume URL
    await CandidateProfile.findOneAndUpdate(
      { user: req.user.id },
      { resumeUrl: fileUrl },
      { new: true, upsert: true }
    );

    // Track analytics
    await AnalyticsEvent.create({
      user: req.user.id,
      eventType: 'resume_uploaded'
    });

    return res.status(200).json({
      success: true,
      message: 'Resume PDF uploaded successfully and text extracted',
      data: {
        resumeId: resume._id,
        url: fileUrl,
        filename: resume.filename,
        extractedText: resume.extractedText
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Analyze resume text via AI
// @route   POST /api/resume/analyze
// @access  Private
exports.analyzeResume = async (req, res) => {
  try {
    const { extractedText, targetRole } = req.body;

    if (!targetRole) {
      return res.status(400).json({ success: false, message: 'Please provide targetRole' });
    }

    // Find candidate's resume
    const resume = await Resume.findOne({ user: req.user.id });
    if (!resume) {
      return res.status(400).json({ success: false, message: 'Please upload a resume first' });
    }

    let textToAnalyze = extractedText || resume.extractedText;
    if (!textToAnalyze) {
      return res.status(400).json({ success: false, message: 'No resume text available. Please re-upload your resume PDF.' });
    }

    // Save extracted text to resume if it changed or was empty
    if (extractedText && extractedText !== resume.extractedText) {
      resume.extractedText = extractedText;
      await resume.save();
    }

    // Call AI service
    const analysis = await aiService.analyzeResume(textToAnalyze, targetRole);

    // Save ATS report
    let report = await ATSReport.findOne({ user: req.user.id, resume: resume._id });
    if (report) {
      Object.assign(report, analysis);
      await report.save();
    } else {
      report = await ATSReport.create({
        user: req.user.id,
        resume: resume._id,
        ...analysis
      });
    }

    // Update candidate profile skills with matchedSkills
    await CandidateProfile.findOneAndUpdate(
      { user: req.user.id },
      { 
        $addToSet: { skills: { $each: analysis.matchedSkills } },
        targetRole: targetRole
      }
    );

    // Track analytics
    await AnalyticsEvent.create({
      user: req.user.id,
      eventType: 'ats_generated',
      metadata: { atsScore: String(analysis.atsScore) }
    });

    return res.status(200).json({
      success: true,
      message: 'Resume analyzed successfully',
      data: report
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get specific ATS report
// @route   GET /api/resume/report/:id
// @access  Private
exports.getReport = async (req, res) => {
  try {
    const report = await ATSReport.findById(req.params.id).populate('resume', 'filename url');
    if (!report) {
      return res.status(404).json({ success: false, message: 'ATS Report not found' });
    }

    return res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Download ATS report summary metadata
// @route   GET /api/resume/download/:id
// @access  Private
exports.downloadReport = async (req, res) => {
  try {
    const report = await ATSReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'ATS Report not found' });
    }

    // Track analytics
    await AnalyticsEvent.create({
      user: req.user.id,
      eventType: 'report_downloaded',
      metadata: { reportType: 'ATS', reportId: req.params.id }
    });

    return res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
