import Link from 'next/link'

const navigation = [
  { href: '/staff#overview', label: 'Overview' },
  { href: '/staff/catalog', label: 'Catalogs', adminOnly: true },
  { href: '/staff/inventory', label: 'Inventory', adminOnly: true },
  { href: '/staff#orders', label: 'Order management' },
  { href: '/staff#transactions', label: 'Recent cash transactions' },
]

export function StaffNavigation({ isAdministrator }: { isAdministrator: boolean }) {
  return (
    <nav aria-label="Staff sections" className="border-b border-border bg-card">
      <div className="page-shell flex gap-1 overflow-x-auto py-2">
        {navigation
          .filter((item) => !item.adminOnly || isAdministrator)
          .map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
      </div>
    </nav>
  )
}
