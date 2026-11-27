'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase';

export default function AuthCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your account...');

  useEffect(() => {
    const completeAuth = async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setStatus('error');
        setMessage('Account sign-in is not available right now.');
        return;
      }

      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        const nextRaw = params.get('next');
        const nextPath = nextRaw && nextRaw.startsWith('/') ? nextRaw : '/';
        const errDesc = params.get('error_description') || params.get('error');

        if (errDesc) {
          throw new Error(errDesc);
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          const { error } = await supabase.auth.getSession();
          if (error) throw error;
        }

        setStatus('success');
        setMessage('Signed in. Entering The Velvet Syndicate...');
        setTimeout(() => router.replace(nextPath), 500);
      } catch (err) {
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Unable to complete sign-in.');
      }
    };

    completeAuth();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="velvet-card max-w-md w-full rounded-2xl p-8 text-center space-y-4">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#A88B64]">
          THE VELVET SYNDICATE · MEMBER SIGN IN
        </p>
        <h1 className="font-display text-xl tracking-wider text-[#E0C097]">
          {status === 'verifying'
            ? 'VERIFYING INVITATION'
            : status === 'success'
            ? 'WELCOME BACK'
            : 'SIGN-IN INTERRUPTED'}
        </h1>
        <p className={`text-xs ${status === 'error' ? 'text-[#F09A9B]' : 'text-[#A88B64]'}`}>
          {message}
        </p>
        {status === 'error' && (
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-lg bg-[#E0C097] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest"
          >
            Return to Home
          </Link>
        )}
      </div>
    </div>
  );
}
