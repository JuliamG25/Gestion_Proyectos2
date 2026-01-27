import { useState, useEffect } from 'react'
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
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { Calendar } from './Calendar'
import { useAppStore, type AppState } from '@/lib/store'
import { usersApi } from '@/lib/api/users'
import type { User } from '@/lib/types'
import { Plus, X, CalendarIcon, Clock, MapPin } from 'lucide-react'
import { format, isBefore, startOfDay, setHours, setMinutes, isSameDay } from 'date-fns'
import { es } from 'date-fns/locale'

interface CreateMeetingFormProps {
  onSuccess?: () => void
  onCancel?: () => void
  meetingId?: string
  forceOpen?: boolean
}

export function CreateMeetingForm({ onSuccess, onCancel, meetingId, forceOpen = false }: CreateMeetingFormProps) {
  const [isOpen, setIsOpen] = useState(forceOpen || !!meetingId)
  
  // Sincronizar con forceOpen
  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true)
    }
  }, [forceOpen])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState<Date | undefined>(undefined)
  const [startTime, setStartTime] = useState<string>('')
  const [endDate, setEndDate] = useState<Date | undefined>(undefined)
  const [type, setType] = useState<'virtual' | 'presencial'>('presencial')
  const [meetLink, setMeetLink] = useState('')
  const [location, setLocation] = useState('')
  const [projectId, setProjectId] = useState<string>('')
  const [participants, setParticipants] = useState<string[]>([])
  const [availableUsers, setAvailableUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [startDatePopoverOpen, setStartDatePopoverOpen] = useState(false)
  
  const createMeeting = useAppStore((state: AppState) => state.createMeeting)
  const updateMeeting = useAppStore((state: AppState) => state.updateMeeting)
  const meetings = useAppStore((state: AppState) => state.meetings)
  const projects = useAppStore((state: AppState) => state.projects)
  const currentUser = useAppStore((state: AppState) => state.currentUser)
  const isEditing = !!meetingId
  const meeting = isEditing ? meetings.find(m => m.id === meetingId) : null

  // Cargar datos si está editando
  useEffect(() => {
    if (isEditing && meeting) {
      setTitle(meeting.title)
      setDescription(meeting.description || '')
      setStartDate(new Date(meeting.startDate))
      setStartTime(format(new Date(meeting.startDate), 'HH:mm'))
      // endDate se calculará automáticamente en el useEffect
      setType(meeting.type || 'presencial')
      setMeetLink(meeting.meetLink || '')
      setLocation(meeting.location || '')
      setProjectId(meeting.projectId || '')
      setParticipants(meeting.participants.map(p => p.id))
    }
  }, [isEditing, meeting])

  // Cargar usuarios disponibles
  useEffect(() => {
    if (isOpen) {
      setLoadingUsers(true)
      usersApi.getAll()
        .then(users => {
          setAvailableUsers(users)
        })
        .catch(err => {
          console.error('Error al cargar usuarios:', err)
          setAvailableUsers([])
        })
        .finally(() => {
          setLoadingUsers(false)
        })
    }
  }, [isOpen])

  // Filtrar usuarios según el proyecto seleccionado
  useEffect(() => {
    if (projectId) {
      const selectedProject = projects.find(p => p.id === projectId)
      if (selectedProject) {
        // Obtener IDs de miembros del proyecto (incluyendo el líder)
        const projectMemberIds = [
          selectedProject.leader.id,
          ...selectedProject.members.map(m => m.id)
        ]
        // Filtrar usuarios que sean miembros del proyecto
        const filtered = availableUsers.filter(user => 
          projectMemberIds.includes(user.id)
        )
        setFilteredUsers(filtered)
      } else {
        setFilteredUsers([])
      }
    } else {
      // Si no hay proyecto seleccionado, mostrar todos los usuarios
      setFilteredUsers(availableUsers)
    }
  }, [projectId, projects, availableUsers])

  // Calcular endDate automáticamente basado en startDate y startTime
  useEffect(() => {
    if (startDate) {
      // Calcular endDate como startDate + 1 hora
      let calculatedEndDate = new Date(startDate)
      if (startTime) {
        const [hours, minutes] = startTime.split(':').map(Number)
        calculatedEndDate = setHours(setMinutes(calculatedEndDate, minutes), hours)
        // Agregar 1 hora
        calculatedEndDate = new Date(calculatedEndDate.getTime() + 60 * 60 * 1000)
      } else {
        // Si no hay hora, usar 10:00 AM (1 hora después del default de 9:00 AM)
        calculatedEndDate = setHours(setMinutes(calculatedEndDate, 0), 10)
      }
      setEndDate(calculatedEndDate)
    }
  }, [startDate, startTime])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (!startDate) {
      setError('La fecha y hora de inicio son requeridas')
      setLoading(false)
      return
    }

    // Calcular endDate automáticamente si no está establecido
    let calculatedEndDate = endDate
    if (!calculatedEndDate && startDate) {
      calculatedEndDate = new Date(startDate)
      if (startTime) {
        const [hours, minutes] = startTime.split(':').map(Number)
        calculatedEndDate = setHours(setMinutes(calculatedEndDate, minutes), hours)
        calculatedEndDate = new Date(calculatedEndDate.getTime() + 60 * 60 * 1000) // +1 hora
      } else {
        calculatedEndDate = setHours(setMinutes(calculatedEndDate, 0), 10)
      }
    }

    // Construir fechas completas
    let finalStartDate = new Date(startDate)
    if (startTime) {
      const [hours, minutes] = startTime.split(':').map(Number)
      finalStartDate = setHours(setMinutes(finalStartDate, minutes), hours)
    } else {
      finalStartDate = setHours(setMinutes(finalStartDate, 0), 9) // Default 9:00 AM
    }

    // Calcular endDate automáticamente: startDate + 1 hora
    let finalEndDate = new Date(finalStartDate)
    finalEndDate = new Date(finalEndDate.getTime() + 60 * 60 * 1000) // Agregar 1 hora

    // Validar que no sea en el pasado
    if (isBefore(finalStartDate, new Date())) {
      setError('La fecha de inicio no puede ser en el pasado')
      setLoading(false)
      return
    }

    // Validar que si es virtual, tenga meetLink
    if (type === 'virtual' && !meetLink.trim()) {
      setError('Las reuniones virtuales deben tener un enlace de reunión')
      setLoading(false)
      return
    }

    // Validar que si es presencial, tenga location
    if (type === 'presencial' && !location.trim()) {
      setError('Las reuniones presenciales deben tener una ubicación')
      setLoading(false)
      return
    }

    try {
      if (isEditing && meetingId) {
        await updateMeeting(meetingId, {
          title,
          description,
          startDate: finalStartDate,
          endDate: finalEndDate,
          type,
          meetLink: type === 'virtual' ? meetLink : undefined,
          location: type === 'presencial' ? location : undefined,
          projectId: projectId || undefined,
          participants: participants.map(id => ({ id } as User)),
        })
      } else {
        await createMeeting({
          title,
          description,
          startDate: finalStartDate,
          endDate: finalEndDate,
          type,
          meetLink: type === 'virtual' ? meetLink : undefined,
          location: type === 'presencial' ? location : undefined,
          projectId: projectId || undefined,
          participants,
          status: 'programada',
        })
      }
      
      // Reset form
      setTitle('')
      setDescription('')
      setStartDate(undefined)
      setStartTime('')
      setEndDate(undefined)
      setType('presencial')
      setMeetLink('')
      setProjectId('')
      setParticipants([])
      setIsOpen(false)
      
      if (onSuccess) {
        onSuccess()
      }
    } catch (err: any) {
      console.error('Error al crear/actualizar reunión:', err)
      setError(err.message || 'Error al crear reunión')
      setLoading(false)
    }
  }

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Título de la Reunión</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej: Reunión de seguimiento del proyecto"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descripción (opcional)</Label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Agenda y temas a tratar..."
          className="w-full min-h-[80px] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:border-ring"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="startDate">Fecha y Hora de Inicio</Label>
        <div className="grid grid-cols-2 gap-2">
          <Popover open={startDatePopoverOpen} onOpenChange={setStartDatePopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                id="startDate"
                variant="outline"
                className="w-full justify-start text-left font-normal"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {startDate ? format(startDate, "PPP", { locale: es }) : "Fecha"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                selected={startDate}
                onSelect={(date) => {
                  if (date) {
                    const today = startOfDay(new Date())
                    const selectedDay = startOfDay(date)
                    if (isBefore(selectedDay, today)) {
                      setError('No puedes seleccionar una fecha en el pasado')
                      return
                    }
                    setStartDate(date)
                    setError(null)
                    setStartDatePopoverOpen(false)
                  }
                }}
                month={startDate || new Date()}
                onMonthChange={() => {}}
                modifiers={{
                  disabled: (date) => isBefore(startOfDay(date), startOfDay(new Date()))
                }}
                locale={es}
                className="rounded-lg"
              />
            </PopoverContent>
          </Popover>
          
          <div className="relative">
            <Input
              type="time"
              id="startTime"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full"
              disabled={!startDate}
            />
            <Clock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="type">Tipo de Reunión</Label>
        <Select value={type} onValueChange={(value) => {
        setType(value as 'virtual' | 'presencial')
        if (value === 'presencial') {
          setMeetLink('')
        } else {
          setLocation('')
        }
        }}>
          <SelectTrigger id="type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="presencial">Presencial</SelectItem>
            <SelectItem value="virtual">Virtual</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {type === 'virtual' && (
        <div className="space-y-2">
          <Label htmlFor="meetLink">Enlace de Reunión *</Label>
          <div className="relative">
            <Input
              id="meetLink"
              value={meetLink}
              onChange={(e) => setMeetLink(e.target.value)}
              placeholder="https://meet.google.com/..."
              required={type === 'virtual'}
            />
            <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      )}

      {type === 'presencial' && (
        <div className="space-y-2">
          <Label htmlFor="location">Ubicación *</Label>
          <div className="relative">
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej: Sala de juntas, Edificio A, Piso 3..."
              required={type === 'presencial'}
            />
            <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="projectId">Proyecto (opcional)</Label>
        <Select value={projectId || "none"} onValueChange={(value) => {
          const newProjectId = value === "none" ? "" : value
          setProjectId(newProjectId)
          // Limpiar participantes cuando se cambia el proyecto
          if (newProjectId !== projectId) {
            setParticipants([])
          }
        }}>
          <SelectTrigger id="projectId">
            <SelectValue placeholder="Seleccionar proyecto" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Sin proyecto</SelectItem>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {projectId && (
          <p className="text-xs text-muted-foreground">
            Solo se mostrarán los miembros de este proyecto
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="participants">Participantes (opcional)</Label>
        {loadingUsers ? (
          <div className="text-sm text-muted-foreground">Cargando usuarios...</div>
        ) : (
          <>
            <div className="border rounded-md p-2 max-h-48 overflow-y-auto space-y-1">
              {filteredUsers.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-2">
                  {projectId ? 'No hay miembros en este proyecto' : 'No hay usuarios disponibles'}
                </div>
              ) : (
                filteredUsers
                  .filter(user => user.id !== currentUser?.id) // Excluir al usuario actual (es el creador)
                  .map((user) => (
                    user && user.id ? (
                      <label
                        key={user.id}
                        className="flex items-center gap-2 p-2 rounded hover:bg-accent cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={participants.includes(user.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setParticipants([...participants, user.id])
                            } else {
                              setParticipants(participants.filter(id => id !== user.id))
                            }
                          }}
                          className="h-4 w-4 rounded border-input"
                        />
                        <div className="flex-1">
                          <div className="text-sm font-medium">{user.name}</div>
                          {user.email && (
                            <div className="text-xs text-muted-foreground">{user.email}</div>
                          )}
                        </div>
                      </label>
                    ) : null
                  ))
              )}
            </div>
            {participants.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {participants.map((participantId) => {
                  const user = filteredUsers.find(u => u.id === participantId) || availableUsers.find(u => u.id === participantId)
                  return user ? (
                    <div
                      key={participantId}
                      className="flex items-center gap-1 px-2 py-1 bg-primary/10 rounded-md text-sm"
                    >
                      <span>{user.name}</span>
                      <button
                        type="button"
                        onClick={() => setParticipants(participants.filter(id => id !== participantId))}
                        className="ml-1 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null
                })}
              </div>
            )}
          </>
        )}
      </div>

      {error && (
        <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={loading}>
          {loading ? (isEditing ? 'Actualizando...' : 'Creando...') : (isEditing ? 'Actualizar Reunión' : 'Crear Reunión')}
        </Button>
      </div>
    </form>
  )

  // Si está editando, abrir automáticamente
  useEffect(() => {
    if (isEditing && meetingId) {
      setIsOpen(true)
    }
  }, [isEditing, meetingId])

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (!open) {
      // Reset form cuando se cierra
      if (!isEditing) {
        setTitle('')
        setDescription('')
          setStartDate(undefined)
          setStartTime('')
          setEndDate(undefined)
          setType('presencial')
          setMeetLink('')
          setLocation('')
          setProjectId('')
          setParticipants([])
          setError(null)
      }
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
          <Plus className="h-4 w-4" />
          Nueva Reunión
        </Button>
      )}
      
      <Dialog open={isOpen || isEditing || forceOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar Reunión' : 'Crear Nueva Reunión'}</DialogTitle>
            <DialogDescription>
              {isEditing ? 'Modifica los detalles de la reunión' : 'Programa una nueva reunión'}
            </DialogDescription>
          </DialogHeader>
          {formContent}
        </DialogContent>
      </Dialog>
    </>
  )
}
