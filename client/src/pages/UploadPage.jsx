import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import ResumeUploader from '../components/ResumeUploader';
import './UploadPage.css';

const UploadPage = () => {
  const { user, updateUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [resumeData, setResumeData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load existing resume data on mount
  useEffect(() => {
    const fetchResumeData = async () => {
      try {
        const res = await api.get('/resume/data');
        if (res.data.data.hasResume) {
          setResumeData(res.data.data);
        }
      } catch {
        // No resume yet
      } finally {
        setLoading(false);
      }
    };
    fetchResumeData();
  }, []);

  const handleUpload = async (file) => {
    setUploading(true);
    const formData = new FormData();
    formData.append('resume', file);
    try {
      const res = await api.post('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const data = res.data.data;
      setResumeData(data);
      updateUser({ extractedSkills: data.skills, extractedExperience: data.experience });
      toast.success(`Resume analyzed! Found ${data.skills.length} skills.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const getLevelColor = (level) => {
    const map = {
      fresher: 'var(--color-success)',
      junior: 'var(--color-info)',
      mid: 'var(--color-primary-light)',
      senior: 'var(--color-warning)',
      lead: 'var(--color-accent-light)',
    };
    return map[level] || 'var(--text-muted)';
  };

  return (
    <main className="page-content animate-fade-in">
      {/* Page header */}
      <div className="page-header">
        <h1><ion-icon name="document-text-outline" class="page-title-icon" /> Upload Resume</h1>
        <p>Upload your resume to extract skills and get personalized job recommendations.</p>
      </div>

      <div className="upload-layout">
        {/* Upload section */}
        <div className="upload-section card">
          <h3>Your Resume</h3>
          {resumeData?.fileName && (
            <div className="current-resume">
              <ion-icon name="attach-outline" />
              <div>
                <strong>Current: {resumeData.fileName}</strong>
                <p>Upload a new file to replace it</p>
              </div>
            </div>
          )}
          <ResumeUploader onUpload={handleUpload} uploading={uploading} />
        </div>

        {/* Extracted data section */}
        <div className="extracted-section">
          {loading ? (
            <div className="card" style={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div className="loading-spinner" />
            </div>
          ) : resumeData ? (
            <>
              {/* Experience card */}
              <div className="card extracted-card animate-slide-up">
                <div className="extracted-header">
                  <h3><ion-icon name="school-outline" class="section-icon" /> Experience Summary</h3>
                </div>
                <div className="experience-grid">
                  <div className="exp-stat">
                    <span className="exp-number">{resumeData.experience?.years || 0}</span>
                    <span className="exp-label">Years</span>
                  </div>
                  <div className="exp-stat">
                    <span className="exp-number" style={{ color: getLevelColor(resumeData.experience?.level) }}>
                      {resumeData.experience?.level || 'N/A'}
                    </span>
                    <span className="exp-label">Level</span>
                  </div>
                  <div className="exp-stat">
                    <span className="exp-number">{resumeData.skills?.length || 0}</span>
                    <span className="exp-label">Skills</span>
                  </div>
                </div>
                {resumeData.experience?.roles?.length > 0 && (
                  <div style={{ marginTop: 'var(--space-md)' }}>
                    <p className="form-label">Detected Roles</p>
                    <div className="skills-grid" style={{ marginTop: 8 }}>
                      {resumeData.experience.roles.map((r) => (
                        <span key={r} className="skill-chip">{r}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Skills card */}
              <div className="card extracted-card animate-slide-up" style={{ animationDelay: '0.1s' }}>
                <div className="extracted-header">
                  <h3><ion-icon name="flash-outline" class="section-icon" /> Extracted Skills</h3>
                  <span className="badge badge-primary">{resumeData.skills?.length} found</span>
                </div>
                <div className="skills-grid">
                  {resumeData.skills?.length > 0 ? (
                    resumeData.skills.map((skill) => (
                      <span key={skill} className="skill-chip">{skill}</span>
                    ))
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      No skills detected. Make sure your resume contains technical skills.
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="card empty-state">
              <ion-icon name="search-outline" class="empty-icon" />
              <h3>No resume uploaded yet</h3>
              <p>Upload your resume to see extracted skills and experience here.</p>
            </div>
          )}
        </div>
      </div>

      {resumeData && (
        <div className="upload-tip card" style={{ marginTop: 'var(--space-lg)' }}>
          <ion-icon name="bulb-outline" />
          <p>
            Skills extracted successfully! Go to <strong>Jobs</strong> page to see your personalized recommendations,
            or click <strong>"Recommend More Jobs"</strong> to trigger a fresh analysis.
          </p>
        </div>
      )}
    </main>
  );
};

export default UploadPage;
