import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { login, getSession, homePathFor, type Role } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Check } from "lucide-react";
import { TmxLogo } from "@/components/tmx-logo";

export const Route = createFileRoute("/auth")({
  beforeLoad: () => {
    // localStorage is not available during SSR — skip redirect on server
    if (typeof window === "undefined") return;
    const s = getSession();
    if (s) throw redirect({ to: homePathFor(s.role) });
  },
  component: AuthPage,
});

const HIGHLIGHTS = [
  "Receivable verification and merchant onboarding",
  "Financing approvals with stablecoin settlement",
  "Investor pools with automatic yield distribution",
  "Bank funding converted to USDC automatically",
];

function AuthPage() {
  return (
    <div className="min-h-screen w-full grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] bg-background">
      <aside className="hidden lg:flex flex-col justify-between p-12 bg-mesh text-white">
        <TmxLogo tone="dark" height={20} />
        <div className="space-y-6 max-w-md">
          <h1 className="text-[34px] font-semibold leading-[1.15] tracking-tight">
            Receivables financing, settled in stablecoins.
          </h1>
          <p className="text-white/70 text-base leading-relaxed">
            Finance trade receivables with investor capital and automate repayments end to end.
          </p>
          <ul className="space-y-3 text-sm text-white/85">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 size-5 shrink-0 rounded-full bg-white/10 ring-1 ring-white/20 grid place-items-center">
                  <Check className="size-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="text-xs text-white/50">© 2026 TMX Collateral</div>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-10 lg:hidden">
            <TmxLogo height={18} />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Sign in</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Choose your portal to continue to TMX Collateral.
          </p>

          <Tabs defaultValue="merchant" className="mt-8">
            <TabsList className="grid w-full grid-cols-3 h-10">
              <TabsTrigger value="merchant">Merchant</TabsTrigger>
              <TabsTrigger value="financer">Financer</TabsTrigger>
              <TabsTrigger value="investor">Investor</TabsTrigger>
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
            <TabsContent value="investor">
              <LoginForm
                defaultEmail="investor@tokenminds.co"
                defaultPassword="tokenminds"
                role="investor"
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
  role: Role;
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
    navigate({ to: homePathFor(s.role) });
  };

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-4 rounded-xl border bg-card p-6 shadow-soft">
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
        className="w-full h-10 bg-brand-gradient shadow-glow hover:opacity-95 text-primary-foreground"
      >
        Sign in to {{ merchant: "Merchant", financer: "Financer", investor: "Investor" }[role]}{" "}
        Portal
      </Button>
      <p className="text-xs text-muted-foreground">
        Demo credentials prefilled. Press sign in to continue.
      </p>
    </form>
  );
}
