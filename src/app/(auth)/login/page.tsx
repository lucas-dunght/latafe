"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F4F0] px-4">
      <div className="w-full max-w-md animate-fade-in">
        <div className="rounded-3xl bg-white shadow-elevated border border-warm-200 overflow-hidden">
          {/* Header */}
          <div className="px-8 pt-10 pb-6 text-center">
            <img
              src="/logo.jpg"
              alt="Latafe"
              className="mx-auto mb-4 h-16 w-16 rounded-2xl object-cover"
            />
            <h1 className="text-2xl font-bold text-warm-900 tracking-tight">Latafe</h1>
            <p className="text-sm text-warm-500 mt-1">Quản trị nhân sự F&B</p>
          </div>

          {/* Form */}
          <div className="px-8 pb-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-warm-700 font-medium text-sm">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="boss@latafe.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-11 rounded-2xl bg-warm-100 border-0 focus:bg-white focus:border focus:border-warm-300"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-warm-700 font-medium text-sm">
                  Mật khẩu
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-11 rounded-2xl bg-warm-100 border-0 focus:bg-white focus:border focus:border-warm-300"
                />
              </div>
              <Button
                type="submit"
                className="w-full h-11 rounded-2xl font-semibold transition-all duration-200 active:scale-[0.98]"
                disabled={loading}
              >
                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
