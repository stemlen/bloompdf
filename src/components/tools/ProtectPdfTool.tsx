"use client";

import { useMemo, useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { protectPDF } from "@/lib/protectPdf";
import { baseName, bytesToBlob, MIME } from "@/lib/fileUtils";
import { cn } from "@/lib/utils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, RemovedPages, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, inputClass, useJob, usePageRemoval,
} from "./kit";

function scorePassword(p: string) {
  let s = 0;
  if (p.length >= 6) s++;
  if (p.length >= 10) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

export function ProtectPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [algorithm, setAlgorithm] = useState<"AES-256" | "AES-128">("AES-256");
  const [perms, setPerms] = useState({ print: true, copy: true, modify: true, annotate: true, forms: true });
  const [restrict, setRestrict] = useState(false);
  const [ownerPw, setOwnerPw] = useState("");
  const pages = usePageRemoval(file);
  const job = useJob();

  const score = useMemo(() => scorePassword(pw), [pw]);
  const strength = ["Too short", "Weak", "Fair", "Good", "Strong", "Very strong"][score];
  const mismatch = pw2.length > 0 && pw !== pw2;
  const ownerSame = restrict && ownerPw.length > 0 && ownerPw === pw;
  const canGo = !!file && pw.length > 0 && pw === pw2 && (!restrict || (ownerPw.length > 0 && !ownerSame));

  const reset = () => {
    setFile(null);
    setPw("");
    setPw2("");
    setOwnerPw("");
    pages.reset();
    job.reset();
  };

  const start = () => {
    if (!file || !canGo) return;
    job.run(async (report) => {
      report(30, "Encrypting document");
      const bytes = await protectPDF(await pages.keptFile(), {
        userPassword: pw,
        ownerPassword: restrict ? ownerPw : pw,
        algorithm,
        allowPrinting: !restrict || perms.print,
        allowCopying: !restrict || perms.copy,
        allowModifying: !restrict || perms.modify,
        allowAnnotating: !restrict || perms.annotate,
        allowFillingForms: !restrict || perms.forms,
      });
      report(100, "Done");
      return [{ name: `${baseName(file.name)}_protected.pdf`, blob: bytesToBlob(bytes, MIME.pdf) }];
    });
  };

  return (
    <Workspace
      empty={!file}
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title="Drop a PDF to lock it" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <PdfThumbs source={file} onCount={pages.setTotal} removed={pages.removed} onRemove={job.status === "idle" || job.status === "error" ? pages.remove : undefined} max={12} />
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Protect PDF"
          subtitle="Encrypt with a password — nothing leaves your device"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} disabled={!canGo} loading={job.status === "working"} icon={<Lock className="w-5 h-5" />}>
                {job.status === "working" ? "Encrypting…" : "Protect PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {file && (
            <>
              <FileRow name={file.name} size={file.size} meta={pages.count ? `${pages.count} page${pages.count > 1 ? "s" : ""}` : undefined} onRemove={job.status === "working" ? undefined : reset} />
              <RemovedPages pages={pages} disabled={job.status === "working" || job.status === "done"} />
              {job.status === "done" ? (
                <ResultCard
                  title="PDF protected"
                  description={`${algorithm} encryption applied. Keep your password safe — it can't be recovered.`}
                  outputs={job.outputs}
                  onReset={reset}
                  resetLabel="Protect another PDF"
                />
              ) : (
                <>
                  <Section label="Password to open" hint="Anyone opening the PDF will need this.">
                    <div className="relative">
                      <input
                        type={show ? "text" : "password"}
                        value={pw}
                        onChange={(e) => setPw(e.target.value)}
                        placeholder="Enter password"
                        aria-label="Password"
                        data-testid="password"
                        autoComplete="new-password"
                        className={cn(inputClass, "pr-10")}
                      />
                      <button
                        type="button"
                        onClick={() => setShow(!show)}
                        aria-label={show ? "Hide password" : "Show password"}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground"
                      >
                        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {pw && (
                      <div className="space-y-1">
                        <div className="flex gap-1">
                          {[0, 1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className={cn(
                                "h-1.5 flex-1 rounded-full transition-colors",
                                i < score ? (score < 2 ? "bg-red-500" : score < 4 ? "bg-amber-500" : "bg-emerald-500") : "bg-muted"
                              )}
                            />
                          ))}
                        </div>
                        <p className="text-[14px] font-semibold text-muted-foreground">{strength}</p>
                      </div>
                    )}
                    <input
                      type={show ? "text" : "password"}
                      value={pw2}
                      onChange={(e) => setPw2(e.target.value)}
                      placeholder="Confirm password"
                      aria-label="Confirm password"
                      data-testid="password-confirm"
                      autoComplete="new-password"
                      className={cn(inputClass, mismatch && "border-red-500 focus:border-red-500")}
                    />
                    {mismatch && <p className="text-[14px] text-red-600 dark:text-red-400 font-medium">Passwords don&apos;t match.</p>}
                  </Section>

                  <Section label="Encryption">
                    <Segmented
                      value={algorithm}
                      onChange={setAlgorithm}
                      cols={2}
                      options={[
                        { value: "AES-256", label: "AES-256", hint: "Strongest" },
                        { value: "AES-128", label: "AES-128", hint: "Older readers" },
                      ]}
                    />
                  </Section>

                  <Section label="Permissions">
                    <Toggle
                      checked={restrict}
                      onChange={setRestrict}
                      label="Restrict what readers can do"
                      description="Uses a separate owner password to lock printing, copying or editing."
                    />
                    {restrict && (
                      <div className="space-y-3 pl-1 pt-1">
                        <input
                          type={show ? "text" : "password"}
                          value={ownerPw}
                          onChange={(e) => setOwnerPw(e.target.value)}
                          placeholder="Owner password (different)"
                          aria-label="Owner password"
                          autoComplete="new-password"
                          className={inputClass}
                        />
                        {ownerSame && <p className="text-[14px] text-red-600 dark:text-red-400 font-medium">Use a different owner password.</p>}
                        <Toggle checked={perms.print} onChange={(v) => setPerms({ ...perms, print: v })} label="Allow printing" />
                        <Toggle checked={perms.copy} onChange={(v) => setPerms({ ...perms, copy: v })} label="Allow copying text" />
                        <Toggle checked={perms.modify} onChange={(v) => setPerms({ ...perms, modify: v })} label="Allow editing pages" />
                        <Toggle checked={perms.annotate} onChange={(v) => setPerms({ ...perms, annotate: v })} label="Allow comments" />
                        <Toggle checked={perms.forms} onChange={(v) => setPerms({ ...perms, forms: v })} label="Allow form filling" />
                      </div>
                    )}
                  </Section>
                  {job.status === "working" && <ProgressCard pct={job.progress} stage={job.stage} />}
                  {job.error && <Notice tone="error">{job.error}</Notice>}
                </>
              )}
            </>
          )}
        </Panel>
      }
    />
  );
}
