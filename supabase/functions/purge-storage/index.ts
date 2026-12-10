import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';

export default {
  fetch: withSupabase({ auth: ['secret'] }, async (_req, ctx) => {
    const admin = ctx.supabaseAdmin;
    const { data, error } = await admin.rpc('take_storage_cleanup');
    if (error) {
      console.error('take_storage_cleanup failed', error.message);
      return Response.json({ error: 'Storage cleanup failed' }, { status: 500 });
    }

    const byBucket = new Map<string, string[]>();
    for (const file of (data ?? []) as { bucket: string; path: string }[]) {
      byBucket.set(file.bucket, [...(byBucket.get(file.bucket) ?? []), file.path]);
    }

    let removed = 0;
    for (const [bucket, paths] of byBucket) {
      const { error: removeError } = await admin.storage.from(bucket).remove(paths);
      if (removeError) {
        await admin.from('storage_cleanup').upsert(paths.map((path) => ({ bucket, path })));
        continue;
      }
      removed += paths.length;
    }

    return Response.json({ removed });
  }),
};
