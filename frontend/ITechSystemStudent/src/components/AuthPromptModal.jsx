import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Sparkles, UserPlus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EXCLUDED_PATHS = ['/login', '/register'];
const PROMPT_COOLDOWN_MS = 30000;
const PROMPT_LAST_SHOWN_KEY = 'student_auth_prompt_last_shown_at';

const getPromptLastShownAt = () => {
  try {
    const raw = localStorage.getItem(PROMPT_LAST_SHOWN_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
};

const markPromptShownNow = () => {
  try {
    localStorage.setItem(PROMPT_LAST_SHOWN_KEY, String(Date.now()));
  } catch {
    // Ignore storage failures and continue without persistence.
  }
};

const AuthPromptModal = () => {
  const { isLoggedIn, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const shouldPrompt = useMemo(() => {
    if (loading) return false;
    if (isLoggedIn) return false;
    return !EXCLUDED_PATHS.includes(location.pathname);
  }, [loading, isLoggedIn, location.pathname]);

  useEffect(() => {
    if (!shouldPrompt) {
      return;
    }

    const showPromptIfDue = () => {
      if (isOpen) {
        return;
      }

      const elapsed = Date.now() - getPromptLastShownAt();
      if (elapsed < PROMPT_COOLDOWN_MS) {
        return;
      }

      markPromptShownNow();
      setIsOpen(true);
    };

    showPromptIfDue();
    const timer = setInterval(showPromptIfDue, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [shouldPrompt, isOpen]);

  const handleRegister = () => {
    const currentPath = `${location.pathname}${location.search || ''}`;
    navigate(`/register?redirect=${encodeURIComponent(currentPath)}`);
    setIsOpen(false);
  };

  if (!shouldPrompt) {
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl border border-nav/20 bg-white shadow-2xl"
          >
            <div className="relative bg-nav/25 px-6 py-5 border-b border-nav/20">
              <button
                type="button"
                className="absolute right-4 top-4 rounded-full p-1.5 text-text/60 transition hover:bg-white/70 hover:text-text"
                onClick={() => setIsOpen(false)}
                aria-label="Close sign-in prompt"
              >
                <X size={18} />
              </button>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">
                <Sparkles size={14} />
                Welcome to I-Tech System
              </div>
              <h3 className="mt-3 text-2xl font-extrabold text-text">Sign in to continue</h3>
              <p className="mt-2 text-sm text-text/75 leading-relaxed">
                Create your student account to enroll in courses, track progress, and access your dashboard.
              </p>
            </div>

            <div className="px-6 py-5 bg-base/40">
              <button
                type="button"
                className="w-full rounded-xl bg-primary px-5 py-3 font-bold text-white shadow-md transition hover:bg-primary-hover"
                onClick={handleRegister}
              >
                <span className="inline-flex items-center justify-center gap-2">
                  <UserPlus size={18} />
                  Register to Continue
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AuthPromptModal;
