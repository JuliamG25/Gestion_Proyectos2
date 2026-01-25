import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card'
import { Badge } from './Badge'
import { Button } from './Button'
import { CreateUserForm } from './CreateUserForm'
import { useAppStore, type AppState } from '@/lib/store'
import type { User } from '@/lib/types'
import { Users, Pencil, Trash2, Shield, UserCheck, Code } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './Dialog'

export function UsuariosPage() {
  const users = useAppStore((state: AppState) => state.users)
  const currentUser = useAppStore((state: AppState) => state.currentUser)
  const loading = useAppStore((state: AppState) => state.loading)
  const loadUsers = useAppStore((state: AppState) => state.loadUsers)
  const deleteUser = useAppStore((state: AppState) => state.deleteUser)
  
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null)

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  // Filtrar usuarios según el rol del usuario actual
  const filteredUsers = users.filter(user => {
    if (!currentUser) return false
    
    // Administrador ve todos los usuarios
    if (currentUser.role === 'administrador') {
      return true
    }
    
    // Líder solo ve a sí mismo y desarrolladores
    if (currentUser.role === 'lider') {
      return user.id === currentUser.id || user.role === 'desarrollador'
    }
    
    // Desarrolladores no deberían ver esta página, pero por si acaso
    return false
  })

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'administrador':
        return <Shield className="h-4 w-4" />
      case 'lider':
        return <UserCheck className="h-4 w-4" />
      case 'desarrollador':
        return <Code className="h-4 w-4" />
      default:
        return <Users className="h-4 w-4" />
    }
  }

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'administrador':
        return 'destructive'
      case 'lider':
        return 'default'
      case 'desarrollador':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'administrador':
        return 'Administrador'
      case 'lider':
        return 'Líder'
      case 'desarrollador':
        return 'Desarrollador'
      default:
        return role
    }
  }

  const canEdit = (user: User) => {
    if (!currentUser) return false
    // Solo administradores pueden editar
    if (currentUser.role === 'administrador') return true
    return false
  }

  const canDelete = (user: User) => {
    if (!currentUser) return false
    // No se puede eliminar a sí mismo
    if (user.id === currentUser.id) return false
    // Solo administradores pueden eliminar
    if (currentUser.role === 'administrador') return true
    return false
  }

  const handleDelete = async (userId: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este usuario?')) {
      return
    }
    
    try {
      await deleteUser(userId)
      setDeletingUserId(null)
    } catch (error) {
      console.error('Error al eliminar usuario:', error)
      alert('Error al eliminar usuario')
    }
  }

  const handleUserCreated = () => {
    loadUsers()
  }

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">Cargando usuarios...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Usuarios</h1>
          <p className="text-muted-foreground">
            Gestiona los usuarios del sistema
          </p>
        </div>
        {currentUser && (currentUser.role === 'administrador' || currentUser.role === 'lider') && (
          <CreateUserForm onSuccess={handleUserCreated} />
        )}
      </div>

      {filteredUsers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">
              {currentUser?.role === 'lider' 
                ? 'No hay desarrolladores registrados' 
                : 'No hay usuarios registrados'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredUsers.map((user) => (
            <Card key={user.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="h-10 w-10 rounded-full"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-lg">{user.name}</CardTitle>
                      <CardDescription>{user.email}</CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <Badge variant={getRoleBadgeVariant(user.role)} className="flex items-center gap-1">
                    {getRoleIcon(user.role)}
                    {getRoleLabel(user.role)}
                  </Badge>
                  
                  {(canEdit(user) || canDelete(user)) && (
                    <div className="flex gap-2">
                      {canEdit(user) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            // TODO: Implementar edición
                            alert('Edición de usuarios próximamente')
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {canDelete(user) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeletingUserId(user.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deletingUserId && (
        <Dialog open={!!deletingUserId} onOpenChange={(open) => !open && setDeletingUserId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Eliminar Usuario</DialogTitle>
              <DialogDescription>
                ¿Estás seguro de que deseas eliminar este usuario? Esta acción no se puede deshacer.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDeletingUserId(null)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleDelete(deletingUserId)}
              >
                Eliminar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
