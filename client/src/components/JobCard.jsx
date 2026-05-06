import { useState } from 'react';
import api from '../api/axiosConfig';
import { toast } from 'react-toastify';
import './JobCard.css';

const PORTAL_CONFIG = {
  linkedin:    { color: '#0A66C2', label: 'LinkedIn',    ionIcon: 'logo-linkedin'     },
  naukri:      { color: '#FF6700', label: 'Naukri',      ionIcon: 'briefcase-outline' },
  indeed:      { color: '#003A9B', label: 'Indeed',      ionIcon: 'search-outline'    },
  internshala: { color: '#00BCD4', label: 'Internshala', ionIcon: 'school-outline'    },
  remotive:    { color: '#7C3AED', label: 'Remotive',    ionIcon: 'globe-outline'     },
};

const recencyInfo = (dateStr) => {
  if (!dateStr) return null;
  try {
    const posted = new Date(dateStr);
    if (isNaN(posted.getTime())) return null;
    const days = Math.floor((Date.now() - posted.getTime()) / 86400000);
    if (days === 0) return { label: 'Posted today',      cls: 'recency-fresh',  icon: 'radio-button-on-outline' };
    if (days === 1) return { label: 'Posted yesterday',  cls: 'recency-fresh',  icon: 'radio-button-on-outline' };
    if (days < 7)  return { label: `${days} days ago`,   cls: 'recency-recent', icon: 'time-outline' };
    if (days < 14) return { label: `${Math.floor(days / 7)}w ago`, cls: 'recency-old', icon: 'time-outline' };
    if (days < 30) return { label: `${Math.floor(days / 7)}w ago`, cls: 'recency-stale', icon: 'alert-circle-outline' };
    return { label: `${Math.floor(days / 30)}mo ago`, cls: 'recency-stale', icon: 'alert-circle-outline' };
  } catch {
    return null;
  }
};

const JobCard = ({ job, onSaveToggle }) => {
  if (!job) return null;

  const [saving, setSaving]   = useState(false);
  const [isSaved, setIsSaved] = useState(job.isSaved || false);
  const [savedId, setSavedId] = useState(job.savedJobId || null);

  const matchPercent = job.score ? Math.round(job.score * 100) : null;
  const portal = PORTAL_CONFIG[job.source] || { color: '#6B7280', label: job.source || 'Job Board', ionIcon: 'briefcase-outline' };
  const recency = recencyInfo(job.postedAt);

  const getJobTypeIcon = (type) => ({
    'full-time':  'briefcase-outline',
    internship:   'school-outline',
    'part-time':  'time-outline',
    contract:     'document-text-outline',
    freelance:    'laptop-outline',
  }[type] || 'briefcase-outline');

  const matchBarColor = matchPercent > 70
    ? 'linear-gradient(90deg, #10b981, #34d399)'
    : matchPercent > 40
    ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
    : 'linear-gradient(90deg, #ef4444, #f87171)';

  const handleSaveToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setSaving(true);
    try {
      if (isSaved && savedId) {
        await api.delete(`/jobs/saved/${savedId}`);
        setIsSaved(false);
        setSavedId(null);
        toast.success('Removed from saved');
        if (onSaveToggle) onSaveToggle(job.url, false, null);
      } else {
        const res = await api.post('/jobs/save', { job });
        const newId = res.data.data?._id;
        setIsSaved(true);
        setSavedId(newId);
        toast.success('Job saved!');
        if (onSaveToggle) onSaveToggle(job.url, true, newId);
      }
    } catch (err) {
      if (err.response?.status === 409) { setIsSaved(true); toast.info('Already saved'); }
      else toast.error('Failed to save job');
    } finally {
      setSaving(false);
    }
  };

  const cardId = job.url
    ? `jc-${btoa(encodeURIComponent(job.url)).replace(/[^a-zA-Z0-9]/g, '').slice(0, 14)}`
    : `jc-${job.rank || Math.random().toString(36).slice(2, 8)}`;

  return (
    <article className="job-card card animate-fade-in" id={cardId}>
      {/* Portal accent top line */}
      <div className="card-accent-line" style={{ background: portal.color }} />

      {/* Top ribbon: rank / match score / portal badge */}
      <div className="card-ribbon">
        {job.rank && <span className="rank-badge">#{job.rank}</span>}

        {matchPercent !== null && (
          <div className="match-score">
            <div className="score-bar">
              <div className="score-bar-fill" style={{ width: `${matchPercent}%`, background: matchBarColor }} />
            </div>
            <span className="score-label">{matchPercent}% match</span>
          </div>
        )}

        <span
          className="portal-badge"
          style={{ background: `${portal.color}18`, color: portal.color, borderColor: `${portal.color}40` }}
        >
          <ion-icon name={portal.ionIcon} style={{ marginRight: '3px' }} />
          {portal.label}
        </span>
      </div>

      {/* Header: logo / title / company / save */}
      <div className="job-header">
        <div
          className="company-logo"
          style={{ background: `linear-gradient(135deg, ${portal.color}cc, ${portal.color}55)` }}
          aria-hidden="true"
        >
          {job.company?.charAt(0).toUpperCase() || '?'}
        </div>
        <div className="job-title-block">
          <h3 className="job-title" title={job.title}>{job.title}</h3>
          <p className="company-name">{job.company}</p>
        </div>
        <button
          className={`save-btn ${isSaved ? 'saved' : ''}`}
          onClick={handleSaveToggle}
          disabled={saving}
          title={isSaved ? 'Remove from saved' : 'Save job'}
          id={`save-${cardId}`}
          aria-label={isSaved ? 'Unsave job' : 'Save job'}
        >
          {saving
            ? <span className="spinner-xs" />
            : <ion-icon name={isSaved ? 'bookmark' : 'bookmark-outline'} />
          }
        </button>
      </div>

      {/* Meta row */}
      <div className="job-meta">
        <span className="meta-item">
          <ion-icon name="location-outline" class="meta-icon" />
          {job.location || 'Remote'}
        </span>
        <span className="meta-item">
          <ion-icon name={getJobTypeIcon(job.jobType)} class="meta-icon" />
          {job.jobType || 'Full-time'}
        </span>
        {job.experienceRequired > 0 && (
          <span className="meta-item">
            <ion-icon name="ribbon-outline" class="meta-icon" />
            {job.experienceRequired}+ yrs
          </span>
        )}
        {job.salary?.display && job.salary.display !== 'Not Disclosed' && (
          <span className="meta-item salary">
            <ion-icon name="cash-outline" class="meta-icon" />
            {job.salary.display}
          </span>
        )}
      </div>

      {/* Skills */}
      {job.skills?.length > 0 && (
        <div className="job-skills">
          {job.skills.slice(0, 5).map((skill) => (
            <span key={skill} className="skill-chip">{skill}</span>
          ))}
          {job.skills.length > 5 && (
            <span className="skill-chip more">+{job.skills.length - 5}</span>
          )}
        </div>
      )}

      {/* Description */}
      {job.description && (
        <p className="job-description">
          {job.description.slice(0, 150)}{job.description.length > 150 ? '…' : ''}
        </p>
      )}

      {/* Actions */}
      <div className="job-actions">
        {job.url ? (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
            id={`apply-${cardId}`}
          >
            <ion-icon name="open-outline" class="btn-icon" /> Apply Now
          </a>
        ) : (
          <button className="btn btn-primary btn-sm" disabled>
            <ion-icon name="open-outline" class="btn-icon" /> Apply Now
          </button>
        )}

        {recency && (
          <span className={`recency-label ${recency.cls}`}>
            <ion-icon name={recency.icon} />
            {recency.label}
          </span>
        )}
      </div>
    </article>
  );
};

export default JobCard;
