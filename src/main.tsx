import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

function renderFatalStartupError(title: string, detail: string): void {
  const container =
    document.getElementById('root') ??
    (() => {
      const el = document.createElement('div');
      el.id = 'root';
      document.body.appendChild(el);
      return el;
    })();

  container.textContent = '';

  const wrapper = document.createElement('div');
  wrapper.style.cssText =
    'min-height:100vh;background:#060709;color:#f4f4f5;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'max-width:440px;width:100%;background:#0e1117;border:1px solid #7f1d1d;border-radius:16px;padding:24px;';

  const heading = document.createElement('h1');
  heading.textContent = title;
  heading.style.cssText = 'margin:0 0 8px 0;font-size:20px;color:#f87171;';

  const pre = document.createElement('pre');
  pre.textContent = detail;
  pre.style.cssText =
    'margin:12px 0 0 0;padding:12px;background:#000;border:1px solid #27272a;border-radius:8px;color:#fca5a5;font-size:12px;white-space:pre-wrap;word-break:break-word;';

  const btn = document.createElement('button');
  btn.textContent = 'Reload Game';
  btn.style.cssText =
    'margin-top:16px;padding:10px 18px;border:none;border-radius:10px;background:#f97316;color:#fff;font-weight:600;cursor:pointer;';
  btn.onclick = () => window.location.reload();

  card.appendChild(heading);
  card.appendChild(pre);
  card.appendChild(btn);
  wrapper.appendChild(card);
  container.appendChild(wrapper);
}

// Guard against uncaught startup errors leaving a blank white screen
window.addEventListener('error', (event) => {
  const rootEl = document.getElementById('root');
  if (rootEl && rootEl.childElementCount === 0) {
    renderFatalStartupError(
      'Application Startup Error',
      event.message || 'An unexpected script error occurred.'
    );
  }
});

window.addEventListener('unhandledrejection', (event) => {
  const rootEl = document.getElementById('root');
  if (rootEl && rootEl.childElementCount === 0) {
    const reason =
      event.reason instanceof Error
        ? event.reason.message
        : String(event.reason ?? 'Unhandled promise rejection');
    renderFatalStartupError('Application Startup Error', reason);
  }
});

try {
  let rootElement = document.getElementById('root');
  if (!rootElement) {
    rootElement = document.createElement('div');
    rootElement.id = 'root';
    document.body.appendChild(rootElement);
  }
  rootElement.setAttribute('data-mounted', 'true');

  createRoot(rootElement).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  renderFatalStartupError('Failed to Start Brick Mania', message);
}
