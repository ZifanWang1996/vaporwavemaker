import { zipSync } from 'fflate';
import { drawCover, center, palettes, titleStart, artistStart, type Point, type Recipe } from '../components/native/cover-render';
import type { CapabilityRunner, CapabilityResult } from './capability-runtime';

export type LayoutSettings = { crop: Point; recipe: Recipe; titleAt: Point; artistAt: Point };
export const initialLayout: LayoutSettings = { crop: center, recipe: palettes['Neon rose'], titleAt: titleStart, artistAt: artistStart };
export type SeriesJob = { id: string; blob: Blob };
export type CoverSession = {
  image?: HTMLImageElement;
  proof?: HTMLCanvasElement;
  layout?: LayoutSettings | null;
  titles?: string[];
  pending?: { current: SeriesJob | null };
  progress?: (completed: number, total: number) => void;
};

export async function seriesApi(path: string, method = 'GET', body?: unknown) {
  const response = await fetch('/api/series/' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!response.ok) throw Error(response.status === 401 ? 'Sign in to use your Series subscription.' : response.status === 403 ? 'An active Series subscription is needed.' : response.status === 409 ? 'Your layout or monthly export limit has been reached.' : 'Series is unavailable. Your photos are still here.');
  return response.json();
}

function encodeProof(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob?.size && blob.type === 'image/png') resolve(blob);
    else reject(Error('PNG encoding failed.'));
  }, 'image/png'));
}

async function encode(photo: File, layout: LayoutSettings, title: string, artist: string, decoded?: HTMLImageElement) {
  const url = decoded ? undefined : URL.createObjectURL(photo);
  try {
    const image = decoded ?? new Image();
    if (url) { image.src = url; await image.decode(); }
    const canvas = document.createElement('canvas');
    drawCover(canvas, image, layout.crop, layout.recipe, title, artist, layout.titleAt, layout.artistAt);
    return await encodeProof(canvas);
  } finally { if (url) URL.revokeObjectURL(url); }
}
function result(blob: Blob, name: string): CapabilityResult {
  return { status: 'success', file: { url: URL.createObjectURL(blob), name, bytes: blob.size, mimeType: blob.type } };
}
export function downloadFile(output: CapabilityResult) {
  if (!output.file) throw Error(output.message || 'Export failed.');
  const {url, name} = output.file;
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a);
  try { a.click(); } finally { a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 60000); }
}
export const exportCover: CapabilityRunner = async (values, {coverSession: session}) => {
  if (!(values.photo instanceof File)) throw Error('Choose a photo first.');
  if (session?.proof) return result(await encodeProof(session.proof), 'vaporwave-cover.png');
  return result(await encode(values.photo, session?.layout ?? initialLayout, String(values.title ?? ''), String(values.artist ?? ''), session?.image), 'vaporwave-cover.png');
};

function requestId() {
  const random = crypto.randomUUID(), time = Date.now().toString(16).padStart(12, '0');
  return `${time.slice(0,8)}-${time.slice(8)}-7${random.slice(15,18)}${random.slice(18)}`;
}
export const exportSeries: CapabilityRunner = async (values, {coverSession: session}) => {
  const pending = session?.pending ?? {current: null};
  if (!pending.current) {
    const files = Array.isArray(values.photos) ? values.photos : values.photos instanceof File ? [values.photos] : [];
    let layout = session?.layout;
    if (!session && typeof values['layout-name'] === 'string') {
      const { layouts }: { layouts: {name: string; settings: LayoutSettings}[] } = await seriesApi('layouts');
      layout = layouts.find(row => row.name === values['layout-name'])?.settings;
    }
    if (!layout || !files.length || files.length > 5) throw Error('Apply a layout and choose one to five photos first.');
    const {id} = await seriesApi('exports/reserve', 'POST', { request_id: requestId(), count: files.length });
    try {
      const entries: Record<string, Uint8Array> = {};
      for (const [i, file] of files.entries()) {
        session?.progress?.(i, files.length);
        const blob = await encode(file, layout, session?.titles?.[i] ?? (i === 0 ? String(values['new-title'] ?? '') : ''), '');
        entries[`cover-${i+1}.png`] = new Uint8Array(await blob.arrayBuffer());
      }
      session?.progress?.(files.length, files.length);
      pending.current = {id, blob: new Blob([new Uint8Array(zipSync(entries, {level: 0}))], {type: 'application/zip'})};
    } catch (error) { await seriesApi(`exports/${id}/release`, 'POST'); throw error; }
  }
  // On an interrupted commit the UI retains this same reservation and archive.
  const job = pending.current;
  await seriesApi(`exports/${job.id}/commit`, 'POST');
  return result(job.blob, 'cover-series.zip');
};
