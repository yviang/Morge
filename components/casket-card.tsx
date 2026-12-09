import { RushOrderForm } from '@/components/rush-order-form'

export type CatalogCasket = {
  id: string
  name: string
  description: string
  material_design: string
  image_url: string
  price_centavos: number | string
  stock_available: number
  stock_reserved: number
  stock_sold: number
  category_id: string
  active?: boolean
}

export function formatPeso(centavos: number | string) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(centavos) / 100)
}

export function CasketCard({ casket, categoryName }: { casket: CatalogCasket; categoryName: string }) {
  const available = casket.stock_available - casket.stock_reserved - casket.stock_sold
  const image = casket.image_url || '/images/casket-showroom.png'

  return (
    <article className="surface flex flex-col overflow-hidden">
      <div className="aspect-[4/3] overflow-hidden bg-muted">
        <img src={image} alt={`${casket.name} casket`} className="h-full w-full object-cover transition duration-500 hover:scale-[1.02]" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="eyebrow">{categoryName}</p>
          <span className="text-xs text-muted-foreground">{available > 0 ? `${available} available` : 'Currently unavailable'}</span>
        </div>
        <h3 className="mt-2 font-serif text-2xl font-semibold">{casket.name}</h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{casket.description}</p>
        {casket.material_design && <p className="mt-3 text-xs text-muted-foreground">{casket.material_design}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <p className="text-lg font-semibold">{formatPeso(casket.price_centavos)}</p>
        </div>
        <div className="mt-4 border-t border-border pt-4">
          {available > 0
            ? <RushOrderForm casket={casket} />
            : <p className="text-sm text-muted-foreground">Requests unavailable</p>}
        </div>
      </div>
    </article>
  )
}
