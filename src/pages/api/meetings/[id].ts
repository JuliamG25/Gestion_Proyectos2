import type { APIRoute } from 'astro';
import { Meeting } from '@/lib/models/Meeting';
import { Project } from '@/lib/models/Project';
import { authenticate } from '@/lib/middleware/auth';
import { connectDB } from '@/lib/config/database';
import { sendMeetingInvitationEmail } from '@/lib/utils/email';

export const GET: APIRoute = async (context) => {
  try {
    await connectDB();
    
    const authResult = await authenticate(context);
    
    if (!authResult) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No autenticado',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { user } = authResult;
    const { id } = context.params;

    const meeting = await Meeting.findById(id)
      .populate('createdBy', 'name email role avatar')
      .populate('participants', 'name email role avatar')
      .populate('projectId', 'name');

    if (!meeting) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Reunión no encontrada',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Verificar permisos
    if (user.role !== 'administrador') {
      const isCreator = meeting.createdBy.toString() === user._id.toString();
      const isParticipant = meeting.participants.some((p: any) => p.toString() === user._id.toString());
      
      if (meeting.projectId) {
        const project = await Project.findById(meeting.projectId);
        if (project) {
          const isLeader = project.leader.toString() === user._id.toString();
          const isMember = project.members.some((m: any) => m.toString() === user._id.toString());
          
          if (!isCreator && !isParticipant && !isLeader && !isMember) {
            return new Response(
              JSON.stringify({
                success: false,
                message: 'No tienes permiso para ver esta reunión',
              }),
              { status: 403, headers: { 'Content-Type': 'application/json' } }
            );
          }
        }
      } else if (!isCreator && !isParticipant) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'No tienes permiso para ver esta reunión',
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        meeting,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error al obtener reunión:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: error.message || 'Error al obtener reunión',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const PUT: APIRoute = async (context) => {
  try {
    await connectDB();
    
    const authResult = await authenticate(context);
    
    if (!authResult) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No autenticado',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { user } = authResult;
    const { id } = context.params;
    const body = await context.request.json();

    const meeting = await Meeting.findById(id);

    if (!meeting) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Reunión no encontrada',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Verificar permisos: solo el creador o administradores pueden editar
    if (user.role !== 'administrador' && meeting.createdBy.toString() !== user._id.toString()) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Solo el creador puede editar esta reunión',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Actualizar campos
    if (body.title !== undefined) meeting.title = body.title;
    if (body.description !== undefined) meeting.description = body.description;
    if (body.startDate !== undefined) meeting.startDate = new Date(body.startDate);
    if (body.endDate !== undefined) meeting.endDate = new Date(body.endDate);
    if (body.type !== undefined) meeting.type = body.type;
    if (body.meetLink !== undefined) meeting.meetLink = body.meetLink;
    if (body.location !== undefined) meeting.location = body.location;
    if (body.projectId !== undefined) meeting.projectId = body.projectId || undefined;
    if (body.participants !== undefined) meeting.participants = body.participants;
    if (body.status !== undefined) meeting.status = body.status;

    // Validar que endDate sea después de startDate
    if (meeting.endDate <= meeting.startDate) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'La fecha de fin debe ser posterior a la fecha de inicio',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validar que si es virtual, tenga meetLink
    if (meeting.type === 'virtual' && !meeting.meetLink) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Las reuniones virtuales deben tener un enlace de reunión',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    await meeting.save();
    await meeting.populate('createdBy', 'name email role avatar');
    await meeting.populate('participants', 'name email role avatar');
    if (meeting.projectId) {
      await meeting.populate('projectId', 'name');
    }

    // Enviar emails a los participantes si se actualizó la reunión
    const populatedMeeting = meeting as any;
    const project = populatedMeeting.projectId;
    const projectName = project ? project.name : undefined;

    if (populatedMeeting.participants && populatedMeeting.participants.length > 0) {
      for (const participant of populatedMeeting.participants) {
        try {
          await sendMeetingInvitationEmail(
            participant.email,
            participant.name,
            meeting.title,
            meeting.description,
            meeting.startDate,
            meeting.endDate,
            meeting.type,
            meeting.meetLink,
            meeting.location,
            projectName,
            populatedMeeting.createdBy.name
          );
        } catch (emailError) {
          console.warn('⚠️ Error al enviar email de reunión actualizada (no crítico):', emailError);
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        meeting,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error al actualizar reunión:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: error.message || 'Error al actualizar reunión',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const DELETE: APIRoute = async (context) => {
  try {
    await connectDB();
    
    const authResult = await authenticate(context);
    
    if (!authResult) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No autenticado',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { user } = authResult;
    const { id } = context.params;

    const meeting = await Meeting.findById(id);

    if (!meeting) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Reunión no encontrada',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Verificar permisos: solo el creador o administradores pueden eliminar
    if (user.role !== 'administrador' && meeting.createdBy.toString() !== user._id.toString()) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Solo el creador puede eliminar esta reunión',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    await Meeting.findByIdAndDelete(id);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Reunión eliminada exitosamente',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error al eliminar reunión:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: error.message || 'Error al eliminar reunión',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
