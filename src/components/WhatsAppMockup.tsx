import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Send, Smile, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Logo } from "@/components/Brand/Logo";
import { formatIDR, useSendWaCommand, WaWebhookResponse } from "@/lib/odooClient";

export interface WaCommandEvent {
  pond: string;
  kind: "ok" | "rejected" | "alert";
  at: number;
  message?: string;
  logName?: string;
  harvestName?: string;
  wipAmount?: number;
}

interface WhatsAppMockupProps {
  onCommandResult?: (event: WaCommandEvent) => void;
}

interface ChatMessage {
  id: string;
  type: "received" | "sent";
  text: string;
  time: string;
  meta?: WaWebhookResponse;
}

const PRESET_COMMANDS = [
  {
    label: "Feed POND-A1 (48kg)",
    cmd: "PAKAN POND-A1 48KG ANCO 80 DO 5.4 MATI 12",
  },
  {
    label: "Sample POND-A2",
    cmd: "SAMPLING POND-A2 ABW 11.5",
  },
  {
    label: "Draft Harvest A1",
    cmd: "PANEN POND-A1 PARSIAL 1200 SIZE 55 HARGA 72000",
  },
  {
    label: "Test Closed Guard A4",
    cmd: "PAKAN POND-A4 50KG ANCO 5 DO 5.0 MATI 0",
  },
];

function nowHHMM(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 5);
}

function fallbackPondCode(commandText: string): string {
  const tokens = commandText.trim().split(/\s+/);
  return tokens.length >= 2 ? tokens[1].toUpperCase() : "";
}

const WhatsAppMockup = ({ onCommandResult }: WhatsAppMockupProps) => {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-1",
      type: "received",
      text:
        "Shrimp Open Ledger Bot connected to Odoo 19 CE (SITE-NORTH-01).\n\n" +
        "Send a field command (PAKAN, SAMPLING, PREP, TEBAR, PANEN) to post live WIP (11510) journals.",
      time: nowHHMM(),
    },
  ]);

  const chatRef = useRef<HTMLDivElement>(null);
  const sendWa = useSendWaCommand();

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sendWa.isPending) return;

    const sentMsg: ChatMessage = {
      id: `sent-${Date.now()}`,
      type: "sent",
      text,
      time: nowHHMM(),
    };
    setMessages((prev) => [...prev, sentMsg]);
    if (!customText) setInput("");

    try {
      const resp = await sendWa.mutateAsync({
        phone: "6281200000001",
        text,
        message_id: `ui-sim-${Date.now()}`,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          type: "received",
          text: resp.message,
          time: nowHHMM(),
          meta: resp,
        },
      ]);

      const pond = (resp.pond_code || fallbackPondCode(text)).toUpperCase();
      const kind: WaCommandEvent["kind"] =
        resp.status === "rejected" || resp.status === "error" || resp.status === "unauthorized"
          ? "rejected"
          : resp.alert_name
          ? "alert"
          : "ok";
      onCommandResult?.({
        pond,
        kind,
        at: Date.now(),
        message: resp.message,
        logName: resp.log_name,
        harvestName: resp.harvest_name,
        wipAmount: resp.wip_amount,
      });
    } catch (err) {
      const errMessage = err instanceof Error ? err.message : "Failed to reach Odoo";
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          type: "received",
          text: `Connection error: ${errMessage}`,
          time: nowHHMM(),
        },
      ]);
      onCommandResult?.({
        pond: fallbackPondCode(text),
        kind: "rejected",
        at: Date.now(),
        message: errMessage,
      });
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sticky top-24">
      <div className="mb-2.5">
        <h2 className="text-lg font-bold text-slate-900">Field Technician (WhatsApp Live)</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Posts directly to <code className="font-mono bg-slate-100 px-1 rounded">/api/v1/aqua/wa-webhook</code> &amp; updates Odoo 19 WIP journals in real time.
        </p>
      </div>

      {/* Quick Preset Chips */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {PRESET_COMMANDS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setInput(p.cmd)}
            className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 border border-slate-200 transition-colors"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Phone Frame */}
      <div
        className="w-full h-[clamp(380px,calc(100vh-300px),620px)] bg-white rounded-[2.2rem] p-1 border-2 border-slate-800 shadow-xl flex flex-col relative overflow-hidden"
        style={{ background: "linear-gradient(145deg, #1f2937 0%, #111827 100%)" }}
      >
        <div className="bg-white rounded-[1.95rem] flex-1 flex flex-col overflow-hidden m-0.5">
          {/* WhatsApp Header */}
          <div className="bg-[#075E54] px-3 py-2 flex items-center shadow-sm flex-shrink-0">
            <ArrowLeft className="w-4 h-4 text-white/80" />
            <div className="w-8 h-8 rounded-full bg-white mx-2 flex items-center justify-center overflow-hidden">
              <Logo />
            </div>
            <div>
              <div className="font-bold text-white text-sm leading-tight">Shrimp Open Ledger</div>
              <div className="text-emerald-300 text-xs font-medium">online · Odoo 19 CE</div>
            </div>
          </div>

          {/* Chat Feed */}
          <div
            ref={chatRef}
            className="flex-1 p-3 overflow-y-auto flex flex-col gap-2.5"
            style={{ backgroundColor: "#e5ddd5" }}
          >
            {messages.map((msg) => {
              const creditCodes = msg.meta?.credit_account_codes?.filter(Boolean) || [];
              return (
                <div
                  key={msg.id}
                  className={`max-w-[90%] px-3 py-2 rounded-xl text-xs leading-relaxed shadow-sm ${
                    msg.type === "sent"
                      ? "bg-[#dcf8c6] text-slate-900 self-end rounded-tr-none"
                      : "bg-white text-slate-800 self-start rounded-tl-none"
                  }`}
                >
                  <div className="whitespace-pre-line break-words">{msg.text}</div>

                  {/* Live Accounting / Alert Proof Badge */}
                  {msg.meta && msg.meta.status === "processed" && (
                    <div className="mt-2 pt-1.5 border-t border-slate-200/80 space-y-1 text-xs">
                      {msg.meta.log_name && (
                        <div className="flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>
                            <span className="font-mono">{msg.meta.log_name}</span> · Validated
                          </span>
                        </div>
                      )}
                      {typeof msg.meta.wip_amount === "number" && msg.meta.wip_amount > 0 && (
                        <div className="text-slate-600">
                          Dr <span className="font-mono font-semibold">11510</span> WIP / Cr{" "}
                          {creditCodes.length > 0 ? (
                            <span className="font-mono font-semibold">{creditCodes.join(" + ")}</span>
                          ) : (
                            <span className="font-semibold">inventory</span>
                          )}
                          :{" "}
                          <span className="font-bold text-slate-900 tabular-nums">
                            {formatIDR(msg.meta.wip_amount)}
                          </span>
                        </div>
                      )}
                      {msg.meta.move_refs && msg.meta.move_refs.length > 0 && (
                        <div className="font-mono text-xs text-slate-500">
                          Move: {msg.meta.move_refs.join(", ")}
                        </div>
                      )}
                      {msg.meta.harvest_name && (
                        <div className="text-amber-700 font-medium">
                          Draft Harvest <span className="font-mono">{msg.meta.harvest_name}</span> (awaiting supervisor post)
                        </div>
                      )}
                    </div>
                  )}

                  {msg.meta && (msg.meta.status === "rejected" || msg.meta.alert_name) && (
                    <div className="mt-2 pt-1.5 border-t border-red-200 flex items-start gap-1.5 text-xs text-red-700 font-medium">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                      <span>
                        {msg.meta.alert_name
                          ? `Alert ${msg.meta.alert_name} (${msg.meta.alert_severity?.toUpperCase()})`
                          : "Rejected by Guard"}
                      </span>
                    </div>
                  )}

                  <div className="text-xs text-slate-400 mt-1 text-right tabular-nums">{msg.time}</div>
                </div>
              );
            })}
          </div>

          {/* Live Input Bar */}
          <div className="bg-[#f0f0f0] border-t border-slate-200 px-2.5 pt-2 pb-1.5 flex-shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <Smile className="w-5 h-5 text-slate-400 flex-shrink-0" />
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="PAKAN POND-A1 48KG ANCO 80..."
                disabled={sendWa.isPending}
                className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-full text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={sendWa.isPending || !input.trim()}
                aria-label="Send WhatsApp command"
                className="w-8 h-8 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] disabled:opacity-50 text-white flex items-center justify-center flex-shrink-0 transition-colors"
              >
                {sendWa.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
              </button>
            </form>
            <div className="text-xs text-slate-500 text-right pr-10 mt-0.5">
              Enter ↵ to send
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WhatsAppMockup;
