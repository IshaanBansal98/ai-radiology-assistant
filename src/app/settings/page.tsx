"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ProviderStatus {
  name: string;
  available: boolean;
}

export default function SettingsPage() {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);

  useEffect(() => {
    fetch("/api/ai/providers")
      .then((r) => r.json())
      .then((data) => setProviders(data.providers));
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Configure AI providers and preferences
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>AI Providers</CardTitle>
          <CardDescription>
            Configure API keys in your .env.local file
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {providers.map((p) => (
            <div
              key={p.name}
              className="flex items-center justify-between p-3 rounded-lg border"
            >
              <div>
                <p className="font-medium capitalize">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {p.name === "claude"
                    ? "Anthropic Claude API"
                    : "OpenAI GPT API"}
                </p>
              </div>
              <Badge variant={p.available ? "default" : "destructive"}>
                {p.available ? "Connected" : "Not Configured"}
              </Badge>
            </div>
          ))}
          {providers.length === 0 && (
            <p className="text-muted-foreground text-sm">
              Loading provider status...
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Setup Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            Add your API keys to the{" "}
            <code className="bg-muted px-1.5 py-0.5 rounded">.env.local</code>{" "}
            file in the project root:
          </p>
          <pre className="bg-muted p-4 rounded-lg text-xs overflow-auto">
            {`ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...`}
          </pre>
          <p className="text-muted-foreground">
            Restart the dev server after changing environment variables.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
