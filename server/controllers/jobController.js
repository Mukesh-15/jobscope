const SavedJob = require('../models/SavedJob');
const Job = require('../models/Job');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/jobs   — paginated job listings with optional filters
// ─────────────────────────────────────────────────────────────────────────────
const getJobs = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      location,
      jobType,
      minExp,
      maxExp,
    } = req.query;

    const filter = { isActive: true };

    if (search) {
      filter.$text = { $search: search };
    }
    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }
    if (jobType) {
      filter.jobType = jobType;
    }
    if (minExp !== undefined || maxExp !== undefined) {
      filter.experienceRequired = {};
      if (minExp !== undefined) filter.experienceRequired.$gte = Number(minExp);
      if (maxExp !== undefined) filter.experienceRequired.$lte = Number(maxExp);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .sort({ postedAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Job.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: jobs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/jobs/:id
// ─────────────────────────────────────────────────────────────────────────────
const getJobById = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Job not found.' });
    }
    res.status(200).json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/jobs/save   — save a job to the user's collection
// Body: { job: { title, company, location, url, source, ... } }
// ─────────────────────────────────────────────────────────────────────────────
const saveJob = async (req, res, next) => {
  try {
    const { job, notes } = req.body;

    if (!job || !job.url || !job.title || !job.company) {
      return res.status(400).json({
        success: false,
        message: 'Job must include title, company, and url.',
      });
    }

    // Check duplicate
    const existing = await SavedJob.findOne({
      user: req.user.id,
      'job.url': job.url,
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Job already saved.',
        data: existing,
      });
    }

    const saved = await SavedJob.create({
      user: req.user.id,
      job: {
        title:              job.title,
        company:            job.company,
        location:           job.location || 'India',
        url:                job.url,
        source:             job.source || 'unknown',
        description:        job.description || '',
        salary:             job.salary || { display: 'Not Disclosed', currency: 'INR' },
        jobType:            job.jobType || 'full-time',
        postedAt:           job.postedAt || null,
        skills:             job.skills || [],
        experienceRequired: job.experienceRequired || 0,
      },
      notes: notes || '',
    });

    res.status(201).json({ success: true, data: saved });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'Job already saved.' });
    }
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/jobs/saved   — get all saved jobs for the current user
// ─────────────────────────────────────────────────────────────────────────────
const getSavedJobs = async (req, res, next) => {
  try {
    const saved = await SavedJob.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ success: true, data: saved, count: saved.length });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/jobs/saved/:id   — remove a saved job
// ─────────────────────────────────────────────────────────────────────────────
const unsaveJob = async (req, res, next) => {
  try {
    // Support deletion by SavedJob._id OR by job URL
    let query = { user: req.user.id };

    if (req.params.id === 'by-url') {
      const { url } = req.query;
      if (!url) {
        return res.status(400).json({ success: false, message: 'url query param required.' });
      }
      query['job.url'] = url;
    } else {
      query._id = req.params.id;
    }

    const deleted = await SavedJob.findOneAndDelete(query);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Saved job not found.' });
    }

    res.status(200).json({ success: true, message: 'Job removed from saved.' });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/jobs/saved/urls  — lightweight: just return saved job URLs for this user
// Used by the frontend to highlight already-saved jobs in the jobs list
// ─────────────────────────────────────────────────────────────────────────────
const getSavedJobUrls = async (req, res, next) => {
  try {
    const saved = await SavedJob.find({ user: req.user.id })
      .select('job.url _id')
      .lean();

    const urlMap = {};
    saved.forEach((s) => {
      urlMap[s.job.url] = s._id;
    });

    res.status(200).json({ success: true, data: urlMap });
  } catch (error) {
    next(error);
  }
};

module.exports = { getJobs, getJobById, saveJob, getSavedJobs, unsaveJob, getSavedJobUrls };
