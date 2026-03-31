'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { GraduationCap, IdCard, Lock, User, Building2, Loader2, Eye, EyeOff } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    user_id: '',
    password: '',
    role: 'STUDENT' as 'STUDENT' | 'TEACHER',
    department: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateForm = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Registration failed');
        return;
      }

      router.push('/notes');
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const departments = [
    'Computer Science',
    'Electronics & Communication',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'Information Technology',
    'Artificial Intelligence',
    'Data Science',
    'Biotechnology',
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="" />
      <div className="absolute top-20 right-20 w-72 h-72 bg-(--primary)/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />

      <div className="glass-card w-full max-w-md p-8 md:p-10 relative z-10 fade-in">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-white text-(--primary) hover:opacity-90 transition-all flex items-center justify-center mb-4 shadow-lg shadow-(--primary)/20 overflow-hidden">
            <Image src="/images/veltech-seal.png" alt="Vel Tech" width={48} height={48} className="object-contain" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Join NoteFlow</h1>
          <p className="text-(--muted-fg) text-sm mt-1">Create your university account</p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-xl bg-(--destructive)/10 border border-(--destructive)/20 text-(--destructive) text-sm text-center font-medium slide-up">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role Toggle */}
          <div>
            <label className="block text-sm font-medium mb-2">I am a</label>
            <div className="grid grid-cols-2 gap-2">
              {(['STUDENT', 'TEACHER'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => updateForm('role', role)}
                  className={`py-3 rounded-xl font-semibold text-sm transition-all btn-press border
                    ${form.role === role
                      ? 'bg-(--primary) text-white hover:opacity-90 border-transparent shadow-lg shadow-(--primary)/20'
                      : 'bg-(--muted) text-(--muted-fg) border-(--border-color) hover:border-(--primary)'
                    }`}
                >
                  {role === 'STUDENT' ? '🎓 Student' : '👨‍🏫 Teacher'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Full Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-(--muted-fg)" />
              <input
                type="text"
                value={form.name}
                onChange={(e) => updateForm('name', e.target.value)}
                placeholder="Your full name"
                required
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none transition-all text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              {form.role === 'STUDENT' ? 'Student ID' : 'Faculty ID'}
            </label>
            <div className="relative">
              <IdCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-(--muted-fg)" />
              <input
                type="text"
                value={form.user_id}
                onChange={(e) => updateForm('user_id', e.target.value)}
                placeholder={form.role === 'STUDENT' ? 'e.g. VTU33253' : 'e.g. TTS3506'}
                required
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none transition-all text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-(--muted-fg)" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => updateForm('password', e.target.value)}
                placeholder="Min. 6 characters"
                required
                minLength={6}
                className="w-full pl-11 pr-11 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none transition-all text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-(--muted-fg) hover:text-(--fg) transition-colors"
              >
                {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Department</label>
            <div className="relative">
              <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-(--muted-fg)" />
              <select
                value={form.department}
                onChange={(e) => updateForm('department', e.target.value)}
                required
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-(--muted) border border-(--border-color) focus:border-(--primary) focus:ring-2 focus:ring-(--primary)/20 outline-none transition-all text-sm appearance-none cursor-pointer"
              >
                <option value="">Select department</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-(--primary) text-white font-semibold text-sm
              hover:opacity-90 disabled:opacity-50 transition-all btn-press
              shadow-lg shadow-(--primary)/20 flex items-center justify-center gap-2 mt-6"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creating account...
              </>
            ) : (
              'Create account'
            )}
          </button>
        </form>

        <p className="text-center text-sm text-(--muted-fg) mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-(--primary) font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
