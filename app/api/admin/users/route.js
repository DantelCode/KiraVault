import { clerkClient } from '@clerk/nextjs/server';
import { getDb } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';

const PAGE_SIZE = 30;
const ACTIVE_WINDOW = 30 * 24 * 60 * 60 * 1000;

function isoDate(timestamp) {
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

export async function GET(request) {
  const access = await requireAdmin();
  if (access.error) return access.error;

  try {
    const url = new URL(request.url);
    const requestedPage = Number.parseInt(url.searchParams.get('page') || '1', 10);
    const page = Number.isSafeInteger(requestedPage) ? Math.max(1, requestedPage) : 1;
    const client = await clerkClient();
    const result = await client.users.getUserList({
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      orderBy: '-created_at',
    });
    const identities = result.data || [];
    const profiles = identities.length
      ? await (await getDb()).collection('users').find(
        { _id: { $in: identities.map((identity) => identity.id) } },
        { projection: { name: 1, username: 1, email: 1, role: 1 } },
      ).toArray()
      : [];
    const profileById = new Map(profiles.map((profile) => [profile._id, profile]));
    const now = Date.now();
    const users = identities.map((identity) => {
      const profile = profileById.get(identity.id);
      const email = identity.emailAddresses?.find((item) => item.id === identity.primaryEmailAddressId)?.emailAddress
        || identity.emailAddresses?.[0]?.emailAddress
        || profile?.email
        || '';
      const name = profile?.name
        || [identity.firstName, identity.lastName].filter(Boolean).join(' ')
        || identity.username
        || 'Unnamed user';
      const lastSignInAt = isoDate(identity.lastSignInAt);
      return {
        id: identity.id,
        name,
        username: profile?.username || identity.username || '',
        email,
        role: profile?.role || 'customer',
        createdAt: isoDate(identity.createdAt),
        lastSignInAt,
        active: Number.isFinite(identity.lastSignInAt)
          && now >= identity.lastSignInAt
          && now - identity.lastSignInAt <= ACTIVE_WINDOW,
      };
    });

    return Response.json({
      users,
      page,
      pageSize: PAGE_SIZE,
      total: result.totalCount,
      hasMore: page * PAGE_SIZE < result.totalCount,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}
