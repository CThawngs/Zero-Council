'use client';

import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useApp } from '../context/AppContext';
import { localizeAuthError } from '../i18n';
import { CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole, Mail, UserPlus } from 'lucide-react';
import { AuthShowcase } from './AuthShowcase';

export const SignUpView: React.FC = () => {
  const { setCurrentView, t } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);

  const anyBusy = submitting || oauthBusy;

  async function handleSignUp(event: FormEvent) {
    event.preventDefault();
    if (anyBusy) return;
    setError('');
    setMessage('');
    if (!consentChecked) {
      setError(t.signUpConsentRequiredError);
      return;
    }
    setSubmitting(true);

    try {
      const supabase = await createClient();
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            has_password: true,
          },
        },
      });

      if (signUpError) {
        setError(localizeAuthError(signUpError.message, t));
        return;
      }

      setMessage(t.authCheckEmail);
    } catch {
      setError(t.authGenericError);
    } finally {
      setSubmitting(false);
    }
  }

  const oauth = async (provider: 'google') => {
    if (anyBusy) return;
    setError('');
    setMessage('');
    if (!consentChecked) {
      setError(t.signUpConsentRequiredError);
      return;
    }
    setOauthBusy(true);
    try {
      const supabase = await createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (oauthError) {
        setError(localizeAuthError(oauthError.message, t));
        setOauthBusy(false);
      }
    } catch {
      setError(t.authGenericError);
      setOauthBusy(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-76px)] lg:grid-cols-2">
      <AuthShowcase />
      <div className="flex flex-col justify-center px-4 py-10 sm:px-6 sm:py-14 lg:px-12 xl:px-16">
        <div className="mx-auto w-full max-w-md space-y-7">
          <header className="page-header text-center sm:text-left">
            <p className="eyebrow justify-center sm:justify-start">
              <span className="status-dot" />
              {t.authSignUpEyebrow}
            </p>
            <h1>{t.authSignUpTitle}</h1>
            <p>{t.authSignUpBody}</p>
          </header>

          <form onSubmit={handleSignUp} className="panel space-y-5 p-5 sm:p-7">
            <label className="field">
              <span className="field-label">{t.authEmail}</span>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  required
                  disabled={anyBusy}
                  className="text-base sm:text-sm"
                  style={{ paddingLeft: '2.25rem' }}
                  autoComplete="email"
                />
              </div>
            </label>

            <label className="field">
              <span className="field-label">{t.authPassword}</span>

              <div className="relative">
                <LockKeyhole
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.authPasswordHint}
                  required
                  minLength={8}
                  disabled={anyBusy}
                  className="text-base sm:text-sm"
                  style={{ paddingLeft: '2.25rem', paddingRight: '3.5rem' }}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="icon-button absolute right-1.5 top-1/2 -translate-y-1/2"
                  aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <label
              htmlFor="signup-legal-consent"
              className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface-2/40 p-3 text-xs leading-relaxed text-ink-muted"
            >
              <input
                id="signup-legal-consent"
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => {
                  setConsentChecked(e.target.checked);
                  if (e.target.checked && error === t.signUpConsentRequiredError) {
                    setError('');
                  }
                }}
                disabled={anyBusy}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-[var(--color-accent)]"
              />
              <span>
                {t.signUpConsentCheckboxPrefix}{' '}
                <Link
                  href="/legal/terms"
                  className="font-semibold text-brass underline-offset-2 hover:underline"
                >
                  {t.legal.terms.title}
                </Link>{' '}
                {t.signUpTermsAnd}{' '}
                <Link
                  href="/legal/privacy"
                  className="font-semibold text-brass underline-offset-2 hover:underline"
                >
                  {t.legal.privacy.title}
                </Link>{' '}
                {t.signUpConsentDataNote}
              </span>
            </label>

            <button
              type="submit"
              disabled={anyBusy}
              className="button-primary min-h-11 w-full justify-center disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <UserPlus className="h-4 w-4" aria-hidden="true" />
              )}
              {t.authSignUpAction}
            </button>

            {message && (
              <div className="flex gap-3 rounded-lg border border-sage/40 bg-sage/10 p-4 text-sm leading-relaxed text-ink">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
                <span>{message}</span>
              </div>
            )}
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-ink-muted">
              <span className="h-px flex-1 bg-border" />
              {t.authOrContinueWith}
              <span className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              onClick={() => void oauth('google')}
              disabled={anyBusy}
              className="button-secondary min-h-11 w-full justify-center disabled:opacity-60"
            >
              {oauthBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.82Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.46 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.93.46 3.76 1.27 5.39l4-3.11Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.27 6.61l4 3.11C6.22 6.88 8.87 4.77 12 4.77Z"
                  />
                </svg>
              )}
              {t.authContinueGoogle}
            </button>
          </form>

          <p className="text-center text-sm text-ink-muted">
            <button
              type="button"
              onClick={() => setCurrentView('sign-in')}
              disabled={anyBusy}
              className="font-medium text-brass hover:underline disabled:opacity-50"
            >
              {t.authOrSignIn}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
