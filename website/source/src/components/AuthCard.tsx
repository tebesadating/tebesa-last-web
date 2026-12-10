import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { authenticate, CONNECTED } from "../auth";
import { APK, BOT } from "../data";
import { TelegramLogo } from "./ui";

type Mode = "join" | "login";
const field = "h-[58px] w-full rounded-2xl border-2 bg-white px-5 text-[17px] outline-none transition-colors placeholder:text-soft/70 focus:border-indigo";

/** The big Join / Log in box. */
export default function AuthCard({ initial = "join", heading: H = "h2" }: { initial?: Mode; heading?: "h1" | "h2" }) {
  const id = useId();
  const [mode, setMode] = useState<Mode>(initial);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [adult, setAdult] = useState(false);
  const [err, setErr] = useState<{ email?: string; pw?: string; adult?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => setMode(initial), [initial]);
  const join = mode === "join";

  const run = async () => {
    const e: typeof err = {};
    {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email, like name@example.com.";
      if (pw.length < (join ? 6 : 1)) e.pw = join ? "Use at least 6 characters." : "Enter your password.";
    }
    if (join && !adult) e.adult = "Tick this box to join.";
    setErr(e);
    const first = e.email ? "email" : e.pw ? "pw" : e.adult ? "adult" : "";
    if (first) { document.getElementById(id + first)?.focus(); return; }
    setBusy(true);
    const r = await authenticate({ mode, email: email.trim(), password: pw });
    setBusy(false);
    if (r.ok) { setPw(""); setDone(true); } else setErr({ form: r.error ?? "Something went wrong. Try again." });
  };
  const submit = (ev: FormEvent) => { ev.preventDefault(); void run(); };
  const swap = (m: Mode) => { setMode(m); setErr({}); };
  const Err = ({ k, text }: { k: string; text?: string }) => text ? <p id={`${id}${k}-err`} className="mt-1.5 text-[15px] font-semibold text-[#c22a30]">{text}</p> : null;

  return (
    <div className="w-full max-w-[500px] rounded-[32px] bg-white p-6 text-ink shadow-[0_40px_90px_-24px_rgb(0_0_0/.5)] sm:p-9">
      {done ? (
        <div role="status" className="swap">
          <H className="text-[38px]!">{CONNECTED ? "You're in" : "Not open just yet"}</H>
          {!CONNECTED && <><p className="mt-4 text-soft">Website accounts are still being set up, so we haven't created or saved anything. You can join today in our Android app or Telegram bot.</p>
            <a className="btn btn-indigo mt-7 w-full" href={APK} download="tebesa-dating.apk">Download the app</a><a className="btn mt-3 w-full bg-telegram text-white" href={BOT} target="_blank" rel="noopener noreferrer"><TelegramLogo />Join on Telegram</a></>}
          <button className="btn mt-2 w-full text-indigo" onClick={() => setDone(false)}>Go back</button>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Join or log in" className="mb-7 grid grid-cols-2 rounded-full bg-lilac p-1.5">
            {([["join", "Join"], ["login", "Log in"]] as [Mode, string][]).map(([m, l]) => <button key={m} aria-pressed={mode === m} onClick={() => swap(m)} className={`h-[52px] rounded-full text-[19px] font-bold transition-colors ${mode === m ? "bg-indigo text-white" : "text-soft hover:text-ink"}`}>{l}</button>)}
          </div>
          <H className="text-[clamp(32px,3.2vw,42px)]!">{join ? "Join Tebesa free" : "Welcome back"}</H>
          <form noValidate onSubmit={submit} className="mt-6">
            <label htmlFor={id + "email"} className="mb-1.5 block font-semibold">Email</label>
            <input id={id + "email"} type="email" autoComplete="email" value={email} placeholder="name@example.com" aria-invalid={!!err.email} aria-describedby={err.email ? `${id}email-err` : undefined} onChange={(e) => { setEmail(e.target.value); setErr({ ...err, email: undefined }); }} className={`${field} ${err.email ? "border-[#c22a30]" : "border-line"}`} />
            <Err k="email" text={err.email} />
            <div className="mb-1.5 mt-4 flex items-baseline justify-between"><label htmlFor={id + "pw"} className="font-semibold">Password</label><button type="button" className="text-[15px] font-semibold text-indigo" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button></div>
            <input id={id + "pw"} type={show ? "text" : "password"} autoComplete={join ? "new-password" : "current-password"} value={pw} placeholder={join ? "At least 6 characters" : ""} aria-invalid={!!err.pw} aria-describedby={err.pw ? `${id}pw-err` : undefined} onChange={(e) => { setPw(e.target.value); setErr({ ...err, pw: undefined }); }} className={`${field} ${err.pw ? "border-[#c22a30]" : "border-line"}`} />
            <Err k="pw" text={err.pw} />
            {join && <><div className="mt-4 flex items-start gap-3 text-[15px] leading-snug"><input id={id + "adult"} type="checkbox" checked={adult} onChange={(e) => { setAdult(e.target.checked); setErr({ ...err, adult: undefined }); }} className="mt-px h-6 w-6 shrink-0 accent-indigo" /><label htmlFor={id + "adult"}>I'm 18 or over and I agree to the <Link to="/terms/" className="underline">Terms</Link> and <Link to="/privacy/" className="underline">Privacy</Link> policy.</label></div><Err k="adult" text={err.adult} /></>}
            <Err k="form" text={err.form} />
            <button type="submit" disabled={busy} className="btn btn-gold mt-6 min-h-[64px]! w-full rounded-full! text-[21px]">{join ? "Join now" : "Log in"}</button>
          </form>
          <a href={BOT} target="_blank" rel="noopener noreferrer" className="btn mt-3 min-h-[62px]! w-full rounded-full! bg-telegram text-[19px] font-bold! text-white hover:bg-[#157db3]"><TelegramLogo size={30} />Continue with Telegram</a>
        </>
      )}
    </div>
  );
}
