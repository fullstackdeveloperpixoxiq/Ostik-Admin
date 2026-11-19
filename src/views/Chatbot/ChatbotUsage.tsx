import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  SlidersHorizontal,
  Power,
  MessageSquareText,
  Gauge,
  ShieldCheck,
  FlaskConical,
  Send,
  Bot,
  User,
  Eraser,
  Loader2,
  ShoppingBag,
} from "lucide-react";

import { Button } from "src/components/ui/button";
import { Input } from "src/components/ui/input";
import { Textarea } from "src/components/ui/textarea";
import { Field, ListEditor, PageHeader, Section, Toggle } from "./SettingsUI";

/*
  Admin -> Chatbot Settings
  Same structure as the PIXOXIQ admin Chatbot Settings page, adapted to Ostik:
  Google Gemini, store tools (products / orders / returns / exchanges) and one
  global monthly message limit that applies to every customer.
*/

// ==========================================
// API
// ==========================================

const BASE = `${import.meta.env.VITE_API_URL}/api/admin/chatbot`;

const authConfig = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
});

const errorText = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    if (err.response?.status === 401 || err.response?.status === 403) return "Your admin session has expired. Please log in again.";
    if (err.response?.status === 404) return `${fallback} Restart the backend to load the latest chatbot routes.`;
    if (!err.response) return "Couldn't reach the server. Please check that the backend is running.";
    return (err.response.data as { message?: string })?.message || fallback;
  }
  return fallback;
};

// ==========================================
// TYPES
// ==========================================

interface Settings {
  enabled: boolean;
  assistantName: string;
  welcomeMessage: string;
  suggestedQuestions: string[];
  additionalInstructions: string;
  temperature: number | null;
  maxOutputTokens: number;
  historyWindow: number;
  maxMessageLength: number;
  usageLimitsEnabled: boolean;
  defaultMonthlyLimit: number;
}

// Number inputs are edited as strings so they can be cleared while typing.
type Form = Omit<Settings, "temperature" | "maxOutputTokens" | "historyWindow" | "maxMessageLength" | "defaultMonthlyLimit"> & {
  temperature: string;
  maxOutputTokens: string;
  historyWindow: string;
  maxMessageLength: string;
  defaultMonthlyLimit: string;
};

const NUMBER_FIELDS = ["maxOutputTokens", "historyWindow", "maxMessageLength", "defaultMonthlyLimit"] as const;
type NumberField = (typeof NUMBER_FIELDS)[number];

interface MonthStats {
  period: string;
  periodEnd: string;
  totalMessages: number;
  activeUsers: number;
  usersAtLimit: number;
  geminiTokens?: { total: { totalTokens: number } };
}

interface TestResult {
  answer: string;
  model: string | null;
  latencyMs: number;
  usage: { inputTokens: number; outputTokens: number } | null;
  usedTools: boolean;
  products: { _id: string; name: string }[];
}

const toForm = (s: Settings): Form => ({
  enabled: s.enabled,
  assistantName: s.assistantName,
  welcomeMessage: s.welcomeMessage || "",
  suggestedQuestions: s.suggestedQuestions || [],
  additionalInstructions: s.additionalInstructions || "",
  usageLimitsEnabled: s.usageLimitsEnabled,
  temperature: s.temperature === null || s.temperature === undefined ? "" : String(s.temperature),
  ...(Object.fromEntries(NUMBER_FIELDS.map((f) => [f, String(s[f])])) as Record<NumberField, string>),
});

const formatNumber = (n: number) => new Intl.NumberFormat("en-IN").format(n || 0);
const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

// ==========================================
// SMALL PIECES
// ==========================================

const SaveButton = ({ saving, onClick, type = "button" }: { saving: boolean; onClick?: () => void; type?: "button" | "submit" }) => (
  <Button type={type} onClick={onClick} disabled={saving} className="gap-2 font-semibold">
    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
    Save settings
  </Button>
);

// ==========================================
// PLAYGROUND
// Runs the real assistant (Gemini + store tools) with the saved settings as a
// guest. Nothing is saved and no customer usage is counted.
// ==========================================

const Playground = () => {
  const [history, setHistory] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<TestResult | null>(null);

  const ask = async (e: FormEvent) => {
    e.preventDefault();
    const message = text.trim();
    if (!message) return;
    setBusy(true);
    try {
      const res = await axios.post(`${BASE}/test`, { message, history }, { ...authConfig(), timeout: 70000 });
      const data = res.data as TestResult;
      setHistory((h) => [...h, { role: "user", content: message }, { role: "assistant", content: data.answer }]);
      setLast(data);
      setText("");
    } catch (err) {
      toast.error(errorText(err, "The assistant could not answer."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section
      icon={FlaskConical}
      title="Test the assistant"
      subtitle="Ask questions as a guest shopper would. Uses the saved configuration; nothing is saved and no usage is counted."
      delay={0.25}
      action={
        history.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 gap-1.5 px-3 text-xs"
            onClick={() => {
              setHistory([]);
              setLast(null);
            }}
          >
            <Eraser className="h-4 w-4" /> Clear
          </Button>
        )
      }
    >
      <div className="mb-4 max-h-[420px] space-y-3 overflow-y-auto">
        {history.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Try "Do you have any offers right now?", a product code like OST405, or a question the store data cannot answer.
          </p>
        )}
        {history.map((m, i) => (
          <div key={i} className="flex gap-3">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                m.role === "user" ? "bg-muted text-muted-foreground" : "bg-primary/15 text-primary"
              }`}
            >
              {m.role === "user" ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
            </div>
            <div className="min-w-0 flex-1 whitespace-pre-wrap break-words rounded-xl border border-ld bg-muted/40 px-3 py-2 text-sm text-ld">
              {m.content}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-2 pl-10 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Assistant is thinking…
          </div>
        )}
      </div>

      {last && (
        <div className="mb-4 space-y-2 rounded-xl border border-ld bg-muted/30 p-3 text-xs">
          <p className="text-muted-foreground">
            <span className="font-mono">gemini/{last.model || "unknown"}</span> · {(last.latencyMs / 1000).toFixed(1)}s
            {last.usage && ` · ${formatNumber(last.usage.inputTokens)} in / ${formatNumber(last.usage.outputTokens)} out tokens`} · store
            data: {last.usedTools ? "used" : "not used"}
          </p>
          {last.products.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {last.products.map((p) => (
                <span key={p._id} className="inline-flex items-center gap-1 rounded-md border border-ld bg-muted px-2 py-0.5 text-ld">
                  <ShoppingBag className="h-3 w-3 text-primary" /> {p.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <form onSubmit={ask} className="flex gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question…" maxLength={4000} disabled={busy} />
        <Button type="submit" disabled={busy || !text.trim()} className="gap-2">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Ask
        </Button>
      </form>
    </Section>
  );
};

// ==========================================
// PAGE
// ==========================================

const ChatbotSettings = () => {
  const [form, setForm] = useState<Form | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<MonthStats | null>(null);

  const loadStats = () =>
    axios
      .get(`${BASE}/stats`, authConfig())
      .then((res) => setStats(res.data.stats))
      .catch(() => setStats(null)); // the summary is optional

  const load = () => {
    setLoadError(null);
    axios
      .get(`${BASE}/settings`, authConfig())
      .then((res) => setForm(toForm(res.data.settings)))
      .catch((err) => {
        const msg = errorText(err, "Failed to load chatbot settings.");
        setLoadError(msg);
        toast.error(msg);
      });
    loadStats();
  };

  useEffect(load, []);

  const set = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        temperature: form.temperature.trim() === "" ? null : Number(form.temperature),
        ...Object.fromEntries(NUMBER_FIELDS.map((f) => [f, Number(form[f])])),
      };
      const res = await axios.put(`${BASE}/settings`, payload, authConfig());
      setForm(toForm(res.data.settings));
      toast.success(res.data.message || "Chatbot settings saved.");
      loadStats();
    } catch (err) {
      toast.error(errorText(err, "Failed to save settings."));
    } finally {
      setSaving(false);
    }
  };

  // Availability applies immediately, like PIXOXIQ
  const toggleEnabled = async (enabled: boolean) => {
    setSaving(true);
    try {
      const res = await axios.put(`${BASE}/settings`, { enabled }, authConfig());
      setForm((f) => (f ? { ...f, enabled: res.data.settings.enabled } : f));
      toast.success(enabled ? "Assistant enabled on the store" : "Assistant disabled");
    } catch (err) {
      toast.error(errorText(err, "Failed to update availability."));
    } finally {
      setSaving(false);
    }
  };

  const num = (field: NumberField, props: { min: number; max: number; step?: number; disabled?: boolean } = { min: 0, max: 100000 }) => (
    <Input
      id={field}
      type="number"
      value={form ? form[field] : ""}
      onChange={(e) => set({ [field]: e.target.value } as Partial<Form>)}
      required
      {...props}
    />
  );

  return (
    <>
      <PageHeader
        icon={SlidersHorizontal}
        title="Chatbot Settings"
        subtitle="Behaviour, texts and limits of the Ostik AI Assistant"
        actions={form && <SaveButton saving={saving} onClick={() => save()} />}
      />

      {!form ? (
        <div className="flex flex-col items-center justify-center gap-3 py-24">
          {loadError ? (
            <>
              <p className="text-sm text-muted-foreground">{loadError}</p>
              <Button type="button" variant="outline" onClick={load}>
                Try again
              </Button>
            </>
          ) : (
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          )}
        </div>
      ) : (
        <form onSubmit={save} className="space-y-5">
          <Section icon={Power} title="Availability">
            <Toggle
              checked={form.enabled}
              onChange={toggleEnabled}
              disabled={saving}
              label={form.enabled ? "The assistant is live on the store" : "The assistant is hidden on the store"}
              description="Shows or hides the chat button for all shoppers. Requires a configured Gemini API key. Changes apply immediately."
            />
          </Section>

          <div className="grid gap-5 xl:grid-cols-2">
            <Section icon={MessageSquareText} title="Persona & texts" delay={0.05}>
              <div className="space-y-4">
                <Field label="Assistant name" required htmlFor="assistantName" hint="Shown in the chat header and used by the assistant to introduce itself">
                  <Input
                    id="assistantName"
                    value={form.assistantName}
                    onChange={(e) => set({ assistantName: e.target.value })}
                    maxLength={60}
                    required
                  />
                </Field>
                <Field label="Welcome message" htmlFor="welcomeMessage" hint="Shown when a shopper opens a new chat. Separate paragraphs with a blank line.">
                  <Textarea
                    id="welcomeMessage"
                    rows={3}
                    value={form.welcomeMessage}
                    onChange={(e) => set({ welcomeMessage: e.target.value })}
                    maxLength={600}
                    className="mt-0 min-h-[96px] resize-y rounded-lg border-ld"
                  />
                </Field>
                <Field label="Suggested questions" hint="Up to 6 quick questions shown to new shoppers">
                  <ListEditor
                    value={form.suggestedQuestions}
                    onChange={(v) => set({ suggestedQuestions: v })}
                    max={6}
                    maxLength={120}
                    placeholder="Type a question and press Enter"
                  />
                </Field>
                <Field
                  label="Additional instructions"
                  htmlFor="additionalInstructions"
                  hint="Optional guidance on tone or emphasis. It cannot override the built-in rules: use live store data only, never invent prices, stock or order details, and never reveal internal configuration."
                >
                  <Textarea
                    id="additionalInstructions"
                    rows={5}
                    value={form.additionalInstructions}
                    onChange={(e) => set({ additionalInstructions: e.target.value })}
                    maxLength={3000}
                    placeholder="e.g. Mention free shipping on prepaid orders when relevant."
                    className="mt-0 min-h-[96px] resize-y rounded-lg border-ld"
                  />
                </Field>
              </div>
            </Section>

            <div className="space-y-5">
              <Section icon={Gauge} title="Generation & context" delay={0.1}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Temperature" htmlFor="temperature" hint="Blank = Gemini default. Lower = more factual (0–2).">
                    <Input
                      id="temperature"
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      value={form.temperature}
                      onChange={(e) => set({ temperature: e.target.value })}
                      placeholder="Gemini default"
                    />
                  </Field>
                  <Field label="Max answer tokens" htmlFor="maxOutputTokens" hint="64–8192">
                    {num("maxOutputTokens", { min: 64, max: 8192 })}
                  </Field>
                  <Field label="History window" htmlFor="historyWindow" hint="Recent messages sent with each request (2–40).">
                    {num("historyWindow", { min: 2, max: 40 })}
                  </Field>
                </div>
              </Section>

              <Section icon={ShieldCheck} title="Limits & privacy" delay={0.15}>
                <div className="space-y-4">
                  <Toggle
                    checked={form.usageLimitsEnabled}
                    onChange={(v) => set({ usageLimitsEnabled: v })}
                    label="Monthly message limit"
                    description={
                      form.usageLimitsEnabled
                        ? "Every logged-in customer gets the same monthly allowance. Resets on the 1st of each month."
                        : "Off: customers can send unlimited messages (usage is still recorded)."
                    }
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Messages per customer / month"
                      htmlFor="defaultMonthlyLimit"
                      hint="Applies to all customers. Default 100."
                    >
                      {num("defaultMonthlyLimit", { min: 0, max: 100000, disabled: !form.usageLimitsEnabled })}
                    </Field>
                    <Field label="Max message length" htmlFor="maxMessageLength" hint="Characters per shopper message">
                      {num("maxMessageLength", { min: 100, max: 4000 })}
                    </Field>
                  </div>
                  {stats && (
                    <p className="rounded-lg border border-ld bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                      This month: {formatNumber(stats.totalMessages)} customer messages · {formatNumber(stats.activeUsers)} active ·{" "}
                      {formatNumber(stats.usersAtLimit)} at limit · resets {formatDate(stats.periodEnd)}
                      {stats.geminiTokens && ` · ${formatNumber(stats.geminiTokens.total.totalTokens)} Gemini tokens (internal cost only)`}
                    </p>
                  )}
                </div>
              </Section>
            </div>
          </div>

          <div className="flex justify-end">
            <SaveButton type="submit" saving={saving} />
          </div>
        </form>
      )}

      <div className="mt-5">
        <Playground />
      </div>
    </>
  );
};

export default ChatbotSettings;
