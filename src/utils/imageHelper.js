const MAX_WIDTH_PX = 800;
const INITIAL_JPEG_QUALITY = 0.7;
const MIN_JPEG_QUALITY = 0.4;
const MAX_BASE64_BYTES = 250 * 1024; // 250 KB limit for safe Firestore storage

const INDONESIAN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

/**
 * Formats a Date into an Indonesian WIB timestamp label.
 * Example: "14 Des 2026 17:05 WIB"
 */
export function formatWibTimestamp(date = new Date()) {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(safeDate);

  const partMap = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const day = String(Number(partMap.day)).padStart(2, '0');
  const monthIdx = Math.max(0, Math.min(11, Number(partMap.month) - 1));
  const monthLabel = INDONESIAN_MONTHS[monthIdx];
  const year = partMap.year;
  const hour = String(partMap.hour).padStart(2, '0');
  const minute = String(partMap.minute).padStart(2, '0');

  return `${day} ${monthLabel} ${year} ${hour}:${minute} WIB`;
}

/**
 * Formats the full watermark text stamped onto flood report photos.
 * Example: "cekBanjir • 14 Des 2026 17:05 WIB"
 */
export function formatWatermarkText(date = new Date()) {
  return `cekBanjir • ${formatWibTimestamp(date)}`;
}

/**
 * Estimates the UTF-8 byte length of a Base64 Data URL string.
 */
export function getDataUrlByteSize(dataUrl) {
  if (!dataUrl) return 0;
  return new TextEncoder().encode(dataUrl).length;
}

/**
 * Loads an image File/Blob into an HTMLImageElement via an Object URL.
 */
function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !(file instanceof Blob)) {
      reject(new Error('File gambar tidak valid.'));
      return;
    }

    if (file.type && !file.type.startsWith('image/')) {
      reject(new Error('Format file harus berupa gambar (JPG, PNG, atau WebP).'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal membaca file gambar. Pastikan file tidak rusak.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Draws a rounded rectangle path compatible across all browsers.
 */
function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Renders the resized image and bottom-left timestamp watermark onto a canvas.
 */
function renderWatermarkedCanvas(img, width, height, watermarkText) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung HTML5 Canvas 2D.');
  }

  // Fill neutral off-white background in case source PNG/WebP has transparency
  ctx.fillStyle = '#E6DED4';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // Compute responsive watermark typography anchored to bottom-left corner
  const fontSize = Math.max(12, Math.min(20, Math.round(width * 0.023)));
  ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  ctx.textBaseline = 'middle';

  const textMetrics = ctx.measureText(watermarkText);
  const padX = Math.round(fontSize * 0.75);
  const padY = Math.round(fontSize * 0.45);
  const margin = Math.max(10, Math.round(width * 0.02));
  const boxWidth = Math.min(width - margin * 2, Math.ceil(textMetrics.width) + padX * 2);
  const boxHeight = fontSize + padY * 2;
  const boxX = margin;
  const boxY = Math.max(margin, height - margin - boxHeight);

  // Semi-transparent Coastal off-black backdrop pill for reliable contrast
  ctx.save();
  ctx.fillStyle = 'rgba(17, 24, 39, 0.74)';
  drawRoundedRect(ctx, boxX, boxY, boxWidth, boxHeight, 10);
  ctx.fill();

  ctx.strokeStyle = 'rgba(175, 195, 212, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#E6DED4';
  ctx.fillText(
    watermarkText,
    boxX + padX,
    boxY + boxHeight / 2,
    boxWidth - padX * 2
  );
  ctx.restore();

  return canvas;
}

/**
 * Compresses and resizes an uploaded flood photo (max width 800px, JPEG 0.7),
 * stamps a bottom-left timestamp watermark, and guarantees a Base64 string under 250KB.
 *
 * @param {File} file
 * @returns {Promise<string>} Base64 JPEG Data URL
 */
export async function processReportImage(file) {
  const img = await loadImageFromFile(file);
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  if (!naturalWidth || !naturalHeight) {
    throw new Error('Dimensi gambar tidak valid.');
  }

  let targetWidth =
    naturalWidth > MAX_WIDTH_PX ? MAX_WIDTH_PX : naturalWidth;
  let targetHeight = Math.max(
    1,
    Math.round((naturalHeight * targetWidth) / naturalWidth)
  );

  const watermarkText = formatWatermarkText(new Date());
  let canvas = renderWatermarkedCanvas(
    img,
    targetWidth,
    targetHeight,
    watermarkText
  );

  let quality = INITIAL_JPEG_QUALITY;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);

  // Step down JPEG quality first if Base64 string exceeds 250KB
  while (getDataUrlByteSize(dataUrl) >= MAX_BASE64_BYTES && quality > MIN_JPEG_QUALITY) {
    quality = Math.max(MIN_JPEG_QUALITY, Number((quality - 0.1).toFixed(2)));
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  // If still >= 250KB (e.g. very tall portrait image), scale dimensions down proportionally
  let scaleAttempts = 0;
  while (getDataUrlByteSize(dataUrl) >= MAX_BASE64_BYTES && scaleAttempts < 4) {
    scaleAttempts += 1;
    targetWidth = Math.max(320, Math.round(targetWidth * 0.8));
    targetHeight = Math.max(
      1,
      Math.round((naturalHeight * targetWidth) / naturalWidth)
    );
    canvas = renderWatermarkedCanvas(
      img,
      targetWidth,
      targetHeight,
      watermarkText
    );
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  if (getDataUrlByteSize(dataUrl) >= MAX_BASE64_BYTES) {
    throw new Error(
      'Ukuran gambar masih melebihi batas 250KB setelah kompresi. Gunakan foto lain.'
    );
  }

  return dataUrl;
}
