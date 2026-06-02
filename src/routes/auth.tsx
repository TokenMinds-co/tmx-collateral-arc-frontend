import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { login, getSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ShieldCheck, Sparkles } from "lucide-react";

export const Route = createFileRoute("/auth")({
  beforeLoad: () => {
    // localStorage is not available during SSR — skip redirect on server
    if (typeof window === "undefined") return;
    const s = getSession();
    if (s?.role === "merchant") throw redirect({ to: "/merchant/dashboard" });
    if (s?.role === "financer") throw redirect({ to: "/financer/dashboard" });
  },
  component: AuthPage,
});

function AuthPage() {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2">
      <aside className="hidden lg:flex flex-col justify-between p-12 bg-brand-gradient text-white relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <div className="size-9 rounded-lg bg-white/15 backdrop-blur grid place-items-center">
              <Sparkles className="size-5" />
            </div>
            TMX Collateral
          </div>
        </div>
        <div className="relative z-10 space-y-6 max-w-md">
          <h1 className="text-4xl font-bold leading-tight">
            Accounts Receivable Financing Infrastructure
          </h1>
          <p className="text-white/80 text-lg">
            Finance trade receivables and automate repayments through stablecoin settlement rails.
          </p>
          <ul className="space-y-3 text-white/90 text-sm">
            <li className="flex gap-2">
              <ShieldCheck className="size-5 shrink-0" /> AR verification &amp; merchant onboarding
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="size-5 shrink-0" /> Escrow smart contracts &amp; financing
              approvals
            </li>
            <li className="flex gap-2">
              <ShieldCheck className="size-5 shrink-0" /> Stablecoin disbursement &amp; repayment
              automation
            </li>
          </ul>
        </div>
        <div className="relative z-10 text-xs text-white/60">© 2026 TMX Collateral</div>
        <div className="absolute -bottom-32 -right-32 size-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -top-24 -left-24 size-72 rounded-full bg-fuchsia-300/20 blur-3xl" />
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="text-2xl font-bold text-brand-gradient">TMX Collateral</div>
          </div>
          <h2 className="text-2xl font-bold text-foreground">Welcome to TMX Collateral</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Accounts Receivable Financing &amp; Stablecoin Settlement Platform
          </p>

          <Tabs defaultValue="merchant" className="mt-8">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="merchant">Merchant Login</TabsTrigger>
              <TabsTrigger value="financer">Financer Login</TabsTrigger>
            </TabsList>
            <TabsContent value="merchant">
              <LoginForm
                defaultEmail="merchant@tokenminds.co"
                defaultPassword="tokenminds"
                role="merchant"
              />
            </TabsContent>
            <TabsContent value="financer">
              <LoginForm
                defaultEmail="financer@tokenminds.co"
                defaultPassword="tokenminds"
                role="financer"
              />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}

function LoginForm({
  defaultEmail,
  defaultPassword,
  role,
}: {
  defaultEmail: string;
  defaultPassword: string;
  role: "merchant" | "financer";
}) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const s = login(email, password);
    if (!s) return setError("Invalid credentials.");
    if (s.role !== role) return setError(`These credentials are for the ${s.role} portal.`);
    navigate({ to: s.role === "merchant" ? "/merchant/dashboard" : "/financer/dashboard" });
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-2xl border bg-card p-6 shadow-soft">
      <div className="space-y-2">
        <Label htmlFor={`email-${role}`}>Email</Label>
        <Input
          id={`email-${role}`}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`pw-${role}`}>Password</Label>
        <Input
          id={`pw-${role}`}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button
        type="submit"
        className="w-full bg-brand-gradient hover:opacity-95 text-primary-foreground"
      >
        Sign in to {role === "merchant" ? "Merchant" : "Financer"} Portal
      </Button>
      <p className="text-xs text-muted-foreground">
        Demo credentials prefilled. Press sign in to continue.
      </p>
    </form>
  );
}
