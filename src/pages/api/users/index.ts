import type { APIRoute } from 'astro';
import { User } from '@/lib/models/User';
import { authenticate } from '@/lib/middleware/auth';
import { connectDB } from '@/lib/config/database';
import bcrypt from 'bcryptjs';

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
    const role = url.searchParams.get('role');

    let query: any = {};

    // Si se especifica un rol, filtrar por ese rol
    if (role) {
      query.role = role;
    }

    // Si no es administrador, solo mostrar usuarios de proyectos donde participa
    if (user.role !== 'administrador') {
      // Por ahora, mostrar todos los usuarios (se puede mejorar filtrando por proyectos)
      // En el futuro se podría filtrar solo usuarios de proyectos donde el usuario actual participa
    }

    const users = await User.find(query)
      .select('name email role avatar')
      .sort({ name: 1 });

    return new Response(
      JSON.stringify({
        success: true,
        count: users.length,
        data: { users },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('❌ Error en GET /api/users:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: `Error al obtener usuarios: ${error.message || 'Error desconocido'}`,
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
    const { name, email, password, role } = body;

    // Validar permisos según el rol del usuario actual
    if (user.role === 'desarrollador') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No tienes permisos para crear usuarios',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Líder solo puede crear desarrolladores
    if (user.role === 'lider' && role !== 'desarrollador') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Los líderes solo pueden crear desarrolladores',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validaciones
    if (!name || !email || !password) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Nombre, email y contraseña son requeridos',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (password.length < 6) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'La contraseña debe tener al menos 6 caracteres',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validar que el rol sea válido
    const validRoles = ['administrador', 'lider', 'desarrollador'];
    if (role && !validRoles.includes(role)) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Rol inválido',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Verificar si el usuario ya existe
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'El usuario con este email ya existe',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Crear nuevo usuario
    const newUser = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: role || 'desarrollador',
    });

    // Obtener usuario sin password
    const userResponse = await User.findById(newUser._id).select('-password');

    return new Response(
      JSON.stringify({
        success: true,
        user: userResponse,
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error al crear usuario:', error);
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
        message: error.message || 'Error al crear usuario',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
