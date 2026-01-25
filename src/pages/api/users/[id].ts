import type { APIRoute } from 'astro';
import { User } from '@/lib/models/User';
import { authenticate } from '@/lib/middleware/auth';
import { connectDB } from '@/lib/config/database';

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

    const userToDelete = await User.findById(id);

    if (!userToDelete) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Usuario no encontrado',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // No se puede eliminar a sí mismo
    if (userToDelete._id.toString() === user._id.toString()) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No puedes eliminar tu propia cuenta',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validar permisos
    if (user.role === 'desarrollador') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No tienes permisos para eliminar usuarios',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Líder solo puede eliminar desarrolladores
    if (user.role === 'lider' && userToDelete.role !== 'desarrollador') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Los líderes solo pueden eliminar desarrolladores',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    await User.findByIdAndDelete(id);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Usuario eliminado correctamente',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error al eliminar usuario:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: error.message || 'Error al eliminar usuario',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
