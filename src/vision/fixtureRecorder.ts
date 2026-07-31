import type { PoseFrame } from './types';

export function createFixtureRecorder() {
  const frames: PoseFrame[] = [];
  return {
    record(frame: PoseFrame) {
      frames.push(frame);
    },
    downloadAsJsonl(filename: string) {
      const jsonl = frames.map((f) => JSON.stringify(f)).join('\n');
      const blob = new Blob([jsonl], { type: 'application/jsonl' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    },
  };
}
