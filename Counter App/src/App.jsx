import React, { useState, useEffect, useCallback, useRef } from 'react';

// ===== Unique ID Generator =====
let idCounter = 0;
const genId = () => ++idCounter;

// ===== Sound FX (Web Audio API) =====
const audioCtx = typeof window !== 'undefined' ? new (window.AudioContext || window.webkitAudioContext)() : null;

function playTick(up = true) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(up ? 880 : 440, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(up ? 1320 : 220, audioCtx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.12);
  } catch (e) { /* ignore */ }
}

function playReset() {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.25);
  } catch (e) { /* ignore */ }
}

// ===== Particle Background =====
function Particles() {
  const particles = useRef(
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.random() * 3 + 1,
      duration: Math.random() * 15 + 10,
      delay: Math.random() * 15,
      color: ['var(--neon-cyan)', 'var(--neon-magenta)', 'var(--neon-purple)'][i % 3],
    }))
  );

  return (
    <>
      {particles.current.map((p) => (
        <div
          key={p.id}
          className="particle"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </>
  );
}

// ===== Single Counter Component =====
function CounterCard({ counter, onUpdate, onDelete, soundEnabled }) {
  const { id, label, count, step, history, stats, autoCount, autoSpeed, autoDirection, showHistory, useLimits, minLimit, maxLimit } = counter;
  const [animClass, setAnimClass] = useState('');
  const [editingLabel, setEditingLabel] = useState(false);
  const intervalRef = useRef(null);

  // Auto count
  useEffect(() => {
    if (autoCount) {
      intervalRef.current = setInterval(() => {
        onUpdate(id, (prev) => {
          const newVal = prev.count + (prev.autoDirection === 'up' ? prev.step : -prev.step);
          if (prev.useLimits) {
            if (newVal > prev.maxLimit || newVal < prev.minLimit) return prev;
          }
          return {
            ...prev,
            count: newVal,
            history: [...prev.history.slice(-49), newVal],
            stats: {
              ...prev.stats,
              totalClicks: prev.stats.totalClicks + 1,
              maxReached: Math.max(prev.stats.maxReached, newVal),
              minReached: Math.min(prev.stats.minReached, newVal),
            },
          };
        });
      }, 1000 / autoSpeed);
    }
    return () => clearInterval(intervalRef.current);
  }, [autoCount, autoSpeed, autoDirection, id, onUpdate]);

  const doIncrement = () => {
    const newVal = count + step;
    if (useLimits && newVal > maxLimit) return;
    if (soundEnabled) playTick(true);
    setAnimClass('bump-up');
    setTimeout(() => setAnimClass(''), 200);
    onUpdate(id, (prev) => ({
      ...prev,
      count: prev.count + prev.step,
      history: [...prev.history.slice(-49), prev.count + prev.step],
      stats: {
        ...prev.stats,
        totalClicks: prev.stats.totalClicks + 1,
        maxReached: Math.max(prev.stats.maxReached, prev.count + prev.step),
        minReached: Math.min(prev.stats.minReached, prev.count + prev.step),
      },
    }));
  };

  const doDecrement = () => {
    const newVal = count - step;
    if (useLimits && newVal < minLimit) return;
    if (soundEnabled) playTick(false);
    setAnimClass('bump-down');
    setTimeout(() => setAnimClass(''), 200);
    onUpdate(id, (prev) => ({
      ...prev,
      count: prev.count - prev.step,
      history: [...prev.history.slice(-49), prev.count - prev.step],
      stats: {
        ...prev.stats,
        totalClicks: prev.stats.totalClicks + 1,
        maxReached: Math.max(prev.stats.maxReached, prev.count - prev.step),
        minReached: Math.min(prev.stats.minReached, prev.count - prev.step),
      },
    }));
  };

  const doReset = () => {
    if (soundEnabled) playReset();
    setAnimClass('bump-up');
    setTimeout(() => setAnimClass(''), 200);
    onUpdate(id, (prev) => ({
      ...prev,
      count: 0,
      history: [...prev.history.slice(-49), 0],
      stats: { ...prev.stats, totalClicks: prev.stats.totalClicks + 1 },
    }));
  };

  const doUndo = () => {
    if (history.length < 2) return;
    onUpdate(id, (prev) => {
      const newHist = prev.history.slice(0, -1);
      return { ...prev, count: newHist[newHist.length - 1] ?? 0, history: newHist };
    });
  };

  const valClass = count > 0 ? 'positive' : count < 0 ? 'negative' : 'zero';

  return (
    <div className="counter-card">
      {/* Header */}
      <div className="card-header">
        <div className="card-label">
          {editingLabel ? (
            <input
              autoFocus
              defaultValue={label}
              onBlur={(e) => {
                setEditingLabel(false);
                onUpdate(id, (p) => ({ ...p, label: e.target.value || p.label }));
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
            />
          ) : (
            <span onClick={() => setEditingLabel(true)}>{label}</span>
          )}
        </div>
        <div className="card-actions">
          <button className="card-action-btn" title="Undo" onClick={doUndo}>↩</button>
          <button className="card-action-btn delete" title="Delete" onClick={() => onDelete(id)}>✕</button>
        </div>
      </div>

      {/* Display */}
      <div className="counter-display">
        <div className="glow-ring" />
        <div className={`counter-value ${valClass} ${animClass}`}>
          {count.toLocaleString()}
        </div>
      </div>

      {/* Main Controls */}
      <div className="controls">
        <button className="ctrl-btn decrement" onClick={doDecrement}>− {step > 1 ? step : ''}</button>
        <button className="ctrl-btn reset" onClick={doReset}>RESET</button>
        <button className="ctrl-btn increment" onClick={doIncrement}>+ {step > 1 ? step : ''}</button>
      </div>

      {/* Step size */}
      <div className="step-control">
        <span className="step-label">STEP:</span>
        <input
          className="step-input"
          type="number"
          min="1"
          value={step}
          onChange={(e) => onUpdate(id, (p) => ({ ...p, step: Math.max(1, parseInt(e.target.value) || 1) }))}
        />
      </div>

      {/* Feature toggles */}
      <div className="features-row">
        <button
          className={`feature-btn ${autoCount ? 'active' : ''}`}
          onClick={() => onUpdate(id, (p) => ({ ...p, autoCount: !p.autoCount }))}
        >
          {autoCount ? '■ STOP' : '▶ AUTO'}
        </button>
        <button
          className={`feature-btn ${showHistory ? 'active' : ''}`}
          onClick={() => onUpdate(id, (p) => ({ ...p, showHistory: !p.showHistory }))}
        >
          HISTORY
        </button>
        <button
          className={`feature-btn ${useLimits ? 'active' : ''}`}
          onClick={() => onUpdate(id, (p) => ({ ...p, useLimits: !p.useLimits }))}
        >
          LIMITS
        </button>
      </div>

      {/* Auto count controls */}
      {autoCount && (
        <>
          <div className="auto-indicator">
            <div className="auto-dot" />
            <span className="auto-text">AUTO {autoDirection === 'up' ? '▲' : '▼'}</span>
            <button
              className="feature-btn"
              style={{ marginLeft: '0.5rem' }}
              onClick={() => onUpdate(id, (p) => ({ ...p, autoDirection: p.autoDirection === 'up' ? 'down' : 'up' }))}
            >
              FLIP
            </button>
          </div>
          <div className="speed-control">
            <span className="speed-label">SPEED:</span>
            <input
              className="speed-slider"
              type="range"
              min="1"
              max="20"
              value={autoSpeed}
              onChange={(e) => onUpdate(id, (p) => ({ ...p, autoSpeed: parseInt(e.target.value) }))}
            />
            <span className="speed-label">{autoSpeed}x</span>
          </div>
        </>
      )}

      {/* Limits */}
      {useLimits && (
        <div className="limit-row">
          <span className="limit-label">MIN:</span>
          <input
            className="limit-input"
            type="number"
            value={minLimit}
            onChange={(e) => onUpdate(id, (p) => ({ ...p, minLimit: parseInt(e.target.value) || -100 }))}
          />
          <span className="limit-label">MAX:</span>
          <input
            className="limit-input"
            type="number"
            value={maxLimit}
            onChange={(e) => onUpdate(id, (p) => ({ ...p, maxLimit: parseInt(e.target.value) || 100 }))}
          />
        </div>
      )}

      {/* Stats */}
      <div className="stats-bar">
        <div className="stat-item">
          <div className="stat-value">{stats.totalClicks}</div>
          <div className="stat-label">CLICKS</div>
        </div>
        <div className="stat-item">
          <div className="stat-value">{stats.maxReached}</div>
          <div className="stat-label">MAX</div>
        </div>
        <div className="stat-item">
          <div className="stat-value">{stats.minReached}</div>
          <div className="stat-label">MIN</div>
        </div>
      </div>

      {/* History */}
      {showHistory && history.length > 0 && (
        <div className="history-panel">
          <div className="history-title">⟐ HISTORY</div>
          <div className="history-list">
            {history.map((val, i) => (
              <span key={i} className={`history-item ${val > 0 ? 'pos' : val < 0 ? 'neg' : 'zer'}`}>
                {val}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ===== Toast Component =====
function Toast({ message }) {
  return <div className={`toast ${message ? 'show' : ''}`}>{message}</div>;
}

// ===== Default Counter Factory =====
function createCounter(label) {
  return {
    id: genId(),
    label: label || `COUNTER ${idCounter}`,
    count: 0,
    step: 1,
    history: [0],
    stats: { totalClicks: 0, maxReached: 0, minReached: 0 },
    autoCount: false,
    autoSpeed: 3,
    autoDirection: 'up',
    showHistory: false,
    useLimits: false,
    minLimit: -100,
    maxLimit: 100,
  };
}

// ===== Main App =====
const App = () => {
  const [counters, setCounters] = useState([createCounter('ALPHA')]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  }, []);

  const updateCounter = useCallback((id, updater) => {
    setCounters((prev) =>
      prev.map((c) => (c.id === id ? (typeof updater === 'function' ? updater(c) : { ...c, ...updater }) : c))
    );
  }, []);

  const deleteCounter = useCallback(
    (id) => {
      setCounters((prev) => {
        if (prev.length <= 1) {
          showToast('CANNOT DELETE LAST COUNTER');
          return prev;
        }
        return prev.filter((c) => c.id !== id);
      });
    },
    [showToast]
  );

  const addCounter = useCallback(() => {
    if (counters.length >= 6) {
      showToast('MAX 6 COUNTERS REACHED');
      return;
    }
    setCounters((prev) => [...prev, createCounter()]);
    showToast('NEW COUNTER ADDED');
  }, [counters.length, showToast]);

  const resetAll = useCallback(() => {
    setCounters((prev) =>
      prev.map((c) => ({
        ...c,
        count: 0,
        history: [0],
        stats: { totalClicks: 0, maxReached: 0, minReached: 0 },
        autoCount: false,
      }))
    );
    showToast('ALL COUNTERS RESET');
  }, [showToast]);

  // Keyboard shortcuts (for the first counter)
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT') return;
      const first = counters[0];
      if (!first) return;

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          updateCounter(first.id, (p) => {
            const nv = p.count + p.step;
            if (p.useLimits && nv > p.maxLimit) return p;
            if (soundEnabled) playTick(true);
            return { ...p, count: nv, history: [...p.history.slice(-49), nv], stats: { ...p.stats, totalClicks: p.stats.totalClicks + 1, maxReached: Math.max(p.stats.maxReached, nv), minReached: Math.min(p.stats.minReached, nv) } };
          });
          break;
        case 'ArrowDown':
          e.preventDefault();
          updateCounter(first.id, (p) => {
            const nv = p.count - p.step;
            if (p.useLimits && nv < p.minLimit) return p;
            if (soundEnabled) playTick(false);
            return { ...p, count: nv, history: [...p.history.slice(-49), nv], stats: { ...p.stats, totalClicks: p.stats.totalClicks + 1, maxReached: Math.max(p.stats.maxReached, nv), minReached: Math.min(p.stats.minReached, nv) } };
          });
          break;
        case 'r':
          if (soundEnabled) playReset();
          updateCounter(first.id, (p) => ({ ...p, count: 0, history: [...p.history.slice(-49), 0], stats: { ...p.stats, totalClicks: p.stats.totalClicks + 1 } }));
          break;
        case 'n':
          addCounter();
          break;
        case 's':
          setSoundEnabled((p) => !p);
          showToast(soundEnabled ? 'SOUND OFF' : 'SOUND ON');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [counters, updateCounter, soundEnabled, addCounter, showToast]);

  // Global stats
  const totalSum = counters.reduce((s, c) => s + c.count, 0);
  const totalClicks = counters.reduce((s, c) => s + c.stats.totalClicks, 0);
  const globalMax = Math.max(...counters.map((c) => c.stats.maxReached));
  const globalMin = Math.min(...counters.map((c) => c.stats.minReached));
  const activeAutos = counters.filter((c) => c.autoCount).length;

  return (
    <>
      <div className="grid-bg" />
      <Particles />
      <div className="app-container">
        {/* Header */}
        <header className="app-header">
          <h1 className="app-title">NEXUS COUNTER</h1>
          <p className="app-subtitle">ADVANCED COUNTING SYSTEM v2.0</p>
        </header>

        {/* Toolbar */}
        <div className="toolbar">
          <button className={`toolbar-btn ${soundEnabled ? 'active' : ''}`} onClick={() => { setSoundEnabled((p) => !p); showToast(soundEnabled ? 'SOUND OFF' : 'SOUND ON'); }}>
            {soundEnabled ? '🔊 SOUND' : '🔇 MUTED'}
          </button>
          <button className="toolbar-btn" onClick={addCounter}>+ ADD COUNTER</button>
          <button className="toolbar-btn" onClick={resetAll}>⟲ RESET ALL</button>
          <button className={`toolbar-btn ${showShortcuts ? 'active' : ''}`} onClick={() => setShowShortcuts((p) => !p)}>
            ⌨ SHORTCUTS
          </button>
        </div>

        {/* Counters */}
        <div className="counters-grid">
          {counters.map((c) => (
            <CounterCard
              key={c.id}
              counter={c}
              onUpdate={updateCounter}
              onDelete={deleteCounter}
              soundEnabled={soundEnabled}
            />
          ))}
          {counters.length < 6 && (
            <div className="add-counter-card" onClick={addCounter}>
              <div className="add-counter-content">
                <div className="add-icon">+</div>
                <div className="add-text">ADD COUNTER</div>
              </div>
            </div>
          )}
        </div>

        {/* Global Stats */}
        <div className="global-stats">
          <div className="global-stats-title">⟐ SYSTEM OVERVIEW ⟐</div>
          <div className="global-stats-grid">
            <div className="global-stat">
              <div className="global-stat-value cyan">{counters.length}</div>
              <div className="global-stat-label">COUNTERS</div>
            </div>
            <div className="global-stat">
              <div className="global-stat-value purple">{totalSum.toLocaleString()}</div>
              <div className="global-stat-label">TOTAL SUM</div>
            </div>
            <div className="global-stat">
              <div className="global-stat-value green">{totalClicks}</div>
              <div className="global-stat-label">TOTAL OPS</div>
            </div>
            <div className="global-stat">
              <div className="global-stat-value cyan">{globalMax}</div>
              <div className="global-stat-label">PEAK MAX</div>
            </div>
            <div className="global-stat">
              <div className="global-stat-value magenta">{globalMin}</div>
              <div className="global-stat-label">PEAK MIN</div>
            </div>
            <div className="global-stat">
              <div className="global-stat-value orange">{activeAutos}</div>
              <div className="global-stat-label">AUTO ACTIVE</div>
            </div>
          </div>
        </div>

        {/* Keyboard Shortcuts */}
        {showShortcuts && (
          <div className="shortcuts-panel">
            <div className="shortcuts-title">⌨ KEYBOARD SHORTCUTS</div>
            <div className="shortcuts-grid">
              <div className="shortcut-item"><span className="key-badge">↑</span><span className="shortcut-desc">Increment</span></div>
              <div className="shortcut-item"><span className="key-badge">↓</span><span className="shortcut-desc">Decrement</span></div>
              <div className="shortcut-item"><span className="key-badge">R</span><span className="shortcut-desc">Reset</span></div>
              <div className="shortcut-item"><span className="key-badge">N</span><span className="shortcut-desc">New Counter</span></div>
              <div className="shortcut-item"><span className="key-badge">S</span><span className="shortcut-desc">Toggle Sound</span></div>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="app-footer">
          <p className="footer-text">NEXUS COUNTER SYSTEM // BUILT WITH REACT + VITE</p>
        </footer>
      </div>

      <Toast message={toast} />
    </>
  );
};

export default App;