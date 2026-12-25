'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { MapPin, LogIn, UserPlus, ArrowLeft } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const normalizedEmail = email.trim() === '1' ? 'banner.admin1@gmail.com' : email.trim();
      const normalizedPassword =
        email.trim() === '1' && password === '1' ? '111111' : password;

      if (isSignUp) {
        const { error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password: normalizedPassword,
        });
        if (error) throw error;
        setMessage({
          type: 'success',
          text: 'Đăng ký thành công! Vui lòng kiểm tra email để xác nhận (nếu hệ thống yêu cầu), hoặc đăng nhập ngay.',
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password: normalizedPassword,
        });
        if (error) {
          if (email.trim() === '1' && password === '1') {
            const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
              email: normalizedEmail,
              password: normalizedPassword,
            });
            if (signUpError) throw signUpError;
            if (signUpData.session) {
              router.push('/');
              router.refresh();
              return;
            }
          }
          throw error;
        }
        router.push('/');
        router.refresh();
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Đã có lỗi xảy ra';
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Về bản đồ
          </Link>
          <div className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold text-sm">
            <MapPin className="w-4 h-4" />
            Quản lý Hạ tầng
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 mb-1">
          {isSignUp ? 'Tạo tài khoản mới' : 'Đăng nhập'}
        </h1>
        <p className="text-sm text-slate-500 mb-6">
          {isSignUp
            ? 'Đăng ký để có thể thêm và cập nhật vị trí băng rôn, bảng biểu, cột cờ.'
            : 'Đăng nhập để thêm mới hoặc cập nhật hiện trạng.'}
        </p>

        {message && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm ${
              message.type === 'error'
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email hoặc Tên đăng nhập
            </label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@example.com hoặc 1"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? (
              'Đang xử lý...'
            ) : isSignUp ? (
              <>
                <UserPlus className="w-4 h-4" />
                Đăng ký
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Đăng nhập
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 text-center">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setMessage(null);
            }}
            className="text-sm text-emerald-700 hover:underline font-medium"
          >
            {isSignUp ? 'Đã có tài khoản? Đăng nhập ngay' : 'Chưa có tài khoản? Đăng ký mới'}
          </button>
        </div>
      </div>
    </div>
  );
}
