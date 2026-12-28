import { clerkClient, currentUser } from '@clerk/nextjs/server';
import { getDb } from '@/lib/server/db';
import { requireCustomer } from '@/lib/server/customer';
import { setupError } from '@/lib/server/admin';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;

function profileResponse(profile) {
  return {
    id: profile._id,
    name: profile.name,
    username: profile.username || '',
    email: profile.email || '',
    role: profile.role || 'customer',
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

async function ensureUsernameIndex(collection) {
  await collection.createIndex(
    { username: 1 },
    {
      unique: true,
      partialFilterExpression: { username: { $type: 'string' } },
      name: 'unique_customer_username',
    },
  );
}

export async function GET() {
  const access = await requireCustomer();
  if (access.error) return access.error;

  try {
    const identity = await currentUser();
    if (!identity || identity.id !== access.userId) {
      return Response.json({ error: 'Could not load your signed-in account.' }, { status: 401 });
    }

    const db = await getDb();
    const users = db.collection('users');
    await ensureUsernameIndex(users);

    const now = new Date().toISOString();
    const email = identity.primaryEmailAddress?.emailAddress || '';
    const identityName = [identity.firstName, identity.lastName].filter(Boolean).join(' ') || 'Player';
    await users.updateOne(
      { _id: access.userId },
      {
        $setOnInsert: {
          name: identityName,
          username: null,
          email,
          role: 'customer',
          createdAt: now,
          updatedAt: now,
        },
      },
      { upsert: true },
    );
    const profile = await users.findOne({ _id: access.userId });
    if (identity.username && profile.name === identity.username) {
      await users.updateOne(
        { _id: access.userId, name: identity.username },
        { $set: { name: identityName, updatedAt: now } },
      );
      profile.name = identityName;
    }
    return Response.json(profileResponse(profile), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error?.code === 11000) {
      return Response.json({ error: 'Your username conflicts with another account. Update it in your profile.' }, { status: 409 });
    }
    return setupError(error);
  }
}

export async function PATCH(request) {
  const access = await requireCustomer();
  if (access.error) return access.error;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Provide a valid name, username, and contact email.' }, { status: 400 });
  }

  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!name || name.length > 100) {
    return Response.json({ error: 'Name must be between 1 and 100 characters.' }, { status: 400 });
  }
  if (!USERNAME_RE.test(username)) {
    return Response.json({ error: 'Username must be 3–24 letters, numbers, or underscores.' }, { status: 400 });
  }
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    return Response.json({ error: 'Enter a valid contact email address.' }, { status: 400 });
  }

  try {
    const users = (await getDb()).collection('users');
    await ensureUsernameIndex(users);
    const now = new Date().toISOString();
    await users.updateOne(
      { _id: access.userId },
      {
        $set: { name, username, email, updatedAt: now },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true },
    );
    return Response.json(profileResponse(await users.findOne({ _id: access.userId })));
  } catch (error) {
    if (error?.code === 11000) {
      return Response.json({ error: 'That username is already in use. Choose another.' }, { status: 409 });
    }
    return setupError(error);
  }
}

export async function DELETE() {
  const access = await requireCustomer();
  if (access.error) return access.error;

  try {
    const users = (await getDb()).collection('users');
    const profile = await users.findOne({ _id: access.userId });
    await users.deleteOne({ _id: access.userId });

    try {
      const client = await clerkClient();
      await client.users.deleteUser(access.userId);
    } catch (error) {
      if (profile) {
        try {
          await users.insertOne(profile);
        } catch (restoreError) {
          console.error('[Account] Failed to restore profile after sign-in account deletion failed.', {
            userId: access.userId,
            name: restoreError?.name,
            code: restoreError?.code,
          });
        }
      }
      throw error;
    }

    return Response.json({ deleted: true });
  } catch (error) {
    return setupError(error);
  }
}
