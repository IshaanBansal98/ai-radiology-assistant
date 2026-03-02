"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { getStoredApiKey, setStoredApiKey } from "@/lib/api-keys";

export default function SettingsPage() {
  const [claudeKey, setClaudeKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [claudeAvailable, setClaudeAvailable] = useState(false);
  const [openaiAvailable, setOpenaiAvailable] = useState(false);

  useEffect(() => {
    setClaudeKey(getStoredApiKey("claude"));
    setOpenaiKey(getStoredApiKey("openai"));
  }, []);

  // Check availability whenever keys change
  useEffect(() => {
    setClaudeAvailable(claudeKey.length > 0);
    setOpenaiAvailable(openaiKey.length > 0);
  }, [claudeKey, openaiKey]);

  const handleSaveClaude = () => {
    setStoredApiKey("claude", claudeKey);
    toast.success("Anthropic API key saved");
  };

  const handleSaveOpenai = () => {
    setStoredApiKey("openai", openaiKey);
    toast.success("OpenAI API key saved");
  };

  const handleClearClaude = () => {
    setClaudeKey("");
    setStoredApiKey("claude", "");
    toast.success("Anthropic API key removed");
  };

  const handleClearOpenai = () => {
    setOpenaiKey("");
    setStoredApiKey("openai", "");
    toast.success("OpenAI API key removed");
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Configure your AI provider API keys
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Anthropic (Claude)</CardTitle>
              <CardDescription>
                Used for Claude-based report generation
              </CardDescription>
            </div>
            <Badge variant={claudeAvailable ? "default" : "outline"}>
              {claudeAvailable ? "Key Saved" : "Not Configured"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="claudeKey">API Key</Label>
            <Input
              id="claudeKey"
              type="password"
              placeholder="sk-ant-..."
              value={claudeKey}
              onChange={(e) => setClaudeKey(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSaveClaude} disabled={!claudeKey}>
              Save Key
            </Button>
            {claudeAvailable && (
              <Button variant="outline" onClick={handleClearClaude}>
                Remove Key
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>OpenAI (GPT-4o)</CardTitle>
              <CardDescription>
                Used for GPT-based report generation
              </CardDescription>
            </div>
            <Badge variant={openaiAvailable ? "default" : "outline"}>
              {openaiAvailable ? "Key Saved" : "Not Configured"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="openaiKey">API Key</Label>
            <Input
              id="openaiKey"
              type="password"
              placeholder="sk-..."
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSaveOpenai} disabled={!openaiKey}>
              Save Key
            </Button>
            {openaiAvailable && (
              <Button variant="outline" onClick={handleClearOpenai}>
                Remove Key
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>How It Works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            Your API keys are stored locally in your browser and sent securely
            with each request. They are never stored on the server.
          </p>
          <p>
            You need at least one API key configured to generate reports.
            Get your keys from:
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>
              Anthropic:{" "}
              <a
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-4"
              >
                console.anthropic.com
              </a>
            </li>
            <li>
              OpenAI:{" "}
              <a
                href="https://platform.openai.com/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-4"
              >
                platform.openai.com
              </a>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
