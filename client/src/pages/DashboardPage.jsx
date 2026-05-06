import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import { SkillsChart, LocationChart, JobTypeChart, ExperienceChart } from '../components/charts/Charts';
import './DashboardPage.css';

const DashboardPage = () => {
  const { user } = useAuth();
  const [insights, setInsights] = useState(null);
  const [recCount, setRecCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [insRes, recRes] = await Promise.all([
          api.get('/insights'),
          api.get('/recommendations?limit=1'),
        ]);
        setInsights(insRes.data.data);
        setRecCount(recRes.data.count);
      } catch (err) {
        toast.error('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const hasResume = user?.extractedSkills?.length > 0;
  const expLevel = user?.extractedExperience?.level;

  return (
    <main className="page-content animate-fade-in">
      {/* Welcome header */}
      <div className="dashboard-welcome">
        <div>
          <h1>
            Welcome back, <span className="text-gradient">{user?.name?.split(' ')[0] || 'there'}</span> <ion-icon name="hand-left-outline" style={{ fontSize: '1.1em', verticalAlign: 'middle' }} />
          </h1>
          <p>Here's your job market overview for today.</p>
        </div>
        {!hasResume && (
          <Link to="/upload" className="btn btn-primary">
            <ion-icon name="document-text-outline" class="btn-icon" /> Upload Resume to Start
          </Link>
        )}
      </div>

      {/* Stats row */}
      <div className="stats-row">
        <div className="stat-card card">
          <div className="stat-icon"><ion-icon name="briefcase-outline" /></div>
          <div>
            <div className="stat-value">
              {loading ? '—' : insights?.summary?.totalJobs || 0}
            </div>
            <div className="stat-label">Total Jobs</div>
          </div>
        </div>
        <div className="stat-card card">
          <div className="stat-icon"><ion-icon name="business-outline" /></div>
          <div>
            <div className="stat-value">
              {loading ? '—' : insights?.summary?.totalCompanies || 0}
            </div>
            <div className="stat-label">Companies</div>
          </div>
        </div>
        <div className="stat-card card">
          <div className="stat-icon"><ion-icon name="sparkles-outline" /></div>
          <div>
            <div className="stat-value">{loading ? '—' : recCount}</div>
            <div className="stat-label">Your Matches</div>
          </div>
        </div>
        <div className="stat-card card">
          <div className="stat-icon"><ion-icon name="flash-outline" /></div>
          <div>
            <div className="stat-value">{hasResume ? user.extractedSkills.length : '—'}</div>
            <div className="stat-label">Skills Found</div>
          </div>
        </div>
      </div>

      {/* Resume status alert */}
      {!hasResume && (
        <div className="dashboard-alert card">
          <span><ion-icon name="bulb-outline" /></span>
          <div>
            <strong>Get personalized recommendations</strong>
            <p>Upload your resume so our AI can match you with the best jobs.</p>
          </div>
          <Link to="/upload" className="btn btn-secondary btn-sm">Upload →</Link>
        </div>
      )}

      {/* User skills summary */}
      {hasResume && (
        <div className="card user-skills-card">
          <div className="flex-between" style={{ marginBottom: 'var(--space-md)' }}>
            <h3><ion-icon name="flash-outline" class="section-icon" /> Your Skills</h3>
            <span className="badge badge-primary">{expLevel || 'unknown'} level</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {user.extractedSkills.slice(0, 15).map((s) => (
              <span key={s} className="skill-chip">{s}</span>
            ))}
            {user.extractedSkills.length > 15 && (
              <span className="skill-chip more">+{user.extractedSkills.length - 15} more</span>
            )}
          </div>
        </div>
      )}

      {/* Charts grid */}
      <div className="charts-grid">
        <div className="chart-card card">
          <h3><ion-icon name="bar-chart-outline" class="section-icon" /> Top In-Demand Skills</h3>
          <div className="chart-container">
            {loading ? (
              <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
            ) : (
              <SkillsChart data={insights?.topSkills} />
            )}
          </div>
        </div>

        <div className="chart-card card">
          <h3><ion-icon name="location-outline" class="section-icon" /> Jobs by Location</h3>
          <div className="chart-container">
            {loading ? (
              <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
            ) : (
              <LocationChart data={insights?.locationTrends} />
            )}
          </div>
        </div>

        <div className="chart-card card">
          <h3><ion-icon name="school-outline" class="section-icon" /> Experience Distribution</h3>
          <div className="chart-container">
            {loading ? (
              <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
            ) : (
              <ExperienceChart data={insights?.experienceLevels} />
            )}
          </div>
        </div>

        <div className="chart-card card">
          <h3><ion-icon name="briefcase-outline" class="section-icon" /> Job Types</h3>
          <div className="chart-container">
            {loading ? (
              <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
            ) : (
              <JobTypeChart data={insights?.jobTypes} />
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="actions-row">
          <Link to="/jobs" className="action-card card" id="view-jobs-link">
            <ion-icon name="search-outline" />
            <div>
              <strong>View Recommendations</strong>
              <p>See your personalized job matches</p>
            </div>
          </Link>
          <Link to="/upload" className="action-card card" id="upload-resume-link">
            <ion-icon name="document-text-outline" />
            <div>
              <strong>Update Resume</strong>
              <p>Re-upload to refresh your skills</p>
            </div>
          </Link>
          <Link to="/insights" className="action-card card" id="view-insights-link">
            <ion-icon name="trending-up-outline" />
            <div>
              <strong>Market Insights</strong>
              <p>Explore salary & skill trends</p>
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
};

export default DashboardPage;
