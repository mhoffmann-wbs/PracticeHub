import { Component, Suspense, use, type ComponentType, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '../../ui/Skeleton';
import { EXAMPLES, loadExamples, type ExampleModule } from './examples';
import styles from './Guide.module.css';

const loaded = new Map<ExampleModule, Promise<Record<string, ComponentType>>>();

function examplesOf(module: ExampleModule) {
  let examples = loaded.get(module);
  if (!examples) {
    examples = loadExamples(module);
    loaded.set(module, examples);
  }
  return examples;
}

function Shown({ id }: { id: string }) {
  const module = EXAMPLES[id];
  const examples = module ? use(examplesOf(module)) : {};
  const Found = examples[id];
  return Found ? <Found /> : <Missing />;
}

function Missing() {
  const { t } = useTranslation();
  return <p>{t('guide.exampleMissing')}</p>;
}

/** A rendered example in a frame like a screenshot; it can't be clicked or focused (inert). */
export function Example({ id }: { id: string }) {
  const { t } = useTranslation();
  return (
    <figure className={styles.example} data-example={id}>
      <figcaption className={styles.exampleLabel}>{t('guide.example')}</figcaption>
      <div className={styles.screen} inert>
        <Failsafe fallback={<Missing />}>
          <Suspense fallback={<Skeleton lines={4} />}>
            <Shown id={id} />
          </Suspense>
        </Failsafe>
      </div>
    </figure>
  );
}

/** A broken example shouldn't take the tutorial page down with it. */
class Failsafe extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
