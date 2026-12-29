import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, Sparkles } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { isStrongPassword, isValidEmail } from '../../utils/validators';
import { API_BASE_URL, USE_PROTOTYPE_DATA } from '../../services/apiClient';
import { getDemoStudentCredentials } from '../../services/authService';

export default function LoginPage() {
  const { t } = useLanguage();
  const { login, isSubmitting } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const from = location.state?.from?.pathname || '/app/dashboard';

  // Pre-warm the backend API silently while the user enters credentials
  useEffect(() => {
    if (USE_PROTOTYPE_DATA) return;
    fetch(`${API_BASE_URL}/health`, { method: 'GET' }).catch(() => {});
  }, []);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = t('auth.requiredField');
    else if (!isValidEmail(email)) next.email = t('auth.invalidEmail');

    if (!password) next.password = t('auth.requiredField');
    else if (!isStrongPassword(password)) next.password = t('auth.weakPassword');

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    try {
      const result = await login({ email, password, rememberMe });
      toast.success(t('auth.authSuccessLogin'));
      const role = result?.user?.role;
      if (role === 'ADMIN') {
        navigate('/app/admin', { replace: true });
      } else if (!USE_PROTOTYPE_DATA && !result?.user?.geminiKeyConnected) {
        navigate('/app/connect-gemini', { replace: true });
      } else {
        const studentTarget =
          from.startsWith('/app/admin') || from.startsWith('/app/connect-gemini')
            ? '/app/dashboard'
            : from;
        navigate(studentTarget, { replace: true });
      }
    } catch (error) {
      if (error?.code === 'BACKEND_UNREACHABLE') {
        setFormError(t('documents.backendUnreachable'));
      } else {
        setFormError(error?.message || t('auth.invalidCredentials'));
      }
    }
  };

  const handleFillDemo = () => {
    setEmail(getDemoStudentCredentials().email);
    setPassword('IntelliLearn2026');
    setErrors({});
    setFormError('');
  };

  return (
    <AuthLayout title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {USE_PROTOTYPE_DATA ? (
          <div className="rounded-control border border-primary/20 bg-primary-soft/60 p-3.5 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <p className="inline-flex items-center gap-1.5 font-semibold text-primary">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('auth.demoHintTitle')}
                </p>
                <p className="text-ink-secondary">{t('auth.demoHintBody')}</p>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="shrink-0 rounded-md bg-surface px-2.5 py-1 text-[11px] font-semibold text-primary border border-primary/20 hover:bg-primary hover:text-white transition-smooth"
              >
                {t('auth.fillDemo')}
              </button>
            </div>
          </div>
        ) : null}

        {formError ? (
          <div
            role="alert"
            className="rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {formError}
          </div>
        ) : null}

        <Input
          label={t('auth.email')}
          type="email"
          name="email"
          autoComplete="email"
          placeholder="student@university.edu"
          leftIcon={Mail}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
          }}
          error={errors.email}
        />

        <Input
          label={t('auth.password')}
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          leftIcon={Lock}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
          }}
          error={errors.password}
        />

        <div className="flex items-center justify-between gap-2 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 text-ink-secondary select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-line-strong text-primary accent-primary"
            />
            {t('auth.rememberMe')}
          </label>
          <Link
            to="/forgot-password"
            className="font-medium text-primary hover:text-primary-hover transition-smooth"
          >
            {t('auth.forgotPassword')}
          </Link>
        </div>

        <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
          {t('auth.signIn')}
        </Button>

        {!USE_PROTOTYPE_DATA ? (
          <p className="text-center text-[11px] leading-relaxed text-ink-muted">
            {t('auth.coldStartHint')}
          </p>
        ) : null}

        <p className="pt-2 text-center text-sm text-ink-secondary">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-primary hover:text-primary-hover transition-smooth">
            {t('auth.signUp')}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
