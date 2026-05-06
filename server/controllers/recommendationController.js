const axios = require('axios');
const Recommendation = require('../models/Recommendation');
const User = require('../models/User');
const SavedJob = require('../models/SavedJob');

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/recommendations/refresh
// Triggers a live multi-portal scrape + ML ranking in a single Flask call.
// Jobs are scraped fresh from LinkedIn, Naukri, Indeed, Internshala, Remotive.
// Results are returned directly — NOT stored in MongoDB jobs collection.
// ─────────────────────────────────────────────────────────────────────────────
const refreshRecommendations = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user.extractedSkills || user.extractedSkills.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please upload your resume first to get job recommendations.',
      });
    }

    const level    = user.extractedExperience?.level || 'unknown';
    const location = user.preferredLocation || 'india';

    console.log(`[Recommend] Live scrape+rank for user ${user._id}: skills=${user.extractedSkills.slice(0, 4)}, level=${level}`);

    let rankedJobs    = [];
    let portalSummary = {};
    let totalScraped  = 0;

    try {
      // Single call: /recommend does live scraping + ML ranking internally
      const flaskRes = await axios.post(
        `${process.env.FLASK_SERVICE_URL}/recommend`,
        {
          user_id:    user._id.toString(),
          skills:     user.extractedSkills,
          experience: user.extractedExperience || { years: 0, roles: [], level: 'unknown' },
          location:   location,
          top_n:      40,
        },
        { timeout: 150000 }  // 2.5 min — scraping all portals + ranking
      );

      if (flaskRes.data && flaskRes.data.success) {
        rankedJobs    = flaskRes.data.data || [];
        portalSummary = flaskRes.data.portal_summary || {};
        totalScraped  = flaskRes.data.new_jobs_fetched || 0;
        console.log(`[Recommend] ${rankedJobs.length} ranked jobs | portal_summary=${JSON.stringify(portalSummary)}`);
      }
    } catch (flaskErr) {
      console.warn('[Recommend] Flask ML service error:', flaskErr.message);
      return res.status(200).json({
        success: true,
        message: 'Job scraping service is temporarily unavailable. Please try again in a moment.',
        data: [],
        portal_summary: {},
      });
    }

    if (!rankedJobs.length) {
      return res.status(200).json({
        success: true,
        message: 'No matching jobs found right now. Some portals may be temporarily blocked. Try again in a moment.',
        data: [],
        portal_summary: portalSummary,
      });
    }

    // ── Attach saved status to each job ─────────────────────────────────────
    const savedJobs = await SavedJob.find({ user: req.user.id }).select('job.url _id').lean();
    const savedUrlMap = {};
    savedJobs.forEach((s) => { savedUrlMap[s.job.url] = s._id.toString(); });

    const jobsWithSaveStatus = rankedJobs.map((job) => ({
      ...job,
      isSaved:    !!savedUrlMap[job.url],
      savedJobId: savedUrlMap[job.url] || null,
    }));

    const activePortals = Object.values(portalSummary).filter(p => p.count > 0).length;

    console.log(`[Recommend] Returning ${jobsWithSaveStatus.length} jobs to frontend`);

    res.status(200).json({
      success:        true,
      message:        `Found ${jobsWithSaveStatus.length} real job matches from ${activePortals} portals.`,
      data:           jobsWithSaveStatus,
      count:          jobsWithSaveStatus.length,
      total_scraped:  totalScraped,
      portal_summary: portalSummary,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/recommendations — Jobs are ephemeral; always prompt a fresh fetch
// ─────────────────────────────────────────────────────────────────────────────
const getRecommendations = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      data:    [],
      count:   0,
      message: 'Click "Fetch Real Jobs" to get fresh personalized matches.',
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/recommendations/:id/status — kept for backward compat
// ─────────────────────────────────────────────────────────────────────────────
const updateRecommendationStatus = async (req, res, next) => {
  try {
    const rec = await Recommendation.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { status: req.body.status },
      { new: true }
    );
    if (!rec) return res.status(404).json({ success: false, message: 'Recommendation not found.' });
    res.status(200).json({ success: true, data: rec });
  } catch (error) {
    next(error);
  }
};

module.exports = { getRecommendations, refreshRecommendations, updateRecommendationStatus };
