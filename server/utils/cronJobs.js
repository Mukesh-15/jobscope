const cron = require('node-cron');
const axios = require('axios');
const User = require('../models/User');
const Recommendation = require('../models/Recommendation');
const { sendJobAlertEmail } = require('./emailService');

/**
 * Initializes all cron jobs.
 * Call this once after the DB connection is established.
 */
const initCronJobs = () => {
  // ── Daily Job Scraping: runs every day at 2:00 AM ──────────────────────────
  cron.schedule('0 2 * * *', async () => {
    console.log('[Cron] Starting daily job scrape...');
    try {
      await axios.post(
        `${process.env.FLASK_SERVICE_URL}/scrape`,
        {},
        { timeout: 120000 }
      );
      console.log('[Cron] Daily scrape completed.');
    } catch (err) {
      console.error('[Cron] Scrape failed:', err.message);
    }
  });

  // ── Daily ML Recommendations: runs every day at 3:00 AM ───────────────────
  cron.schedule('0 3 * * *', async () => {
    console.log('[Cron] Running daily recommendations...');
    try {
      const users = await User.find({ isVerified: true, extractedSkills: { $not: { $size: 0 } } });

      for (const user of users) {
        try {
          const flaskRes = await axios.post(
            `${process.env.FLASK_SERVICE_URL}/recommend`,
            {
              user_id: user._id.toString(),
              skills: user.extractedSkills,
              experience: user.extractedExperience,
            },
            { timeout: 60000 }
          );

          if (flaskRes.data && flaskRes.data.success && flaskRes.data.data.length > 0) {
            await Recommendation.deleteMany({ user: user._id });
            const docs = flaskRes.data.data.map((item) => ({
              user: user._id,
              job: item.job_id,
              score: item.score,
              rank: item.rank,
              trigger: 'daily',
            }));
            await Recommendation.insertMany(docs);
            console.log(`[Cron] Updated ${docs.length} recommendations for ${user.email}`);
          }
        } catch (userErr) {
          console.error(`[Cron] Recommendation failed for ${user.email}:`, userErr.message);
        }
      }
    } catch (err) {
      console.error('[Cron] Daily recommendation job failed:', err.message);
    }
  });

  // ── Daily Job Alert Emails: runs every day at 8:00 AM ─────────────────────
  cron.schedule('0 8 * * *', async () => {
    console.log('[Cron] Sending daily job alert emails...');
    try {
      const users = await User.find({
        isVerified: true,
        emailNotifications: true,
        extractedSkills: { $not: { $size: 0 } },
      });

      for (const user of users) {
        try {
          const recs = await Recommendation.find({ user: user._id })
            .populate('job')
            .sort({ score: -1 })
            .limit(5)
            .lean();

          if (recs.length > 0) {
            const jobs = recs.map((r) => r.job).filter(Boolean);
            await sendJobAlertEmail(user.email, user.name, jobs);
            await User.findByIdAndUpdate(user._id, { lastRecommendationEmail: new Date() });
            console.log(`[Cron] Sent job alert to ${user.email}`);
          }
        } catch (emailErr) {
          console.error(`[Cron] Email failed for ${user.email}:`, emailErr.message);
        }
      }
    } catch (err) {
      console.error('[Cron] Email job failed:', err.message);
    }
  });

  console.log('[Cron] All cron jobs initialized. Schedules: Scrape=2AM | Recommend=3AM | Email=8AM');
};

module.exports = { initCronJobs };
