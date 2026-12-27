import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button, Input, ProgressBar } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { isStrongPassword, isValidEmail } from '../../utils/validators';
import { USE_PROTOTYPE_DATA } from '../../services/apiClient';

export default function RegisterPage() {
  const { t } = useLanguage();
  const { register, isSubmitting } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const strength = useMemo(() => {
    if (!password) return { value: 0, label: '', tone: 'warning' };
    let score = 0;
    if (password.length >= 8) score += 45;
    if (password.length >= 12) score += 20;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 20;
    if (/\d|[^A-Za-z0-9]/.test(password)) score += 15;
    if (score < 45) return { value: Math.max(18, score), label: t('auth.passwordStrengthWeak'), tone: 'warning' };
    if (score < 80) return { value: score, label: t('auth.passwordStrengthGood'), tone: 'secondary' };
    return { value: 100, label: t('auth.passwordStrengthStrong'), tone: 'success' };
  }, [password, t]);

  const validate = () => {
    const next = {};
    if (!fullName.trim()) next.fullName = t('auth.requiredField');
    if (!email.trim()) next.email = t('auth.requiredField');
    else if (!isValidEmail(email)) next.email = t('auth.invalidEmail');

    if (!password) next.password = t('auth.requiredField');
    else if (!isStrongPassword(password)) next.password = t('auth.weakPassword');

    if (!confirmPassword) next.confirmPassword = t('auth.requiredField');
    else if (confirmPassword !== password) next.confirmPassword = t('auth.passwordMismatch');

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    try {
      const result = await register({ fullName, email, password });
      toast.success(t('auth.authSuccessRegister'));
      const target =
        !USE_PROTOTYPE_DATA && !result?.user?.geminiKeyConnected
          ? '/app/connect-gemini'
          : '/app/dashboard';
      navigate(target, { replace: true });
    } catch (error) {
      if (
        error?.code === 'EMAIL_EXISTS' ||
        /already exists/i.test(error?.message || '')
      ) {
        setFormError(t('auth.emailExists'));
      } else if (error?.code === 'BACKEND_UNREACHABLE') {
        setFormError(t('documents.backendUnreachable'));
      } else {
        setFormError(error?.message || t('states.errorDescription'));
      }
    }
  };

  return (
    <AuthLayout title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? (
          <div
            role="alert"
            className="rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
          >
            {formError}
          </div>
        ) : null}

        <Input
          label={t('auth.fullName')}
          type="text"
          name="fullName"
          autoComplete="name"
          placeholder="Kesari"
          leftIcon={User}
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
          }}
          error={errors.fullName}
        />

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

        <div className="space-y-2">
          <Input
            label={t('auth.password')}
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="••••••••"
            leftIcon={Lock}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
            }}
            error={errors.password}
          />
          {password ? (
            <ProgressBar
              value={strength.value}
              label={strength.label}
              tone={strength.tone}
            />
          ) : null}
        </div>

        <Input
          label={t('auth.confirmPassword')}
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="••••••••"
          leftIcon={Lock}
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: '' }));
          }}
          error={errors.confirmPassword}
        />

        <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
          {t('auth.signUp')}
        </Button>

        <p className="pt-2 text-center text-sm text-ink-secondary">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="font-semibold text-primary hover:text-primary-hover transition-smooth">
            {t('auth.signIn')}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
