import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore - Vite ?url static asset import for pdfjs-dist v6 ESM worker
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export interface PdfExtractionResult {
  success: boolean;
  text: string;
  pageCount: number;
  fileName: string;
  fileSizeBytes: number;
  isScanned?: boolean;
  error?: string;
}

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

/**
 * Validates extracted text to reject raw PDF syntax, xref byte-offsets,
 * object numbers, or unreadable numeric/symbol dumps.
 */
export function looksLikePdfBinaryOrGarbage(text: string): boolean {
  const trimmed = (text || '').trim();
  if (!trimmed || trimmed.length < 15) return true;

  const pdfSyntaxMatches = trimmed.match(
    /(\b\d{10}\s+\d{5}\s+[nf]\b|\/FlateDecode|\/Type\s*\/Page|\bendobj\b|\bendstream\b|\bstartxref\b|^%PDF-)/gi
  );
  if (pdfSyntaxMatches && pdfSyntaxMatches.length >= 2) {
    return true;
  }

  const nonSpace = trimmed.replace(/\s+/g, '');
  if (!nonSpace.length) return true;

  const alphaChars = (nonSpace.match(/[a-zA-Z]/g) || []).length;
  const digitChars = (nonSpace.match(/[0-9]/g) || []).length;
  const replacementChars = (nonSpace.match(/\uFFFD/g) || []).length;

  if (replacementChars / nonSpace.length > 0.08) return true;
  if (alphaChars / nonSpace.length < 0.35 && digitChars > alphaChars) return true;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const wordTokens = tokens.filter((t) => /[a-zA-Z]{2,}/.test(t));
  const pureNumberTokens = tokens.filter((t) => /^\d+(\.\d+)?$/.test(t));

  if (tokens.length >= 8 && wordTokens.length / tokens.length < 0.30) {
    return true;
  }
  if (tokens.length >= 10 && pureNumberTokens.length / tokens.length > 0.55) {
    return true;
  }

  return false;
}

function reconstructLinesFromItems(items: any[]): string {
  const positioned = (items || [])
    .filter((it) => it && typeof it.str === 'string' && it.str.length > 0)
    .map((it) => ({
      str: it.str,
      x: Array.isArray(it.transform) ? Number(it.transform[4] || 0) : 0,
      y: Array.isArray(it.transform) ? Number(it.transform[5] || 0) : 0,
    }));

  if (positioned.length === 0) return '';

  const lines: Array<{ y: number; items: typeof positioned }> = [];
  for (const item of positioned) {
    let targetLine = lines.find((l) => Math.abs(l.y - item.y) <= 3.5);
    if (!targetLine) {
      targetLine = { y: item.y, items: [] };
      lines.push(targetLine);
    }
    targetLine.items.push(item);
  }

  lines.sort((a, b) => b.y - a.y);

  return lines
    .map((line) => {
      line.items.sort((a, b) => a.x - b.x);
      return line.items
        .map((i) => i.str)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
    })
    .filter(Boolean)
    .join('\n');
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    chunks.push(String.fromCharCode.apply(null, Array.from(slice)));
  }
  return btoa(chunks.join(''));
}

async function extractTextViaBackend(
  arrayBuffer: ArrayBuffer,
  fileName: string
): Promise<{ success: boolean; text: string; pageCount: number; isScanned?: boolean; error?: string }> {
  try {
    const fileBase64 = arrayBufferToBase64(arrayBuffer);
    const res = await fetch('/api/extract-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileBase64, fileName }),
    });
    if (!res.ok) {
      return { success: false, text: '', pageCount: 0, error: 'Backend PDF extraction failed.' };
    }
    const data = await res.json();
    if (data.success && data.text && !looksLikePdfBinaryOrGarbage(data.text)) {
      return {
        success: true,
        text: data.text.trim(),
        pageCount: data.pageCount || 1,
        isScanned: Boolean(data.isScanned),
      };
    }
    return {
      success: false,
      text: '',
      pageCount: data.pageCount || 0,
      isScanned: Boolean(data.isScanned),
      error: data.error || 'Could not extract readable text from PDF.',
    };
  } catch (err: any) {
    return {
      success: false,
      text: '',
      pageCount: 0,
      error: err?.message || 'PDF extraction request failed.',
    };
  }
}

/**
 * Extract readable text from a PDF File using browser pdfjs-dist v6 ESM worker
 * with line-layout reconstruction, binary-garbage rejection, and automatic
 * backend PDF/OCR extraction fallback. Never returns xref offset numbers.
 */
export async function extractTextFromPdfClient(file: File): Promise<PdfExtractionResult> {
  const arrayBuffer = await file.arrayBuffer();
  const fileSizeBytes = file.size;
  const fileName = file.name;
  let detectedPages = 0;

  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      useSystemFonts: true,
      stopAtErrors: false,
    });

    const pdfDoc = await loadingTask.promise;
    detectedPages = pdfDoc.numPages || 0;
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= detectedPages; pageNum++) {
      try {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageString = reconstructLinesFromItems(textContent.items);
        if (pageString) {
          pageTexts.push(pageString);
        }
      } catch (pageErr) {
        console.warn(`Failed extracting text from page ${pageNum}:`, pageErr);
      }
    }

    const fullText = pageTexts.join('\n\n').trim();
    if (fullText.length >= 30 && !looksLikePdfBinaryOrGarbage(fullText)) {
      return {
        success: true,
        text: fullText,
        pageCount: detectedPages,
        fileName,
        fileSizeBytes,
        isScanned: false,
      };
    }
  } catch (pdfErr: any) {
    console.warn('Browser PDF extraction notice, routing to backend extractor:', pdfErr?.message || pdfErr);
  }

  // Automatic backend extractor fallback (pdfjs node + FlateDecode Tj/TJ + scanned OCR)
  const serverRes = await extractTextViaBackend(arrayBuffer, fileName);
  if (serverRes.success && serverRes.text) {
    return {
      success: true,
      text: serverRes.text,
      pageCount: serverRes.pageCount || detectedPages || 1,
      fileName,
      fileSizeBytes,
      isScanned: serverRes.isScanned,
    };
  }

  return {
    success: false,
    text: '',
    pageCount: detectedPages,
    fileName,
    fileSizeBytes,
    isScanned: serverRes.isScanned ?? detectedPages > 0,
    error:
      serverRes.error ||
      `Could not extract readable text from "${fileName}". If it is an image-only scan, try uploading a digital PDF or paste your resume text directly.`,
  };
}
