"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { getApiHeaders } from "@/lib/api-keys";

interface Report {
  id: number;
  examType: string;
  examCategory: string;
  generatedReport: string | null;
  finalReport: string | null;
  aiProvider: string | null;
  status: string;
  createdAt: string;
}

export default function ReportViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [editContent, setEditContent] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState("");

  useEffect(() => {
    fetch(`/api/reports/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setReport(data);
        setEditContent(data.finalReport || data.generatedReport || "");
      });
  }, [id]);

  const handleSave = async () => {
    if (!report) return;
    try {
      await fetch(`/api/reports/${report.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ finalReport: editContent }),
      });
      setReport({ ...report, finalReport: editContent });
      setIsEditing(false);
      toast.success("Report saved");
    } catch {
      toast.error("Failed to save");
    }
  };

  const handleFinalize = async () => {
    if (!report) return;
    try {
      await fetch(`/api/reports/${report.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          finalReport: editContent,
          status: "finalized",
        }),
      });
      setReport({ ...report, finalReport: editContent, status: "finalized" });
      toast.success("Report finalized");
    } catch {
      toast.error("Failed to finalize");
    }
  };

  const handleRefine = useCallback(async () => {
    if (!report || !refineInstruction) return;
    setIsRefining(true);

    try {
      const provider = (report.aiProvider || "claude") as "claude" | "openai";
      const res = await fetch("/api/ai/refine", {
        method: "POST",
        headers: getApiHeaders(provider),
        body: JSON.stringify({
          currentReport: editContent,
          instruction: refineInstruction,
          provider,
        }),
      });

      if (!res.ok) throw new Error("Refinement failed");

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let refined = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        refined += decoder.decode(value, { stream: true });
        setEditContent(refined);
      }

      setRefineInstruction("");
      toast.success("Report refined");
    } catch {
      toast.error("Failed to refine report");
    } finally {
      setIsRefining(false);
    }
  }, [report, refineInstruction, editContent]);

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head><title>Radiology Report</title>
          <style>
            body { font-family: 'Courier New', monospace; font-size: 12pt; margin: 40px; line-height: 1.6; }
            pre { white-space: pre-wrap; word-wrap: break-word; }
          </style>
        </head>
        <body><pre>${editContent}</pre></body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  if (!report)
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading report...</p>
      </div>
    );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{report.examType}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary">{report.examCategory}</Badge>
            <Badge
              variant={
                report.status === "finalized" ? "default" : "outline"
              }
            >
              {report.status}
            </Badge>
            {report.aiProvider && (
              <Badge variant="outline">{report.aiProvider}</Badge>
            )}
            <span className="text-sm text-muted-foreground">
              {new Date(report.createdAt).toLocaleString()}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/")}>
            Back
          </Button>
          <Button variant="outline" onClick={handlePrint}>
            Print
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Report Content</CardTitle>
              <CardDescription>
                {isEditing
                  ? "Edit the report content below"
                  : "Click Edit to make changes"}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {isEditing ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditContent(
                        report.finalReport || report.generatedReport || ""
                      );
                      setIsEditing(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleSave}>Save</Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setIsEditing(true)}
                  >
                    Edit
                  </Button>
                  {report.status !== "finalized" && (
                    <Button onClick={handleFinalize}>Finalize</Button>
                  )}
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="font-mono text-sm min-h-[500px]"
            />
          ) : (
            <pre className="whitespace-pre-wrap font-mono text-sm bg-muted p-6 rounded-lg min-h-[300px]">
              {editContent}
            </pre>
          )}
        </CardContent>
      </Card>

      {/* AI Refinement */}
      <Card>
        <CardHeader>
          <CardTitle>AI Refinement</CardTitle>
          <CardDescription>
            Ask the AI to refine or modify the report
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Refinement Instruction</Label>
            <Input
              placeholder="e.g. Add more detail about the liver findings, change the opinion to..."
              value={refineInstruction}
              onChange={(e) => setRefineInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && refineInstruction) handleRefine();
              }}
            />
          </div>
          <Button
            onClick={handleRefine}
            disabled={!refineInstruction || isRefining}
          >
            {isRefining ? "Refining..." : "Refine Report"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
