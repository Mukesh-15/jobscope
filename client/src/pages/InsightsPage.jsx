import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '../api/axiosConfig';
import { SkillsChart, LocationChart, JobTypeChart, ExperienceChart } from '../components/charts/Charts';
import './InsightsPage.css';

const InsightsPage = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const res = await api.get('/insights');
        setInsights(res.data.data);
      } catch {
        toast.error('Failed to load market insights.');
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, []);

  const salaryBucketLabel = (id) => {
    const labels = {
      0: '₹0–3L', 300000: '₹3–6L', 600000: '₹6–9L', 900000: '₹9–12L',
      1200000: '₹12–18L', 1800000: '₹18–24L', 2400000: '₹24–36L', Other: '₹36L+',
    };
    return labels[id] || id;
  };

  return (
    <main className="page-content animate-fade-in">
      <div className="page-header">
        <h1><ion-icon name="trending-up-outline" class="page-title-icon" /> Market Insights</h1>
        <p>Explore job market trends, salary distributions, and in-demand skills.</p>
      </div>

      {/* Summary cards */}
      <div className="insights-summary">
        <div className="card insight-stat">
          <div className="insight-stat-icon"><ion-icon name="briefcase-outline" /></div>
          <div>
            <div className="insight-stat-value">
              {loading ? '—' : insights?.summary?.totalJobs?.toLocaleString() || 0}
            </div>
            <div className="insight-stat-label">Active Jobs</div>
          </div>
        </div>
        <div className="card insight-stat">
          <div className="insight-stat-icon"><ion-icon name="business-outline" /></div>
          <div>
            <div className="insight-stat-value">
              {loading ? '—' : insights?.summary?.totalCompanies?.toLocaleString() || 0}
            </div>
            <div className="insight-stat-label">Companies Hiring</div>
          </div>
        </div>
        <div className="card insight-stat">
          <div className="insight-stat-icon"><ion-icon name="build-outline" /></div>
          <div>
            <div className="insight-stat-value">
              {loading ? '—' : insights?.topSkills?.length || 0}
            </div>
            <div className="insight-stat-label">Tracked Skills</div>
          </div>
        </div>
        <div className="card insight-stat">
          <div className="insight-stat-icon"><ion-icon name="location-outline" /></div>
          <div>
            <div className="insight-stat-value">
              {loading ? '—' : insights?.locationTrends?.length || 0}
            </div>
            <div className="insight-stat-label">Locations</div>
          </div>
        </div>
      </div>

      {/* Full charts */}
      <div className="insights-charts">
        {/* Top skills — full width */}
        <div className="card chart-full">
          <h2><ion-icon name="flame-outline" class="section-icon" /> Top 15 In-Demand Skills</h2>
          <p className="chart-subtitle">Skills most frequently required across all job listings</p>
          <div className="chart-container-lg">
            {loading ? (
              <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
            ) : (
              <SkillsChart data={insights?.topSkills} />
            )}
          </div>
        </div>

        {/* Row: Location + Job Types */}
        <div className="insights-row">
          <div className="card">
            <h2><ion-icon name="location-outline" class="section-icon" /> Jobs by Location</h2>
            <p className="chart-subtitle">Top hiring cities</p>
            <div className="chart-container-md">
              {loading ? (
                <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
              ) : (
                <LocationChart data={insights?.locationTrends} />
              )}
            </div>
          </div>

          <div className="card">
            <h2><ion-icon name="briefcase-outline" class="section-icon" /> Job Types</h2>
            <p className="chart-subtitle">Full-time, internship, contract split</p>
            <div className="chart-container-md" style={{ display: 'flex', alignItems: 'center' }}>
              {loading ? (
                <div className="skeleton" style={{ height: '100%', width: '100%', borderRadius: 8 }} />
              ) : (
                <JobTypeChart data={insights?.jobTypes} />
              )}
            </div>
          </div>
        </div>

        {/* Experience levels */}
        <div className="card">
          <h2><ion-icon name="school-outline" class="section-icon" /> Experience Level Distribution</h2>
          <p className="chart-subtitle">How many jobs require each experience level</p>
          <div className="chart-container-md">
            {loading ? (
              <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
            ) : (
              <ExperienceChart data={insights?.experienceLevels} />
            )}
          </div>
        </div>

        {/* Salary distribution table */}
        <div className="card">
          <h2><ion-icon name="cash-outline" class="section-icon" /> Salary Distribution</h2>
          <p className="chart-subtitle">Annual salary ranges (INR) across job listings</p>
          {loading ? (
            <div className="skeleton" style={{ height: 160, borderRadius: 8, marginTop: 16 }} />
          ) : (
            <div className="salary-table">
              {insights?.salaryDistribution?.map((bucket) => {
                const max = Math.max(...(insights.salaryDistribution.map((b) => b.count)));
                const pct = max > 0 ? (bucket.count / max) * 100 : 0;
                return (
                  <div key={bucket._id} className="salary-row">
                    <span className="salary-label">{salaryBucketLabel(bucket._id)}</span>
                    <div className="salary-bar-outer">
                      <div className="salary-bar-inner" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="salary-count">{bucket.count} jobs</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Source breakdown */}
        <div className="card">
          <h2><ion-icon name="globe-outline" class="section-icon" /> Data Sources</h2>
          <p className="chart-subtitle">Where job listings were collected from</p>
          <div className="source-grid">
            {loading
              ? [...Array(5)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 70, borderRadius: 10 }} />
                ))
              : insights?.sources?.map((s) => (
                  <div key={s.source} className="source-card">
                    <strong>{s.count}</strong>
                    <span>{s.source}</span>
                  </div>
                ))}
          </div>
        </div>
      </div>
    </main>
  );
};

export default InsightsPage;
