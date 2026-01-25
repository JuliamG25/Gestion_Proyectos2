import { apiClient } from './client';
import type { Meeting } from '../types';

export interface MeetingsResponse {
  meetings: any[];
}

export interface SingleMeetingResponse {
  meeting: any;
}

const transformMeeting = (meeting: any): Meeting => {
  let participants = []
  if (meeting.participants && Array.isArray(meeting.participants)) {
    participants = meeting.participants
      .filter((participant: any) => participant !== null && participant !== undefined)
      .map((participant: any) => {
        if (participant && participant.name) {
          return {
            id: String(participant._id || participant.id),
            name: participant.name,
            email: participant.email || '',
            role: participant.role || 'desarrollador',
            avatar: participant.avatar,
          }
        }
        return null
      })
      .filter((a: any) => a !== null)
  }

  const createdBy = meeting.createdBy
    ? {
        id: String(meeting.createdBy._id || meeting.createdBy.id),
        name: meeting.createdBy.name,
        email: meeting.createdBy.email || '',
        role: meeting.createdBy.role || 'desarrollador',
        avatar: meeting.createdBy.avatar,
      }
    : {
        id: '',
        name: '',
        email: '',
        role: 'desarrollador' as const,
      }

  return {
    id: String(meeting._id || meeting.id),
    title: meeting.title,
    description: meeting.description,
    startDate: new Date(meeting.startDate),
    endDate: new Date(meeting.endDate),
    type: meeting.type || 'presencial',
    meetLink: meeting.meetLink,
    location: meeting.location,
    projectId: meeting.projectId ? String(meeting.projectId._id || meeting.projectId.id || meeting.projectId) : undefined,
    participants,
    createdBy,
    status: meeting.status || 'programada',
    createdAt: new Date(meeting.createdAt),
    updatedAt: new Date(meeting.updatedAt),
  }
}

export const meetingsApi = {
  getAll: async (): Promise<Meeting[]> => {
    const response = await apiClient.get<MeetingsResponse>('/api/meetings')
    return response.meetings.map(transformMeeting)
  },

  getById: async (id: string): Promise<Meeting> => {
    const response = await apiClient.get<SingleMeetingResponse>(`/api/meetings/${id}`)
    return transformMeeting(response.meeting)
  },

  create: async (data: {
    title: string
    description?: string
    startDate: Date
    endDate: Date
    type: 'virtual' | 'presencial'
    meetLink?: string
    location?: string
    projectId?: string
    participants?: string[]
  }): Promise<Meeting> => {
    const response = await apiClient.post<SingleMeetingResponse>('/api/meetings', {
      title: data.title,
      description: data.description,
      startDate: data.startDate.toISOString(),
      endDate: data.endDate.toISOString(),
      type: data.type,
      meetLink: data.meetLink,
      location: data.location,
      projectId: data.projectId,
      participants: data.participants,
    })
    return transformMeeting(response.meeting)
  },

  update: async (id: string, data: Partial<{
    title: string
    description: string
    startDate: Date
    endDate: Date
    type: 'virtual' | 'presencial'
    meetLink: string
    projectId: string
    participants: string[]
    status: 'programada' | 'en-curso' | 'finalizada' | 'cancelada'
  }>): Promise<Meeting> => {
    const updateData: any = {}
    if (data.title !== undefined) updateData.title = data.title
    if (data.description !== undefined) updateData.description = data.description
    if (data.startDate !== undefined) updateData.startDate = data.startDate.toISOString()
    if (data.endDate !== undefined) updateData.endDate = data.endDate.toISOString()
    if (data.type !== undefined) updateData.type = data.type
    if (data.meetLink !== undefined) updateData.meetLink = data.meetLink
    if (data.location !== undefined) updateData.location = data.location
    if (data.projectId !== undefined) updateData.projectId = data.projectId
    if (data.participants !== undefined) updateData.participants = data.participants
    if (data.status !== undefined) updateData.status = data.status

    const response = await apiClient.put<SingleMeetingResponse>(`/api/meetings/${id}`, updateData)
    return transformMeeting(response.meeting)
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/meetings/${id}`)
  },
}
