import type { APIRoute } from 'astro';
import { Meeting } from '@/lib/models/Meeting';
import { Project } from '@/lib/models/Project';
import { User } from '@/lib/models/User';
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
    const url = new URL(context.request.url);
    const projectId = url.searchParams.get('projectId');

    let query: any = {};

    // Filtrar por proyecto si se proporciona
    if (projectId) {
      query.projectId = projectId;
    }

    // Si no es administrador, solo mostrar reuniones de proyectos donde es miembro o donde es creador/participante
    if (user.role !== 'administrador') {
      const userProjects = await Project.find({
        $or: [
          { leader: user._id },
          { members: user._id },
        ],
      }).select('_id');

      const projectIds = userProjects.map(p => p._id);
      
      query.$or = [
        { projectId: { $in: projectIds } },
        { createdBy: user._id },
        { participants: user._id },
      ];
    }

    const meetings = await Meeting.find(query)
      .populate('createdBy', 'name email role avatar')
      .populate('participants', 'name email role avatar')
      .populate('projectId', 'name')
      .sort({ startDate: 1 });

    return new Response(
      JSON.stringify({
        success: true,
        meetings,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error al obtener reuniones:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: error.message || 'Error al obtener reuniones',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const POST: APIRoute = async (context) => {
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
    const body = await context.request.json();
    const { title, description, startDate, endDate, type, meetLink, location, projectId, participants } = body;

    // Validaciones
    if (!title || !startDate || !endDate || !type) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Título, fecha de inicio, fecha de fin y tipo son requeridos',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validar que endDate sea después de startDate
    if (new Date(endDate) <= new Date(startDate)) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'La fecha de fin debe ser posterior a la fecha de inicio',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validar que si es virtual, tenga meetLink
    if (type === 'virtual' && !meetLink) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Las reuniones virtuales deben tener un enlace de reunión',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Si hay projectId, verificar que el usuario tenga acceso al proyecto
    if (projectId) {
      const project = await Project.findById(projectId);
      if (!project) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Proyecto no encontrado',
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Verificar permisos: solo líder, miembros o administradores pueden crear reuniones
      if (user.role !== 'administrador' && 
          project.leader.toString() !== user._id.toString() &&
          !project.members.some((m: any) => m.toString() === user._id.toString())) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'No tienes permiso para crear reuniones en este proyecto',
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    const meeting = new Meeting({
      title,
      description,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      type: type || 'presencial',
      meetLink: type === 'virtual' ? meetLink : undefined,
      location: type === 'presencial' ? location : undefined,
      projectId: projectId || undefined,
      createdBy: user._id,
      participants: participants || [],
      status: 'programada',
    });

    await meeting.save();
    await meeting.populate('createdBy', 'name email role avatar');
    await meeting.populate('participants', 'name email role avatar');
    if (meeting.projectId) {
      await meeting.populate('projectId', 'name');
    }

    // Enviar emails a los participantes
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
          console.warn('⚠️ Error al enviar email de reunión (no crítico):', emailError);
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        meeting,
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error al crear reunión:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: error.message || 'Error al crear reunión',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
