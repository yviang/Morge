import Link from 'next/link'
import { Boxes, ClipboardList, Home, Package, Receipt } from 'lucide-react'
import { SignOutButton } from '@/components/sign-out-button'

const navigation = [
  { href: '/staff#overview', label: 'Overview', section: 'overview', icon: Home },
  { href: '/staff/catalog', label: 'Catalogs', section: 'catalog', icon: Package, adminOnly: true },
  { href: '/staff/inventory', label: 'Inventory', section: 'inventory', icon: Boxes, adminOnly: true },
  { href: '/staff#orders', label: 'Order management', section: 'orders', icon: ClipboardList },
  { href: '/staff#transactions', label: 'Cash transactions', section: 'transactions', icon: Receipt },
]

type StaffSection = 'overview' | 'catalog' | 'inventory'

export function StaffNavigation({
  isAdministrator,
  activeSection,
  fullName,
  email,
  role,
}: {
  isAdministrator: boolean
  activeSection: StaffSection
  fullName?: string | null
  email?: string | null
  role: string
}) {
  const displayName = fullName || email || 'Staff member'
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <aside className="flex flex-col bg-[#282827] px-4 py-6 text-white lg:sticky lg:top-0 lg:h-screen lg:min-h-screen lg:w-72 lg:shrink-0 lg:px-5">
      <Link href="/staff" className="inline-flex w-fit flex-col px-2" aria-label="Eloria Funeral Home staff dashboard">
        <span className="font-serif text-2xl tracking-[0.2em]">ELORIA</span>
        <span className="mt-1 text-[0.65rem] tracking-[0.22em] text-white/65">FUNERAL HOME</span>
      </Link>

      <p className="mt-8 px-2 text-[0.65rem] font-semibold tracking-[0.2em] text-white/55 lg:mt-12">WORKSPACE</p>
      <nav aria-label="Staff sections" className="mt-3 grid grid-cols-2 gap-1 lg:block">
        {navigation
          .filter((item) => !item.adminOnly || isAdministrator)
          .map(({ href, label, section, icon: Icon }) => {
            const active = activeSection === section
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-sm border-l-[3px] px-3 py-3 text-sm transition-colors ${
                  active
                    ? 'border-[#c9bd91] bg-white/10 text-white'
                    : 'border-transparent text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={16} aria-hidden="true" className="shrink-0 text-[#c9bd91]" />
                <span>{label}</span>
              </Link>
            )
          })}
      </nav>

      <div className="mt-6 border-t border-white/15 pt-5 lg:mt-auto">
        <div className="flex items-center gap-3 px-2">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e7dfca] font-serif text-sm text-[#282827]">
            {initials}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{displayName}</span>
            <span className="mt-0.5 block text-xs capitalize text-white/55">{role}</span>
          </span>
        </div>
        <SignOutButton showIcon className="mt-4 flex w-full items-center gap-2 rounded-none border-0 px-2 text-xs font-normal text-white/65 hover:bg-white/10 hover:text-white" />
      </div>
    </aside>
  )
}
