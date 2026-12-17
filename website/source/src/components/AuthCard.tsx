import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { appLink, hasSession, MIN_PASSWORD, passwordLogin, pwnedCount, sendCode, verifyCode } from "../auth";
import { locale } from "../i18n";
import { APK, BOT } from "../data";
import { TelegramLogo } from "./ui";

type Mode = "join" | "login";
const field = "h-[58px] w-full rounded-2xl border-[1.5px] bg-[#fcfbff] px-5 text-[17px] outline-none transition-[border-color,box-shadow,background-color] placeholder:text-soft/70 hover:border-indigo/40 focus:border-indigo focus:bg-white focus:shadow-[0_0_0_4px_rgb(91_76_240/.14)]";

/** The big Join / Log in box. Join: email + password, checked once with an email code. Log in: email + password (or a code if forgotten). Then the web app at /app/ opens signed in. */
export default function AuthCard({ initial = "join", heading: H = "h2" }: { initial?: Mode; heading?: "h1" | "h2" }) {
  const id = useId();
  const [mode, setMode] = useState<Mode>(initial);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [step, setStep] = useState<"email" | "code">("email");
  const [adult, setAdult] = useState(false);
  const [err, setErr] = useState<{ email?: string; password?: string; code?: string; adult?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [resent, setResent] = useState(false);
  useEffect(() => setMode(initial), [initial]);
  useEffect(() => setSignedIn(hasSession()), []);
  const join = mode === "join";
  const LEAKED = "This password has appeared in a data leak, so it isn't safe. Choose a different one.";
  const APP = appLink(locale().code), APP_TELEGRAM = appLink(locale().code, true);
  const open = () => { window.location.href = APP; };

  const ask = async () => {
    const e: typeof err = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email, like name@example.com.";
    if (!password) e.password = join || forgot ? `Use at least ${MIN_PASSWORD} characters.` : "Enter your password.";
    else if ((join || forgot) && password.length < MIN_PASSWORD) e.password = `Use at least ${MIN_PASSWORD} characters.`;
    if (join && !adult) e.adult = "Tick this box to join.";
    setErr(e);
    const first = e.email ? "email" : e.password ? "password" : e.adult ? "adult" : "";
    if (first) { document.getElementById(id + first)?.focus(); return; }
    setBusy(true);
    if (!join && !forgot) {   // log in with the password
      const l = await passwordLogin(email.trim().toLowerCase(), password);
      if (l.ok) { open(); return; }
      setBusy(false); setErr({ form: l.error }); return;
    }
    if ((await pwnedCount(password)) > 0) {   // new password found in known data leaks
      setBusy(false); setErr({ password: LEAKED }); document.getElementById(id + "password")?.focus(); return;
    }
    const r = await sendCode(email.trim().toLowerCase());
    setBusy(false);
    if (!r.ok) { setErr({ form: r.error }); return; }
    setCode(""); setResent(false); setStep("code");
    setTimeout(() => document.getElementById(id + "code")?.focus(), 50);
  };
  const check = async () => {
    if (!/^\d{6}$/.test(code)) { setErr({ code: "Enter the 6-digit code from the email." }); document.getElementById(id + "code")?.focus(); return; }
    setBusy(true); setErr({});
    const r = await verifyCode(email.trim().toLowerCase(), code, join || forgot ? password : "");
    if (r.ok) { open(); return; }
    setBusy(false); setErr({ code: r.error });
  };
  const again = async () => {
    setBusy(true);
    const r = await sendCode(email.trim().toLowerCase());
    setBusy(false);
    if (r.ok) setResent(true); else setErr({ form: r.error });
  };
  const submit = (ev: FormEvent) => { ev.preventDefault(); void (step === "email" ? ask() : check()); };
  const swap = (m: Mode) => { setMode(m); setErr({}); setStep("email"); setForgot(false); };
  const Err = ({ k, text }: { k: string; text?: string }) => text ? <p id={`${id}${k}-err`} className="mt-1.5 text-[15px] font-semibold text-[#c22a30]">{text}</p> : null;

  return (
    <div className="auth-card relative w-full max-w-[500px] rounded-[32px] bg-white p-6 text-ink sm:p-9">
      {signedIn ? (
        <div role="status" className="swap">
          <H className="text-[38px]!">You're signed in</H>
          <p className="mt-4 text-soft">Open Tebesa to see your matches and messages.</p>
          <a className="btn btn-gold mt-7 min-h-[64px]! w-full rounded-full! text-[21px]" href={APP}>Open Tebesa</a>
          <a className="btn mt-3 w-full text-indigo" href={APK} download="tebesa-dating.apk">Download the app</a>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Join or log in" className="mb-7 grid grid-cols-2 rounded-full bg-lilac p-1.5">
            {([["join", "Join"], ["login", "Log in"]] as [Mode, string][]).map(([m, l]) => <button key={m} aria-pressed={mode === m} onClick={() => swap(m)} className={`h-[52px] rounded-full text-[19px] font-bold transition-all ${mode === m ? "bg-indigo text-white shadow-[0_8px_20px_-10px_rgb(91_76_240/.9)]" : "text-soft hover:text-ink"}`}>{l}</button>)}
          </div>
          <H className="text-[clamp(32px,3.2vw,42px)]!">{step === "code" ? "Check your email" : join ? "Join Tebesa free" : forgot ? "New password" : "Welcome back"}</H>
          <form noValidate onSubmit={submit} className="mt-6">
            {step === "email" ? <>
              <label htmlFor={id + "email"} className="mb-1.5 block font-semibold">Email</label>
              <input id={id + "email"} type="email" autoComplete="email" value={email} placeholder="name@example.com" aria-invalid={!!err.email} aria-describedby={err.email ? `${id}email-err` : undefined} onChange={(e) => { setEmail(e.target.value); setErr({ ...err, email: undefined, form: undefined }); }} className={`${field} ${err.email ? "border-[#c22a30]" : "border-line"}`} />
              <Err k="email" text={err.email} />
              <div className="mt-4 mb-1.5 flex items-baseline justify-between"><label htmlFor={id + "password"} className="font-semibold">{join ? "Create a password" : forgot ? "New password" : "Password"}</label><button type="button" className="text-[15px] font-semibold text-indigo" onClick={() => setShowPw(!showPw)}>{showPw ? "Hide" : "Show"}</button></div>
              <input id={id + "password"} type={showPw ? "text" : "password"} autoComplete={join || forgot ? "new-password" : "current-password"} value={password} aria-invalid={!!err.password} aria-describedby={err.password ? `${id}password-err` : undefined} onChange={(e) => { setPassword(e.target.value); setErr({ ...err, password: undefined, form: undefined }); }} className={`${field} ${err.password ? "border-[#c22a30]" : "border-line"}`} />
              <Err k="password" text={err.password} />
              {join || forgot ? <p className="mt-2 text-[15px] text-soft">{`At least ${MIN_PASSWORD} characters. We'll email you a 6-digit code to check it's your email.`}</p> : null}
              {!join && <p className="mt-2 text-right text-[15px] font-semibold"><button type="button" className="text-indigo" onClick={() => { setForgot(!forgot); setErr({}); }}>{forgot ? "Back to log in" : "Forgot password?"}</button></p>}
              {join && <><div className="mt-4 flex items-start gap-3 text-[15px] leading-snug"><input id={id + "adult"} type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); setErr({ ...err, adult: undefined }); }} className="mt-px h-6 w-6 shrink-0 accent-indigo" /><label htmlFor={id + "adult"}>I'm 18 or over and I agree to the <Link to="/terms/" className="underline">Terms</Link> and <Link to="/privacy/" className="underline">Privacy</Link> policy.</label></div><Err k="adult" text={err.adult} /></>}
            </> : <>
              <p className="text-soft">We sent a 6-digit code to:</p>
              <p className="mt-1 break-all font-semibold" translate="no">{email.trim().toLowerCase()}</p>
              <label htmlFor={id + "code"} className="mb-1.5 mt-4 block font-semibold">Code</label>
              <input id={id + "code"} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} placeholder="123456" aria-invalid={!!err.code} aria-describedby={err.code ? `${id}code-err` : undefined} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setErr({}); }} className={`${field} text-center text-[24px] tracking-[.4em] ${err.code ? "border-[#c22a30]" : "border-line"}`} />
              <Err k="code" text={err.code} />
              {resent && <p className="mt-1.5 text-[15px] font-semibold text-indigo">We sent a new code.</p>}
              <div className="mt-3 flex justify-between text-[15px] font-semibold"><button type="button" className="text-indigo" onClick={() => { setStep("email"); setErr({}); }}>Change email</button><button type="button" className="text-indigo" disabled={busy} onClick={() => void again()}>Send a new code</button></div>
            </>}
            <Err k="form" text={err.form} />
            <button type="submit" disabled={busy} className="btn btn-gold mt-6 min-h-[64px]! w-full rounded-full! text-[21px]">{busy ? "Please wait…" : step === "code" ? "Continue" : join ? "Join now" : forgot ? "Send code" : "Log in"}</button>
          </form>
          <a href={APP_TELEGRAM} className="btn mt-3 min-h-[62px]! w-full rounded-full! bg-telegram text-[19px] font-bold! text-white hover:bg-[#157db3]"><TelegramLogo size={30} />Continue with Telegram</a>
          <p className="mt-4 text-center text-[15px]"><a href={BOT} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo underline">Or open our Telegram bot</a></p>
        </>
      )}
    </div>
  );
}
