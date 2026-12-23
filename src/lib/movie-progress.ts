export interface MovieProgress {
  position: number;
  duration: number;
  completed?: boolean;
}

export function readMovieProgress(position: unknown, duration: unknown): MovieProgress | null {
  if (typeof position !== 'number' || typeof duration !== 'number' ||
      !Number.isFinite(position) || !Number.isFinite(duration) ||
      position < 0 || duration < 1 || duration > 86_400 || position > duration + 5) {
    return null;
  }
  return { position: Math.floor(Math.min(position, duration)), duration: Math.floor(duration) };
}

export function resumePosition(progress?: MovieProgress) {
  const valid = readMovieProgress(progress?.position, progress?.duration);
  return valid && !progress?.completed && valid.position < valid.duration - 5 ? valid.position : 0;
}
