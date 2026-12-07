import { createContext, useCallback, useContext, useId, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import styles from './Confirm.module.css';
import { Dialog } from './Dialog';
import { Input } from './Field';

// The app's own confirm and prompt dialogs, in place of window.confirm and window.prompt: awaited
// like them (`if (!(await confirm(message))) return;`), one at a time.

export interface ConfirmOptions {
  /** The heading; the message is the text below it. Default: "Are you sure?". */
  title?: string;
  /** The button that confirms. Default: "OK". */
  confirmLabel?: string;
  /** Deleting or leaving: the button is red. */
  danger?: boolean;
}

export interface PromptOptions {
  /** The text the field starts with. */
  initial?: string;
  confirmLabel?: string;
}

type Confirm = (message: string, options?: ConfirmOptions) => Promise<boolean>;
/** Resolves to the text entered, or null when cancelled. */
type Prompt = (label: string, options?: PromptOptions) => Promise<string | null>;

type Request =
  | { kind: 'confirm'; message: string; options: ConfirmOptions; resolve: (ok: boolean) => void }
  | { kind: 'prompt'; label: string; options: PromptOptions; resolve: (value: string | null) => void };

const ConfirmContext = createContext<{ confirm: Confirm; prompt: Prompt } | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);

  const confirm = useCallback<Confirm>((message, options = {}) => new Promise((resolve) => setRequest({ kind: 'confirm', message, options, resolve })), []);
  const prompt = useCallback<Prompt>((label, options = {}) => new Promise((resolve) => setRequest({ kind: 'prompt', label, options, resolve })), []);
  const value = useMemo(() => ({ confirm, prompt }), [confirm, prompt]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {request?.kind === 'confirm' && <ConfirmDialog request={request} onDone={() => setRequest(null)} />}
      {request?.kind === 'prompt' && <PromptDialog request={request} onDone={() => setRequest(null)} />}
    </ConfirmContext.Provider>
  );
}

function ConfirmDialog({ request, onDone }: { request: Extract<Request, { kind: 'confirm' }>; onDone: () => void }) {
  const { t } = useTranslation();
  const { message, options, resolve } = request;
  const close = (ok: boolean) => {
    resolve(ok);
    onDone();
  };
  return (
    <Dialog
      open
      size="s"
      onClose={() => close(false)}
      title={options.title ?? t('ui.confirmTitle')}
      footer={
        <>
          <Button onClick={() => close(false)}>{t('ui.cancel')}</Button>
          <Button variant={options.danger ? 'danger' : 'primary'} autoFocus onClick={() => close(true)}>
            {options.confirmLabel ?? t('ui.ok')}
          </Button>
        </>
      }
    >
      <p className={styles.message}>{message}</p>
    </Dialog>
  );
}

function PromptDialog({ request, onDone }: { request: Extract<Request, { kind: 'prompt' }>; onDone: () => void }) {
  const { t } = useTranslation();
  const { label, options, resolve } = request;
  const [value, setValue] = useState(options.initial ?? '');
  const formId = useId();
  const close = (result: string | null) => {
    resolve(result);
    onDone();
  };
  return (
    <Dialog
      open
      size="s"
      onClose={() => close(null)}
      title={label}
      footer={
        <>
          <Button onClick={() => close(null)}>{t('ui.cancel')}</Button>
          <Button type="submit" form={formId} variant="primary">
            {options.confirmLabel ?? t('ui.ok')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          close(value);
        }}
      >
        <Input aria-label={label} value={value} autoFocus onChange={(e) => setValue(e.target.value)} />
      </form>
    </Dialog>
  );
}

/** Asks before doing something; outside the provider (unit tests), the browser's own dialog. */
export function useConfirm(): Confirm {
  return useContext(ConfirmContext)?.confirm ?? fallbackConfirm;
}

export function usePrompt(): Prompt {
  return useContext(ConfirmContext)?.prompt ?? fallbackPrompt;
}

const fallbackConfirm: Confirm = async (message) => window.confirm(message);
const fallbackPrompt: Prompt = async (label, options) => window.prompt(label, options?.initial);
