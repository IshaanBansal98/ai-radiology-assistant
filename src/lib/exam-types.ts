// Values must match the exam_category values in the reference_reports database table
export const EXAM_CATEGORIES = [
  { value: "Kidney/Ureter/Bladder", label: "KUB (Kidney/Ureter/Bladder)" },
  { value: "Whole Abdomen Female", label: "Whole Abdomen (Female)" },
  { value: "Whole Abdomen Male", label: "Whole Abdomen (Male)" },
  { value: "Fetal Well-Being / Obstetric", label: "Fetal Well-Being / Obstetric" },
  { value: "Pelvic", label: "Pelvis" },
  { value: "Breast Imaging", label: "Breast" },
  { value: "Vascular Doppler Studies", label: "Doppler / Vascular" },
  { value: "Thyroid", label: "Thyroid" },
  { value: "Scrotal", label: "Scrotal" },
  { value: "Follicular Study", label: "Follicular Study" },
  { value: "Transcranial", label: "Transcranial" },
  { value: "Axillary", label: "Axilla" },
  { value: "Upper Abdomen", label: "Upper Abdomen" },
  { value: "Ocular", label: "Ocular" },
  { value: "Neck", label: "Neck" },
  { value: "Fetal Echocardiography", label: "Fetal Echocardiography" },
] as const;

// Maps the database category to a human-readable exam type for the report header
export const EXAM_TYPE_MAP: Record<string, string> = {
  "Kidney/Ureter/Bladder": "USG KUB",
  "Whole Abdomen Female": "USG WHOLE ABDOMEN",
  "Whole Abdomen Male": "USG WHOLE ABDOMEN",
  "Fetal Well-Being / Obstetric": "OBSTETRIC USG / FETAL WELL-BEING",
  "Pelvic": "USG PELVIS",
  "Breast Imaging": "USG BOTH BREASTS",
  "Vascular Doppler Studies": "DOPPLER STUDY",
  "Thyroid": "USG THYROID",
  "Scrotal": "USG SCROTUM",
  "Follicular Study": "FOLLICULAR STUDY",
  "Transcranial": "TRANSCRANIAL USG",
  "Axillary": "USG AXILLA",
  "Upper Abdomen": "USG UPPER ABDOMEN",
  "Ocular": "USG OCULAR",
  "Neck": "USG NECK",
  "Fetal Echocardiography": "FETAL ECHOCARDIOGRAPHY",
};
