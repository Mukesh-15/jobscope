const Job = require('../models/Job');
const Recommendation = require('../models/Recommendation');

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/insights   — dashboard analytics aggregated from jobs collection
// ─────────────────────────────────────────────────────────────────────────────
const getInsights = async (req, res, next) => {
  try {
    // 1. Top in-demand skills (flatten all skills arrays, count occurrences)
    const skillsAgg = await Job.aggregate([
      { $match: { isActive: true } },
      { $unwind: '$skills' },
      { $group: { _id: '$skills', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 15 },
      { $project: { skill: '$_id', count: 1, _id: 0 } },
    ]);

    // 2. Jobs by location
    const locationAgg = await Job.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$location', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      { $project: { location: '$_id', count: 1, _id: 0 } },
    ]);

    // 3. Salary distribution (bucket jobs by salary.min ranges)
    const salaryAgg = await Job.aggregate([
      { $match: { isActive: true, 'salary.min': { $ne: null } } },
      {
        $bucket: {
          groupBy: '$salary.min',
          boundaries: [0, 300000, 600000, 900000, 1200000, 1800000, 2400000, 3600000],
          default: 'Other',
          output: { count: { $sum: 1 } },
        },
      },
    ]);

    // 4. Experience level distribution
    const expAgg = await Job.aggregate([
      { $match: { isActive: true } },
      {
        $bucket: {
          groupBy: '$experienceRequired',
          boundaries: [0, 1, 2, 4, 7, 11],
          default: '11+',
          output: { count: { $sum: 1 } },
        },
      },
    ]);

    // 5. Jobs by type
    const typeAgg = await Job.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$jobType', count: { $sum: 1 } } },
      { $project: { type: '$_id', count: 1, _id: 0 } },
    ]);

    // 6. Source breakdown
    const sourceAgg = await Job.aggregate([
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $project: { source: '$_id', count: 1, _id: 0 } },
    ]);

    // 7. Total stats
    const totalJobs = await Job.countDocuments({ isActive: true });
    const totalCompanies = await Job.distinct('company').then((r) => r.length);

    res.status(200).json({
      success: true,
      data: {
        summary: { totalJobs, totalCompanies },
        topSkills: skillsAgg,
        locationTrends: locationAgg,
        salaryDistribution: salaryAgg,
        experienceLevels: expAgg,
        jobTypes: typeAgg,
        sources: sourceAgg,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getInsights };
