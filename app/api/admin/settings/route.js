import { getDb, getSettings, providerAvailability } from '@/lib/server/db';
import { requireAdmin, setupError } from '@/lib/server/admin';

export async function GET() {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    const db = await getDb();
    const settings = await getSettings(db);
    const availability = providerAvailability();
    const payments = { ...settings.payments };
    for (const id of ['card', 'bank', 'wallet', 'crypto']) {
      if (!availability.payments[id]) payments[id] = false;
    }
    const emailNotifications = settings.emailNotifications === true && availability.email;
    if (
      emailNotifications !== settings.emailNotifications ||
      Object.keys(payments).some((id) => payments[id] !== settings.payments?.[id])
    ) {
      await db.collection('settings').updateOne({ _id: 'store' }, { $set: { emailNotifications, payments } });
    }
    return Response.json({
      emailNotifications,
      payments,
      availability,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return setupError(error);
  }
}

export async function PATCH(request) {
  const access = await requireAdmin();
  if (access.error) return access.error;
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON request.' }, { status: 400 });
    }
    const db = await getDb();
    const settings = await getSettings(db);
    const available = providerAvailability();
    const patch = {};

    if (typeof body.emailNotifications === 'boolean') {
      if (body.emailNotifications && !available.email) {
        return Response.json({ error: 'Configure RESEND_API_KEY and RESEND_FROM_EMAIL before enabling order emails.' }, { status: 409 });
      }
      patch.emailNotifications = body.emailNotifications;
    }

    if (body.payments && typeof body.payments === 'object') {
      const payments = { ...settings.payments };
      for (const id of ['card', 'bank', 'wallet', 'crypto']) {
        if (typeof body.payments[id] !== 'boolean') continue;
        if (body.payments[id] && !available.payments[id]) {
          return Response.json({ error: `Configure the required ${id === 'crypto' ? 'NOWPayments' : 'Paystack'} server credentials before enabling ${id}.` }, { status: 409 });
        }
        payments[id] = body.payments[id];
      }
      patch.payments = payments;
    }
    if (!Object.keys(patch).length) return Response.json({ error: 'No valid settings were provided.' }, { status: 400 });
    await db.collection('settings').updateOne({ _id: 'store' }, { $set: patch });
    return Response.json({
      emailNotifications: patch.emailNotifications ?? settings.emailNotifications,
      payments: patch.payments || settings.payments,
      availability: available,
    });
  } catch (error) {
    return setupError(error);
  }
}
