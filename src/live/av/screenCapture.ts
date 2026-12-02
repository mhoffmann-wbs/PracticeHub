// The host's screen for sharing (docs/plan/25-av-upgrades.md). Browser-only.

/** Why screen sharing didn't start: the user cancelled or the browser can't. */
export type ScreenError = 'cancelled' | 'unsupported' | 'failed';

/**
 * Asks the browser for a screen, window or tab. Detail over motion and a low frame rate keep text
 * sharp and the upload small (the stream goes to every participant). `onEnded`: the user stopped
 * sharing in the browser's own bar.
 */
export async function captureScreen(onEnded: () => void): Promise<{ stream: MediaStream } | { error: ScreenError }> {
  if (!navigator.mediaDevices?.getDisplayMedia) return { error: 'unsupported' };
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { max: 10 }, width: { max: 1920 }, height: { max: 1080 } }, audio: false });
    for (const track of stream.getVideoTracks()) {
      track.contentHint = 'detail';
      track.addEventListener('ended', onEnded);
    }
    return { stream };
  } catch (e) {
    const name = e instanceof DOMException ? e.name : '';
    return { error: name === 'NotAllowedError' || name === 'AbortError' ? 'cancelled' : 'failed' };
  }
}

export const stopCapture = (stream: MediaStream) => stream.getTracks().forEach((t) => t.stop());
