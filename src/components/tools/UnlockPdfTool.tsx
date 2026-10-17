"use client";

import { useState } from "react";
import { Eye, EyeOff, Unlock } from "lucide-react";
import { isPDFEncrypted, unlockPDF } from "@/lib/unlockPdf";
import { baseName, bytesToBlob, MIME } from "@/lib/fileUtils";
import { cn } from "@/lib/utils";
import { FileRow, Notice, Panel, PrimaryButton, ProgressCard, ResultCard, Section, Stage, UploadZone, Workspace, inputClass, useJob, PanelIntro } from "./kit";
import { LockDoodle } from "@/components/art/Illustrations";

export function UnlockPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [encrypted, setEncrypted] = useState<boolean | null>(null);
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const job = useJob();

  const pick = async (f: File) => {
    setFile(f);
    setEncrypted(null);
    job.reset();
    try {
      setEncrypted(await isPDFEncrypted(f));
    } catch {
      setEncrypted(null);
    }
  };

  const reset = () => {
    setFile(null);
    setPw("");
    setEncrypted(null);
    job.reset();
  };

  const start = () => {
    if (!file) return;
    job.run(async (report) => {
      report(25, "Decrypting");
      const bytes = await unlockPDF(file, pw);
      report(100, "Done");
      return [{ name: `${baseName(file.name)}_unlocked.pdf`, blob: bytesToBlob(bytes, MIME.pdf) }];
    });
  };

  return (
    <Workspace
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => pick(f[0])} onError={job.setError} title="Drop a locked PDF" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <div className="m-auto flex flex-col items-center text-center gap-4 max-w-sm">
              <LockDoodle open={job.status === "done"} className="w-44 h-44 text-primary" />
              <p className="text-[15px] font-bold text-foreground">
                {job.status === "done" ? "Unlocked!" : encrypted === false ? "This PDF isn't encrypted" : "Enter the password to unlock"}
              </p>
              <p className="text-[13px] text-muted-foreground">
                {encrypted === false
                  ? "It may still carry permission flags — unlocking will save a clean copy without them."
                  : "Decryption happens right here in your browser. Your password is never sent anywhere."}
              </p>
            </div>
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Unlock PDF"
          subtitle="Remove a password you know"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} disabled={encrypted !== false && !pw} loading={job.status === "working"} icon={<Unlock className="w-5 h-5" />}>
                {job.status === "working" ? "Unlocking…" : "Unlock PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {!file && <PanelIntro hint="Upload a password-protected PDF." />}
          {file && (
            <>
              <FileRow
                name={file.name}
                size={file.size}
                meta={encrypted === null ? "Checking…" : encrypted ? "Encrypted" : "Not encrypted"}
                onRemove={job.status === "working" ? undefined : reset}
              />
              {job.status === "done" ? (
                <ResultCard title="Password removed" description="Your PDF opens without a password now." outputs={job.outputs} onReset={reset} resetLabel="Unlock another PDF" />
              ) : (
                <>
                  <Section label="Password">
                    <div className="relative">
                      <input
                        type={show ? "text" : "password"}
                        value={pw}
                        onChange={(e) => setPw(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && pw && start()}
                        placeholder={encrypted === false ? "Not needed" : "Enter the PDF's password"}
                        aria-label="Password"
                        data-testid="password"
                        autoComplete="off"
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
                  </Section>
                  <Notice tone="info">Only unlock files you own or have permission to open.</Notice>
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
