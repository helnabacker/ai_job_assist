import { useState, useRef, useEffect, useCallback } from 'react';
import './index.css';
import { 
  analyzeApplication, 
  fetchApplications, 
  addApplication, 
  updateApplicationStatus, 
  deleteApplication 
} from './api/analyze.js';
import AuthForms from './AuthForms.jsx';

/* ─────────────────────────────────────────────────────────────
   SCORE GAUGE COMPONENT
───────────────────────────────────────────────────────────── */
function ScoreGauge({ score, color }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeColor =
    color === 'green'  ? '#22c55e' :
    color === 'yellow' ? '#eab308' :
    color === 'orange' ? '#f97316' : '#ef4444';

  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="score-gauge-wrap">
      <div style={{ width: 120, height: 120, position: 'relative' }}>
        <svg width="120" height="120" className="gauge-svg">
          <circle className="gauge-track" cx="60" cy="60" r={radius} />
          <circle
            className="gauge-fill"
            cx="60" cy="60" r={radius}
            stroke={strokeColor}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)' }}
          />
        </svg>
        <div className="gauge-center-text">
          <span className="gauge-score" style={{ color: strokeColor }}>{score}</span>
          <span className="gauge-pct">%</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   LOADING ANIMATION
───────────────────────────────────────────────────────────── */
const STEPS = [
  'Parsing resume...',
  'Analyzing job description...',
  'Calculating ATS score...',
  'Generating AI content...',
  'Finalizing results...',
];

function LoadingState() {
  const [activeStep, setActiveStep] = useState(0);
  const [doneSteps, setDoneSteps] = useState([]);

  useEffect(() => {
    const intervals = STEPS.map((_, i) =>
      setTimeout(() => {
        setActiveStep(i);
        if (i > 0) setDoneSteps(prev => [...prev, i - 1]);
      }, i * 900)
    );
    return () => intervals.forEach(clearTimeout);
  }, []);

  return (
    <div className="loading-overlay">
      <div className="loading-spinner" />
      <p style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: 15 }}>
        Analyzing your application...
      </p>
      <div className="loading-steps">
        {STEPS.map((step, i) => {
          const isDone = doneSteps.includes(i);
          const isActive = activeStep === i && !isDone;
          return (
            <div
              key={i}
              className={`loading-step ${isDone ? 'done' : isActive ? 'active' : ''}`}
            >
              <div className="step-dot">
                {isDone ? '✓' : i + 1}
              </div>
              {step}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   SKILLS PANEL
───────────────────────────────────────────────────────────── */
function SkillsPanel({ strengths, missingSkills, missingKeywords, detectedSkills, scoreBreakdown }) {
  const requiredMissing = scoreBreakdown?.missingRequired || [];
  const optionalMissing = scoreBreakdown?.missingOptional || [];

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <span className="panel-icon">⚡</span>
          Skills Analysis
        </div>
        <span className="panel-count">
          {strengths.length} matched / {(requiredMissing.length + optionalMissing.length)} missing
        </span>
      </div>
      <div className="panel-body">
        <div className="skills-legend">
          <div className="legend-item"><div className="legend-dot" style={{background:'#22c55e'}} /> Matched</div>
          <div className="legend-item"><div className="legend-dot" style={{background:'#ef4444'}} /> Required Missing</div>
          <div className="legend-item"><div className="legend-dot" style={{background:'#eab308'}} /> Optional Missing</div>
          <div className="legend-item"><div className="legend-dot" style={{background:'#a855f7'}} /> Add to Resume</div>
        </div>

        {strengths.length > 0 && (
          <div className="mt-8">
            <div style={{fontSize:11, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:8}}>
              ✅ Your Strengths
            </div>
            <div className="skills-grid">
              {strengths.map((s, i) => (
                <span key={i} className="skill-chip strength">{s}</span>
              ))}
            </div>
          </div>
        )}

        {requiredMissing.length > 0 && (
          <div className="mt-12">
            <div style={{fontSize:11, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:8}}>
              ❌ Critical Missing Skills
            </div>
            <div className="skills-grid">
              {requiredMissing.map((s, i) => (
                <span key={i} className="skill-chip missing">{s}</span>
              ))}
            </div>
          </div>
        )}

        {optionalMissing.length > 0 && (
          <div className="mt-12">
            <div style={{fontSize:11, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:8}}>
              ⚠️ Optional Skills to Add
            </div>
            <div className="skills-grid">
              {optionalMissing.map((s, i) => (
                <span key={i} className="skill-chip optional-missing">{s}</span>
              ))}
            </div>
          </div>
        )}

        {missingKeywords?.length > 0 && (
          <div className="mt-12">
            <div style={{fontSize:11, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:8}}>
              🔑 Keywords to Add to Resume
            </div>
            <div className="skills-grid">
              {missingKeywords.map((k, i) => (
                <span key={i} className="skill-chip keyword">{k}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   COVER LETTER PANEL
───────────────────────────────────────────────────────────── */
function CoverLetterPanel({ coverLetter }) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const handleCopy = () => {
    navigator.clipboard.writeText(coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([coverLetter], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cover-letter.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="panel results-grid-full">
      <div className="panel-header">
        <div className="panel-title">
          <span className="panel-icon">📝</span>
          Personalized Cover Letter
        </div>
        <button className="collapse-toggle" onClick={() => setExpanded(!expanded)}>
          <span className={`chevron ${expanded ? 'open' : ''}`}>▼</span>
        </button>
      </div>
      {expanded && (
        <div className="panel-body">
          <p className="cover-letter-text">{coverLetter}</p>
          <div className="cover-letter-actions">
            <button className="action-btn primary" onClick={handleCopy}>
              {copied ? '✓ Copied!' : '📋 Copy'}
            </button>
            <button className="action-btn" onClick={handleDownload}>
              💾 Download .txt
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   SUGGESTIONS PANEL (Before / After)
───────────────────────────────────────────────────────────── */
function SuggestionsPanel({ suggestions }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <span className="panel-icon">✨</span>
          Resume Improvements
        </div>
        <span className="panel-count">{suggestions.length} suggestion{suggestions.length !== 1 ? 's' : ''}</span>
      </div>
      <div className="panel-body">
        {suggestions.map((s, i) => (
          <div key={i} className="suggestion-item">
            <div className="suggestion-header before">
              <span className="suggestion-label-icon">✗</span>
              Before
            </div>
            <p className="suggestion-text" style={{ color: 'var(--red)', opacity: 0.85 }}>
              {s.original}
            </p>
            <div className="suggestion-header after">
              <span>✓</span>
              After
            </div>
            <p className="suggestion-text" style={{ color: 'var(--green)' }}>
              {s.improved}
            </p>
            <div className="suggestion-reason">
              💡 {s.reason}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   TAILORED RESUME PANEL
───────────────────────────────────────────────────────────── */
function TailoredResumePanel({ content }) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tailored-resume.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="panel results-grid-full" style={{ marginBottom: 16 }}>
      <div className="panel-header">
        <div className="panel-title">
          <span className="panel-icon">✨</span>
          Full Tailored Resume
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="reset-btn" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Collapse' : 'Expand View'}
          </button>
        </div>
      </div>
      <div className="panel-body">
        <div className={`tailored-resume-container ${expanded ? 'expanded' : ''}`}>
          <pre className="tailored-resume-text">{content}</pre>
          <div className="tailored-resume-overlay">
            <button className="action-btn primary" onClick={handleCopy}>
              {copied ? '✓ Copied' : '📋 Copy Full Text'}
            </button>
            <button className="action-btn" onClick={handleDownload}>
              💾 Download .txt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   TIPS PANEL
───────────────────────────────────────────────────────────── */
function TipsPanel({ tips }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">
          <span className="panel-icon">🎯</span>
          Action Items
        </div>
      </div>
      <div className="panel-body">
        <div className="tips-list">
          {tips.map((tip, i) => (
            <div key={i} className="tip-item">
              <div className="tip-num">{i + 1}</div>
              {tip}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   APPLICATION TRACKER
───────────────────────────────────────────────────────────── */
const STATUS_OPTIONS = ['saved', 'applied', 'interview', 'offer', 'rejected'];
const STATUS_LABELS = { saved: '🔖 Saved', applied: '📤 Applied', interview: '🎤 Interview', offer: '🎉 Offer', rejected: '❌ Rejected' };

function ApplicationTracker({ token }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    company: '', role: '', status: 'applied',
    date: new Date().toISOString().slice(0, 10)
  });

  // Load all applications from DB on mount
  useEffect(() => {
    if (!token) return;
    fetchApplications(token)
      .then(setJobs)
      .catch(() => setError('Could not load applications.'))
      .finally(() => setLoading(false));
  }, [token]);

  const addJob = async () => {
    if (!form.company.trim() || !form.role.trim()) return;
    setSaving(true);
    setError('');
    try {
      const newJob = await addApplication(form, token);
      setJobs(prev => [newJob, ...prev]);
      setForm({ company: '', role: '', status: 'applied', date: new Date().toISOString().slice(0, 10) });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteJob = async (id) => {
    try {
      await deleteApplication(id, token);
      setJobs(prev => prev.filter(j => j.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const updated = await updateApplicationStatus(id, status, token);
      setJobs(prev => prev.map(j => j.id === id ? updated : j));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="tracker-section">
      <div className="section-label">📊 Application Tracker</div>

      {error && (
        <div className="error-card" style={{ marginBottom: 12 }}>
          <div className="error-card-icon">⚠️</div>
          <div className="error-card-msg"><strong>Error: </strong>{error}</div>
        </div>
      )}

      {/* Add row */}
      <div className="tracker-add-row">
        <input
          className="tracker-input"
          placeholder="Company name"
          value={form.company}
          onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
          onKeyDown={e => e.key === 'Enter' && addJob()}
        />
        <input
          className="tracker-input"
          placeholder="Job title / Role"
          value={form.role}
          onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
          onKeyDown={e => e.key === 'Enter' && addJob()}
        />
        <select
          className="tracker-select"
          value={form.status}
          onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
        >
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <input
          className="tracker-input"
          type="date"
          value={form.date}
          onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
          style={{ maxWidth: 140 }}
        />
        <button className="tracker-add-btn" onClick={addJob} disabled={saving}>
          {saving ? '...' : '＋ Add'}
        </button>
      </div>

      <div className="panel">
        {loading ? (
          <div className="tracker-empty">
            <div className="tracker-empty-icon">⏳</div>
            Loading applications...
          </div>
        ) : jobs.length === 0 ? (
          <div className="tracker-empty">
            <div className="tracker-empty-icon">📋</div>
            No applications tracked yet. Add your first one above!
          </div>
        ) : (
          <table className="tracker-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Date</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {jobs.map(job => (
                <tr key={job.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{job.company}</td>
                  <td>{job.role}</td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    {job.date ? String(job.date).slice(0, 10) : ''}
                  </td>
                  <td>
                    <span className={`status-pill ${job.status}`}>
                      <select
                        className="status-select-inline"
                        value={job.status}
                        onChange={e => updateStatus(job.id, e.target.value)}
                        style={{ background: 'transparent', border: 'none', color: 'inherit', fontWeight: 600, fontSize: 11, cursor: 'pointer' }}
                      >
                        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                      </select>
                    </span>
                  </td>
                  <td>
                    <button
                      className="tracker-delete-btn"
                      onClick={() => deleteJob(job.id)}
                      title="Delete"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Stats */}
      {jobs.length > 0 && (
        <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
          {STATUS_OPTIONS.filter(s => s !== 'saved').map(s => {
            const count = jobs.filter(j => j.status === s).length;
            if (!count) return null;
            return (
              <div key={s} className={`status-pill ${s}`} style={{ fontSize: 12, padding: '4px 12px' }}>
                {STATUS_LABELS[s].split(' ')[0]} {count} {s}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   RESULTS DASHBOARD
───────────────────────────────────────────────────────────── */
function ResultsDashboard({ data, onReset }) {
  const scoreColor =
    data.matchScore >= 80 ? 'green' :
    data.matchScore >= 60 ? 'yellow' :
    data.matchScore >= 40 ? 'orange' : 'red';

  const scoreColorHex =
    scoreColor === 'green'  ? '#22c55e' :
    scoreColor === 'yellow' ? '#eab308' :
    scoreColor === 'orange' ? '#f97316' : '#ef4444';

  const breakdown = data.scoreBreakdown || {};
  const [reqMatch, reqTotal] = (breakdown.requiredSkillsMatch || '0/0').split('/').map(Number);
  const [optMatch, optTotal] = (breakdown.optionalSkillsMatch || '0/0').split('/').map(Number);
  const keywordPct = breakdown.keywordDensity || '0%';

  const reqPct = reqTotal > 0 ? Math.round((reqMatch / reqTotal) * 100) : 0;
  const optPct = optTotal > 0 ? Math.round((optMatch / optTotal) * 100) : 0;
  const kwPct  = parseInt(keywordPct) || 0;

  return (
    <div className="results-section">
      {/* Header */}
      <div className="results-header">
        <div>
          <div className="results-title">📊 Analysis Results</div>
          {data.jobTitle && (
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
              {data.jobTitle}{data.seniorityLevel ? ` · ${data.seniorityLevel}` : ''}{data.jobType ? ` · ${data.jobType}` : ''}
            </div>
          )}
        </div>
        <div className="results-meta">
          <span className={`ai-badge ${data.aiEnabled ? 'enabled' : 'demo'}`}>
            {data.aiEnabled ? '🤖 AI Enhanced' : '⚡ Demo Mode'}
          </span>
          <button className="reset-btn" onClick={onReset}>← New Analysis</button>
        </div>
      </div>

      {/* Detected info */}
      {(data.candidateName || data.experienceYears || data.detectedSkills?.length) && (
        <div className="parsed-info" style={{ marginBottom: 16 }}>
          {data.candidateName && data.candidateName !== 'Candidate' && (
            <span className="parsed-tag">👤 {data.candidateName}</span>
          )}
          {data.experienceYears > 0 && (
            <span className="parsed-tag">🗓️ {data.experienceYears}y experience</span>
          )}
          {data.detectedSkills?.length > 0 && (
            <span className="parsed-tag">🔍 {data.detectedSkills.length} skills detected</span>
          )}
        </div>
      )}

      {/* Score Banner */}
      <div className="score-banner">
        <ScoreGauge score={data.matchScore} color={scoreColor} />

        <div className="score-info">
          <h2 style={{ color: scoreColorHex }}>{data.scoreLabel}</h2>
          <p>Your resume scores <strong style={{ color: scoreColorHex }}>{data.matchScore}%</strong> against this job description.</p>

          {data.explanations?.length > 0 && (
            <div className="explanations-list">
              {data.explanations.map((e, i) => (
                <div key={i} className="explanation-item">
                  <div className="expl-dot" style={{ background: scoreColorHex }} />
                  {e}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="score-breakdown">
          <div className="breakdown-item">
            <div className="breakdown-label">
              Required Skills <span>{breakdown.requiredSkillsMatch}</span>
            </div>
            <div className="breakdown-bar-track">
              <div className="breakdown-bar-fill" style={{ width: `${reqPct}%`, background: '#22c55e' }} />
            </div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">
              Optional Skills <span>{breakdown.optionalSkillsMatch}</span>
            </div>
            <div className="breakdown-bar-track">
              <div className="breakdown-bar-fill" style={{ width: `${optPct}%`, background: '#06b6d4' }} />
            </div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-label">
              Keyword Density <span>{keywordPct}</span>
            </div>
            <div className="breakdown-bar-track">
              <div className="breakdown-bar-fill" style={{ width: `${kwPct}%`, background: '#a855f7' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Statement */}
      {data.summaryStatement && (
        <div className="panel results-grid-full" style={{ marginBottom: 16 }}>
          <div className="panel-header">
            <div className="panel-title"><span className="panel-icon">💬</span> Suggested Professional Summary</div>
          </div>
          <div className="panel-body">
            <p className="summary-text">"{data.summaryStatement}"</p>
          </div>
        </div>
      )}

      {/* Skills + Tips grid */}
      <div className="results-grid">
        <SkillsPanel
          strengths={data.strengths || []}
          missingSkills={data.missingSkills || []}
          missingKeywords={data.missingKeywords || []}
          detectedSkills={data.detectedSkills || []}
          scoreBreakdown={data.scoreBreakdown}
        />
        <TipsPanel tips={data.additionalTips || []} />
      </div>

      {/* Suggestions full width */}
      {data.resumeSuggestions?.length > 0 && (
        <div className="results-grid-full" style={{ marginBottom: 16 }}>
          <SuggestionsPanel suggestions={data.resumeSuggestions} />
        </div>
      )}

      {/* Full Tailored Resume */}
      {data.tailoredResume && (
        <TailoredResumePanel content={data.tailoredResume} />
      )}

      {/* Cover letter full width */}
      {data.coverLetter && (
        <div className="results-grid-full">
          <CoverLetterPanel coverLetter={data.coverLetter} />
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   INPUT FORM
───────────────────────────────────────────────────────────── */
function InputForm({ onSubmit, loading, resumeText, setResumeText, jobDescription, setJobDescription }) {
  const [resumeMode, setResumeMode] = useState('text'); // 'text' | 'pdf'
  const [pdfFile, setPdfFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef();

  const handleFileDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0] || e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
    }
  };

  const handleSubmit = async () => {
    setError('');
    if (resumeMode === 'text' && resumeText.trim().length < 50) {
      setError('Please enter your resume text (minimum 50 characters).');
      return;
    }
    if (resumeMode === 'pdf' && !pdfFile) {
      setError('Please upload a PDF resume.');
      return;
    }
    if (jobDescription.trim().length < 50) {
      setError('Please paste the job description (minimum 50 characters).');
      return;
    }

    if (resumeMode === 'pdf') {
       setError('PDF upload optimization is in progress. For now, please paste your resume text.');
       return;
    }

    try {
      await onSubmit({ resumeText, jobDescription });
    } catch (err) {
      setError(err.message || 'Analysis failed. Make sure the backend server is running.');
    }
  };

  return (
    <div className="input-section">
      <div className="section-label">📝 Your Application Details</div>

      {error && (
        <div className="error-card">
          <div className="error-card-icon">⚠️</div>
          <div className="error-card-msg">
            <strong>Heads up</strong>
            {error}
          </div>
        </div>
      )}

      <div className="input-grid">
        {/* Resume */}
        <div className="input-card">
          <div className="input-card-header">
            <div className="input-card-label">
              <span className="input-icon">📄</span>
              Your Resume
            </div>
            <div className="input-mode-tabs">
              <button
                className={`tab-btn ${resumeMode === 'text' ? 'active' : ''}`}
                onClick={() => setResumeMode('text')}
              >
                Paste Text
              </button>
              <button
                className={`tab-btn ${resumeMode === 'pdf' ? 'active' : ''}`}
                onClick={() => setResumeMode('pdf')}
              >
                Upload PDF
              </button>
            </div>
          </div>

          {resumeMode === 'text' ? (
            <>
              <textarea
                id="resume-input"
                className="textarea-field"
                placeholder="Paste your resume here...&#10;&#10;Include your name, experience, skills, education, and projects for best results."
                value={resumeText}
                onChange={e => setResumeText(e.target.value)}
              />
              <div className="char-count">{resumeText.length} chars</div>
            </>
          ) : (
            <>
              {pdfFile ? (
                <div className="pdf-file-selected">
                  <span>📎</span>
                  {pdfFile.name}
                  <button
                    onClick={() => setPdfFile(null)}
                    style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div
                  className={`pdf-upload-zone ${dragOver ? 'drag-over' : ''}`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="upload-icon">📁</div>
                  <p>Drop your PDF here or <strong style={{ color: 'var(--accent-light)' }}>click to browse</strong></p>
                  <div className="upload-label">PDF files up to 10MB</div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf"
                    style={{ display: 'none' }}
                    onChange={handleFileDrop}
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Job Description */}
        <div className="input-card">
          <div className="input-card-header">
            <div className="input-card-label">
              <span className="input-icon">💼</span>
              Job Description
            </div>
            <div className="input-hint">Paste full JD</div>
          </div>
          <textarea
            id="jd-input"
            className="textarea-field"
            placeholder="Paste the job description here...&#10;&#10;Include required skills, responsibilities, and qualifications for an accurate match score."
            value={jobDescription}
            onChange={setJobDescription ? e => setJobDescription(e.target.value) : undefined}
          />
          <div className="char-count">{jobDescription?.length || 0} chars</div>
        </div>
      </div>

      <div className="analyze-btn-row">
        <button
          id="analyze-btn"
          className="analyze-btn"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <>
              <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
              Analyzing...
            </>
          ) : (
            <>🚀 Analyze My Application</>
          )}
        </button>
        <div className="analyze-btn-hint">
            Results in seconds
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   NAVBAR
───────────────────────────────────────────────────────────── */
function Navbar({ user, onLogout }) {
  return (
    <nav className="navbar">
      <div className="container">
        <div className="navbar-inner">
          <a href="/" className="navbar-brand">
            <div className="navbar-logo">IQ</div>
            <span>JobIQ</span>
            <div className="navbar-badge">PRO</div>
          </a>
          
          {user && (
            <div className="navbar-user">
              <div className="user-info">
                <span className="user-name">{user.name || 'User'}</span>
                <span className="user-email">{user.email}</span>
              </div>
              <button className="logout-btn" onClick={onLogout}>Logout</button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

/* ─────────────────────────────────────────────────────────────
   MAIN APP
───────────────────────────────────────────────────────────── */
export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('jobiq-token'));
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  
  // Persistent Input state
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  // Initial Auth Check
  useEffect(() => {
    const savedUser = localStorage.getItem('jobiq-user');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
  }, [token]);

  const handleAuthSuccess = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('jobiq-token', userToken);
    localStorage.setItem('jobiq-user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('jobiq-token');
    localStorage.removeItem('jobiq-user');
    setResults(null);
  };

  const handleAnalyze = async (data) => {
    setLoading(true);
    try {
      const res = await analyzeApplication(data, token);
      setResults(res);
      // Optional: scroll to results
      setTimeout(() => {
        window.scrollTo({ top: 300, behavior: 'smooth' });
      }, 100);
    } catch (err) {
      if (err.message.includes('401') || err.message.includes('expired')) {
        handleLogout();
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResults(null);
  };

  return (
    <div className="app-wrapper">
      <Navbar user={user} onLogout={handleLogout} />

      {!token ? (
        <div className="auth-wrapper">
          <AuthForms onAuthSuccess={handleAuthSuccess} />
        </div>
      ) : (
        <main className="main-content">
          <div className="hero">
            <div className="container">
              <div className="hero-eyebrow">
                <span>NEW</span> AI-Powered ATS Optimization
              </div>
              <h1>
                Optimize your <span>Application.</span><br />
                Get more <span>Interviews.</span>
              </h1>
              <p className="hero-sub">
                JobIQ uses state-of-the-art AI to score your resume against any job description and gives you the exact keywords to win the ATS.
              </p>
              
              <div className="hero-stats">
                <div className="hero-stat">
                  <strong>85%</strong>
                  <span>Avg. Match Rate</span>
                </div>
                <div className="hero-divider" />
                <div className="hero-stat">
                  <strong>3.2x</strong>
                  <span>More Interviews</span>
                </div>
                <div className="hero-divider" />
                <div className="hero-stat">
                  <strong>&lt; 5s</strong>
                  <span>Analysis Time</span>
                </div>
              </div>
            </div>
          </div>

          <div className="container">
            {!results ? (
              <InputForm 
                onSubmit={handleAnalyze} 
                loading={loading}
                resumeText={resumeText}
                setResumeText={setResumeText}
                jobDescription={jobDescription}
                setJobDescription={setJobDescription}
              />
            ) : loading ? (
              <LoadingState />
            ) : (
              <ResultsDashboard data={results} onReset={handleReset} />
            )}

            <ApplicationTracker token={token} />
          </div>
        </main>
      )}

      <footer style={{ padding: '40px 0', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
        <div className="container">
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            &copy; 2026 JobIQ Assistant. Built for career growth.
          </div>
        </div>
      </footer>
    </div>
  );
}
