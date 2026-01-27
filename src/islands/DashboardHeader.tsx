import { Menu, Search } from 'lucide-react'
import { Button } from './Button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './DropdownMenu'
import { NotificationsDropdown } from './NotificationsDropdown'
import { SearchBar } from './SearchBar'
import { authApi } from '@/lib/api/auth'
import type { User } from '@/lib/types'
import { useRef, useState } from 'react'

interface DashboardHeaderProps {
  user: User
  onMenuToggle: () => void
}

export function DashboardHeader({ user, onMenuToggle }: DashboardHeaderProps) {
  const searchBarRef = useRef<{ focus: () => void }>(null)
  const [showMobileSearch, setShowMobileSearch] = useState(false)

  const handleSearchClick = () => {
    if (searchBarRef.current) {
      searchBarRef.current.focus()
      setShowMobileSearch(true)
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-background px-4 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        onClick={onMenuToggle}
        className="lg:hidden"
      >
        <Menu className="h-5 w-5" />
        <span className="sr-only">Abrir menú</span>
      </Button>

      {/* Botón rápido de búsqueda (solo en móvil) */}
      <Button
        variant="ghost"
        size="icon"
        onClick={handleSearchClick}
        className="md:hidden"
        title="Buscar (Ctrl+K)"
      >
        <Search className="h-5 w-5" />
        <span className="sr-only">Buscar</span>
      </Button>

      {/* Search - visible en desktop, oculto en móvil pero accesible */}
      <div className="hidden md:block flex-1 max-w-md">
        <SearchBar ref={searchBarRef} />
      </div>
      {/* SearchBar oculto en móvil pero funcional para el botón */}
      {showMobileSearch && (
        <div className="md:hidden absolute top-full left-0 right-0 px-4 pt-2 pb-2 bg-background border-b border-border z-40">
          <SearchBar ref={searchBarRef} />
        </div>
      )}

      <div className="flex items-center gap-3 ml-auto">
        {/* Notifications */}
        <NotificationsDropdown />

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 px-2">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover border border-border"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-sm font-medium text-primary">
                    {user.name.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
              )}
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => {
              if (typeof window !== 'undefined') {
                window.location.href = '/dashboard/perfil'
              }
            }}>
              Perfil
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              if (typeof window !== 'undefined') {
                window.location.href = '/dashboard/configuracion'
              }
            }}>
              Configuración
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              className="text-destructive focus:text-destructive"
              onClick={() => authApi.logout()}
            >
              Cerrar Sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
