import { useState, useMemo, useEffect } from 'react'
import { Button } from './Button'
import { Input } from './Input'
import { Label } from './Label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './Dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'
import { useAppStore, type AppState } from '@/lib/store'
import type { UserRole, User } from '@/lib/types'
import { Plus } from 'lucide-react'

interface CreateUserFormProps {
  onSuccess?: () => void
  onCancel?: () => void
  userId?: string
  forceOpen?: boolean
}

export function CreateUserForm({ onSuccess, onCancel, userId, forceOpen = false }: CreateUserFormProps) {
  const [isOpen, setIsOpen] = useState(forceOpen || !!userId)
  
  // Sincronizar con forceOpen
  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true)
    }
  }, [forceOpen])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('desarrollador')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const currentUser = useAppStore((state: AppState) => state.currentUser)
  const users = useAppStore((state: AppState) => state.users)
  const createUser = useAppStore((state: AppState) => state.createUser)
  const updateUser = useAppStore((state: AppState) => state.updateUser)
  const isEditing = !!userId

  // Cargar datos del usuario si está en modo edición
  useEffect(() => {
    if (isEditing && userId) {
      const user = users.find(u => u.id === userId)
      if (user) {
        setName(user.name)
        setEmail(user.email)
        setRole(user.role)
        setPassword('')
        setIsOpen(true)
      }
    }
  }, [isEditing, userId, users])

  // Determinar qué roles puede crear el usuario actual
  const availableRoles: UserRole[] = useMemo(() => {
    if (!currentUser) return []
    
    if (currentUser.role === 'administrador') {
      return ['administrador', 'lider', 'desarrollador']
    } else if (currentUser.role === 'lider') {
      return ['desarrollador'] // Líder solo puede crear desarrolladores
    }
    
    return []
  }, [currentUser])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    // Validaciones
    if (!name.trim()) {
      setError('El nombre es requerido')
      setLoading(false)
      return
    }

    if (!email.trim()) {
      setError('El email es requerido')
      setLoading(false)
      return
    }

    if (!isEditing && !password.trim()) {
      setError('La contraseña es requerida')
      setLoading(false)
      return
    }

    if (password && password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      setLoading(false)
      return
    }

    try {
      if (isEditing && userId) {
        // Actualizar usuario
        const updateData: any = {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          role,
        }
        if (password.trim()) {
          updateData.password = password
        }
        
        await updateUser(userId, updateData)
      } else {
        // Crear usuario
        await createUser({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password || undefined,
          role,
        })
      }
      
      // Reset form
      setName('')
      setEmail('')
      setPassword('')
      setRole('desarrollador')
      setIsOpen(false)
      setError(null)
      setLoading(false)
      
      if (onSuccess) {
        onSuccess()
      }
    } catch (err: any) {
      console.error(`Error al ${isEditing ? 'actualizar' : 'crear'} usuario:`, err)
      setError(err.message || `Error al ${isEditing ? 'actualizar' : 'crear'} usuario`)
      setLoading(false)
    }
  }

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (!open) {
      // Reset form cuando se cierra
      setName('')
      setEmail('')
      setPassword('')
      setRole('desarrollador')
      setError(null)
      if (onCancel) {
        onCancel()
      }
      // Si era forceOpen y se cerró, también llamar onCancel
      if (forceOpen && onCancel) {
        onCancel()
      }
    }
  }

  return (
    <>
      {!isOpen && !isEditing && !forceOpen && (
        <Button onClick={() => setIsOpen(true)} className="w-full md:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Usuario
        </Button>
      )}
      
      <Dialog open={isOpen || isEditing || forceOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar Usuario' : 'Crear Nuevo Usuario'}</DialogTitle>
            <DialogDescription>
              {isEditing ? 'Modifica los datos del usuario' : 'Agrega un nuevo usuario al sistema'}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre completo"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@ejemplo.com"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">
                Contraseña {isEditing && '(dejar vacío para no cambiar)'}
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                required={!isEditing}
                minLength={6}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Rol</Label>
              <Select value={role} onValueChange={(value) => setRole(value as UserRole)}>
                <SelectTrigger id="role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableRoles.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r === 'administrador' ? 'Administrador' : 
                       r === 'lider' ? 'Líder' : 
                       'Desarrollador'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {currentUser?.role === 'lider' && (
                <p className="text-xs text-muted-foreground">
                  Como líder, solo puedes crear desarrolladores
                </p>
              )}
            </div>

            {error && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? (isEditing ? 'Actualizando...' : 'Creando...') : (isEditing ? 'Actualizar' : 'Crear Usuario')}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
