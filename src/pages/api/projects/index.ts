import type { APIRoute } from 'astro';
import { Project } from '@/lib/models/Project';
import { authenticate } from '@/lib/middleware/auth';
import { connectDB } from '@/lib/config/database';
import mongoose from 'mongoose';

export const GET: APIRoute = async (context) => {
  try {
    console.log('📥 GET /api/projects - Iniciando...')
    
    try {
      await connectDB();
      console.log('✅ MongoDB conectado')
    } catch (dbError: any) {
      console.error('❌ Error al conectar MongoDB:', dbError)
      return new Response(
        JSON.stringify({
          success: false,
          message: `Error de conexión a MongoDB: ${dbError.message || 'Verifica que MongoDB esté corriendo'}`,
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    const authResult = await authenticate(context);
    
    if (!authResult) {
      console.warn('⚠️ No autenticado')
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No autenticado',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { user } = authResult;
    console.log('👤 Usuario autenticado:', {
      email: user.email,
      role: user.role,
      id: user._id
    })
    
    let query: any = {};
    
    // Administradores y líderes ven todos los proyectos sin filtro
    // Solo los desarrolladores tienen filtro
    if (user.role === 'administrador' || user.role === 'lider') {
      console.log(`🔓 Usuario es ${user.role}, mostrando todos los proyectos`)
      query = {}; // Sin filtro, ver todos los proyectos
    } else {
      // Solo desarrolladores: mostrar proyectos donde es miembro
      console.log('🔒 Usuario es desarrollador, filtrando proyectos...')
      // Asegurar que user._id sea un ObjectId para la comparación
      const userId = (user._id as any) instanceof mongoose.Types.ObjectId 
        ? (user._id as mongoose.Types.ObjectId)
        : new mongoose.Types.ObjectId(String(user._id))
      
      query.$or = [
        { leader: userId },
        { members: userId },
      ];
      console.log('🔍 Query de filtrado:', {
        userId: userId.toString(),
        query: JSON.stringify(query)
      })
    }

    const projectsRaw = await Project.find(query)
      .populate('leader', 'name email role avatar')
      .populate('members', 'name email role avatar')
      .sort({ createdAt: -1 });
    
    // Convertir documentos de Mongoose a objetos planos
    const projects = projectsRaw.map((p: any) => p.toObject ? p.toObject() : p);

    console.log(`✅ Proyectos encontrados: ${projects.length}`)
    if (projects.length > 0) {
      console.log('📋 Primer proyecto:', {
        id: projects[0]._id,
        name: projects[0].name,
        leader: projects[0].leader,
        membersCount: projects[0].members?.length || 0
      })
    } else {
      console.log('⚠️ No se encontraron proyectos con la query:', JSON.stringify(query))
    }

    // Convertir a formato JSON seguro
    const projectsData = projects.map((p: any) => ({
      _id: p._id?.toString() || p._id,
      name: p.name,
      description: p.description,
      leader: p.leader ? {
        _id: p.leader._id?.toString() || p.leader._id,
        id: p.leader._id?.toString() || p.leader._id,
        name: p.leader.name,
        email: p.leader.email,
        role: p.leader.role,
        avatar: p.leader.avatar,
      } : null,
      members: (p.members || []).map((m: any) => ({
        _id: m._id?.toString() || m._id,
        id: m._id?.toString() || m._id,
        name: m.name,
        email: m.email,
        role: m.role,
        avatar: m.avatar,
      })),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));

    console.log(`📤 Enviando ${projectsData.length} proyectos al cliente`)

    return new Response(
      JSON.stringify({
        success: true,
        count: projectsData.length,
        data: { projects: projectsData },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('❌ Error en GET /api/projects:', error)
    return new Response(
      JSON.stringify({
        success: false,
        message: `Error al obtener proyectos: ${error.message || 'Error desconocido'}`,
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
    const { name, description, members } = await context.request.json();

    // Asegurar que el líder esté en la lista de miembros si no está ya incluido
    const membersList = members || []
    const leaderId = user._id.toString()
    const isLeaderInMembers = membersList.some((m: string) => m === leaderId)
    
    if (!isLeaderInMembers) {
      membersList.push(leaderId)
    }

    const project = await Project.create({
      name,
      description,
      leader: user._id,
      members: membersList,
    });

    await project.populate('leader', 'name email role');
    await project.populate('members', 'name email role');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Proyecto creado correctamente',
        data: { project },
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err: any) => err.message);
      return new Response(
        JSON.stringify({
          success: false,
          message: messages.join(', '),
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        success: false,
        message: 'Error al crear proyecto',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
