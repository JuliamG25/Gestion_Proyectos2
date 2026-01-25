import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './Card'
import { Badge } from './Badge'
import { Button } from './Button'
import { CreateMeetingForm } from './CreateMeetingForm'
import { useAppStore, type AppState } from '@/lib/store'
import type { Meeting } from '@/lib/types'
import { CalendarIcon, Clock, MapPin, Users, Pencil, Trash2, Plus } from 'lucide-react'
import { format, isSameDay, isBefore, isAfter, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './Dialog'

export function ReunionesPage() {
  const meetings = useAppStore((state: AppState) => state.meetings)
  const projects = useAppStore((state: AppState) => state.projects)
  const currentUser = useAppStore((state: AppState) => state.currentUser)
  const loading = useAppStore((state: AppState) => state.loading)
  const loadData = useAppStore((state: AppState) => state.loadData)
  const loadMeetings = useAppStore((state: AppState) => state.loadMeetings)
  const deleteMeeting = useAppStore((state: AppState) => state.deleteMeeting)
  
  const [filter, setFilter] = useState<'todas' | 'proximas' | 'pasadas'>('todas')
  const [selectedProject, setSelectedProject] = useState<string>('todos')
  const [editingMeetingId, setEditingMeetingId] = useState<string | null>(null)
  const [deletingMeetingId, setDeletingMeetingId] = useState<string | null>(null)

  useEffect(() => {
    loadMeetings()
  }, [loadMeetings])

  const getProjectName = (projectId?: string) => {
    if (!projectId) return null
    const project = projects.find(p => p.id === projectId)
    return project?.name || null
  }

  const filteredMeetings = useMemo(() => {
    let filtered = [...meetings]

    // Filtrar por proyecto
    if (selectedProject !== 'todos') {
      filtered = filtered.filter(meeting => meeting.projectId === selectedProject)
    }

    // Filtrar por tiempo
    const now = new Date()
    if (filter === 'proximas') {
      filtered = filtered.filter(meeting => isAfter(new Date(meeting.startDate), now))
    } else if (filter === 'pasadas') {
      filtered = filtered.filter(meeting => isBefore(new Date(meeting.endDate), now))
    }

    // Ordenar: próximas primero, luego por fecha
    return filtered.sort((a, b) => {
      const aDate = new Date(a.startDate)
      const bDate = new Date(b.startDate)
      const now = new Date()
      
      const aIsFuture = isAfter(aDate, now)
      const bIsFuture = isAfter(bDate, now)
      
      if (aIsFuture && !bIsFuture) return -1
      if (!aIsFuture && bIsFuture) return 1
      
      return aDate.getTime() - bDate.getTime()
    })
  }, [meetings, filter, selectedProject])

  const handleDelete = async (meetingId: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar esta reunión?')) {
      return
    }
    
    try {
      await deleteMeeting(meetingId)
      setDeletingMeetingId(null)
    } catch (error) {
      console.error('Error al eliminar reunión:', error)
      alert('Error al eliminar la reunión')
    }
  }

  const canEdit = (meeting: Meeting) => {
    if (!currentUser) return false
    if (currentUser.role === 'administrador') return true
    return meeting.createdBy.id === currentUser.id
  }

  const handleMeetingCreated = async () => {
    await loadMeetings()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-muted-foreground">Cargando reuniones...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reuniones</h1>
          <p className="text-muted-foreground">Gestiona tus reuniones y eventos</p>
        </div>
        <CreateMeetingForm onSuccess={handleMeetingCreated} />
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Button
            variant={filter === 'todas' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('todas')}
          >
            Todas
          </Button>
          <Button
            variant={filter === 'proximas' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('proximas')}
          >
            Próximas
          </Button>
          <Button
            variant={filter === 'pasadas' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter('pasadas')}
          >
            Pasadas
          </Button>
        </div>

        {projects.length > 0 && (
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            className="px-3 py-2 rounded-md border border-input bg-background text-sm"
          >
            <option value="todos">Todos los proyectos</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Lista de reuniones */}
      {filteredMeetings.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <CalendarIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              No hay reuniones
            </h3>
            <p className="text-muted-foreground mb-4">
              {filter === 'proximas' 
                ? 'No tienes reuniones programadas'
                : filter === 'pasadas'
                ? 'No hay reuniones pasadas'
                : 'Crea tu primera reunión para comenzar'}
            </p>
            {filter === 'todas' && (
              <CreateMeetingForm onSuccess={handleMeetingCreated} />
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMeetings.map((meeting) => {
            const isPast = isBefore(new Date(meeting.endDate), new Date())
            const isToday = isSameDay(new Date(meeting.startDate), new Date())
            const isUpcoming = isAfter(new Date(meeting.startDate), new Date())
            
            return (
              <Card key={meeting.id} className={`hover:shadow-lg transition-shadow ${
                isPast ? 'opacity-75' : ''
              } ${isToday ? 'border-primary border-2' : ''}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-1">{meeting.title}</CardTitle>
                      {meeting.description && (
                        <CardDescription className="line-clamp-2">
                          {meeting.description}
                        </CardDescription>
                      )}
                    </div>
                    {canEdit(meeting) && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setEditingMeetingId(meeting.id)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => setDeletingMeetingId(meeting.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {format(new Date(meeting.startDate), "d MMM yyyy", { locale: es })}
                      {isToday && <span className="ml-2 text-primary font-semibold">(Hoy)</span>}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {format(new Date(meeting.startDate), "HH:mm")} - {format(new Date(meeting.endDate), "HH:mm")}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${
                        meeting.type === 'virtual' 
                          ? 'border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/20'
                      }`}
                    >
                      {meeting.type === 'virtual' ? 'Virtual' : 'Presencial'}
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className={`text-xs ${
                        meeting.status === 'programada'
                          ? 'border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-300 bg-yellow-50 dark:bg-yellow-900/20'
                          : meeting.status === 'en-curso'
                          ? 'border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/20'
                          : meeting.status === 'finalizada'
                          ? 'border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/20'
                          : 'border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-900/20'
                      }`}
                    >
                      {meeting.status === 'programada' ? 'Programada' : 
                       meeting.status === 'en-curso' ? 'En Curso' :
                       meeting.status === 'finalizada' ? 'Finalizada' : 'Cancelada'}
                    </Badge>
                  </div>

                  {meeting.meetLink && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <a 
                        href={meeting.meetLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-primary hover:underline truncate"
                      >
                        {meeting.meetLink}
                      </a>
                    </div>
                  )}

                  {meeting.location && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">{meeting.location}</span>
                    </div>
                  )}

                  {meeting.projectId && (
                    <div>
                      <Badge variant="outline" className="text-xs">
                        {getProjectName(meeting.projectId) || 'Proyecto'}
                      </Badge>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm pt-2 border-t">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {meeting.participants.length + 1} participante{meeting.participants.length !== 0 ? 's' : ''}
                    </span>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    Creada por: {meeting.createdBy.name}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal de edición */}
      {editingMeetingId && (
        <CreateMeetingForm
          meetingId={editingMeetingId}
          onSuccess={() => {
            setEditingMeetingId(null)
            handleMeetingCreated()
          }}
          onCancel={() => setEditingMeetingId(null)}
        />
      )}

      {/* Modal de confirmación de eliminación */}
      <Dialog open={deletingMeetingId !== null} onOpenChange={(open) => {
        if (!open) setDeletingMeetingId(null)
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Reunión</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar esta reunión? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setDeletingMeetingId(null)}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deletingMeetingId) {
                  handleDelete(deletingMeetingId)
                }
              }}
            >
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
