/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar as CalendarIcon,
  Loader2,
  Send,
  ShieldCheck,
  Zap,
  Bot,
  Server,
  Key,
  Bell,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "react-hot-toast";

// shadcn/ui imports
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// Pull leagues from your project utility
import { LEAGUES } from "@/utils/leagues";

// Persist small admin-only preferences in localStorage
const LS_KEY = "bb101_admin_generate_config";

type Persisted = {
  endpoint?: string;
  secret?: string;
  lastLeague?: string;
  notifyDefault?: boolean;
};

/**
 * Normalize leagues into [slug, label] pairs, ensuring slug is a STRING (e.g. "epl").
 * - If LEAGUES is an object map: keys are slugs.
 * - If LEAGUES is an array: only accept items with a string `slug`.
 * We intentionally DO NOT fall back to numeric ids (id/leagueId), which caused "Unknown league".
 */
function getLeagueEntries(): ReadonlyArray<readonly [string, string]> {
  if (Array.isArray(LEAGUES)) {
    return (LEAGUES as any[])
      .map((l) => {
        const slug = typeof l?.slug === "string" ? l.slug.toLowerCase() : null;
        if (!slug) return null;
        const label =
          (typeof l?.name === "string" && l.name) ||
          (typeof l?.title === "string" && l.title) ||
          slug.toUpperCase();
        return [slug, label] as const;
      })
      .filter(Boolean) as ReadonlyArray<readonly [string, string]>;
  }

  // Object map: keys are the slugs
  const entries = Object.entries(LEAGUES as Record<string, any>);
  return entries.map(([slug, val]) => {
    const label =
      (typeof val?.name === "string" && val.name) ||
      (typeof val?.title === "string" && val.title) ||
      slug.toUpperCase();
    return [slug.toLowerCase(), label] as const;
  });
}

export default function AdminGeneratePredictions() {
  const router = useRouter();

  const leagues = useMemo(() => getLeagueEntries(), []);
  const allowedSlugs = useMemo(
    () => new Set(leagues.map(([s]) => s)),
    [leagues]
  );
  const firstSlug = leagues[0]?.[0] ?? "epl";

  const today = useMemo(() => new Date(), []);
  const [date, setDate] = useState<Date | undefined>(today);
  const [league, setLeague] = useState<string>(firstSlug);

  const [endpoint, setEndpoint] = useState<string>("/api/predict/generate");
  const [secret, setSecret] = useState<string>("BetBetter101");
  const [notify, setNotify] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [responsePreview, setResponsePreview] = useState<string>("");
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  // Load persisted prefs (and validate league)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const parsed: Persisted = JSON.parse(raw);
      if (parsed.endpoint) setEndpoint(parsed.endpoint);
      if (parsed.secret) setSecret(parsed.secret);
      if (typeof parsed.notifyDefault === "boolean")
        setNotify(parsed.notifyDefault);

      if (
        parsed.lastLeague &&
        allowedSlugs.has(parsed.lastLeague.toLowerCase())
      ) {
        setLeague(parsed.lastLeague.toLowerCase());
      } else {
        // snap invalid/stale persisted league to a safe default
        setLeague(firstSlug);
      }
    } catch {
      // ignore
    }
  }, [allowedSlugs, firstSlug]);

  // Save persisted prefs
  useEffect(() => {
    const payload: Persisted = {
      endpoint,
      secret,
      lastLeague: league,
      notifyDefault: notify,
    };
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [endpoint, secret, league, notify]);

  async function handleGenerate() {
    if (!date) {
      toast.error("Please pick the match date to generate predictions for.");
      return;
    }

    const trimmedLeague = (league || "").toLowerCase().trim();
    if (!trimmedLeague || !allowedSlugs.has(trimmedLeague)) {
      toast.error("Please choose a valid league.");
      return;
    }

    setLoading(true);
    setResponsePreview("");

    const dateISO = format(date, "yyyy-MM-dd");

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-cron-secret": secret || "",
        },
        body: JSON.stringify({ league: trimmedLeague, date: dateISO, notify }),
      });

      const text = await res.text();
      setResponsePreview(text);

      if (!res.ok) {
        toast.error(
          `Failed (${res.status}): Check your secret, endpoint, and server logs.`
        );
        return;
      }

      toast.success(
        `Predictions request sent for ${trimmedLeague.toUpperCase()} on ${dateISO} (Notify: ${
          notify ? "Yes" : "No"
        })`
      );

      try {
        router.refresh();
      } catch {
        // ignore
      }
    } catch (err: any) {
      toast.error(
        `Network/Client error: ${
          err?.message ?? "Something went wrong on the client."
        }`
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-4 md:p-6">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-1/3 right-1/3 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse-slow animation-delay-2000"></div>
        <div className="absolute top-2/3 left-1/2 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl animate-pulse-slow animation-delay-4000"></div>
      </div>

      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-6 md:mb-8 text-center">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 mb-2 md:mb-3">
            Prediction Generator
          </h1>
          <p className="text-gray-300 max-w-2xl mx-auto text-sm md:text-base">
            Advanced tool for generating match predictions and managing
            notifications
          </p>
        </div>

        <Card className="overflow-hidden border-0 bg-gray-800/70 backdrop-blur-md shadow-2xl shadow-blue-500/10">
          <CardHeader className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 border-b border-white/10 relative p-4 md:p-6">
            {/* Animated elements in header */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-xl"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-500/5 rounded-full translate-y-1/2 -translate-x-1/2 blur-xl"></div>

            <div className="flex items-center gap-3 relative z-10">
              <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
                <ShieldCheck className="h-5 w-5 md:h-6 md:w-6 text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-xl md:text-2xl text-white">
                  Admin Control Panel
                </CardTitle>
                <CardDescription className="text-blue-200/80 text-sm md:text-base">
                  Generate predictions and manage notifications
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-4 md:p-6 space-y-6 md:space-y-8">
            {/* Main Controls Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
              {/* League Selection */}
              <div className="space-y-2 md:space-y-3">
                <Label
                  htmlFor="league"
                  className="flex items-center gap-2 text-gray-300 text-sm md:text-base"
                >
                  <Zap className="h-4 w-4 text-yellow-500" />
                  Select League
                </Label>
                <Select
                  value={league}
                  onValueChange={(v) => setLeague(v.toLowerCase().trim())}
                >
                  <SelectTrigger
                    id="league"
                    className="w-full bg-gray-700/50 border-gray-600/50 text-white h-10 md:h-12 text-sm md:text-base"
                  >
                    <SelectValue placeholder="Select league" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700 max-h-60 overflow-y-auto">
                    {leagues.map(([slug, label]) => (
                      <SelectItem
                        key={slug}
                        value={slug}
                        className="focus:bg-gray-700/50 text-white text-sm md:text-base"
                      >
                        <span className="font-medium">{label}</span>
                        <span className="text-gray-400 ml-2 text-xs md:text-sm">
                          ({slug})
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date Selection */}
              <div className="space-y-2 md:space-y-3">
                <Label className="flex items-center gap-2 text-gray-300 text-sm md:text-base">
                  <CalendarIcon className="h-4 w-4 text-blue-400" />
                  Match Date
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start font-normal h-10 md:h-12 bg-gray-700/50 border-gray-600/50 text-white hover:bg-gray-700/70 text-sm md:text-base"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {date ? (
                        format(date, "EEE, MMM d, yyyy")
                      ) : (
                        <span>Pick a date</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-auto p-0 bg-gray-800 border-gray-700"
                    align="start"
                  >
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={setDate}
                      initialFocus
                      className="text-white"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Notification Toggle */}
            <div className="bg-gray-700/30 p-3 md:p-4 rounded-xl border border-gray-600/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 md:p-2 bg-green-500/10 rounded-lg border border-green-500/20">
                    <Bell className="h-4 w-4 md:h-5 md:w-5 text-green-400" />
                  </div>
                  <div>
                    <Label
                      htmlFor="notify"
                      className="text-gray-200 font-medium text-sm md:text-base"
                    >
                      Telegram Notifications
                    </Label>
                    <p className="text-xs md:text-sm text-gray-400">
                      Send notifications after generation
                    </p>
                  </div>
                </div>
                <Switch
                  id="notify"
                  checked={notify}
                  onCheckedChange={setNotify}
                  className="data-[state=checked]:bg-green-500 h-5 w-9 md:h-6 md:w-11"
                />
              </div>
            </div>

            {/* Advanced Settings Toggle */}
            <div className="border-t border-gray-700/50 pt-4 md:pt-6">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm md:text-base"
              >
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                <span>Advanced Settings</span>
              </button>

              {showAdvanced && (
                <div className="mt-3 md:mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 p-3 md:p-4 bg-gray-700/30 rounded-xl border border-gray-600/30">
                  {/* Endpoint */}
                  <div className="space-y-2 md:space-y-3">
                    <Label
                      htmlFor="endpoint"
                      className="flex items-center gap-2 text-gray-300 text-sm md:text-base"
                    >
                      <Server className="h-4 w-4 text-blue-400" />
                      API Endpoint
                    </Label>
                    <Input
                      id="endpoint"
                      value={endpoint}
                      onChange={(e) => setEndpoint(e.target.value)}
                      placeholder="/api/predict/generate"
                      readOnly
                      className="bg-gray-700/50 border-gray-600/50 text-white h-9 md:h-10 text-sm"
                    />
                    <p className="text-xs text-gray-400">
                      Usually{" "}
                      <code className="bg-gray-600/50 px-1 py-0.5 rounded text-xs">
                        /api/predict/generate
                      </code>
                    </p>
                  </div>

                  {/* Secret */}
                  <div className="space-y-2 md:space-y-3">
                    <Label
                      htmlFor="secret"
                      className="flex items-center gap-2 text-gray-300 text-sm md:text-base"
                    >
                      <Key className="h-4 w-4 text-amber-400" />
                      Admin Secret
                    </Label>
                    <Input
                      id="secret"
                      type="password"
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                      placeholder="••••••••"
                      readOnly
                      className="bg-gray-700/50 border-gray-600/50 text-white h-9 md:h-10 text-sm"
                    />
                    <p className="text-xs text-gray-400">
                      Sent as{" "}
                      <code className="bg-gray-600/50 px-1 py-0.5 rounded text-xs">
                        x-cron-secret
                      </code>{" "}
                      header
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 md:gap-4">
              <Button
                onClick={handleGenerate}
                disabled={loading}
                className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-2 md:py-3 px-4 md:px-6 rounded-xl transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-500/30 flex-1 sm:flex-none w-full sm:w-auto text-sm md:text-base"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 md:h-5 md:w-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 md:h-5 md:w-5" />
                    Generate Predictions
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                onClick={() => setResponsePreview("")}
                className="border-gray-600 text-gray-300 hover:bg-gray-700/50 hover:text-white w-full sm:w-auto py-2 md:py-3 text-sm md:text-base"
              >
                Clear Output
              </Button>
            </div>

            {/* Response Output */}
            <div className="space-y-2 md:space-y-3">
              <Label className="flex items-center gap-2 text-gray-300 text-sm md:text-base">
                <Bot className="h-4 w-4 text-purple-400" />
                Server Response
              </Label>
              <div className="relative">
                <Textarea
                  className="h-32 md:h-48 font-mono text-xs md:text-sm bg-gray-900/50 border-gray-700 text-white placeholder-gray-500"
                  value={responsePreview}
                  onChange={(e) => setResponsePreview(e.target.value)}
                  placeholder="Response from the API will appear here..."
                />
                {responsePreview && (
                  <div className="absolute top-2 right-2">
                    <Sparkles className="h-3 w-3 md:h-4 md:w-4 text-yellow-400 animate-pulse" />
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
