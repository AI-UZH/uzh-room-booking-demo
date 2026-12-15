"use client";

import { useState } from "react";
import { signUpWithPassword } from "@/actions/auth-actions";
import { Callout } from "@/components/explainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UiSuccess } from "@/components/uzh-icons";
import { isValidEmail } from "@/lib/booking-rules";

const MIN_PASSWORD = 8;

export function SignupForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return setError("Please enter your name.");
    if (!isValidEmail(email)) return setError("Please check your email address — it doesn't look complete.");
    if (password.length < MIN_PASSWORD) {
      return setError(`Please choose a password with at least ${MIN_PASSWORD} characters.`);
    }
    setLoading(true);
    setError(null);
    const { error } = await signUpWithPassword({ email: email.trim(), password, fullName: fullName.trim() });
    setLoading(false);
    if (error) {
      setError(error);
      return;
    }
    setDone(true);
  };

  if (done) {
    return (
      <div className="flex flex-col gap-4" aria-live="polite">
        <div className="flex items-center gap-3">
          <UiSuccess className="size-10 shrink-0 text-uzh-apple-5" />
          <h2 className="text-2xl">Nearly done — please check your email</h2>
        </div>
        <p className="text-base text-uzh-ink">
          We have sent a link to <strong>{email}</strong>. Open the email and click the link to
          activate your account. Then come back here and log in.
        </p>
        <Callout tone="warning" title="No email after a few minutes?">
          Look in your spam or junk folder. Emails in this demo come from a test sender and are
          sometimes slow. In the meantime you can use a demo account (on the right).
        </Callout>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <div>
        <label htmlFor="fullName" className="mb-1.5 block text-base font-semibold text-uzh-ink">
          Your full name
        </label>
        <Input
          id="fullName"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g. Anna Muster"
        />
      </div>
      <div>
        <label htmlFor="email" className="mb-1.5 block text-base font-semibold text-uzh-ink">
          Email address
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@uzh.ch"
          aria-describedby="email-hint"
        />
        <p id="email-hint" className="mt-1 text-sm text-uzh-body">
          We send your booking confirmations here. Any address works in this demo.
        </p>
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-base font-semibold text-uzh-ink">
          Choose a password
        </label>
        <Input
          id="password"
          type={showPassword ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-describedby="password-hint"
        />
        <p id="password-hint" className="mt-1 text-sm text-uzh-body">
          At least {MIN_PASSWORD} characters. Don&apos;t reuse a password from another account.
        </p>
        <label className="mt-2 flex items-center gap-2 text-base text-uzh-ink">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
            className="size-5 accent-uzh-blue"
          />
          Show password
        </label>
      </div>
      {error && (
        <Callout tone="important" title="Please check this">
          {error}
        </Callout>
      )}
      <Button type="submit" size="lg" disabled={loading}>
        {loading ? "Creating your account…" : "Create account"}
      </Button>
      <p className="text-sm text-uzh-body">
        New accounts can book rooms straight away (role: Member). Room managers and administrators
        are appointed by a super administrator.
      </p>
    </form>
  );
}
