import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { Button, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { isValidEmail } from '../../utils/validators';

export default function ForgotPasswordPage() {
  const { t } = useLanguage();
  const { requestPasswordReset, isSubmitting } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim()) {
      setError(t('auth.requiredField'));
      return;
    }
    if (!isValidEmail(email)) {
      setError(t('auth.invalidEmail'));
      return;
    }

    setError('');
    await requestPasswordReset(email);
    setSubmittedEmail(email.trim());
  };

  return (
    <AuthLayout
      title={submittedEmail ? t('auth.resetSentTitle') : t('auth.forgotTitle')}
      subtitle={submittedEmail ? t('auth.resetSentBody') : t('auth.forgotSubtitle')}
    >
      {submittedEmail ? (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-success-soft text-success">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="rounded-control border border-line bg-subtle/70 px-3 py-2 font-mono text-xs text-ink">
            {submittedEmail}
          </p>
          <div className="flex flex-col gap-2">
            <Link to="/login">
              <Button variant="primary" size="lg" className="w-full">
                {t('auth.backToLogin')}
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSubmittedEmail('');
                setEmail('');
              }}
            >
              {t('auth.sendAnother')}
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
              if (error) setError('');
            }}
            error={error}
          />

          <Button type="submit" variant="primary" size="lg" loading={isSubmitting} className="w-full">
            {t('auth.sendResetLink')}
          </Button>

          <div className="pt-2 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink transition-smooth"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t('auth.backToLogin')}
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
