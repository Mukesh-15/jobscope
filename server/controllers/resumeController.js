const fs = require('fs');
const path = require('path');
const axios = require('axios');
const pdfParse = require('pdf-parse'); // pdf-parse@1.1.1 — exports function directly
const mammoth = require('mammoth');
const User = require('../models/User');

/**
 * Extracts raw text from an uploaded resume file.
 * Supports: PDF, DOC, DOCX
 */
const extractTextFromFile = async (filePath, mimeType) => {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.pdf') {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }

  if (ext === '.doc' || ext === '.docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  throw new Error('Unsupported file format.');
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/resume/upload
// ─────────────────────────────────────────────────────────────────────────────
const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const filePath = req.file.path;
    const fileName = req.file.originalname;

    // Step 1: Extract text from resume
    let resumeText = '';
    try {
      resumeText = await extractTextFromFile(filePath, req.file.mimetype);
    } catch (textErr) {
      return res.status(422).json({
        success: false,
        message: `Could not read resume text: ${textErr.message}`,
      });
    }

    if (!resumeText || resumeText.trim().length < 50) {
      return res.status(422).json({
        success: false,
        message: 'Resume appears to be empty or unreadable. Please upload a text-based PDF or DOCX.',
      });
    }

    // Step 2: Send text to Flask ML service for NLP extraction
    let extractedData = { skills: [], experience: { years: 0, roles: [], level: 'unknown' } };

    try {
      const flaskResponse = await axios.post(
        `${process.env.FLASK_SERVICE_URL}/extract`,
        { text: resumeText },
        { timeout: 30000 }
      );
      if (flaskResponse.data && flaskResponse.data.success) {
        extractedData = flaskResponse.data.data;
      }
    } catch (flaskErr) {
      // Flask service unavailable — fallback to basic keyword extraction
      console.warn('[Resume] Flask service unavailable, using fallback extraction.');
      extractedData = fallbackExtract(resumeText);
    }

    // Step 3: Update user record
    const user = await User.findByIdAndUpdate(
      req.user.id,
      {
        resumeFilePath: filePath,
        resumeFileName: fileName,
        extractedSkills: extractedData.skills,
        extractedExperience: extractedData.experience,
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Resume uploaded and processed successfully.',
      data: {
        skills: user.extractedSkills,
        experience: user.extractedExperience,
        fileName: user.resumeFileName,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/resume/data   — get current user's extracted resume data
// ─────────────────────────────────────────────────────────────────────────────
const getResumeData = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({
      success: true,
      data: {
        skills: user.extractedSkills,
        experience: user.extractedExperience,
        fileName: user.resumeFileName,
        hasResume: !!user.resumeFilePath,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Fallback skill extractor when Flask is unavailable.
 * Uses a hardcoded keyword list.
 */
const FALLBACK_SKILLS = [
  'javascript','typescript','python','java','c++','c#','go','rust','ruby','php',
  'react','angular','vue','nextjs','nodejs','express','django','flask','spring',
  'html','css','sass','tailwind','bootstrap','sql','mysql','postgresql','mongodb',
  'redis','docker','kubernetes','aws','azure','gcp','git','linux','rest','graphql',
  'machine learning','deep learning','tensorflow','pytorch','scikit-learn','pandas',
  'numpy','data analysis','nlp','computer vision','agile','scrum','figma','jira',
];

const fallbackExtract = (text) => {
  const lower = text.toLowerCase();
  const found = FALLBACK_SKILLS.filter((s) => lower.includes(s));
  const yearsMatch = text.match(/(\d+)\+?\s*years?\s*(of)?\s*(experience)?/i);
  return {
    skills: [...new Set(found)],
    experience: {
      years: yearsMatch ? parseInt(yearsMatch[1]) : 0,
      roles: [],
      level: yearsMatch ? (parseInt(yearsMatch[1]) > 3 ? 'mid' : 'junior') : 'unknown',
    },
  };
};

module.exports = { uploadResume, getResumeData };
