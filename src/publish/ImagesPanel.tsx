import { ClipboardCopy, ImagePlus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IMAGE_TYPES, imageName, imageNameOf, isImagePath, MAX_IMAGE_BYTES } from '../content/images';
import type { FileChange } from './github';
import { usePublisher } from './session';
import { IconButton } from '../ui/Button';
import { Card } from '../ui/Card';
import type { ImageResolver } from '../ui/renderMarkdown';
import { useToast } from '../ui/Toast';
import styles from './Publish.module.css';

// The images of an item in a library editor (flashcard packs, quizzes): those on main and new
// uploads, shown in a panel, published with the item (docs/plan/21-flashcard-images.md).

/** An image in the editor: on main already, or new (with its bytes, to publish). */
export interface EditImage {
  name: string;
  /** For the preview: the published image, or an object URL of a new one. */
  url: string;
  bytes?: Uint8Array;
}

export const imageObjectUrl = (name: string, bytes: Uint8Array) => URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: IMAGE_TYPES[name.split('.').pop()!] }));

/** The editor's images, starting from `initial`; new images' object URLs live until the editor closes. */
export function useEditImages(initial: () => EditImage[]) {
  const { t } = useTranslation();
  const [images, setImages] = useState<EditImage[]>(initial);
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  }, [images]);
  useEffect(() => {
    return () => latest.current.forEach((i) => i.bytes && URL.revokeObjectURL(i.url));
  }, []);
  const resolve = useMemo<ImageResolver>(() => (src) => images.find((i) => i.name === imageNameOf(src))?.url, [images]);

  /** Adds valid files under safe, unique names; returns the problems with the others. */
  const add = async (files: File[]): Promise<string[]> => {
    const found: string[] = [];
    const taken = new Set(images.map((i) => i.name));
    const added: EditImage[] = [];
    for (const file of files) {
      if (!isImagePath(file.name)) found.push(t('images.type', { name: file.name }));
      else if (file.size > MAX_IMAGE_BYTES) found.push(t('images.tooBig', { name: file.name, kb: MAX_IMAGE_BYTES / 1024 }));
      else {
        const name = imageName(file.name, taken);
        taken.add(name);
        const bytes = new Uint8Array(await file.arrayBuffer());
        added.push({ name, bytes, url: imageObjectUrl(name, bytes) });
      }
    }
    setImages((list) => [...list, ...added]);
    return found;
  };

  const remove = (name: string) => {
    const image = images.find((i) => i.name === name);
    if (image?.bytes) URL.revokeObjectURL(image.url);
    setImages((list) => list.filter((i) => i.name !== name));
  };

  return { images, add, remove, resolve };
}

/** The names of the images in `dir` on main (undefined while loading), once GitHub is connected. */
export function useImagesOnMain(dir: string): string[] | { error: unknown; retry: () => void } | undefined {
  const github = usePublisher().github;
  const [attempt, setAttempt] = useState(0);
  const [names, setNames] = useState<{ key: string; value: string[] | { error: unknown } }>();
  const key = `${dir} ${attempt}`;
  useEffect(() => {
    if (!github) return;
    let cancelled = false;
    github.listFiles(dir).then(
      (files) => !cancelled && setNames({ key, value: files.filter(isImagePath) }),
      (error: unknown) => !cancelled && setNames({ key, value: { error } }),
    );
    return () => {
      cancelled = true;
    };
  }, [github, dir, key]);
  if (names?.key !== key) return undefined;
  return Array.isArray(names.value) ? names.value : { error: names.value.error, retry: () => setAttempt((n) => n + 1) };
}

/**
 * The file changes for the images in `dir`: new ones added, those on main (`onMain`) that were
 * removed deleted; and the lines for the pull request.
 */
export function imageChanges(images: readonly EditImage[], onMain: readonly string[], dir: string): { files: FileChange[]; changes: string[] } {
  const added = images.filter((i) => i.bytes);
  const removed = onMain.filter((name) => !images.some((i) => i.name === name));
  const files: FileChange[] = [...added.map((i) => ({ path: `${dir}/${i.name}`, content: null, bytes: i.bytes })), ...removed.map((name) => ({ path: `${dir}/${name}`, content: null }))];
  const changes: string[] = [];
  if (added.length) changes.push(`New image(s): ${added.map((i) => i.name).join(', ')}.`);
  if (removed.length) changes.push(`Removed image(s): ${removed.join(', ')}.`);
  return { files, changes };
}

/** Lists the images with a button to copy each one's Markdown, and adds or removes images. */
export function ImagesPanel({
  id,
  hint,
  images,
  onAdd,
  onRemove,
  className,
}: {
  /** Id of the heading (the panel is labelled by it). */
  id: string;
  hint: ReactNode;
  images: readonly EditImage[];
  onAdd: (files: File[]) => void;
  onRemove: (name: string) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const toast = useToast();
  return (
    <Card as="section" className={className ?? styles.imagesPanel} aria-labelledby={id}>
      <h2 id={id}>{t('images.title')}</h2>
      <p className={styles.muted}>{hint}</p>
      {images.length > 0 && (
        <ul className={styles.imageList}>
          {images.map((image) => (
            <li key={image.name} className={styles.imageItem}>
              <img src={image.url} alt="" className={styles.imageThumb} />
              <code className={styles.imageName}>{`images/${image.name}`}</code>
              <span className={styles.imageActions}>
                <IconButton
                  label={t('images.copy', { name: image.name })}
                  icon={<ClipboardCopy size={18} />}
                  onClick={() =>
                    void navigator.clipboard.writeText(`![](images/${image.name})`).then(
                      () => toast(t('images.copied'), 'success'),
                      () => toast(t('images.copyFailed'), 'error'),
                    )
                  }
                />
                <IconButton label={t('images.remove', { name: image.name })} icon={<Trash2 size={18} />} onClick={() => onRemove(image.name)} />
              </span>
            </li>
          ))}
        </ul>
      )}
      <label className={styles.fileButton}>
        <ImagePlus size={18} aria-hidden="true" /> {t('images.add')}
        <input
          type="file"
          multiple
          accept={Object.keys(IMAGE_TYPES)
            .map((ext) => `.${ext}`)
            .join(',')}
          onChange={(e) => {
            const list = [...(e.target.files ?? [])];
            e.target.value = '';
            onAdd(list);
          }}
        />
      </label>
    </Card>
  );
}
