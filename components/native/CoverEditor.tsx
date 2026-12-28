"use client";

import { countCover } from "./CoverCounter";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { SIZE, artistStart, center, clamp, cropFor, drawCover, palettes, titleStart } from "./cover-render";
import type { Palette, Point, Recipe } from "./cover-render";

import { capabilityRunners } from '@/lib/capabilities';
import type { CapabilityResult } from '@/lib/capability-runtime';

const exportLabel = "Export 1080 × 1080 PNG";
const adjustments = [
  { key: "strength", label: "Palette strength", max: 100 },
  { key: "lines", label: "Scanlines", max: 75 },
  { key: "shift", label: "Color shift", max: 24 },
  { key: "glow", label: "Glow", max: 100 },
  { key: "saturation", label: "Saturation", max: 200 },
] as const;

type Source = { image: HTMLImageElement; url: string; file: File };
type View = "preview" | "original";

export default function CoverEditor({ chooseLabel }: { chooseLabel: string }) {
  const [source, setSource] = useState<Source | null>(null);
  const [view, setView] = useState<View>("preview");
  const [crop, setCrop] = useState(center);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [titleAt, setTitleAt] = useState(titleStart);
  const [artistAt, setArtistAt] = useState(artistStart);
  const [layer, setLayer] = useState<"title" | "artist">("title");
  const [palette, setPalette] = useState<Palette>("Neon rose");
  const [recipe, setRecipe] = useState<Recipe>(palettes["Neon rose"]);
  const [fineTuneOpen, setFineTuneOpen] = useState(false);
  const [thumbnail, setThumbnail] = useState(false);
  const [recipeCode, setRecipeCode] = useState('');
  const [download, setDownload] = useState<NonNullable<CapabilityResult['file']> | null>(null);
  const downloadLink = useRef<HTMLAnchorElement>(null);
  const revision = useRef(0);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [over, setOver] = useState(false);
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const original = useRef<HTMLDivElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const generation = useRef(0);
  const encoding = useRef(false);
  const drag = useRef<{ id: number; x: number; y: number; at: Point } | null>(null);

  useLayoutEffect(() => () => { generation.current += 1; revision.current += 1; }, []);
  useEffect(() => {
    if (!download) return;
    downloadLink.current?.click();
    return () => URL.revokeObjectURL(download.url);
  }, [download]);
  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url); }, [source]);
  useLayoutEffect(() => {
    revision.current += 1;
    setDownload(null);
    if (loading || !source || !canvas.current) {
      window.dispatchEvent(new CustomEvent('cover-layout', { detail: null }));
      return;
    }
    try {
      drawCover(canvas.current, source.image, crop, recipe, title, artist, titleAt, artistAt);
      window.dispatchEvent(new CustomEvent('cover-layout', { detail: {crop, recipe, titleAt, artistAt} }));
      setReady(true);
      setStatus('Photo ready. Edit or export your cover.');
    } catch {
      window.dispatchEvent(new CustomEvent('cover-layout', { detail: null }));
      setReady(false);
      setStatus("The cover couldn’t be drawn. Try choosing the photo again.");
    }
  }, [loading, source, crop, recipe, title, artist, titleAt, artistAt]);

  async function readPhoto(file: File) {
    const job = ++generation.current;
    revision.current += 1;
    setDownload(null);
    setLoading(true);
    setStatus("Reading photo…");
    const url = URL.createObjectURL(file);
    const image = new Image();
    try {
      // Register handlers before setting src. Unlike waiting on decode(), load
      // also works when the browser defers an explicit decode of a large photo.
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('Unreadable photo'));
        image.src = url;
      });
      image.onload = image.onerror = null;
      if (!image.naturalWidth || !image.naturalHeight) throw new Error("Empty image");
      if (job !== generation.current) { URL.revokeObjectURL(url); return; }
      setSource({ image, url, file });
      setCrop(center);
      setView("preview");
    } catch {
      URL.revokeObjectURL(url);
      if (job === generation.current) {
        setSource(null);
        setReady(false);
        setStatus("This photo couldn’t be read. Try a JPEG, PNG or WebP.");
      }
    } finally {
      if (job === generation.current) setLoading(false);
    }
  }

  async function exportCover() {
    if (encoding.current) return;
    if (!source) { photoInput.current?.focus(); return; }
    const proof = canvas.current;
    if (loading || !ready || !proof) return;
    const version = revision.current;
    setBusy(true);
    encoding.current = true;
    countCover("task_start");
    setStatus("Encoding PNG…");
    try {
      const output = await capabilityRunners.cover({photo: source.file, title, artist, view}, {
        params: {}, coverSession: {proof},
      });
      if (!output.file) throw new Error('No PNG returned');
      if (version !== revision.current) {
        URL.revokeObjectURL(output.file.url);
        return;
      }
      countCover("task_complete");
      setDownload(output.file);
      setStatus('PNG ready.');
    } catch {
      if (version === revision.current) {
        countCover("task_error");
        setStatus("The PNG couldn’t be saved. Your cover is still here; try exporting again.");
      }
    } finally {
      encoding.current = false;
      setBusy(false);
    }
  }

  const image = source?.image;
  const frame = image ? cropFor(image, crop) : null;
  const activeAt = layer === "title" ? titleAt : artistAt;
  const updateLetter = layer === "title" ? setTitleAt : setArtistAt;
  function nudge(event: KeyboardEvent<HTMLButtonElement>, update: (fn: (p: Point) => Point) => void, isCrop = false) {
    const key = event.key;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.08 : 0.02;
    const moveX = isCrop && image && frame && image.naturalWidth === frame.edge ? 0 : step;
    const moveY = isCrop && image && frame && image.naturalHeight === frame.edge ? 0 : step;
    update(p => ({ x: clamp(p.x + (key === "ArrowLeft" ? -moveX : key === "ArrowRight" ? moveX : 0)), y: clamp(p.y + (key === "ArrowUp" ? -moveY : key === "ArrowDown" ? moveY : 0)) }));
  }
  function begin(event: PointerEvent<HTMLButtonElement>, at: Point) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, at };
  }
  function move(event: PointerEvent<HTMLButtonElement>, isCrop: boolean) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId || !image || !frame) return;
    const bounds = (isCrop ? original.current : canvas.current)?.getBoundingClientRect();
    if (!bounds) return;
    const width = bounds.width * (isCrop ? 1 - frame.edge / image.naturalWidth : 1);
    const height = bounds.height * (isCrop ? 1 - frame.edge / image.naturalHeight : 1);
    (isCrop ? setCrop : updateLetter)({ x: width > 0 ? clamp(start.at.x + (event.clientX - start.x) / width) : start.at.x, y: height > 0 ? clamp(start.at.y + (event.clientY - start.y) / height) : start.at.y });
  }
  const selectedText = layer === "title" ? title : artist;

  async function example(){try{const r=await fetch('/images/earthrise.jpg');if(!r.ok)throw Error();await readPhoto(new File([await r.blob()],'Earthrise.jpg',{type:'image/jpeg'}));}catch{setStatus('Example unavailable. Choose a local photo.')}}
  function importRecipe(code:string){try{if(!code.startsWith('recipe:v1:'))throw Error();const r=JSON.parse(atob(code.trim().slice(10)));if(r.renderMode!=='mosaic'||r.fontSize!==14||r.contrast!==115||r.overlayColor?.toLowerCase()!=='#ff3cac'||r.overlayOpacity!==34||r.pfx?.chromatic?.offset!==5||r.pfx?.scanLines?.intensity!==24||r.pfx?.bloom?.intensity!==30||r.pfx?.vignette?.intensity!==38)throw Error();setRecipe({...palettes[palette],tint:'#ff3cac',mosaic:14,vignette:38,strength:34,shift:5,lines:24,glow:30,saturation:100});setStatus('Vaporwave recipe applied.');}catch{setStatus('Use the ASCII Magic Vaporwave recipe code.')}}
  return <section className="editor panel" aria-label="Cover maker" data-capability="cover" data-operation="cover">
    <div className="editor-source">
      <div className="station-label">Source photo</div>
      <div className="drop-zone" data-over={over} onDragOver={event => { event.preventDefault(); setOver(true); }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }} onDrop={event => { event.preventDefault(); setOver(false); const file = event.dataTransfer.files[0]; if (file) void readPhoto(file); }}>
        <button type="button" className={`button pick ${source ? "" : "primary"}`} onClick={() => { const input = photoInput.current; if (input) { input.value = ""; input.click(); } }}>{source ? "Choose another photo" : chooseLabel}</button>
        <input className="photo-input" ref={photoInput} id="photo" data-tool-input="photo" name="photo" aria-label="Choose a photo" type="file" accept="image/*" onChange={event => { const file = event.currentTarget.files?.[0]; if (file) void readPhoto(file); }} />
        <p>{source ? source.file.name : "Or drop a photo here. It stays on your device."}</p>
      </div>
      {!source && <small><button type="button" className="text-action" data-shipsite-example disabled={loading} onClick={example}>Try Earthrise</button> · <a data-shipsite-example-credit href="https://www.nasa.gov/image-article/apollo-8-earthrise/">William Anders / NASA</a></small>}
    </div>
    <div className="editor-proof">
      <div className="proof-head"><div className="station-label">Square proof</div>{source && <label className="view-field" htmlFor="view"><span>View</span><select id="view" data-tool-input="view" value={view} onChange={event => setView(event.target.value === "original" ? "original" : "preview")}><option value="preview">Cover preview</option><option value="original">Original and crop frame</option></select></label>}</div>
      <div className="proof-square" data-thumbnail={thumbnail && view === 'preview'}>
        {!source && <div className="proof-empty"><span className="proof-outline" aria-hidden="true" /><p>Your cover preview</p><small>1080 × 1080 pixels</small></div>}
        {source && <>
          <canvas ref={canvas} width={SIZE} height={SIZE} aria-label="Edited square cover" hidden={view !== "preview"} />
          {view === "preview" && selectedText.trim() && <button type="button" className="letter-handle" style={{ left: `${clamp(activeAt.x, 0.07, 0.93) * 100}%`, top: `${clamp(activeAt.y, 0.07, 0.93) * 100}%` }} aria-label={`Move ${layer} lettering`} aria-describedby="letter-help" onKeyDown={event => nudge(event, updateLetter)} onPointerDown={event => begin(event, activeAt)} onPointerMove={event => move(event, false)} onLostPointerCapture={() => { drag.current = null; }}>↔</button>}
          {view === "original" && image && frame && <div className="proof-original" ref={original} style={{ width: `${Math.min(1, image.naturalWidth / image.naturalHeight) * 100}%`, aspectRatio: `${image.naturalWidth} / ${image.naturalHeight}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- this is a local object URL */}
            <img src={source.url} alt="Original photo" draggable={false} />
            <button type="button" data-crop-frame className="crop-frame" style={{ left: `${frame.x / image.naturalWidth * 100}%`, top: `${frame.y / image.naturalHeight * 100}%`, width: `${frame.edge / image.naturalWidth * 100}%`, height: `${frame.edge / image.naturalHeight * 100}%` }} aria-label="Move square crop frame" aria-describedby="crop-help" onKeyDown={event => nudge(event, setCrop, true)} onPointerDown={event => begin(event, crop)} onPointerMove={event => move(event, true)} onLostPointerCapture={() => { drag.current = null; }} />
          </div>}
        </>}
      </div>
      {source && <button className="text-action" type="button" aria-pressed={view === 'preview' && thumbnail} onClick={() => { setThumbnail(view === 'original' || !thumbnail); setView('preview'); }}>Thumbnail proof</button>}
      {view === "original" && <small id="crop-help">Drag the square or use arrow keys to frame your photo.</small>}
      <div className="export-bar"><button className={`button ${source ? "primary" : ""}`} type="button" data-tool-primary data-operation="cover" disabled={!source || loading || !ready || busy} onClick={exportCover}>{busy ? "Encoding PNG…" : exportLabel}</button><span>Watermark-free</span></div>
      <div data-tool-result>{download && <>
        <a ref={downloadLink} onClick={() => countCover("export")} href={download.url} download={download.name}>Download edited PNG</a>
        <p>How did your cover turn out? <a href="/contact/">Share a review (optional)</a></p>
      </>}</div>
      <p className="editor-status" role="status">{status}</p>
    </div>
    <div className="editor-settings" hidden={!image}>
      <div className="station-label">Lettering &amp; color</div>
      <div className="editor-fields">
        <label htmlFor="title">Title<input id="title" data-tool-input="title" name="title" value={title} maxLength={100} onFocus={() => setLayer("title")} onChange={event => setTitle(event.target.value)} /></label>
        <label htmlFor="artist">Artist<input id="artist" data-tool-input="artist" name="artist" value={artist} maxLength={100} onFocus={() => setLayer("artist")} onChange={event => setArtist(event.target.value)} /></label>
        <label className="palette-desktop" htmlFor="palette">Palette<select id="palette" value={palette} onChange={event => { const next = event.target.value as Palette; setPalette(next); setRecipe(palettes[next]); }}>{Object.keys(palettes).map(name => <option key={name}>{name}</option>)}</select></label>
      </div>
      <div className="palette-strip" role="group" aria-label="Palette">{Object.keys(palettes).map(name=><button type="button" key={name} aria-pressed={name===palette} onClick={()=>{const next=name as Palette;setPalette(next);setRecipe(palettes[next]);}}>{name}</button>)}</div>
      <details className="adjustments" onToggle={event => setFineTuneOpen(event.currentTarget.open)}>
        <summary>Fine-tune color and lettering</summary>
        {fineTuneOpen && <div className="fine-controls">
          <button type="button" onClick={() => setRecipe({...palettes[palette]})}>Restore preset</button>
          <label htmlFor="recipe-code">ASCII Magic recipe code</label>
          <input id="recipe-code" value={recipeCode} onChange={event => setRecipeCode(event.target.value)} />
          <button type="button" onClick={() => importRecipe(recipeCode.trim())}>Import recipe</button>
          <div><label id="letter-layer-label" htmlFor="letter-layer">Move lettering</label>
            <select id="letter-layer" aria-labelledby="letter-layer-label" value={layer} onChange={event => setLayer(event.target.value === 'artist' ? 'artist' : 'title')}><option value="title">Title</option><option value="artist">Artist</option></select>
          </div>
          {adjustments.map(({ key, label, max }) => <div className="range-field" key={key}>
            <div><label htmlFor={`cover-${key}`} id={`label-${key}`}>{label}</label> <output htmlFor={`cover-${key}`}>{recipe[key]}</output></div>
            <input type="range" id={`cover-${key}`} aria-labelledby={`label-${key}`} min={0} max={max} value={recipe[key]} onChange={event => { const value = event.currentTarget.valueAsNumber; setRecipe(current => ({ ...current, [key]: value })); }} />
          </div>)}
        </div>}
      </details>
      <small id="letter-help">After typing, drag the handle on the preview or move it with the arrow keys.</small>
    </div>
  </section>;
}
