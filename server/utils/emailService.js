const nodemailer = require('nodemailer');

/**
 * Creates a reusable Nodemailer transporter using Gmail SMTP.
 * Requires EMAIL_USER and EMAIL_PASS (Gmail App Password) in .env
 */
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Sends a 6-digit OTP email to the user.
 * @param {string} to - Recipient email
 * @param {string} otp - 6-digit OTP code
 * @param {string} purpose - 'signup' | 'login'
 */
const sendOTPEmail = async (to, otp, purpose = 'signup') => {
  const transporter = createTransporter();
  const isSignup = purpose === 'signup';

  const mailOptions = {
    from: `"JobScope" <${process.env.EMAIL_USER}>`,
    to,
    subject: isSignup
      ? '🔐 Verify your JobScope account'
      : '🔑 Your JobScope login OTP',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; background: #0f0f1a; margin: 0; padding: 0; }
          .container { max-width: 560px; margin: 40px auto; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; overflow: hidden; border: 1px solid rgba(255,255,255,0.08); }
          .header { background: linear-gradient(135deg, #6c63ff, #a855f7); padding: 32px; text-align: center; }
          .header h1 { color: white; margin: 0; font-size: 28px; letter-spacing: -0.5px; }
          .header p { color: rgba(255,255,255,0.85); margin: 8px 0 0; font-size: 14px; }
          .body { padding: 40px 32px; }
          .body p { color: #a0aec0; font-size: 15px; line-height: 1.6; margin: 0 0 20px; }
          .otp-box { background: rgba(108,99,255,0.15); border: 2px dashed #6c63ff; border-radius: 12px; padding: 24px; text-align: center; margin: 28px 0; }
          .otp { font-size: 42px; font-weight: 700; letter-spacing: 10px; color: #a78bfa; font-family: 'Courier New', monospace; }
          .expiry { color: #68d391; font-size: 13px; margin: 8px 0 0; }
          .warning { color: #fc8181; font-size: 13px; margin-top: 20px; padding: 12px; background: rgba(252,129,129,0.08); border-radius: 8px; }
          .footer { padding: 20px 32px; border-top: 1px solid rgba(255,255,255,0.06); text-align: center; }
          .footer p { color: #4a5568; font-size: 12px; margin: 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎯 JobScope</h1>
            <p>${isSignup ? 'Welcome! Verify your email to get started.' : 'Login verification required.'}</p>
          </div>
          <div class="body">
            <p>Hi there,</p>
            <p>${isSignup
              ? 'Thanks for signing up for <strong>JobScope</strong>! Use the OTP below to verify your email address and activate your account.'
              : 'Someone requested a login to your <strong>JobScope</strong> account. Use the OTP below to confirm it was you.'
            }</p>
            <div class="otp-box">
              <div class="otp">${otp}</div>
              <div class="expiry">⏱ Expires in 10 minutes</div>
            </div>
            <div class="warning">
              ⚠️ Never share this OTP with anyone. JobScope will never ask for your OTP.
            </div>
          </div>
          <div class="footer">
            <p>© ${new Date().getFullYear()} JobScope. If you didn't request this, please ignore this email.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  await transporter.sendMail(mailOptions);
};

/**
 * Sends a daily job recommendations email to a user.
 * @param {string} to - Recipient email
 * @param {string} userName - User's name
 * @param {Array} jobs - Array of top job objects { title, company, location, url }
 */
const sendJobAlertEmail = async (to, userName, jobs) => {
  const transporter = createTransporter();

  const jobRows = jobs
    .slice(0, 5)
    .map(
      (job, i) => `
      <div style="background:rgba(108,99,255,0.08);border:1px solid rgba(108,99,255,0.2);border-radius:10px;padding:16px;margin-bottom:12px;">
        <div style="color:#a78bfa;font-size:13px;margin-bottom:4px;">#${i + 1} Match</div>
        <div style="color:#e2e8f0;font-size:16px;font-weight:600;">${job.title}</div>
        <div style="color:#718096;font-size:14px;margin-top:4px;">${job.company} · ${job.location}</div>
        ${job.salary?.display && job.salary.display !== 'Not Disclosed'
          ? `<div style="color:#68d391;font-size:13px;margin-top:6px;">💰 ${job.salary.display}</div>`
          : ''}
        ${job.url ? `<a href="${job.url}" style="display:inline-block;margin-top:10px;padding:6px 14px;background:#6c63ff;color:white;text-decoration:none;border-radius:6px;font-size:13px;">View Job →</a>` : ''}
      </div>
    `
    )
    .join('');

  const mailOptions = {
    from: `"JobScope Daily Digest" <${process.env.EMAIL_USER}>`,
    to,
    subject: `🎯 Your Daily Job Matches — ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="UTF-8" /></head>
      <body style="font-family:'Segoe UI',Arial,sans-serif;background:#0f0f1a;margin:0;padding:0;">
        <div style="max-width:560px;margin:40px auto;background:linear-gradient(135deg,#1a1a2e,#16213e);border-radius:16px;border:1px solid rgba(255,255,255,0.08);">
          <div style="background:linear-gradient(135deg,#6c63ff,#a855f7);padding:28px 32px;border-radius:16px 16px 0 0;">
            <h1 style="color:white;margin:0;font-size:24px;">🎯 JobScope Daily Digest</h1>
            <p style="color:rgba(255,255,255,0.85);margin:8px 0 0;font-size:14px;">Your personalized job matches for today</p>
          </div>
          <div style="padding:32px;">
            <p style="color:#a0aec0;font-size:15px;">Hi <strong style="color:#e2e8f0;">${userName}</strong>,</p>
            <p style="color:#a0aec0;font-size:15px;">Here are your top job matches based on your resume skills:</p>
            ${jobRows}
            <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/jobs" style="display:block;text-align:center;margin-top:24px;padding:14px;background:linear-gradient(135deg,#6c63ff,#a855f7);color:white;text-decoration:none;border-radius:10px;font-size:15px;font-weight:600;">View All Recommendations →</a>
          </div>
          <div style="padding:16px 32px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
            <p style="color:#4a5568;font-size:12px;">© ${new Date().getFullYear()} JobScope. <a href="${process.env.CLIENT_URL}/settings" style="color:#6c63ff;">Manage preferences</a></p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendOTPEmail, sendJobAlertEmail };
