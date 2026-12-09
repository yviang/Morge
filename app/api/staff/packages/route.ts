import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const packageInput = z.object({
  id: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2).max(120),
  description: z.string().max(2000),
  priceCentavos: z.number().int().min(1).max(100000000000),
  downPaymentCentavos: z.number().int().min(0).max(100000000000),
  arrangement: z.enum(['ownership', 'reservation']),
  frequency: z.enum(['weekly', 'monthly']),
  reservationValidityDays: z.number().int().min(1).max(3650).nullable(),
  claimTerms: z.string().trim().min(1).max(2000),
  installmentCount: z.number().int().min(1).max(120),
  primaryCasketId: z.string().uuid().nullable(),
  inclusions: z.array(z.string().trim().min(1).max(160)).max(30),
})

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator') return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })
  const parsed = packageInput.safeParse(await request.json().catch(() => null))
  if (!parsed.success || parsed.data.downPaymentCentavos > parsed.data.priceCentavos) return NextResponse.json({ error: 'Check the package details and payment amounts.' }, { status: 400 })
  const input = parsed.data
  const { data, error } = await supabase.rpc('save_memorial_package', {
    p_package_id: input.id ?? null,
    p_name: input.name,
    p_description: input.description,
    p_price_centavos: input.priceCentavos,
    p_down_payment_centavos: input.downPaymentCentavos,
    p_arrangement: input.arrangement,
    p_frequency: input.frequency,
    p_reservation_validity_days: input.reservationValidityDays,
    p_claim_terms: input.claimTerms,
    p_installment_count: input.installmentCount,
    p_primary_casket_id: input.primaryCasketId,
    p_inclusions: input.inclusions,
  })
  if (error) return NextResponse.json({ error: error.message.slice(0, 180) }, { status: 400 })
  return NextResponse.json({ id: data })
}
