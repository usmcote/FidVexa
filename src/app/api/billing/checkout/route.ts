import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createOwnerSubscriptionCheckout, ensureCustomer } from "@/lib/stripe";
import { appUrl } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Starts (or resumes) the owner's $39/mo subscription checkout with 14-day trial. */
export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const { data: owner } = await supabase
      .from("owners")
      .select("id, business_name, full_name, business_email, email")
      .eq("id", user.id)
      .maybeSingle();

    // Use the service role to manage the subscription bookkeeping row.
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("owner_id", user.id)
      .maybeSingle();

    const customerId = await ensureCustomer({
      ownerId: user.id,
      email: owner?.business_email || owner?.email || user.email,
      name: owner?.business_name || owner?.full_name,
      existingCustomerId: existing?.stripe_customer_id,
    });

    await admin.from("subscriptions").upsert(
      {
        owner_id: user.id,
        stripe_customer_id: customerId,
        status: existing ? undefined : "incomplete",
      },
      { onConflict: "owner_id" },
    );

    const base = appUrl();
    const session = await createOwnerSubscriptionCheckout({
      customerId,
      ownerId: user.id,
      successUrl: `${base}/today?billing=success`,
      cancelUrl: `${base}/today?billing=canceled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
