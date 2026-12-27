import { useRef, useState } from 'react';
import { CheckCircle2, FileUp, Loader2, X } from 'lucide-react';
import { Button, Card, Input, ProgressBar } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';
import { isPdfFile } from '../../utils/validators';
import { cn } from '../../utils/classNames';

const MAX_SIZE_BYTES = 50 * 1024 * 1024;

export function UploadDropzone({ onUploadFile, onClose }) {
  const { t } = useLanguage();
  const inputRef = useRef(null);

  const [dragging, setDragging] = useState(false);
  const [subject, setSubject] = useState('');
  const [validationError, setValidationError] = useState('');
  const [uploadState, setUploadState] = useState(null);

  const stageLabel = (stage) => {
    if (stage === 'uploading') return t('documents.stageUploading');
    if (stage === 'extracting') return t('documents.stageExtracting');
    if (stage === 'indexing') return t('documents.stageIndexing');
    return t('documents.stageDone');
  };

  const processFile = async (file) => {
    if (!file) return;
    if (!isPdfFile(file)) {
      setValidationError(t('documents.invalidFileError'));
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setValidationError(t('documents.fileTooLargeError'));
      return;
    }

    setValidationError('');
    setUploadState({ fileName: file.name, progress: 10, stage: 'uploading' });

    try {
      await onUploadFile(file, subject, (pct, stage) => {
        setUploadState({ fileName: file.name, progress: pct, stage });
      });
      setSubject('');
      window.setTimeout(() => setUploadState(null), 900);
    } catch (error) {
      if (error?.code === 'BACKEND_UNREACHABLE') {
        setValidationError(t('documents.backendUnreachable'));
      } else {
        setValidationError(error?.message || t('states.errorDescription'));
      }
      setUploadState(null);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer?.files?.[0];
    processFile(file);
  };

  const handleSelect = (event) => {
    const file = event.target.files?.[0];
    processFile(file);
    event.target.value = '';
  };

  return (
    <Card padding="lg" className="relative space-y-4 animate-fade-up">
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label={t('documents.removeFilterAria')}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-muted hover:bg-subtle hover:text-ink transition-smooth"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}

      <div className="max-w-xs">
        <Input
          label={t('documents.subjectLabel')}
          placeholder={t('documents.subjectPlaceholder')}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          disabled={Boolean(uploadState)}
        />
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'flex flex-col items-center justify-center rounded-card border-2 border-dashed px-6 py-10 text-center transition-smooth',
          dragging
            ? 'border-primary bg-primary-soft/50'
            : 'border-line-strong bg-canvas/60 hover:border-primary/50 hover:bg-subtle/40'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleSelect}
          className="hidden"
          aria-label={t('documents.browseFiles')}
        />

        {uploadState ? (
          <div className="w-full max-w-md space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              {uploadState.progress >= 100 ? (
                <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
              ) : (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              )}
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-ink">{t('documents.uploadingTitle')}</p>
              <p className="truncate font-mono text-xs text-ink-muted">{uploadState.fileName}</p>
            </div>
            <ProgressBar
              value={uploadState.progress}
              label={stageLabel(uploadState.stage)}
              showValue
              tone={uploadState.progress >= 100 ? 'success' : 'primary'}
            />
          </div>
        ) : (
          <>
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <FileUp className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="text-sm font-semibold text-ink sm:text-base">
              {t('documents.dropzoneTitle')}
            </h3>
            <p className="mt-1 max-w-md text-xs text-ink-secondary sm:text-sm">
              {t('documents.dropzoneHint')}
            </p>
            <Button
              variant="primary"
              size="sm"
              leftIcon={FileUp}
              onClick={() => inputRef.current?.click()}
              className="mt-5"
            >
              {t('documents.browseFiles')}
            </Button>
          </>
        )}
      </div>

      {validationError ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {validationError}
        </p>
      ) : null}
    </Card>
  );
}
