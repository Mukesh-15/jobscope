import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import JobCard from '../components/JobCard';
import './JobsPage.css';

const PORTAL_META = {
  linkedin:    { label: 'LinkedIn',    ionIcon: 'logo-linkedin',     color: '#0A66C2' },
  naukri:      { label: 'Naukri',      ionIcon: 'briefcase-outline', color: '#FF6700' },
  indeed:      { label: 'Indeed',      ionIcon: 'search-outline',    color: '#003A9B' },
  internshala: { label: 'Internshala', ionIcon: 'school-outline',    color: '#00BCD4' },
  remotive:    { label: 'Remotive',    ionIcon: 'globe-outline',     color: '#7C3AED' },
};

const JobsPage = () => {
  const { user } = useAuth();

  const [jobs, setJobs]                   = useState([]);
  const [savedJobs, setSavedJobs]         = useState([]);
  const [loading, setLoading]             = useState(false);
  const [loadingSaved, setLoadingSaved]   = useState(false);
  const [hasFetched, setHasFetched]       = useState(false);

  const [scraping, setScraping]           = useState(false);
  const [portalSummary, setPortalSummary] = useState(null);
  const [scrapingPhase, setScrapingPhase] = useState('');

  const [activeTab, setActiveTab]         = useState('jobs');
  const [filter, setFilter]               = useState('all');
  const [searchQuery, setSearchQuery]     = useState('');

  const hasResume = user?.extractedSkills?.length > 0;

  // ── Load saved jobs on mount ──────────────────────────────────────────────
  const fetchSavedJobs = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const res = await api.get('/jobs/saved');
      setSavedJobs(res.data.data || []);
    } catch {
      // silently fail
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  useEffect(() => { fetchSavedJobs(); }, [fetchSavedJobs]);

  // ── Fetch fresh jobs ──────────────────────────────────────────────────────
  const handleFetchJobs = useCallback(async () => {
    if (!hasResume) {
      toast.warning('Please upload your resume first!');
      return;
    }

    setScraping(true);
    setLoading(true);
    setPortalSummary(null);
    setScrapingPhase('scraping');
    setJobs([]);

    try {
      const phaseTimer = setTimeout(() => setScrapingPhase('ranking'), 10000);
      const res = await api.post('/recommendations/refresh', {}, { timeout: 160000 });
      clearTimeout(phaseTimer);

      if (res.data.success) {
        const fetched = res.data.data || [];
        setJobs(fetched);
        setPortalSummary(res.data.portal_summary || null);
        setHasFetched(true);
        setScrapingPhase('done');

        const activePortals = Object.values(res.data.portal_summary || {})
          .filter(p => p.count > 0).length;

        if (fetched.length > 0) {
          toast.success(`Found ${fetched.length} jobs from ${activePortals} portals!`);
        } else {
          toast.info('No jobs found right now. Try again in a moment.');
        }
      }
    } catch (err) {
      setScrapingPhase('');
      toast.error(err.response?.data?.message || 'Failed to fetch jobs. Please try again.');
    } finally {
      setScraping(false);
      setLoading(false);
    }
  }, [hasResume]);

  // ── Save toggle callback ──────────────────────────────────────────────────
  const handleSaveToggle = useCallback((url, isSaved, savedId) => {
    setJobs(prev => prev.map(j =>
      j.url === url ? { ...j, isSaved, savedJobId: savedId } : j
    ));
    fetchSavedJobs();
  }, [fetchSavedJobs]);

  // ── Filter jobs ───────────────────────────────────────────────────────────
  const filteredJobs = jobs.filter(job => {
    if (filter !== 'all' && job.source !== filter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        job.title?.toLowerCase().includes(q) ||
        job.company?.toLowerCase().includes(q) ||
        job.location?.toLowerCase().includes(q) ||
        job.skills?.some(s => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const sourceCounts = {};
  jobs.forEach(j => { sourceCounts[j.source] = (sourceCounts[j.source] || 0) + 1; });

  // ── Scraping progress ─────────────────────────────────────────────────────
  const renderScrapingProgress = () => {
    if (!scraping && !portalSummary) return null;

    return (
      <div className="scraping-progress card">
        <div className="scraping-header">
          {scraping ? (
            <>
              <span className="scraping-spinner" />
              <span className="scraping-title">
                {scrapingPhase === 'scraping' && 'Scraping job portals with your resume keywords...'}
                {scrapingPhase === 'ranking'  && 'AI ranking jobs by skill match...'}
              </span>
            </>
          ) : (
            <>
              <ion-icon name="checkmark-circle-outline" class="scraping-done-icon" />
              <span className="scraping-title">Scrape complete</span>
            </>
          )}
        </div>

        <div className="portal-status-grid">
          {Object.entries(PORTAL_META).map(([key, meta]) => {
            const info   = portalSummary?.[key];
            const status = scraping && !info ? 'pending'
              : info?.status === 'ok'    ? 'ok'
              : info?.status === 'error' ? 'error'
              : 'pending';
            const count = info?.count || 0;

            return (
              <div key={key} className={`portal-status-item status-${status}`}>
                <ion-icon name={meta.ionIcon} style={{ color: meta.color, fontSize: '1.3rem' }} />
                <span className="portal-name" style={{ color: meta.color }}>{meta.label}</span>
                <span className="portal-count">
                  {status === 'pending' && <span className="dot-pulse" />}
                  {status === 'ok'      && `${count} jobs`}
                  {status === 'error'   && (
                    <span className="portal-error">
                      <ion-icon name="warning-outline" /> blocked
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ── Saved Jobs tab ────────────────────────────────────────────────────────
  const renderSavedJobs = () => {
    if (loadingSaved) {
      return (
        <div className="jobs-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card job-skeleton">
              <div className="skeleton" style={{ height: 16, width: '60%', marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 24, width: '80%', marginBottom: 8 }} />
              <div className="skeleton" style={{ height: 14, width: '40%', marginBottom: 16 }} />
            </div>
          ))}
        </div>
      );
    }

    if (savedJobs.length === 0) {
      return (
        <div className="empty-state">
          <ion-icon name="bookmark-outline" class="empty-icon" />
          <h3>No saved jobs yet</h3>
          <p>Click the bookmark icon on any job to save it here.</p>
          <button className="btn btn-primary" onClick={() => setActiveTab('jobs')}>
            <ion-icon name="briefcase-outline" class="btn-icon" /> Browse Jobs
          </button>
        </div>
      );
    }

    return (
      <div className="jobs-grid">
        {savedJobs.map((saved) => (
          <JobCard
            key={saved._id}
            job={{ ...saved.job, isSaved: true, savedJobId: saved._id }}
            onSaveToggle={(url, isSaved) => {
              if (!isSaved) setSavedJobs(prev => prev.filter(s => s.job.url !== url));
              handleSaveToggle(url, isSaved, null);
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <main className="page-content animate-fade-in">
      {/* Header */}
      <div className="jobs-header">
        <div>
          <h1>
            <ion-icon name="briefcase-outline" class="page-title-icon" />
            {activeTab === 'jobs' ? 'Job Recommendations' : 'Saved Jobs'}
          </h1>
          <p>
            {hasResume
              ? `Live jobs matched to your ${user.extractedSkills.length} resume skills`
              : 'Upload your resume to get personalized job recommendations'}
          </p>
        </div>

        {activeTab === 'jobs' && (
          <button
            className={`btn btn-primary fetch-btn ${scraping ? 'loading' : ''}`}
            onClick={handleFetchJobs}
            disabled={scraping}
            id="fetch-jobs-btn"
          >
            {scraping ? (
              <><span className="spinner" /> Scraping portals...</>
            ) : (
              <><ion-icon name="search-outline" class="btn-icon" /> Fetch Real Jobs</>
            )}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="page-tabs">
        <button
          className={`page-tab ${activeTab === 'jobs' ? 'active' : ''}`}
          onClick={() => setActiveTab('jobs')}
          id="tab-jobs"
        >
          <ion-icon name="briefcase-outline" />
          Jobs
          {jobs.length > 0 && <span className="tab-count">{jobs.length}</span>}
        </button>
        <button
          className={`page-tab ${activeTab === 'saved' ? 'active' : ''}`}
          onClick={() => setActiveTab('saved')}
          id="tab-saved"
        >
          <ion-icon name="bookmark-outline" />
          Saved
          {savedJobs.length > 0 && <span className="tab-count">{savedJobs.length}</span>}
        </button>
      </div>

      {/* No resume warning */}
      {!hasResume && (
        <div className="no-resume-banner card">
          <ion-icon name="hardware-chip-outline" />
          <div>
            <strong>Upload your resume for personalized matches</strong>
            <p>
              We extract your skills and search 5 job portals in parallel.{' '}
              <Link to="/upload">Upload resume →</Link>
            </p>
          </div>
        </div>
      )}

      {/* Jobs Tab */}
      {activeTab === 'jobs' && (
        <>
          {renderScrapingProgress()}

          {/* Toolbar */}
          {jobs.length > 0 && !scraping && (
            <>
              <div className="jobs-toolbar">
                <div className="jobs-stats">
                  <div className="stat-pill">
                    <ion-icon name="sparkles-outline" /> {jobs.length} Jobs Found
                  </div>
                  <div className="stat-pill">
                    <ion-icon name="bookmark-outline" /> {jobs.filter(j => j.isSaved).length} Saved
                  </div>
                  {portalSummary && (
                    <div className="stat-pill">
                      <ion-icon name="globe-outline" />
                      {Object.values(portalSummary).filter(p => p.count > 0).length} Portals
                    </div>
                  )}
                </div>

                <div className="search-bar-wrapper">
                  <ion-icon name="search-outline" class="search-icon" />
                  <input
                    type="text"
                    className="search-bar"
                    placeholder="Search title, company, skills..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    id="job-search-input"
                  />
                  {searchQuery && (
                    <button className="search-clear" onClick={() => setSearchQuery('')}>
                      <ion-icon name="close-circle-outline" />
                    </button>
                  )}
                </div>
              </div>

              {/* Source filter pills */}
              <div className="source-filters">
                <button
                  className={`source-pill ${filter === 'all' ? 'active' : ''}`}
                  onClick={() => setFilter('all')}
                >
                  <ion-icon name="apps-outline" /> All ({jobs.length})
                </button>
                {Object.entries(sourceCounts).map(([source, count]) => {
                  const meta = PORTAL_META[source] || { label: source, ionIcon: 'briefcase-outline', color: '#6B7280' };
                  return (
                    <button
                      key={source}
                      className={`source-pill ${filter === source ? 'active' : ''}`}
                      style={filter === source ? {
                        background:   `${meta.color}22`,
                        borderColor:  meta.color,
                        color:        meta.color,
                      } : {}}
                      onClick={() => setFilter(filter === source ? 'all' : source)}
                    >
                      <ion-icon name={meta.ionIcon} /> {meta.label} ({count})
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Grid */}
          {loading ? (
            <div className="jobs-grid">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="card job-skeleton">
                  <div className="skeleton" style={{ height: 16, width: '60%', marginBottom: 12 }} />
                  <div className="skeleton" style={{ height: 24, width: '80%', marginBottom: 8 }} />
                  <div className="skeleton" style={{ height: 14, width: '40%', marginBottom: 16 }} />
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[70, 80, 60].map((w, j) => (
                      <div key={j} className="skeleton" style={{ height: 24, width: w, borderRadius: 20 }} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : filteredJobs.length > 0 ? (
            <div className="jobs-grid">
              {filteredJobs.map((job, idx) => (
                <JobCard key={job.url || idx} job={job} onSaveToggle={handleSaveToggle} />
              ))}
            </div>
          ) : !hasFetched ? (
            <div className="empty-state hero-empty">
              <div className="empty-icon-wrapper">
                <ion-icon name="search-outline" class="hero-empty-icon" />
              </div>
              <h3>Ready to find your perfect job?</h3>
              <p>
                {hasResume
                  ? `We'll search LinkedIn, Naukri, Indeed, Internshala and Remotive for "${user.extractedSkills.slice(0, 3).join(', ')}" jobs — up to 40 matches.`
                  : 'Upload your resume first, then click Fetch Real Jobs.'}
              </p>
              {hasResume && (
                <button className="btn btn-primary btn-lg" onClick={handleFetchJobs} disabled={scraping}>
                  <ion-icon name="rocket-outline" class="btn-icon" /> Fetch Real Jobs Now
                </button>
              )}
              <div className="portal-preview">
                {Object.entries(PORTAL_META).map(([key, meta]) => (
                  <span
                    key={key}
                    className="portal-preview-item"
                    style={{ color: meta.color, borderColor: `${meta.color}44` }}
                  >
                    <ion-icon name={meta.ionIcon} /> {meta.label}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <ion-icon name="search-outline" class="empty-icon" />
              <h3>No jobs match your filters</h3>
              <p>Try adjusting the portal filter or clearing the search.</p>
              <button className="btn btn-ghost" onClick={() => { setFilter('all'); setSearchQuery(''); }}>
                <ion-icon name="refresh-outline" class="btn-icon" /> Clear filters
              </button>
            </div>
          )}
        </>
      )}

      {/* Saved Tab */}
      {activeTab === 'saved' && renderSavedJobs()}
    </main>
  );
};

export default JobsPage;
