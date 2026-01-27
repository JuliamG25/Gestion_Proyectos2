import { useState, useEffect, useRef, useImperativeHandle, forwardRef, useMemo } from 'react'
import { Search, FolderKanban, ListTodo, Users, Calendar, X, LayoutDashboard, KanbanSquare, Settings, Plus, ArrowRight } from 'lucide-react'
import { Input } from './Input'
import { UserDetailsDialog } from './UserDetailsDialog'
import { CreateProjectForm } from './CreateProjectForm'
import { CreateTaskForm } from './CreateTaskForm'
import { CreateUserForm } from './CreateUserForm'
import { CreateMeetingForm } from './CreateMeetingForm'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './Dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'
import { Label } from './Label'
import { useAppStore, type AppState } from '@/lib/store'
import type { Project, Task, User, Meeting } from '@/lib/types'
import { cn } from '@/lib/utils'
import { canCreateOrEdit } from '@/lib/utils/permissions'

interface SearchResults {
  projects: Project[]
  tasks: Task[]
  users: User[]
  meetings: Meeting[]
}

export const SearchBar = forwardRef<{ focus: () => void }, {}>((props, ref) => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults>({
    projects: [],
    tasks: [],
    users: [],
    meetings: [],
  })
  const [isOpen, setIsOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [userDetailsOpen, setUserDetailsOpen] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [showCreateTask, setShowCreateTask] = useState(false)
  const [showCreateUser, setShowCreateUser] = useState(false)
  const [showCreateMeeting, setShowCreateMeeting] = useState(false)
  const [selectedProjectForTask, setSelectedProjectForTask] = useState<string>('')
  const searchRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const search = useAppStore((state: AppState) => state.search)
  const loadUsers = useAppStore((state: AppState) => state.loadUsers)
  const users = useAppStore((state: AppState) => state.users)
  const projects = useAppStore((state: AppState) => state.projects)
  const currentUser = useAppStore((state: AppState) => state.currentUser)
  const loadData = useAppStore((state: AppState) => state.loadData)
  const [showQuickActions, setShowQuickActions] = useState(false)
  const [selectedActionIndex, setSelectedActionIndex] = useState(0)

  // Exponer método focus para que el padre pueda enfocar el input
  useImperativeHandle(ref, () => ({
    focus: () => {
      inputRef.current?.focus()
      if (query.trim()) {
        setIsOpen(true)
      }
    }
  }))

  // Cargar usuarios cuando se monta el componente para que la búsqueda funcione
  useEffect(() => {
    if (users.length === 0) {
      loadUsers()
    }
  }, [users.length, loadUsers])

  // Cargar proyectos cuando se necesita crear una tarea
  useEffect(() => {
    if (showCreateTask && projects.length === 0) {
      loadData()
    }
    // Establecer el primer proyecto como seleccionado si hay proyectos disponibles
    if (showCreateTask && projects.length > 0 && !selectedProjectForTask) {
      setSelectedProjectForTask(projects[0].id)
    }
  }, [showCreateTask, projects.length, selectedProjectForTask, loadData])

  // Definir acciones rápidas
  const quickActions = useMemo(() => {
    const actions = [
      { id: 'dashboard', label: 'Ir a Dashboard', icon: LayoutDashboard, href: '/dashboard', keywords: ['dashboard', 'inicio', 'home'], type: 'navigate' },
      { id: 'proyectos', label: 'Ir a Proyectos', icon: FolderKanban, href: '/dashboard/proyectos', keywords: ['proyectos', 'projects'], type: 'navigate' },
      { id: 'kanban', label: 'Ir a Kanban', icon: KanbanSquare, href: '/dashboard/kanban', keywords: ['kanban', 'tablero'], type: 'navigate' },
      { id: 'backlog', label: 'Ir a Estadísticas', icon: ListTodo, href: '/dashboard/backlog', keywords: ['estadisticas', 'backlog', 'stats'], roles: ['administrador', 'lider'], type: 'navigate' },
      { id: 'calendario', label: 'Ir a Calendario', icon: Calendar, href: '/dashboard/calendario', keywords: ['calendario', 'calendar'], type: 'navigate' },
      { id: 'reuniones', label: 'Ir a Reuniones', icon: Users, href: '/dashboard/reuniones', keywords: ['reuniones', 'meetings'], type: 'navigate' },
      { id: 'usuarios', label: 'Ir a Usuarios', icon: Users, href: '/dashboard/usuarios', keywords: ['usuarios', 'users'], roles: ['administrador', 'lider'], type: 'navigate' },
      { id: 'configuracion', label: 'Ir a Configuración', icon: Settings, href: '/dashboard/configuracion', keywords: ['configuracion', 'settings', 'config'], type: 'navigate' },
      // Acciones de creación
      { id: 'crear-tarea', label: 'Crear Nueva Tarea', icon: Plus, keywords: ['tarea', 'task', 'nueva tarea', 'crear tarea'], type: 'create', createType: 'task', roles: ['administrador', 'lider'] },
      { id: 'crear-proyecto', label: 'Crear Nuevo Proyecto', icon: Plus, keywords: ['proyecto', 'project', 'nuevo proyecto', 'crear proyecto'], type: 'create', createType: 'project', roles: ['administrador', 'lider'] },
      { id: 'crear-usuario', label: 'Crear Nuevo Usuario', icon: Plus, keywords: ['usuario', 'user', 'nuevo usuario', 'crear usuario'], type: 'create', createType: 'user', roles: ['administrador', 'lider'] },
      { id: 'crear-reunion', label: 'Crear Nueva Reunión', icon: Plus, keywords: ['reunion', 'meeting', 'nueva reunion', 'crear reunion'], type: 'create', createType: 'meeting' },
    ]

    // Filtrar acciones según el rol del usuario
    return actions.filter(action => {
      if (!action.roles) return true
      if (!currentUser) return false
      return action.roles.includes(currentUser.role)
    })
  }, [currentUser])

  // Detectar si el query es una acción rápida
  const isQuickActionQuery = query.trim().startsWith('/') || quickActions.some(action => 
    action.keywords.some(keyword => query.trim().toLowerCase().startsWith(keyword.toLowerCase()))
  )

  // Filtrar acciones rápidas según el query
  const filteredQuickActions = useMemo(() => {
    const queryTrimmed = query.trim()
    
    // Si no hay query y se están mostrando acciones rápidas, mostrar todas
    if (!queryTrimmed && showQuickActions) {
      return quickActions.slice(0, 8)
    }
    
    if (!isQuickActionQuery) return []
    
    const queryLower = queryTrimmed.toLowerCase()
    const queryWithoutSlash = queryLower.replace(/^\//, '')
    
    return quickActions.filter(action => {
      if (queryLower.startsWith('/')) {
        if (!queryWithoutSlash) return true // Si solo hay "/", mostrar todas
        return action.id.includes(queryWithoutSlash) || 
               action.keywords.some(k => k.toLowerCase().startsWith(queryWithoutSlash))
      }
      return action.keywords.some(k => k.toLowerCase().startsWith(queryLower))
    }).slice(0, 8) // Limitar a 8 acciones
  }, [query, isQuickActionQuery, quickActions, showQuickActions])

  // Realizar búsqueda cuando cambia el query
  useEffect(() => {
    if (query.trim()) {
      if (isQuickActionQuery) {
        setShowQuickActions(true)
        setIsOpen(true)
        setResults({ projects: [], tasks: [], users: [], meetings: [] })
      } else {
        setShowQuickActions(false)
        const searchResults = search(query)
        setResults(searchResults)
        setIsOpen(true)
      }
    } else {
      // Si el campo está vacío pero enfocado, mostrar acciones rápidas
      if (document.activeElement === inputRef.current) {
        setShowQuickActions(true)
        setIsOpen(true)
      } else {
        setShowQuickActions(false)
        setIsOpen(false)
      }
      setResults({ projects: [], tasks: [], users: [], meetings: [] })
    }
    setSelectedActionIndex(0)
  }, [query, search, isQuickActionQuery])

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Manejar tecla Escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        inputRef.current?.blur()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      return () => document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  // Atajo de teclado para abrir búsqueda (Ctrl+K o Cmd+K)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Ctrl+K (Windows/Linux) o Cmd+K (Mac)
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        // Si hay texto, abrir el dropdown
        if (query.trim()) {
          setIsOpen(true)
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [query])

  const totalResults = results.projects.length + results.tasks.length + results.users.length + results.meetings.length

  const handleResultClick = (type: string, id: string, user?: User) => {
    setIsOpen(false)
    setQuery('')
    
    // Navegar según el tipo de resultado
    if (type === 'project') {
      window.location.href = `/dashboard/proyectos/${id}`
    } else if (type === 'task') {
      window.location.href = `/dashboard/kanban`
    } else if (type === 'user') {
      // Abrir modal de detalles del usuario
      if (user) {
        setSelectedUser(user)
        setUserDetailsOpen(true)
      }
    } else if (type === 'meeting') {
      window.location.href = `/dashboard/reuniones`
    }
  }

  const handleQuickActionClick = (action: typeof quickActions[0]) => {
    setIsOpen(false)
    setQuery('')
    
    if (action.type === 'navigate' && action.href) {
      window.location.href = action.href
    } else if (action.type === 'create') {
      // Abrir el formulario correspondiente
      switch (action.createType) {
        case 'task':
          // Para tareas, necesitamos seleccionar un proyecto primero
          if (projects.length > 0) {
            setSelectedProjectForTask(projects[0].id)
            setShowCreateTask(true)
          }
          break
        case 'project':
          setShowCreateProject(true)
          break
        case 'user':
          setShowCreateUser(true)
          break
        case 'meeting':
          setShowCreateMeeting(true)
          break
      }
    }
  }

  // Manejar navegación con teclado en acciones rápidas
  useEffect(() => {
    if (!isOpen || !showQuickActions) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setSelectedActionIndex(prev => 
          prev < filteredQuickActions.length - 1 ? prev + 1 : prev
        )
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setSelectedActionIndex(prev => prev > 0 ? prev - 1 : 0)
      } else if (event.key === 'Enter' && filteredQuickActions.length > 0) {
        event.preventDefault()
        handleQuickActionClick(filteredQuickActions[selectedActionIndex])
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, showQuickActions, filteredQuickActions, selectedActionIndex])

  return (
    <div ref={searchRef} className="relative flex-1 max-w-md">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          type="search"
          placeholder="Buscar o escribe '/' para acciones rápidas (Ctrl+K)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (query.trim()) {
              setIsOpen(true)
            } else {
              // Mostrar acciones rápidas cuando se enfoca sin texto
              setShowQuickActions(true)
              setIsOpen(true)
            }
          }}
          className="pl-9 pr-20 bg-secondary/50 dark:bg-secondary/30 text-foreground dark:text-white border-transparent focus:border-input"
        />
        {/* Indicador de atajo de teclado */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 pointer-events-none">
          <kbd className="hidden lg:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
            <span className="text-xs">Ctrl</span>K
          </kbd>
        </div>
        {query && (
          <button
            onClick={() => {
              setQuery('')
              setIsOpen(false)
              inputRef.current?.focus()
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Dropdown de resultados */}
      {isOpen && (query.trim() || showQuickActions) && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-background border border-border rounded-lg shadow-lg z-50 max-h-[500px] overflow-y-auto">
          {showQuickActions ? (
            <div className="p-2">
              <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Acciones Rápidas
              </div>
              {filteredQuickActions.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No se encontraron acciones para "{query}"
                </div>
              ) : (
                filteredQuickActions.map((action, index) => {
                  const Icon = action.icon
                  return (
                    <button
                      key={action.id}
                      onClick={() => handleQuickActionClick(action)}
                      className={cn(
                        "w-full px-3 py-2 text-left rounded-md transition-colors flex items-center gap-3 group",
                        index === selectedActionIndex
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-accent"
                      )}
                    >
                      <Icon className="h-4 w-4 text-primary flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                          {action.label}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  )
                })
              )}
            </div>
          ) : totalResults === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No se encontraron resultados para "{query}"
              <div className="mt-2 text-xs text-muted-foreground">
                Escribe "/" para ver acciones rápidas
              </div>
            </div>
          ) : (
            <div className="p-2">
              {/* Proyectos */}
              {results.projects.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Proyectos ({results.projects.length})
                  </div>
                  {results.projects.map((project) => (
                    <button
                      key={project.id}
                      onClick={() => handleResultClick('project', project.id)}
                      className="w-full px-3 py-2 text-left rounded-md hover:bg-accent transition-colors flex items-start gap-3 group"
                    >
                      <FolderKanban className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                          {project.name}
                        </div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {project.description}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Tareas */}
              {results.tasks.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Tareas ({results.tasks.length})
                  </div>
                  {results.tasks.map((task) => (
                    <button
                      key={task.id}
                      onClick={() => handleResultClick('task', task.id)}
                      className="w-full px-3 py-2 text-left rounded-md hover:bg-accent transition-colors flex items-start gap-3 group"
                    >
                      <ListTodo className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                          {task.title}
                        </div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {task.description || 'Sin descripción'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Usuarios */}
              {results.users.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Usuarios ({results.users.length})
                  </div>
                  {results.users.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => handleResultClick('user', user.id, user)}
                      className="w-full px-3 py-2 text-left rounded-md hover:bg-accent transition-colors flex items-center gap-3 group"
                    >
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name}
                          className="h-8 w-8 rounded-full object-cover border border-border"
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Users className="h-4 w-4 text-primary" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                            {user.name}
                          </span>
                          <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary capitalize">
                            {user.role}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {user.email}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Reuniones */}
              {results.meetings.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Reuniones ({results.meetings.length})
                  </div>
                  {results.meetings.map((meeting) => (
                    <button
                      key={meeting.id}
                      onClick={() => handleResultClick('meeting', meeting.id)}
                      className="w-full px-3 py-2 text-left rounded-md hover:bg-accent transition-colors flex items-start gap-3 group"
                    >
                      <Calendar className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                          {meeting.title}
                        </div>
                        <div className="text-xs text-muted-foreground line-clamp-1">
                          {meeting.description || 'Sin descripción'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal de detalles del usuario */}
      <UserDetailsDialog
        user={selectedUser}
        open={userDetailsOpen}
        onOpenChange={setUserDetailsOpen}
      />

      {/* Formularios de creación */}
      {showCreateProject && (
        <CreateProjectForm
          forceOpen={true}
          onSuccess={() => {
            setShowCreateProject(false)
            loadData()
          }}
        />
      )}

      {showCreateUser && (
        <CreateUserForm
          forceOpen={true}
          onSuccess={() => {
            setShowCreateUser(false)
            loadUsers()
          }}
          onCancel={() => setShowCreateUser(false)}
        />
      )}

      {showCreateMeeting && (
        <CreateMeetingForm
          forceOpen={true}
          onSuccess={() => {
            setShowCreateMeeting(false)
            loadData()
          }}
          onCancel={() => setShowCreateMeeting(false)}
        />
      )}

      {/* Modal para crear tarea con selector de proyecto */}
      {showCreateTask && (
        <Dialog open={showCreateTask} onOpenChange={setShowCreateTask}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Crear Nueva Tarea</DialogTitle>
              <DialogDescription>Selecciona un proyecto y completa la información de la tarea</DialogDescription>
            </DialogHeader>
            
            {projects.length > 0 ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="project-selector">Proyecto</Label>
                  <Select value={selectedProjectForTask} onValueChange={setSelectedProjectForTask}>
                    <SelectTrigger id="project-selector">
                      <SelectValue placeholder="Seleccionar proyecto" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {selectedProjectForTask && (
                  <CreateTaskForm
                    projectId={selectedProjectForTask}
                    onSuccess={() => {
                      setShowCreateTask(false)
                      setSelectedProjectForTask('')
                      loadData()
                    }}
                    onCancel={() => {
                      setShowCreateTask(false)
                      setSelectedProjectForTask('')
                    }}
                    forceOpen={true}
                    modalMode={true}
                  />
                )}
              </>
            ) : (
              <div className="p-4 text-center text-sm text-muted-foreground">
                No hay proyectos disponibles. Crea un proyecto primero.
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
})

SearchBar.displayName = 'SearchBar'
