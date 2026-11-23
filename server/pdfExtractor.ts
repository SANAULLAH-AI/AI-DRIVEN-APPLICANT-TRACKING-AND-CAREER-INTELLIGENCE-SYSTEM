import { GoogleGenAI } from "@google/genai";
import zlib from "zlib";
import { isGeminiInCooldown, handleGeminiError, generateGeminiWithRetry } from "./resumeEngine";

export interface ServerPdfExtractionResult {
  success: boolean;
  text: string;
  pageCount: number;
  method: "pdfjs_node" | "stream_decoder" | "multimodal_ocr" | "none";
  isScanned?: boolean;
  error?: string;
}

/**
 * Checks whether extracted text looks like raw PDF syntax, xref tables,
 * object numbers, or numeric/symbol garbage instead of real resume prose.
 */
export function looksLikePdfBinaryOrGarbage(text: string): boolean {
  const trimmed = (text || "").trim();
  if (!trimmed || trimmed.length < 15) return true;

  // Detect raw PDF structure keywords / xref offsets
  const pdfSyntaxMatches = trimmed.match(/(\b\d{10}\s+\d{5}\s+[nf]\b|\/FlateDecode|\/Type\s*\/Page|\bendobj\b|\bendstream\b|\bstartxref\b|^%PDF-)/gi);
  if (pdfSyntaxMatches && pdfSyntaxMatches.length >= 2) {
    return true;
  }

  const nonSpace = trimmed.replace(/\s+/g, "");
  if (!nonSpace.length) return true;

  const alphaChars = (nonSpace.match(/[a-zA-Z]/g) || []).length;
  const digitChars = (nonSpace.match(/[0-9]/g) || []).length;
  const replacementChars = (nonSpace.match(/\uFFFD/g) || []).length;

  // If mostly replacement chars or mostly digits without real words
  if (replacementChars / nonSpace.length > 0.08) return true;
  if (alphaChars / nonSpace.length < 0.35 && digitChars > alphaChars) return true;

  // Check real English/alphanumeric word tokens (at least 2 letters)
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

/**
 * Reconstructs clean lines from pdfjs text items grouped by Y coordinate.
 */
function reconstructLinesFromTextItems(items: any[]): string {
  const positioned = (items || [])
    .filter((it) => it && typeof it.str === "string" && it.str.length > 0)
    .map((it) => ({
      str: it.str,
      x: Array.isArray(it.transform) ? Number(it.transform[4] || 0) : 0,
      y: Array.isArray(it.transform) ? Number(it.transform[5] || 0) : 0,
      hasEOL: Boolean(it.hasEOL),
    }));

  if (positioned.length === 0) return "";

  // Group into lines with 3pt Y tolerance
  const lines: Array<{ y: number; items: typeof positioned }> = [];
  for (const item of positioned) {
    let targetLine = lines.find((l) => Math.abs(l.y - item.y) <= 3.5);
    if (!targetLine) {
      targetLine = { y: item.y, items: [] };
      lines.push(targetLine);
    }
    targetLine.items.push(item);
  }

  // Sort top-to-bottom (higher Y first in PDF coordinates), left-to-right within line
  lines.sort((a, b) => b.y - a.y);

  return lines
    .map((line) => {
      line.items.sort((a, b) => a.x - b.x);
      return line.items
        .map((i) => i.str)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    })
    .filter(Boolean)
    .join("\n");
}

/**
 * Primary Node extraction using pdfjs-dist legacy ESM build.
 */
async function extractViaPdfJsNode(buffer: Buffer): Promise<{ text: string; pageCount: number } | null> {
  try {
    // @ts-ignore - runtime ESM import of pdfjs-dist legacy build
    const pdfjsLib: any = await import("pdfjs-dist/legacy/build/pdf.mjs");
    if (pdfjsLib?.GlobalWorkerOptions && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
      try {
        pdfjsLib.GlobalWorkerOptions.workerSrc = "pdfjs-dist/legacy/build/pdf.worker.mjs";
      } catch {
        // Ignore worker path hint if not needed
      }
    }

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      disableWorker: true,
      isEvalSupported: false,
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    });

    const pdfDoc = await loadingTask.promise;
    const pageCount = pdfDoc.numPages || 1;
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      try {
        const page = await pdfDoc.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageText = reconstructLinesFromTextItems(textContent.items);
        if (pageText) pageTexts.push(pageText);
      } catch {
        // Continue remaining pages
      }
    }

    const combined = pageTexts.join("\n\n").trim();
    return { text: combined, pageCount };
  } catch (err: any) {
    console.warn("[pdfExtractor] pdfjs-dist node fallback triggered:", err?.message || err);
    return null;
  }
}

/**
 * Pure PDF content-stream parser: decompresses FlateDecode streams via zlib
 * and extracts ONLY PDF Tj / TJ string operators (never raw xref/object numbers).
 */
function extractViaPdfContentStreams(buffer: Buffer): string {
  const latin = buffer.toString("latin1");
  const collectedChunks: string[] = [];

  const extractOperatorsFromStream = (content: string) => {
    // Match TJ arrays [(...) -20 (...)] TJ or single (...) Tj
    const tjRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj|\[([^\]]+)\]\s*TJ/g;
    let match: RegExpExecArray | null;
    while ((match = tjRegex.exec(content)) !== null) {
      let piece = "";
      if (match[1] !== undefined) {
        piece = match[1];
      } else if (match[2] !== undefined) {
        const innerStrings = match[2].match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g) || [];
        piece = innerStrings.map((s) => s.slice(1, -1)).join("");
      }
      if (piece) {
        const unescaped = piece
          .replace(/\\n/g, "\n")
          .replace(/\\r/g, " ")
          .replace(/\\t/g, " ")
          .replace(/\\\(/g, "(")
          .replace(/\\\)/g, ")")
          .replace(/\\\\/g, "\\")
          .replace(/[^\x20-\x7E\n]/g, " ")
          .trim();
        if (unescaped) collectedChunks.push(unescaped);
      }
    }
  };

  // Scan all PDF stream ... endstream blocks
  const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]*endstream/g;
  let streamMatch: RegExpExecArray | null;
  while ((streamMatch = streamRegex.exec(latin)) !== null) {
    const rawStream = streamMatch[1];
    if (!rawStream) continue;

    // Inspect preceding dictionary for FlateDecode
    const dictStart = Math.max(0, streamMatch.index - 350);
    const dictSlice = latin.slice(dictStart, streamMatch.index);
    const isFlate = /\/FlateDecode/i.test(dictSlice);

    let decoded = rawStream;
    if (isFlate) {
      try {
        const compressedBuf = Buffer.from(rawStream, "latin1");
        decoded = zlib.inflateSync(compressedBuf).toString("latin1");
      } catch {
        try {
          const compressedBuf = Buffer.from(rawStream.trim(), "latin1");
          decoded = zlib.inflateRawSync(compressedBuf).toString("latin1");
        } catch {
          continue;
        }
      }
    }

    if (decoded.includes("Tj") || decoded.includes("TJ") || decoded.includes("BT")) {
      extractOperatorsFromStream(decoded);
    }
  }

  return collectedChunks.join(" ").replace(/\s+/g, " ").trim();
}

/**
 * Multimodal PDF OCR fallback using Gemini 4 Hydrogen for scanned/image-only PDFs.
 */
async function extractViaMultimodalPdf(base64Data: string, ai: GoogleGenAI): Promise<string> {
  const cleanBase64 = base64Data.includes(",") ? base64Data.split(",")[1] : base64Data;
  const response = await generateGeminiWithRetry(
    ai,
    {
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: cleanBase64,
            },
          },
          {
            text: "Extract ALL readable resume text from this PDF document verbatim, preserving headings, contact details, bullet points, work experience, education, and skills cleanly in plain text. Output only the extracted resume text without commentary.",
          },
        ],
      },
    },
    "Multimodal PDF extraction",
    18000
  );

  return (response.text || "").trim();
}

/**
 * Full multi-layer server PDF extractor:
 * 1. pdfjs-dist (Node ESM) with Y-coordinate line layout reconstruction
 * 2. Pure PDF FlateDecode content-stream Tj/TJ operator decoder
 * 3. Multimodal Gemini 4 Hydrogen OCR for scanned/non-text PDFs
 */
export async function extractPdfTextServer(
  fileBase64: string,
  ai: GoogleGenAI | null
): Promise<ServerPdfExtractionResult> {
  const cleanBase64 = fileBase64.includes(",") ? fileBase64.split(",")[1] : fileBase64;
  const buffer = Buffer.from(cleanBase64, "base64");

  if (!buffer || buffer.length === 0) {
    return {
      success: false,
      text: "",
      pageCount: 0,
      method: "none",
      error: "Empty PDF payload provided.",
    };
  }

  // Layer 1: pdfjs-dist Node
  const pdfjsResult = await extractViaPdfJsNode(buffer);
  if (pdfjsResult && pdfjsResult.text.length >= 30 && !looksLikePdfBinaryOrGarbage(pdfjsResult.text)) {
    return {
      success: true,
      text: pdfjsResult.text,
      pageCount: pdfjsResult.pageCount,
      method: "pdfjs_node",
      isScanned: false,
    };
  }

  // Layer 2: FlateDecode Tj/TJ stream parser
  const streamText = extractViaPdfContentStreams(buffer);
  if (streamText.length >= 30 && !looksLikePdfBinaryOrGarbage(streamText)) {
    return {
      success: true,
      text: streamText,
      pageCount: pdfjsResult?.pageCount || 1,
      method: "stream_decoder",
      isScanned: false,
    };
  }

  // Layer 3: Multimodal PDF extraction for scanned PDFs / complex fonts
  if (ai && !isGeminiInCooldown() && buffer.length <= 12 * 1024 * 1024) {
    try {
      const ocrText = await extractViaMultimodalPdf(cleanBase64, ai);
      if (ocrText.length >= 30 && !looksLikePdfBinaryOrGarbage(ocrText)) {
        return {
          success: true,
          text: ocrText,
          pageCount: pdfjsResult?.pageCount || 1,
          method: "multimodal_ocr",
          isScanned: true,
        };
      }
    } catch (ocrErr: any) {
      const info = handleGeminiError(ocrErr);
      console.log("[pdfExtractor] Multimodal OCR skipped:", info.shortReason);
    }
  }

  return {
    success: false,
    text: "",
    pageCount: pdfjsResult?.pageCount || 0,
    method: "none",
    isScanned: true,
    error: "Unable to extract readable text from this PDF. Please verify it is a valid resume PDF or paste your resume text directly.",
  };
}
