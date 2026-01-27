import { useMemo, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './Dialog'
import { Badge } from './Badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card'
import { useAppStore, type AppState } from '@/lib/store'
import type { User, Task, Project } from '@/lib/types'
import { 
  Users, 
  Shield, 
  UserCheck, 
  Code, 
  Mail, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Calendar,
  FolderKanban,
  ListTodo
} from 'lucide-react'

interface UserDetailsDialogProps {
  user: User | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function UserDetailsDialog({ user, open, onOpenChange }: UserDetailsDialogProps) {
  const tasks = useAppStore((state: AppState) => state.tasks)
  const projects = useAppStore((state: AppState) => state.projects)
  const loadData = useAppStore((state: AppState) => state.loadData)

  // Cargar datos si no están disponibles cuando se abre el diálogo
  useEffect(() => {
    if (open && (tasks.length === 0 || projects.length === 0)) {
      loadData()
    }
  }, [open, tasks.length, projects.length, loadData])

  // Obtener tareas del usuario
  const userTasks = useMemo(() => {
    if (!user) return []
    const userId = String(user.id)
    return tasks.filter(task => 
      task.assignees.some(assignee => String(assignee.id) === userId)
    )
  }, [tasks, user])

  // Filtrar tareas por estado
  const completedTasks = useMemo(() => 
    userTasks.filter(task => task.status === 'hecha'),
    [userTasks]
  )

  const overdueTasks = useMemo(() => {
    const now = new Date()
    return userTasks.filter(task => {
      if (!task.dueDate) return false
      const dueDate = new Date(task.dueDate)
      return dueDate < now && task.status !== 'hecha'
    })
  }, [userTasks])

  const inProgressTasks = useMemo(() => 
    userTasks.filter(task => task.status === 'en-progreso'),
    [userTasks]
  )

  const pendingTasks = useMemo(() => 
    userTasks.filter(task => task.status === 'pendiente'),
    [userTasks]
  )

  // Obtener proyectos donde el usuario participa
  const userProjects = useMemo(() => {
    if (!user) return []
    const userId = String(user.id)
    return projects.filter(project => 
      String(project.leader.id) === userId ||
      project.members.some(member => String(member.id) === userId)
    )
  }, [projects, user])

  // Obtener proyectos donde el usuario es líder
  const ledProjects = useMemo(() => {
    if (!user) return []
    const userId = String(user.id)
    return projects.filter(project => String(project.leader.id) === userId)
  }, [projects, user])

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'administrador':
        return <Shield className="h-5 w-5" />
      case 'lider':
        return <UserCheck className="h-5 w-5" />
      case 'desarrollador':
        return <Code className="h-5 w-5" />
      default:
        return <Users className="h-5 w-5" />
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

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'administrador':
        return 'destructive' as const
      case 'lider':
        return 'default' as const
      case 'desarrollador':
        return 'secondary' as const
      default:
        return 'outline' as const
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'alta':
        return 'text-red-500 bg-red-500/10'
      case 'media':
        return 'text-yellow-500 bg-yellow-500/10'
      case 'baja':
        return 'text-blue-500 bg-blue-500/10'
      default:
        return 'text-muted-foreground bg-muted'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'hecha':
        return 'text-green-500 bg-green-500/10'
      case 'en-progreso':
        return 'text-blue-500 bg-blue-500/10'
      case 'pendiente':
        return 'text-gray-500 bg-gray-500/10'
      default:
        return 'text-muted-foreground bg-muted'
    }
  }

  if (!user) return null

  const completionRate = userTasks.length > 0
    ? Math.round((completedTasks.length / userTasks.length) * 100)
    : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-4">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="h-16 w-16 rounded-full border-2 border-border"
              />
            ) : (
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center border-2 border-border">
                <Users className="h-8 w-8 text-primary" />
              </div>
            )}
            <div className="flex-1">
              <DialogTitle className="text-2xl">{user.name}</DialogTitle>
              <DialogDescription className="flex items-center gap-2 mt-1">
                <Mail className="h-4 w-4" />
                {user.email}
              </DialogDescription>
            </div>
            <Badge variant={getRoleBadgeVariant(user.role)} className="flex items-center gap-1.5 px-3 py-1.5">
              {getRoleIcon(user.role)}
              {getRoleLabel(user.role)}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* Estadísticas */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Tareas Totales
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{userTasks.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  Completadas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-500">{completedTasks.length}</div>
                <p className="text-xs text-muted-foreground">{completionRate}% del total</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  Vencidas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-500">{overdueTasks.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <FolderKanban className="h-4 w-4 text-primary" />
                  Proyectos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{userProjects.length}</div>
                <p className="text-xs text-muted-foreground">
                  {ledProjects.length} como líder
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Tareas Vencidas */}
          {overdueTasks.length > 0 && (
            <Card className="border-red-500/20 bg-red-500/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-red-500">
                  <AlertCircle className="h-5 w-5" />
                  Tareas Vencidas ({overdueTasks.length})
                </CardTitle>
                <CardDescription>
                  Tareas que han pasado su fecha de vencimiento y no están completadas
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {overdueTasks.map((task) => {
                    const project = projects.find(p => p.id === task.projectId)
                    return (
                      <div
                        key={task.id}
                        className="p-3 rounded-lg border border-red-500/20 bg-background hover:bg-accent transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-foreground">{task.title}</h4>
                              <Badge className={getPriorityColor(task.priority)}>
                                {task.priority}
                              </Badge>
                            </div>
                            {task.description && (
                              <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                                {task.description}
                              </p>
                            )}
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              {project && (
                                <span className="flex items-center gap-1">
                                  <FolderKanban className="h-3 w-3" />
                                  {project.name}
                                </span>
                              )}
                              {task.dueDate && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  Vencida: {new Date(task.dueDate).toLocaleDateString('es-ES')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tareas Completadas */}
          {completedTasks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-500">
                  <CheckCircle2 className="h-5 w-5" />
                  Tareas Completadas ({completedTasks.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {completedTasks.slice(0, 10).map((task) => {
                    const project = projects.find(p => p.id === task.projectId)
                    return (
                      <div
                        key={task.id}
                        className="p-3 rounded-lg border border-border hover:bg-accent transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-foreground line-through">{task.title}</h4>
                              <Badge className={getPriorityColor(task.priority)}>
                                {task.priority}
                              </Badge>
                            </div>
                            {task.description && (
                              <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                                {task.description}
                              </p>
                            )}
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              {project && (
                                <span className="flex items-center gap-1">
                                  <FolderKanban className="h-3 w-3" />
                                  {project.name}
                                </span>
                              )}
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                Completada: {new Date(task.updatedAt).toLocaleDateString('es-ES')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  {completedTasks.length > 10 && (
                    <p className="text-sm text-muted-foreground text-center pt-2">
                      Mostrando 10 de {completedTasks.length} tareas completadas
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tareas en Progreso */}
          {inProgressTasks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-blue-500" />
                  Tareas en Progreso ({inProgressTasks.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  {inProgressTasks.map((task) => {
                    const project = projects.find(p => p.id === task.projectId)
                    return (
                      <div
                        key={task.id}
                        className="p-3 rounded-lg border border-border hover:bg-accent transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-foreground">{task.title}</h4>
                              <Badge className={getPriorityColor(task.priority)}>
                                {task.priority}
                              </Badge>
                            </div>
                            {project && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <FolderKanban className="h-3 w-3" />
                                {project.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tareas Pendientes */}
          {pendingTasks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ListTodo className="h-5 w-5" />
                  Tareas Pendientes ({pendingTasks.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-48 overflow-y-auto">
                  {pendingTasks.map((task) => {
                    const project = projects.find(p => p.id === task.projectId)
                    return (
                      <div
                        key={task.id}
                        className="p-3 rounded-lg border border-border hover:bg-accent transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-foreground">{task.title}</h4>
                              <Badge className={getPriorityColor(task.priority)}>
                                {task.priority}
                              </Badge>
                            </div>
                            {project && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <FolderKanban className="h-3 w-3" />
                                {project.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Proyectos */}
          {userProjects.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FolderKanban className="h-5 w-5" />
                  Proyectos ({userProjects.length})
                </CardTitle>
                <CardDescription>
                  Proyectos donde el usuario participa como líder o miembro
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {userProjects.map((project) => {
                    const isLeader = String(project.leader.id) === String(user.id)
                    return (
                      <div
                        key={project.id}
                        className="p-3 rounded-lg border border-border hover:bg-accent transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium text-foreground">{project.name}</h4>
                            <p className="text-sm text-muted-foreground line-clamp-1">
                              {project.description}
                            </p>
                          </div>
                          {isLeader && (
                            <Badge variant="default" className="ml-2">
                              Líder
                            </Badge>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sin tareas */}
          {userTasks.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <ListTodo className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">
                  Este usuario no tiene tareas asignadas
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
