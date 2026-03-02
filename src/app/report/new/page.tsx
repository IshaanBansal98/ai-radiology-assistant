"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { EXAM_CATEGORIES, EXAM_TYPE_MAP } from "@/lib/exam-types";
import { getApiHeaders, getStoredApiKey } from "@/lib/api-keys";

type Step = "patient" | "doctor" | "exam" | "generate";

interface FormData {
  patient: {
    name: string;
    age: string;
    sex: string;
    referredBy: string;
  };
  doctor: {
    name: string;
    designation: string;
  };
  examCategory: string;
  clinicalFindings: string;
  additionalNotes: string;
  provider: "claude" | "openai";
}

export default function NewReportPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("patient");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedReport, setGeneratedReport] = useState("");
  const reportRef = useRef<HTMLPreElement>(null);

  const [form, setForm] = useState<FormData>({
    patient: { name: "", age: "", sex: "", referredBy: "" },
    doctor: { name: "", designation: "" },
    examCategory: "",
    clinicalFindings: "",
    additionalNotes: "",
    provider: "claude",
  });

  const updatePatient = (field: string, value: string) => {
    setForm((prev) => ({
      ...prev,
      patient: { ...prev.patient, [field]: value },
    }));
  };

  const updateDoctor = (field: string, value: string) => {
    setForm((prev) => ({
      ...prev,
      doctor: { ...prev.doctor, [field]: value },
    }));
  };

  const canAdvance = (s: Step): boolean => {
    switch (s) {
      case "patient":
        return !!(
          form.patient.name &&
          form.patient.age &&
          form.patient.sex &&
          form.patient.referredBy
        );
      case "doctor":
        return !!(form.doctor.name && form.doctor.designation);
      case "exam":
        return !!(form.examCategory && form.clinicalFindings);
      default:
        return true;
    }
  };

  const handleGenerate = useCallback(async () => {
    // Check if API key is available
    const apiKey = getStoredApiKey(form.provider);
    if (!apiKey) {
      toast.error(
        `No API key for ${form.provider === "claude" ? "Anthropic" : "OpenAI"}. Please add it in Settings.`
      );
      return;
    }

    setIsGenerating(true);
    setGeneratedReport("");

    try {
      const examType =
        EXAM_TYPE_MAP[form.examCategory] || form.examCategory;

      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: getApiHeaders(form.provider),
        body: JSON.stringify({
          patient: {
            ...form.patient,
            age: parseInt(form.patient.age),
          },
          doctor: form.doctor,
          examType,
          examCategory: form.examCategory,
          clinicalFindings: form.clinicalFindings,
          additionalNotes: form.additionalNotes || undefined,
          provider: form.provider,
          stream: true,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Generation failed");
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let fullReport = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        fullReport += chunk;
        setGeneratedReport(fullReport);
      }

      toast.success("Report generated successfully");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to generate report";
      toast.error(message);
    } finally {
      setIsGenerating(false);
    }
  }, [form]);

  const handleSave = async () => {
    try {
      // Create patient
      const patientRes = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form.patient,
          age: parseInt(form.patient.age),
        }),
      });
      const patient = await patientRes.json();

      // Create or get doctor
      const doctorRes = await fetch("/api/doctors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form.doctor),
      });
      const doctor = await doctorRes.json();

      // Save report
      const reportRes = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId: patient.id,
          doctorId: doctor.id,
          examType:
            EXAM_TYPE_MAP[form.examCategory] || form.examCategory,
          examCategory: form.examCategory,
          clinicalInput: JSON.stringify({
            findings: form.clinicalFindings,
            additionalNotes: form.additionalNotes,
          }),
          generatedReport: generatedReport,
          finalReport: generatedReport,
          aiProvider: form.provider,
          status: "draft",
        }),
      });
      const report = await reportRes.json();

      toast.success("Report saved");
      router.push(`/report/${report.id}`);
    } catch {
      toast.error("Failed to save report");
    }
  };

  const steps: { key: Step; label: string }[] = [
    { key: "patient", label: "Patient" },
    { key: "doctor", label: "Doctor" },
    { key: "exam", label: "Exam & Findings" },
    { key: "generate", label: "Generate" },
  ];

  const currentIdx = steps.findIndex((s) => s.key === step);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">New Report</h1>
        <p className="text-muted-foreground mt-1">
          Fill in patient details and clinical findings to generate a report
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <div key={s.key} className="flex items-center gap-2">
            <button
              onClick={() => {
                if (i <= currentIdx) setStep(s.key);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                step === s.key
                  ? "bg-primary text-primary-foreground"
                  : i < currentIdx
                    ? "bg-primary/20 text-primary cursor-pointer"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-background/20 flex items-center justify-center text-xs">
                {i + 1}
              </span>
              {s.label}
            </button>
            {i < steps.length - 1 && (
              <div className="w-8 h-px bg-border" />
            )}
          </div>
        ))}
      </div>

      {/* Step: Patient */}
      {step === "patient" && (
        <Card>
          <CardHeader>
            <CardTitle>Patient Details</CardTitle>
            <CardDescription>
              Enter the patient information for the report header
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Patient Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g. Mrs. Sunita Sharma"
                  value={form.patient.name}
                  onChange={(e) => updatePatient("name", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="age">Age *</Label>
                <Input
                  id="age"
                  type="number"
                  placeholder="e.g. 45"
                  value={form.patient.age}
                  onChange={(e) => updatePatient("age", e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sex">Sex *</Label>
                <Select
                  value={form.patient.sex}
                  onValueChange={(v) => updatePatient("sex", v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select sex" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="referredBy">Referred By *</Label>
                <Input
                  id="referredBy"
                  placeholder="e.g. Dr. Rajni Bansal"
                  value={form.patient.referredBy}
                  onChange={(e) =>
                    updatePatient("referredBy", e.target.value)
                  }
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                onClick={() => setStep("doctor")}
                disabled={!canAdvance("patient")}
              >
                Next: Doctor Details
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Doctor */}
      {step === "doctor" && (
        <Card>
          <CardHeader>
            <CardTitle>Reporting Doctor</CardTitle>
            <CardDescription>
              Doctor details for the report sign-off
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="doctorName">Doctor Name *</Label>
                <Input
                  id="doctorName"
                  placeholder="e.g. Dr. Deepak Bansal"
                  value={form.doctor.name}
                  onChange={(e) => updateDoctor("name", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="designation">Designation *</Label>
                <Input
                  id="designation"
                  placeholder="e.g. MD Radiology, DMRD"
                  value={form.doctor.designation}
                  onChange={(e) =>
                    updateDoctor("designation", e.target.value)
                  }
                />
              </div>
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep("patient")}>
                Back
              </Button>
              <Button
                onClick={() => setStep("exam")}
                disabled={!canAdvance("doctor")}
              >
                Next: Exam & Findings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Exam & Findings */}
      {step === "exam" && (
        <Card>
          <CardHeader>
            <CardTitle>Exam Type & Clinical Findings</CardTitle>
            <CardDescription>
              Select the exam type and describe what was observed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="examCategory">Exam Category *</Label>
              <Select
                value={form.examCategory}
                onValueChange={(v) =>
                  setForm((prev) => ({ ...prev, examCategory: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select exam type" />
                </SelectTrigger>
                <SelectContent>
                  {EXAM_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="findings">Clinical Findings *</Label>
              <Textarea
                id="findings"
                placeholder="Describe the clinical findings observed during the examination. Include organ-by-organ observations, measurements, and any abnormalities..."
                className="min-h-[200px]"
                value={form.clinicalFindings}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    clinicalFindings: e.target.value,
                  }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Any additional clinical history, indication for scan, or special instructions..."
                value={form.additionalNotes}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    additionalNotes: e.target.value,
                  }))
                }
              />
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep("doctor")}>
                Back
              </Button>
              <Button
                onClick={() => setStep("generate")}
                disabled={!canAdvance("exam")}
              >
                Next: Generate Report
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step: Generate */}
      {step === "generate" && (
        <div className="space-y-4">
          {/* Summary card */}
          <Card>
            <CardHeader>
              <CardTitle>Review & Generate</CardTitle>
              <CardDescription>
                Review the details and choose your AI provider
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Patient:</span>{" "}
                  <span className="font-medium">{form.patient.name}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Age/Sex:</span>{" "}
                  <span className="font-medium">
                    {form.patient.age} / {form.patient.sex}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Referred By:</span>{" "}
                  <span className="font-medium">
                    {form.patient.referredBy}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Doctor:</span>{" "}
                  <span className="font-medium">
                    {form.doctor.name}, {form.doctor.designation}
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-muted-foreground">Exam:</span>{" "}
                  <Badge variant="secondary">
                    {EXAM_TYPE_MAP[form.examCategory] || form.examCategory}
                  </Badge>
                </div>
              </div>

              <Separator />

              <div className="flex items-center gap-4">
                <div className="space-y-2 flex-1">
                  <Label>AI Provider</Label>
                  <Select
                    value={form.provider}
                    onValueChange={(v: "claude" | "openai") =>
                      setForm((prev) => ({ ...prev, provider: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="claude">Claude (Anthropic)</SelectItem>
                      <SelectItem value="openai">GPT-4o (OpenAI)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="pt-6">
                  <Button
                    size="lg"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                  >
                    {isGenerating ? "Generating..." : "Generate Report"}
                  </Button>
                </div>
              </div>

              <div className="flex justify-start">
                <Button variant="outline" onClick={() => setStep("exam")}>
                  Back
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Generated report output */}
          {(isGenerating || generatedReport) && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Generated Report</CardTitle>
                    <CardDescription>
                      {isGenerating
                        ? "Generating report..."
                        : "Review the draft report below"}
                    </CardDescription>
                  </div>
                  {generatedReport && !isGenerating && (
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={handleGenerate}>
                        Regenerate
                      </Button>
                      <Button onClick={handleSave}>Save Report</Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <pre
                  ref={reportRef}
                  className="whitespace-pre-wrap font-mono text-sm bg-muted p-6 rounded-lg min-h-[200px] overflow-auto"
                >
                  {generatedReport || (isGenerating ? "Waiting for AI..." : "")}
                  {isGenerating && (
                    <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-0.5" />
                  )}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
