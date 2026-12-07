export const soundtrack = [
  { id: 'double-parked', title: 'Double Parked', style: 'Skate punk', url: new URL('./tracks/double-parked.mp3', import.meta.url).href },
  { id: 'after-the-last-train', title: 'After the Last Train', style: 'Hip-hop', url: new URL('./tracks/after-the-last-train.mp3', import.meta.url).href },
] as const;
export type TrackId = typeof soundtrack[number]['id'];

export function createSoundtrack(
  initial: TrackId, createMedia: () => HTMLAudioElement, onChange: (id: TrackId) => void,
) {
  let track = soundtrack.find(entry => entry.id === initial) ?? soundtrack[0];
  let media: HTMLAudioElement | undefined;
  let active = false;
  function select(id: TrackId) {
    const next = soundtrack.find(entry => entry.id === id);
    if (!next || track === next) return;
    track = next;
    if (media) {
      media.src = track.url;
      if (active) void media.play().catch(() => {});
    }
    onChange(track.id);
  }
  function setPlaying(value: boolean) {
    active = value;
    if (!active) { media?.pause(); return; }
    if (!media) {
      media = createMedia();
      media.preload = 'none';
      media.src = track.url;
      media.onended = () => {
        if (active) select(soundtrack[(soundtrack.indexOf(track) + 1) % soundtrack.length].id);
      };
    }
    if (media.paused) void media.play().catch(() => {});
  }
  function dispose() {
    active = false;
    if (!media) return;
    media.onended = null;
    media.pause();
    media.removeAttribute('src');
    media.load();
    media = undefined;
  }
  return { select, setPlaying, dispose };
}
