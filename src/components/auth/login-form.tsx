"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithPassword } from "@/actions/auth-actions";
import { Callout } from "@/components/explainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      setError(
        error.toLowerCase().includes("invalid login")
          ? "The email address or password is not right. Please check both and try again."
          : error.toLowerCase().includes("not confirmed")
            ? "Please confirm your email address first — we sent you a link when you signed up."
            : error,
      );
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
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
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-base font-semibold text-uzh-ink">
          Password
        </label>
        <Input
          id="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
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
        <Callout tone="important" title="We couldn't log you in">
          {error}
        </Callout>
      )}
      <Button type="submit" size="lg" disabled={loading || !email || !password}>
        {loading ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}
