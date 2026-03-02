import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { patients, reports, referenceReports } from "@/lib/db/schema";
import { sql, desc } from "drizzle-orm";

async function getStats() {
  const [patientCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(patients);
  const [reportCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(reports);
  const [refCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(referenceReports);
  const recentReports = await db
    .select()
    .from(reports)
    .orderBy(desc(reports.createdAt))
    .limit(5);

  return {
    patients: patientCount.count,
    reports: reportCount.count,
    references: refCount.count,
    recentReports,
  };
}

export default async function Dashboard() {
  const stats = await getStats();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            AI-powered radiology report generation
          </p>
        </div>
        <Link href="/report/new">
          <Button size="lg">New Report</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Patients</CardDescription>
            <CardTitle className="text-4xl">{stats.patients}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Reports Generated</CardDescription>
            <CardTitle className="text-4xl">{stats.reports}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Reference Reports</CardDescription>
            <CardTitle className="text-4xl">{stats.references}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Reports</CardTitle>
          <CardDescription>Your latest generated reports</CardDescription>
        </CardHeader>
        <CardContent>
          {stats.recentReports.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No reports yet.{" "}
              <Link
                href="/report/new"
                className="text-primary underline underline-offset-4"
              >
                Generate your first report
              </Link>
            </p>
          ) : (
            <div className="space-y-2">
              {stats.recentReports.map((report) => (
                <Link
                  key={report.id}
                  href={`/report/${report.id}`}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                >
                  <div>
                    <p className="font-medium">{report.examType}</p>
                    <p className="text-sm text-muted-foreground">
                      {report.examCategory} &middot; {report.status}
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {new Date(report.createdAt).toLocaleDateString()}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
