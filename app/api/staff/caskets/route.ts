import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const casketInput = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  description: z.string().max(2000),
  materialDesign: z.string().max(300),
  imageUrl: z.string().max(2048).refine((value) => !value || value.startsWith('https://')),
  priceCentavos: z.number().int().min(0).max(100000000000),
  active: z.boolean(),
})

async function getAdministrator() {
  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return { supabase, error: NextResponse.json({ error: 'Sign in required.' }, { status: 401 }) }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', auth.user.id).maybeSingle()
  if (profile?.role !== 'administrator') return { supabase, error: NextResponse.json({ error: 'Administrator access required.' }, { status: 403 }) }
  return { supabase, error: null }
}

async function save(request: NextRequest, update: boolean) {
  const auth = await getAdministrator()
  if (auth.error) return auth.error
  const parsed = casketInput.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Check the product name, category, price, and image.' }, { status: 400 })
  if (update && !parsed.data.id) return NextResponse.json({ error: 'Product id is required.' }, { status: 400 })
  const { id, categoryId, name, description, materialDesign, imageUrl, priceCentavos, active } = parsed.data
  const payload = { category_id: categoryId, name, description, material_design: materialDesign, image_url: imageUrl, price_centavos: priceCentavos, active }
  const result = update
    ? await auth.supabase.from('caskets').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id!).select('id').single()
    : await auth.supabase.from('caskets').insert(payload).select('id').single()
  if (result.error) return NextResponse.json({ error: result.error.message.slice(0, 180) }, { status: 400 })
  return NextResponse.json({ id: result.data.id })
}

export async function POST(request: NextRequest) { return save(request, false) }
export async function PATCH(request: NextRequest) { return save(request, true) }
