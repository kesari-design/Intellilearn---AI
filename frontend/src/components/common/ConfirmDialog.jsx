import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  loading = false,
  danger = true,
}) {
  const { t } = useLanguage();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel || t('common.delete')}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        {danger ? (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
        <p className="text-sm leading-relaxed text-ink-secondary">{description}</p>
      </div>
    </Modal>
  );
}
