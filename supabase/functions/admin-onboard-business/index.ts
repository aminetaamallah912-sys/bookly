import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return Response.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const token = authHeader.slice("Bearer ".length);
  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return Response.json({ error: "Unauthorized" }, { status: 401, headers: corsHeaders });
  const { data: isAdmin, error: adminCheckError } = await userClient.rpc("is_platform_admin");
  if (adminCheckError || !isAdmin) return Response.json({ error: "Platform owner access required" }, { status: 403, headers: corsHeaders });

  let input: { email?: string; name?: string; slug?: string; category?: string; phone?: string; address?: string; description?: string; plan?: string; amountPaid?: number; paidAt?: string; paymentMethod?: string; redirectTo?: string };
  try {
    input = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400, headers: corsHeaders });
  }

  const email = input.email?.trim().toLowerCase();
  const name = input.name?.trim();
  const slug = input.slug?.trim().toLowerCase();
  const origin = req.headers.get("origin");
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || name.length > 120 || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !["starter", "pro"].includes(input.plan || "") || !Number.isFinite(input.amountPaid) || (input.amountPaid ?? -1) < 0 || !input.paidAt || !["cash", "bank transfer", "other"].includes(input.paymentMethod || "") || !origin) {
    return Response.json({ error: "Please provide valid business, owner, plan, and payment details." }, { status: 400, headers: corsHeaders });
  }

  let redirectTo: string;
  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.protocol !== "https:" && parsedOrigin.hostname !== "localhost" && parsedOrigin.hostname !== "127.0.0.1") throw new Error("Invalid origin");
    redirectTo = new URL("/login", parsedOrigin).href;
  } catch {
    return Response.json({ error: "Invalid app origin for invitation" }, { status: 400, headers: corsHeaders });
  }

  const adminClient = createClient(supabaseUrl, serviceKey);
  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, { redirectTo, data: { full_name: name } });
  if (inviteError || !inviteData.user) {
    console.error("[admin-onboard-business] invitation failed", { message: inviteError?.message });
    return Response.json({ error: inviteError?.message || "Could not invite this owner" }, { status: 400, headers: corsHeaders });
  }

  const { data: business, error: businessError } = await adminClient.from("businesses").insert({
    owner_id: inviteData.user.id,
    name,
    slug,
    category: input.category?.trim() || "Other",
    phone: input.phone?.trim() || null,
    address: input.address?.trim() || null,
    description: input.description?.trim() || null,
  }).select("id").single();
  if (businessError || !business) {
    console.error("[admin-onboard-business] business creation failed", { message: businessError?.message, ownerId: inviteData.user.id });
    return Response.json({ error: businessError?.message || "Invitation sent, but workspace creation failed" }, { status: 400, headers: corsHeaders });
  }

  const hours = Array.from({ length: 7 }, (_, weekday) => ({ business_id: business.id, weekday, open_time: "09:00", close_time: "18:00", closed: weekday === 0 }));
  const { error: hoursError } = await adminClient.from("working_hours").insert(hours);
  const { error: subscriptionError } = await adminClient.from("subscriptions").insert({
    business_id: business.id,
    plan: input.plan,
    status: "active",
    provider: input.paymentMethod,
    amount_paid: input.amountPaid,
    paid_at: input.paidAt,
    payment_method: input.paymentMethod,
  });
  if (hoursError || subscriptionError) {
    console.error("[admin-onboard-business] workspace setup incomplete", { hoursError: hoursError?.message, subscriptionError: subscriptionError?.message, businessId: business.id });
    return Response.json({ error: hoursError?.message || subscriptionError?.message || "Workspace setup incomplete" }, { status: 400, headers: corsHeaders });
  }

  return Response.json({ businessId: business.id, invitedEmail: email }, { headers: corsHeaders });
});
