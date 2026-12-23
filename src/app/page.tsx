import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import StructureDashboard from '@/components/StructureDashboard';
import { Structure } from '@/types/structure';

async function StructuresLoader() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let initialStructures: Structure[] = [];
  let user: { id: string; email: string } | null = null;

  if (supabaseConfigured) {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (authUser) {
      user = { id: authUser.id, email: authUser.email || '' };
    }

    const { data } = await supabase
      .from('structures')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      initialStructures = data as Structure[];
    }
  }

  return (
    <StructureDashboard
      initialStructures={initialStructures}
      user={user}
      supabaseConfigured={supabaseConfigured}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
          Đang tải dữ liệu...
        </div>
      }
    >
      <StructuresLoader />
    </Suspense>
  );
}
