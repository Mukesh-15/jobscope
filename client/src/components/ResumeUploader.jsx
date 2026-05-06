import { useState, useRef, useCallback } from 'react';
import './ResumeUploader.css';

const ALLOWED_TYPES = ['application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const ALLOWED_EXTS = ['.pdf', '.doc', '.docx'];

const ResumeUploader = ({ onUpload, uploading }) => {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const fileRef = useRef();

  const validateFile = (f) => {
    const ext = '.' + f.name.split('.').pop().toLowerCase();
    if (!ALLOWED_TYPES.includes(f.type) && !ALLOWED_EXTS.includes(ext)) {
      return 'Only PDF, DOC, or DOCX files are allowed.';
    }
    if (f.size > 10 * 1024 * 1024) {
      return 'File size must be under 10MB.';
    }
    return null;
  };

  const handleFile = (f) => {
    const err = validateFile(f);
    if (err) { setError(err); setFile(null); return; }
    setError('');
    setFile(f);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const onDragOver = (e) => { e.preventDefault(); setDragOver(true); };
  const onDragLeave = () => setDragOver(false);

  const onFileChange = (e) => {
    const f = e.target.files[0];
    if (f) handleFile(f);
  };

  const handleUpload = () => {
    if (file && !uploading) onUpload(file);
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (name) => {
    const ext = name.split('.').pop().toLowerCase();
    if (ext === 'pdf') return 'document-outline';
    if (ext === 'doc' || ext === 'docx') return 'document-text-outline';
    return 'attach-outline';
  };

  return (
    <div className="resume-uploader">
      {/* Drop zone */}
      <div
        className={`drop-zone ${dragOver ? 'drag-over' : ''} ${file ? 'has-file' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !file && fileRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Drop zone for resume upload"
      >
        {!file ? (
          <div className="drop-zone-content">
            <ion-icon name="cloud-upload-outline" class="drop-icon animate-float" />
            <h3>Drop your resume here</h3>
            <p>or <span className="drop-link">browse files</span></p>
            <p className="drop-hint">Supports PDF, DOC, DOCX • Max 10MB</p>
          </div>
        ) : (
          <div className="file-preview">
            <ion-icon name={getFileIcon(file.name)} class="file-icon" />
            <div className="file-info">
              <strong>{file.name}</strong>
              <span>{formatSize(file.size)}</span>
            </div>
            <button
              className="file-remove"
              onClick={(e) => { e.stopPropagation(); setFile(null); }}
              aria-label="Remove file"
            >
              <ion-icon name="close-outline" />
            </button>
          </div>
        )}
      </div>

      {error && <p className="upload-error">{error}</p>}

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.doc,.docx"
        onChange={onFileChange}
        style={{ display: 'none' }}
        id="resume-file-input"
      />

      <button
        className="btn btn-primary btn-full btn-lg"
        onClick={handleUpload}
        disabled={!file || uploading}
        id="upload-resume-btn"
      >
        {uploading ? (
          <>
            <span className="spinner" />
            Analyzing Resume...
          </>
        ) : (
          <><ion-icon name="cloud-upload-outline" class="btn-icon" /> Upload & Analyze Resume</>
        )}
      </button>

      {uploading && (
        <div className="upload-progress">
          <div className="progress-bar">
            <div className="progress-fill" />
          </div>
          <p>Extracting skills and experience with AI...</p>
        </div>
      )}
    </div>
  );
};

export default ResumeUploader;
