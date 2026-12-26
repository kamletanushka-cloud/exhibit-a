"use client";

import {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type Finding = {
  title: string;
  category: string;
  severity: "Low" | "Medium" | "High";
  confidence: number;
  evidence: string;
  why: string;
  action: string;
};

type Report = {
  score: number;
  verdict: "Safe" | "Caution" | "High Risk";
  summary: string;
  priceNotes: string[];
  findings: Finding[];
  checklist: string[];
};

type SavedCase = {
  id: string;
  date: string;
  title: string;
  report: Report;
};

const SAMPLES = [
  {
    name: "Hidden charges",
    text: [
      "Order summary",
      "Wireless headphones: ₹1,999",
      "Delivery: FREE",
      "Convenience fee: ₹149",
      "Platform fee: ₹79",
      "Donation added: ₹30",
      "Total payable: ₹2,257",
      "Hurry! Offer ends in 04:59. Pay now to avoid losing your discount.",
    ].join("\n"),
  },
  {
    name: "Subscription trap",
    text: [
      "Start your FREE 7-day trial today.",
      "Card required. After the trial, ₹499/month will be charged automatically.",
      "Cancel anytime from account settings.",
      "[Start Free Trial]",
      "No thanks, I prefer paying full price forever.",
    ].join("\n"),
  },
  {
    name: "Confusing consent",
    text: [
      "We value your privacy.",
      "By continuing, you agree to personalised advertising, partner sharing,",
      "location tracking and promotional messages.",
      "[Accept All]",
      "Manage choices is available in smaller text below.",
      "Pre-selected: Send me offers from trusted partners.",
    ].join("\n"),
  },
];

const GLOSSARY = [
  ["Hidden Charges", "Fees that appear late, after the main price attracted you."],
  ["Fake Urgency", "Countdowns or scarcity claims designed to rush your decision."],
  ["Preselection", "Add-ons or consent options already selected for you."],
  ["Confirmshaming", "Decline wording designed to make saying no feel foolish."],
  ["Subscription Trap", "A free trial that quietly becomes a recurring payment."],
  ["Roach Motel", "Easy to join, deliberately difficult to leave or cancel."],
];

function Draggable({
  children,
  className = "",
  rotate = 0,
}: {
  children: ReactNode;
  className?: string;
  rotate?: number;
}) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const offset = useRef({ x: 0, y: 0 });

  function start(event: ReactPointerEvent<HTMLDivElement>) {
    offset.current = {
      x: event.clientX - position.x,
      y: event.clientY - position.y,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setPosition({
      x: event.clientX - offset.current.x,
      y: event.clientY - offset.current.y,
    });
  }

  function end() {
    setDragging(false);
  }

  const transform =
    "translate(" +
    position.x +
    "px, " +
    position.y +
    "px) rotate(" +
    rotate +
    "deg)";

  return (
    <div
      className={"draggable " + className}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      style={{
        transform,
        zIndex: dragging ? 50 : undefined,
      }}
      title="Drag me"
    >
      {children}
    </div>
  );
}

function severityClasses(severity: Finding["severity"]) {
  if (severity === "High") return "bg-red-100 text-red-800 border-red-300";
  if (severity === "Medium") return "bg-amber-100 text-amber-900 border-amber-300";
  return "bg-emerald-100 text-emerald-800 border-emerald-300";
}

function verdictColor(verdict: Report["verdict"]) {
  if (verdict === "High Risk") return "text-[#b7372f]";
  if (verdict === "Caution") return "text-[#b7791f]";
  return "text-[#2f6b4f]";
}

export default function Home() {
  const [text, setText] = useState("");
  const [imageName, setImageName] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [imageData, setImageData] = useState<{
    mimeType: string;
    data: string;
  } | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [savedCases, setSavedCases] = useState<SavedCase[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    try {
      const stored = localStorage.getItem("exhibit-a-cases");
      if (stored) setSavedCases(JSON.parse(stored));
    } catch {
      setSavedCases([]);
    }
  }, []);

  const caseNumber = useMemo(
    () => String(savedCases.length + 1).padStart(3, "0"),
    [savedCases.length]
  );

  function handleFolderMove(event: ReactMouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: y * -1.4, y: x * 1.8 });
  }

  function handleImage(file: File | undefined) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file.");
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError("Please upload a screenshot smaller than 4 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result || "");
      const parts = result.split(",");
      const data = parts[1] || "";

      setImageName(file.name);
      setImagePreview(result);
      setImageData({ mimeType: file.type, data });
      setError("");
    };

    reader.readAsDataURL(file);
  }

  function removeImage() {
    setImageName("");
    setImagePreview("");
    setImageData(null);
  }

  async function analyze() {
    if (!text.trim() && !imageData) {
      setError("Upload a screenshot, paste checkout text, or try a sample case.");
      return;
    }

    setLoading(true);
    setError("");
    setCopied(false);
    setChecked(new Set());

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, image: imageData }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      const nextReport = data.report as Report;
      setReport(nextReport);

      const saved: SavedCase = {
        id: crypto.randomUUID(),
        date: new Date().toLocaleString("en-IN"),
        title: imageName || "Pasted checkout text",
        report: nextReport,
      };

      const updated = [saved, ...savedCases].slice(0, 12);
      setSavedCases(updated);
      localStorage.setItem("exhibit-a-cases", JSON.stringify(updated));

      window.setTimeout(() => {
        document
          .getElementById("case-report")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong during the investigation."
      );
    } finally {
      setLoading(false);
    }
  }

  function reportAsText() {
    if (!report) return "";

    const findings = report.findings
      .map((finding, index) => {
        return [
          "Exhibit " + String(index + 1).padStart(2, "0") + ": " + finding.title,
          "Category: " + finding.category,
          "Severity: " + finding.severity,
          "Confidence: " + finding.confidence + "%",
          "Evidence: " + finding.evidence,
          "Why it matters: " + finding.why,
          "Action: " + finding.action,
        ].join("\n");
      })
      .join("\n\n");

    return [
      "Exhibit A Case Report",
      "Trap Score: " + report.score + "/100",
      "Verdict: " + report.verdict,
      "",
      report.summary,
      "",
      findings,
      "",
      "Before-you-pay checklist:",
      report.checklist.map((item) => "- " + item).join("\n"),
    ].join("\n");
  }

  async function copyReport() {
    await navigator.clipboard.writeText(reportAsText());
    setCopied(true);
  }

  function exportReport() {
    const blob = new Blob([reportAsText()], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "exhibit-a-case-report.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  function clearSaved() {
    setSavedCases([]);
    localStorage.removeItem("exhibit-a-cases");
  }

  function toggleChecked(index: number) {
    setChecked((previous) => {
      const next = new Set(previous);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }
    const folderTransform =
    "perspective(1400px) rotateX(" +
    tilt.x +
    "deg) rotateY(" +
    tilt.y +
    "deg)";

  return (
    <main className="mx-auto max-w-7xl overflow-x-clip px-4 py-8 text-[#17233f] sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="script text-4xl leading-none text-[#6f87ad]">Current</p>
          <h1 className="serif text-6xl font-extrabold tracking-tight sm:text-8xl">
            Exhibit A
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-slate-700">
            Your checkout, under investigation.
          </p>
        </div>

        <div className="dotted-label px-4 py-3 text-center font-black tracking-widest">
          CASE NO. {caseNumber}
          <span className="block text-xs font-bold text-slate-600">
            CHECKOUT AUDIT
          </span>
        </div>
      </header>

      <section
        className="folder rounded-sm p-5 sm:p-8 lg:p-10"
        onMouseMove={handleFolderMove}
        onMouseLeave={() => setTilt({ x: 0, y: 0 })}
        style={{ transform: folderTransform }}
      >
        <div className="folder-tab script text-2xl text-[#17233f]">
          Checkout Evidence
        </div>

        <Draggable
          className="absolute -left-4 top-24 z-30 hidden xl:block"
          rotate={-6}
        >
          <div className="sticky-note bg-[#fff3a6]">
            <p className="script text-3xl leading-7">
              Drag the evidence around!
            </p>
          </div>
        </Draggable>

        <Draggable
          className="absolute -right-3 bottom-24 z-30 hidden xl:block"
          rotate={5}
        >
          <div className="sticky-note bg-[#ffd6d6]">
            <p className="script text-3xl leading-7">
              Check the final total twice.
            </p>
          </div>
        </Draggable>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div>
            <p className="script text-3xl text-[#6f87ad]">Current</p>
            <h2 className="serif text-4xl font-extrabold sm:text-5xl">
              Consent Investigation
            </h2>

            <p className="mt-4 max-w-2xl leading-7 text-slate-700">
              Upload a checkout, subscription, cookie-consent or payment
              screenshot — or paste its text. Exhibit A will examine the
              evidence for hidden charges, fake urgency, preselected add-ons
              and confusing consent design.
            </p>

            <div className="mt-7 grid gap-5 md:grid-cols-2">
              <label className="paper-card block cursor-pointer rounded-sm p-5 transition hover:-translate-y-1 hover:rotate-[-0.5deg]">
                <span className="text-3xl">🖼️</span>
                <span className="mt-3 block text-lg font-black">
                  Upload Exhibit A
                </span>
                <span className="mt-1 block text-sm leading-6 text-slate-600">
                  Add a screenshot of the screen you want investigated.
                </span>
                <span className="mt-4 inline-block bg-[#17233f] px-4 py-2 font-bold text-white">
                  Choose Screenshot
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => handleImage(event.target.files?.[0])}
                />
              </label>

              <div className="paper-card rounded-sm p-5">
                <p className="text-lg font-black">Try a sample case</p>
                <p className="mt-1 text-sm text-slate-600">
                  No screenshot handy? Open one of our prepared files.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {SAMPLES.map((sample) => (
                    <button
                      key={sample.name}
                      onClick={() => {
                        setText(sample.text);
                        removeImage();
                        setReport(null);
                        setError("");
                      }}
                      className="border border-[#17233f]/30 bg-white px-3 py-2 text-sm font-bold transition hover:-translate-y-0.5 hover:bg-[#17233f] hover:text-white"
                    >
                      {sample.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="mt-6 block">
              <span className="font-black">Or paste the checkout text</span>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={8}
                placeholder="Paste prices, fees, trial terms, button labels or consent wording here..."
                className="paper-card mt-2 w-full resize-y rounded-sm p-4 leading-7"
              />
            </label>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={analyze}
                disabled={loading}
                className="bg-[#17233f] px-7 py-3 font-black text-white shadow-lg transition hover:-translate-y-0.5 hover:rotate-[-0.5deg] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Investigating Evidence..." : "🔍 Open Investigation"}
              </button>

              <button
                onClick={() => {
                  setText("");
                  removeImage();
                  setReport(null);
                  setError("");
                }}
                className="border border-[#17233f]/40 bg-white/70 px-5 py-3 font-bold"
              >
                Clear File
              </button>
            </div>

            <p className="mt-4 rounded-sm border border-[#17233f]/25 bg-[#fff3a6] p-3 text-sm font-semibold leading-6 text-[#17233f]">
              Privacy note: do not upload card numbers, OTPs, passwords, or
              full payment details. Crop sensitive information out first.
            </p>

            {error && (
              <div className="mt-5 border border-red-300 bg-red-50 p-4 font-bold text-red-800">
                {error}
              </div>
            )}
          </div>

          <aside className="relative min-h-[520px] pt-8">
            <p className="script mb-3 text-center text-3xl text-[#6f87ad]">
              drag this evidence ↓
            </p>

            <Draggable rotate={-2}>
              <div className="relative">
                <div className="clip absolute left-1/2 top-[-18px] z-10 -translate-x-1/2" />
                <div className="polaroid">
                  {imagePreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imagePreview}
                      alt="Uploaded checkout evidence"
                      draggable={false}
                      className="max-h-[430px] w-full bg-slate-100 object-contain"
                    />
                  ) : (
                    <div className="grid min-h-[340px] place-items-center bg-[#dbe4f2] p-8 text-center">
                      <div>
                        <p className="text-6xl">🧾</p>
                        <p className="serif mt-4 text-2xl font-bold">
                          Evidence Pending
                        </p>
                        <p className="mt-2 text-sm text-slate-600">
                          Your uploaded screenshot will be clipped here.
                        </p>
                      </div>
                    </div>
                  )}

                  <p className="script mt-3 text-center text-3xl">
                    Exhibit A {imageName ? "— " + imageName : ""}
                  </p>
                </div>
              </div>
            </Draggable>

            {imagePreview && (
              <button
                onClick={removeImage}
                className="mx-auto mt-6 block border border-[#17233f]/40 bg-white px-4 py-2 font-bold"
              >
                Remove Evidence
              </button>
            )}
          </aside>
        </div>
      </section>
            {report && (
        <section id="case-report" className="mt-10 scroll-mt-8">
          <div className="paper-card relative overflow-hidden rounded-sm p-6 sm:p-8">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="script text-4xl text-[#6f87ad]">Investigation</p>
                <h2 className="serif text-4xl font-extrabold sm:text-5xl">
                  Case Report
                </h2>
                <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-700">
                  {report.summary}
                </p>

                <div className="dotted-label mt-6 inline-block px-5 py-3">
                  <span className="text-sm font-black tracking-widest">
                    TRAP SCORE
                  </span>
                  <span className="serif ml-3 text-4xl font-extrabold">
                    {report.score}/100
                  </span>
                </div>
              </div>

              <div
                key={report.score + "-" + report.verdict}
                className={"stamp " + verdictColor(report.verdict)}
              >
                <span>
                  {report.verdict}
                  <span className="mt-1 block text-[10px] tracking-[0.2em]">
                    Exhibit A
                  </span>
                </span>
              </div>
            </div>

            {report.priceNotes.length > 0 && (
              <div className="mt-8 border-l-4 border-[#6f87ad] bg-[#eef3fa] p-5">
                <h3 className="font-black">💸 Price Evidence</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                  {report.priceNotes.map((note, index) => (
                    <li key={note + "-" + index}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {report.findings.length === 0 ? (
                <div className="border border-emerald-300 bg-emerald-50 p-6 md:col-span-2">
                  <h3 className="serif text-2xl font-bold">
                    No clear dark pattern found
                  </h3>
                  <p className="mt-2 leading-7 text-slate-700">
                    The visible evidence does not show an obvious manipulative
                    pattern. Still verify the final total and terms before
                    paying.
                  </p>
                </div>
              ) : (
                report.findings.map((finding, index) => (
                  <article
                    key={finding.title + "-" + index}
                    className="exhibit-card border border-[#17233f]/15 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="script text-3xl text-[#6f87ad]">
                        Exhibit {String(index + 1).padStart(2, "0")}
                      </p>
                      <span
                        className={
                          "border px-3 py-1 text-xs font-black uppercase tracking-wider " +
                          severityClasses(finding.severity)
                        }
                      >
                        {finding.severity} Risk
                      </span>
                    </div>

                    <h3 className="serif mt-2 text-2xl font-bold">
                      {finding.title}
                    </h3>
                    <p className="mt-1 text-sm font-black uppercase tracking-wider text-slate-500">
                      {finding.category} · {finding.confidence}% confidence
                    </p>

                    <div className="mt-4 bg-[#f7f3ea] p-4">
                      <p className="text-xs font-black uppercase tracking-widest text-slate-500">
                        Evidence
                      </p>
                      <p className="mt-1 leading-7">“{finding.evidence}”</p>
                    </div>

                    <p className="mt-4 leading-7 text-slate-700">
                      <strong>Why it matters:</strong> {finding.why}
                    </p>
                    <p className="mt-3 leading-7 text-slate-700">
                      <strong>What to do:</strong> {finding.action}
                    </p>
                  </article>
                ))
              )}
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-start">
              <div className="border border-dashed border-[#17233f]/40 bg-[#fffdf8] p-6">
                <h3 className="serif text-2xl font-bold">
                  Before-You-Pay Checklist
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Tick each item as you verify it.
                </p>

                <div className="mt-4 space-y-3">
                  {report.checklist.map((item, index) => (
                    <label
                      key={item + "-" + index}
                      className="flex cursor-pointer gap-3 leading-7"
                    >
                      <input
                        type="checkbox"
                        checked={checked.has(index)}
                        onChange={() => toggleChecked(index)}
                        className="mt-1 h-5 w-5 accent-[#17233f]"
                      />
                      <span
                        className={
                          checked.has(index)
                            ? "text-slate-500 line-through"
                            : ""
                        }
                      >
                        {item}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 lg:flex-col">
                <button
                  onClick={copyReport}
                  className="bg-[#17233f] px-5 py-3 font-black text-white"
                >
                  {copied ? "Copied ✓" : "Copy Report"}
                </button>
                <button
                  onClick={exportReport}
                  className="border border-[#17233f]/40 bg-white px-5 py-3 font-black"
                >
                  Export Case File
                </button>
              </div>
            </div>

            <p className="mt-6 text-sm leading-6 text-slate-600">
              Exhibit A highlights possible manipulative design patterns for
              awareness. It does not prove fraud or illegality. Always verify
              the final amount, renewal terms and cancellation process before
              paying.
            </p>
          </div>
        </section>
      )}

      <section className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="paper-card rounded-sm p-6 sm:p-8">
          <p className="script text-4xl text-[#6f87ad]">Field Guide</p>
          <h2 className="serif text-4xl font-extrabold">
            Dark Pattern Glossary
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Click a term to open its case note.
          </p>

          <div className="mt-6 divide-y divide-[#17233f]/10">
            {GLOSSARY.map(([term, meaning]) => (
              <details key={term} className="py-4">
                <summary className="flex items-center justify-between font-black">
                  {term}
                  <span className="text-xl">＋</span>
                </summary>
                <p className="mt-2 leading-7 text-slate-700">{meaning}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="paper-card rounded-sm p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="script text-4xl text-[#6f87ad]">Archive</p>
              <h2 className="serif text-4xl font-extrabold">Previous Cases</h2>
            </div>

            {savedCases.length > 0 && (
              <button
                onClick={clearSaved}
                className="border border-[#17233f]/30 bg-white px-3 py-2 text-sm font-bold"
              >
                Clear Archive
              </button>
            )}
          </div>

          {savedCases.length === 0 ? (
            <p className="mt-6 leading-7 text-slate-700">
              Completed investigations will be filed here in your browser.
            </p>
          ) : (
            <div className="mt-6 space-y-3">
              {savedCases.map((saved, index) => (
                <button
                  key={saved.id}
                  onClick={() => {
                    setReport(saved.report);
                    setChecked(new Set());
                  }}
                  style={{
                    transform:
                      "rotate(" + (index % 2 === 0 ? -0.4 : 0.4) + "deg)",
                  }}
                  className="block w-full border border-[#17233f]/15 bg-[#f3e8cf] p-4 text-left shadow-sm transition hover:-translate-y-1 hover:rotate-0"
                >
                  <span className="flex flex-wrap justify-between gap-2">
                    <strong>{saved.title}</strong>
                    <span className="font-black">
                      {saved.report.score}/100 · {saved.report.verdict}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-slate-600">
                    {saved.date}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="py-10 text-center">
        <p className="script text-4xl text-[#17233f]">Exhibit</p>
        <p className="serif text-3xl font-extrabold tracking-[0.2em]">A</p>
        <p className="mt-3 text-sm text-slate-600">
          Built by Tanushka Kamle · Next.js · TypeScript · Gemini AI
        </p>
      </footer>
    </main>
  );
}