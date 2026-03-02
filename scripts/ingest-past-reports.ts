import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import mammoth from "mammoth";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { referenceReports } from "../src/lib/db/schema";

// ---------------------------------------------------------------------------
// Database setup (mirrors src/lib/db/index.ts but gives us direct handle)
// ---------------------------------------------------------------------------
const dbDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, "radiology.db");
const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
const db = drizzle(sqlite);

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const REPORTS_DIR = path.join(
  process.cwd(),
  "attached assets",
  "ultrasound past reports"
);

/**
 * Prefix-to-category mapping (checked in order -- first match wins).
 * Longer/more-specific prefixes are listed before shorter ones so that
 * e.g. "FETAL ECHO" matches before "ECHO" and "TRANS-RECTAL USG" before
 * "TRANS-CRANIAL".
 */
const PREFIX_CATEGORY_MAP: [string, string][] = [
  // Specified prefixes
  ["FWB", "Fetal Well-Being / Obstetric"],
  ["KUB", "Kidney/Ureter/Bladder"],
  ["WAF", "Whole Abdomen Female"],
  ["WAM", "Whole Abdomen Male"],
  ["PELVIS", "Pelvic"],
  ["BREAST", "Breast Imaging"],
  ["DOPPLER", "Vascular Doppler Studies"],
  ["THYROID", "Thyroid"],
  ["SCROTAL", "Scrotal"],
  ["FOLLICULAR", "Follicular Study"],
  ["TRANS-CRANIAL", "Transcranial"],
  ["AXILLA", "Axillary"],
  ["UPP ABDO", "Upper Abdomen"],
  // Additional prefixes discovered in the dataset
  ["FETAL ECHO", "Fetal Echocardiography"],
  ["ECHO", "Echocardiography"],
  ["CHEST USG", "Chest"],
  ["HIGH RESOLUTION USG", "High Resolution USG"],
  ["HIP USG", "Hip"],
  ["NECK", "Neck"],
  ["OCULAR", "Ocular"],
  ["SHOULDER USG", "Shoulder"],
  ["SONOSALPINGOGRAPHY", "Sonosalpingography"],
  ["SPINE", "Spine"],
  ["TRANS-RECTAL USG", "Transrectal"],
];

/** Keywords that signal abnormal findings (case-insensitive). */
const ABNORMAL_KEYWORDS = [
  "calculus",
  "mass",
  "enlarged",
  "cyst",
  "collection",
  "hydronephrosis",
  "effusion",
  "ascites",
  "tumor",
  "abscess",
  "stenosis",
  "dilatation",
  "thickened",
  "irregular",
];

/**
 * Filenames (case-insensitive, without path) known to be non-medical.
 * These are explicitly skipped regardless of content.
 */
const NON_MEDICAL_FILENAMES = new Set([
  "biology.doc",
  "reproduction.doc",
  "abstract.doc",
  "\u00e4bstract.doc", // äbstract.doc as seen in the directory
  "application for pgt.doc",
  "biodata rekha madam.doc",
  "certificate for purchase.doc",
  "experience certificate-jasmeet.doc",
  "experience certificate.doc",
  "focus-upgrading machine.doc",
  "manning score.doc",
  "new document.doc",
  "new report-3.doc",
  "pcpb-reply to notice.doc",
  "pndt-buying machine.doc",
  "pndt-demo permission.doc",
  "pndt-installing machine.doc",
  "pndt-monthly report.doc",
  "pndt-reply 1.doc",
  "pndt-reply 2.doc",
  "radhima.doc",
  "ravish kumar.doc",
  "sunday closed.doc",
]);

// ---------------------------------------------------------------------------
// Text extraction
// ---------------------------------------------------------------------------

/**
 * Extract plain text from a .doc or .docx file.
 *
 * Strategy:
 *  1. Try mammoth first (works for .docx / Office Open XML files).
 *  2. If mammoth fails (old binary .doc format), fall back to macOS
 *     `textutil -convert txt -stdout` which handles both formats natively.
 */
async function extractText(filePath: string): Promise<string> {
  // Attempt 1: mammoth (fast, pure JS, but .docx-only)
  try {
    const result = await mammoth.extractRawText({ path: filePath });
    if (result.value && result.value.trim().length > 0) {
      return result.value.trim();
    }
  } catch {
    // Expected for old binary .doc files — fall through to textutil
  }

  // Attempt 2: macOS textutil (handles old .doc binary format)
  try {
    const output = execFileSync("/usr/bin/textutil", [
      "-convert",
      "txt",
      "-stdout",
      filePath,
    ], {
      encoding: "utf-8",
      maxBuffer: 10 * 1024 * 1024, // 10 MB
      timeout: 15_000,
    });
    return output.trim();
  } catch {
    // textutil also failed — rethrow with a clear message
    throw new Error(
      "Neither mammoth nor textutil could extract text from this file"
    );
  }
}

// ---------------------------------------------------------------------------
// Helper functions
// ---------------------------------------------------------------------------

/** Determine the exam category from a filename. Returns null for unknown. */
function categorizeFilename(filename: string): string | null {
  const upper = filename.toUpperCase();
  for (const [prefix, category] of PREFIX_CATEGORY_MAP) {
    if (upper.startsWith(prefix.toUpperCase())) {
      return category;
    }
  }
  return null;
}

/**
 * Check whether the extracted text looks like a medical report.
 * Used as a fallback for files whose filename does not match any known prefix.
 */
function looksLikeMedicalReport(text: string): boolean {
  const upper = text.toUpperCase();
  const indicators = [
    "OPINION",
    "IMPRESSION",
    "FINDINGS",
    "ULTRASOUND",
    "SONOGRAPHY",
    "ULTRASONOGRAPHY",
    "USG",
    "SCAN SHOWS",
    "KIDNEYS",
    "LIVER",
    "SPLEEN",
    "UTERUS",
    "EXAMINATION",
  ];
  return indicators.some((kw) => upper.includes(kw));
}

/**
 * Split report text into observations and opinion sections.
 * Looks for common delimiters: "OPINION", "IMPRESSION", "CONCLUSION".
 */
function extractSections(fullText: string): {
  observations: string;
  opinion: string | null;
} {
  // Try each delimiter; use the first one found
  const delimiters = [
    /\bOPINION\s*[:\-]?\s*/i,
    /\bIMPRESSION\s*[:\-]?\s*/i,
    /\bCONCLUSION\s*[:\-]?\s*/i,
  ];

  for (const re of delimiters) {
    const match = fullText.search(re);
    if (match !== -1) {
      const observations = fullText.slice(0, match).trim();
      const opinionWithHeader = fullText.slice(match);
      // Remove the delimiter word itself from the opinion text
      const opinion = opinionWithHeader.replace(re, "").trim();
      return {
        observations: observations || fullText.trim(),
        opinion: opinion || null,
      };
    }
  }

  // No delimiter found — the entire text is the observations
  return { observations: fullText.trim(), opinion: null };
}

/** Check whether the text contains any abnormal-finding keywords. */
function hasAbnormalFindings(text: string): boolean {
  const lower = text.toLowerCase();
  return ABNORMAL_KEYWORDS.some((kw) => lower.includes(kw));
}

/** Count words in a string. */
function countWords(text: string): number {
  return text
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

// ---------------------------------------------------------------------------
// Main ingestion pipeline
// ---------------------------------------------------------------------------

async function main() {
  console.log("=== Past Reports Ingestion Pipeline ===\n");

  // 1. Scan directory for .doc files
  if (!fs.existsSync(REPORTS_DIR)) {
    console.error(`Reports directory not found: ${REPORTS_DIR}`);
    process.exit(1);
  }

  const allFiles = fs.readdirSync(REPORTS_DIR);
  const docFiles = allFiles.filter((f) => {
    const lower = f.toLowerCase();
    return (
      (lower.endsWith(".doc") || lower.endsWith(".docx")) &&
      !f.startsWith("~$") &&
      !lower.endsWith(".tmp") &&
      !lower.endsWith(".lnk")
    );
  });

  console.log(
    `Found ${docFiles.length} .doc/.docx files (excluding temp/system files)\n`
  );

  let processed = 0;
  let inserted = 0;
  let skippedNonMedical = 0;
  let errors = 0;

  for (const filename of docFiles) {
    const filePath = path.join(REPORTS_DIR, filename);

    try {
      // Skip known non-medical files by name
      if (NON_MEDICAL_FILENAMES.has(filename.toLowerCase())) {
        skippedNonMedical++;
        processed++;
        if (processed % 100 === 0) {
          logProgress(
            processed,
            docFiles.length,
            inserted,
            skippedNonMedical,
            errors
          );
        }
        continue;
      }

      // 2. Parse the file to extract plain text
      const fullText = await extractText(filePath);

      if (!fullText || fullText.length < 20) {
        // Too short to be a meaningful report
        skippedNonMedical++;
        processed++;
        if (processed % 100 === 0) {
          logProgress(
            processed,
            docFiles.length,
            inserted,
            skippedNonMedical,
            errors
          );
        }
        continue;
      }

      // 3. Categorize by filename prefix
      let category = categorizeFilename(filename);

      // If no known prefix, check if content looks like a medical report
      if (!category) {
        if (looksLikeMedicalReport(fullText)) {
          category = "Other";
        } else {
          skippedNonMedical++;
          processed++;
          if (processed % 100 === 0) {
            logProgress(
              processed,
              docFiles.length,
              inserted,
              skippedNonMedical,
              errors
            );
          }
          continue;
        }
      }

      // 4. Extract structure (observations vs. opinion)
      const { observations, opinion } = extractSections(fullText);

      // 5. Detect abnormal findings
      const abnormal = hasAbnormalFindings(fullText);

      // 6. Insert into database
      db.insert(referenceReports)
        .values({
          originalFilename: filename,
          examCategory: category,
          observationsText: observations,
          opinionText: opinion,
          fullText: fullText,
          hasAbnormalFindings: abnormal,
          wordCount: countWords(fullText),
        })
        .run();

      inserted++;
    } catch (err: unknown) {
      errors++;
      const message = err instanceof Error ? err.message : String(err);
      console.error(`  [ERROR] Failed to process "${filename}": ${message}`);
    }

    processed++;

    // 7. Show progress every 100 files
    if (processed % 100 === 0) {
      logProgress(
        processed,
        docFiles.length,
        inserted,
        skippedNonMedical,
        errors
      );
    }
  }

  // Final summary
  console.log("\n=== Ingestion Complete ===");
  console.log(`  Total files scanned : ${docFiles.length}`);
  console.log(`  Reports inserted    : ${inserted}`);
  console.log(`  Skipped (non-med)   : ${skippedNonMedical}`);
  console.log(`  Errors              : ${errors}`);

  sqlite.close();
  console.log("\nDatabase connection closed.");
}

function logProgress(
  processed: number,
  total: number,
  inserted: number,
  skipped: number,
  errCount: number
) {
  const pct = ((processed / total) * 100).toFixed(1);
  console.log(
    `  [${pct}%] ${processed}/${total} processed | ` +
      `${inserted} inserted | ${skipped} skipped | ${errCount} errors`
  );
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------
main().catch((err) => {
  console.error("Fatal error:", err);
  sqlite.close();
  process.exit(1);
});
