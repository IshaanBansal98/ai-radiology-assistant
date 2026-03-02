import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const patients = sqliteTable("patients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  sex: text("sex", { enum: ["Male", "Female", "Other"] }).notNull(),
  referredBy: text("referred_by").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const doctors = sqliteTable("doctors", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  designation: text("designation").notNull(),
  credentials: text("credentials"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const reports = sqliteTable("reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  patientId: integer("patient_id")
    .notNull()
    .references(() => patients.id),
  doctorId: integer("doctor_id")
    .notNull()
    .references(() => doctors.id),
  examType: text("exam_type").notNull(),
  examCategory: text("exam_category").notNull(),
  clinicalInput: text("clinical_input").notNull(), // JSON string
  generatedReport: text("generated_report"),
  finalReport: text("final_report"),
  aiProvider: text("ai_provider"),
  aiModel: text("ai_model"),
  status: text("status", { enum: ["draft", "finalized"] })
    .notNull()
    .default("draft"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const referenceReports = sqliteTable("reference_reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  originalFilename: text("original_filename").notNull(),
  examCategory: text("exam_category").notNull(),
  observationsText: text("observations_text").notNull(),
  opinionText: text("opinion_text"),
  fullText: text("full_text").notNull(),
  hasAbnormalFindings: integer("has_abnormal_findings", { mode: "boolean" })
    .notNull()
    .default(false),
  wordCount: integer("word_count"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export const aiGenerationLog = sqliteTable("ai_generation_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  reportId: integer("report_id").references(() => reports.id),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  promptTokens: integer("prompt_tokens"),
  completionTokens: integer("completion_tokens"),
  latencyMs: integer("latency_ms"),
  status: text("status", { enum: ["success", "error", "timeout"] })
    .notNull()
    .default("success"),
  errorMessage: text("error_message"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

// Type exports
export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;
export type Doctor = typeof doctors.$inferSelect;
export type NewDoctor = typeof doctors.$inferInsert;
export type Report = typeof reports.$inferSelect;
export type NewReport = typeof reports.$inferInsert;
export type ReferenceReport = typeof referenceReports.$inferSelect;
export type AIGenerationLog = typeof aiGenerationLog.$inferSelect;
