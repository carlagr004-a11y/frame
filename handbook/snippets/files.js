// From the AI Showcase project. Getting files in and out of a page: drop zones, saving results,
// pictures at a sensible size, and working directly in a folder on the visitor's computer.

/**
 * Accept files dropped anywhere on the page. Returns a function that removes the listeners.
 * @param {(files: File[]) => void} onFiles
 * @param {{ accept?: (file: File) => boolean, target?: HTMLElement }} [options]
 */
export function acceptDrops(onFiles, { accept = () => true, target = document.body } = {}) {
  const over = (/** @type {DragEvent} */ e) => {
    e.preventDefault();
    target.classList.add('dragging');
  };
  const leave = () => target.classList.remove('dragging');
  const drop = (/** @type {DragEvent} */ e) => {
    e.preventDefault();
    leave();
    const files = [...(e.dataTransfer?.files ?? [])].filter(accept);
    if (files.length) onFiles(files);
  };
  target.addEventListener('dragover', over);
  target.addEventListener('dragleave', leave);
  target.addEventListener('drop', drop);
  return () => {
    target.removeEventListener('dragover', over);
    target.removeEventListener('dragleave', leave);
    target.removeEventListener('drop', drop);
  };
}

/** Let the visitor save a Blob (a picture, a ZIP, a JSON file). @param {Blob} blob @param {string} name */
export function saveBlob(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** Save JSON data as a file. @param {unknown} data @param {string} name */
export const saveJson = (data, name) => saveBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), name);

/** Save a canvas as PNG. @param {HTMLCanvasElement} canvas @param {string} name */
export const saveCanvas = (canvas, name) => canvas.toBlob((blob) => blob && saveBlob(blob, name), 'image/png');

/**
 * A picture file or URL as an ImageBitmap, at most maxSide pixels on its long side. Phone photos
 * are 4000 pixels wide; models work at 224 to 1024, and smaller pictures are faster to send to a
 * worker and to draw. createImageBitmap also respects the photo's rotation (EXIF).
 * @param {Blob | string} source
 * @param {number} [maxSide]
 */
export async function loadPicture(source, maxSide = 1024) {
  const blob = typeof source === 'string' ? await (await fetch(source)).blob() : source;
  const full = await createImageBitmap(blob);
  const scale = Math.min(1, maxSide / Math.max(full.width, full.height));
  if (scale === 1) return full;
  const small = await createImageBitmap(full, { resizeWidth: Math.round(full.width * scale), resizeHeight: Math.round(full.height * scale), resizeQuality: 'high' });
  full.close();
  return small;
}

/** True in Chrome and Edge on desktop; Safari, Firefox and phones lack the folder picker. */
export const folderAccessSupported = () => typeof (/** @type {any} */ (globalThis).showDirectoryPicker) === 'function';

/**
 * Open a folder on the visitor's computer to read and write files in it (File System Access API).
 * The browser asks once per visit. Offer a fallback (file input and saveBlob) for other browsers.
 *
 *   const folder = await openFolder();
 *   for (const file of await folder.files()) ...
 *   await folder.write('001.txt', 'a caption');
 */
export async function openFolder() {
  const dir = await /** @type {any} */ (globalThis).showDirectoryPicker({ mode: 'readwrite' });
  return {
    name: dir.name,
    /** Every file directly in the folder (not in subfolders). @returns {Promise<File[]>} */
    async files() {
      const out = [];
      for await (const handle of dir.values()) if (handle.kind === 'file') out.push(await handle.getFile());
      return out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    },
    /** @param {string} name @param {Blob | string} data */
    async write(name, data) {
      const handle = await dir.getFileHandle(name, { create: true });
      const writable = await handle.createWritable();
      await writable.write(data);
      await writable.close();
    },
    /** @param {string} name */
    async read(name) {
      return (await dir.getFileHandle(name)).getFile();
    },
  };
}
