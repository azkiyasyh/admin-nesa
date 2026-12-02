import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { Shield, Lock, Mail, AlertCircle, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

export function LoginPage() {
  const { login, loginDemo, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      await login(email, password);
    } catch (err) {
      console.error('Login error:', err);
      setErrorMsg(err.message || 'Gagal login. Pastikan email dan kata sandi benar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E6] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Decorative Background Elements */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#1E3B2F]/5 blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#7F8C6A]/10 blur-3xl pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-[#1E3B2F] text-white shadow-xl shadow-[#1E3B2F]/20 mb-4 border-2 border-[#C8B48A]/40 text-4xl">
            🦌
          </div>
          <h1 className="text-3xl font-extrabold text-[#1E3B2F] tracking-tight">
            NesaMate <span className="text-[#7F8C6A]">Admin</span>
          </h1>
          <p className="mt-2 text-sm text-[#1E3B2F]/70 font-medium">
            Dashboard Pemantauan & Kendali Acara Hutan UNESA
          </p>
        </div>

        {/* Login Box */}
        <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-gray-200/50 rounded-3xl border border-gray-100">
          {errorMsg && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-3 text-xs leading-relaxed animate-shake">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Akses Ditolak</p>
                <p>{errorMsg}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Email Panitia
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  placeholder="admin@nesamate.unesa.ac.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1E3B2F] focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1E3B2F] focus:bg-white transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-[#1E3B2F] hover:bg-[#2A4F3F] active:scale-[0.99] transition shadow-lg shadow-[#1E3B2F]/25 disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Masuk Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Demo Mode Button (only when Supabase is not configured) */}
          {!isSupabaseConfigured && (
            <div className="mt-6 pt-6 border-t border-gray-100 text-center">
              <button
                type="button"
                onClick={loginDemo}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-[#1E3B2F] bg-[#F5F0E6] hover:bg-[#EAE3D2] border border-[#C8B48A]/40 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#7F8C6A]" />
                <span>Masuk Mode Demo / Evaluasi Cepat</span>
              </button>
              <p className="text-[11px] text-gray-700 mt-2">
                Gunakan mode demo untuk menjelajah seluruh fitur tanpa konfigurasi Supabase awal.
              </p>
            </div>
          )}

          {/* Security Notice */}
          <div className="mt-6 flex items-start gap-2 text-[11px] text-gray-700 bg-gray-50 p-3 rounded-xl border border-gray-100">
            <Shield className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>
              Akses terbatas hanya untuk panitia terdaftar dengan peran <code className="text-gray-700 font-mono">admin</code>. Dashboard bersifat <strong>read-only</strong>.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
