import type { APIRoute } from 'astro';
import { User } from '@/lib/models/User';
import { Task } from '@/lib/models/Task';
import { Project } from '@/lib/models/Project';
import { authenticate } from '@/lib/middleware/auth';
import { connectDB } from '@/lib/config/database';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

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

    // Reasignar tareas pendientes o en progreso al líder del proyecto
    const tasksToReassign = await Task.find({
      assignees: userToDelete._id,
      status: { $in: ['pendiente', 'en-progreso'] },
    }).populate('projectId', 'leader');

    let reassignedCount = 0;
    for (const task of tasksToReassign) {
      const projectId = task.projectId as any;
      const project = await Project.findById(projectId._id || projectId).select('leader');
      
      if (project && project.leader) {
        // Remover el usuario eliminado de los asignados
        task.assignees = task.assignees.filter(
          (assignee: any) => assignee.toString() !== userToDelete._id.toString()
        );
        
        // Agregar el líder si no está ya asignado
        const leaderId = project.leader.toString();
        if (!task.assignees.some((a: any) => a.toString() === leaderId)) {
          task.assignees.push(project.leader);
        }
        
        await task.save();
        reassignedCount++;
      }
    }

    // Remover el usuario de los miembros de proyectos
    await Project.updateMany(
      { members: userToDelete._id },
      { $pull: { members: userToDelete._id } }
    );

    // Si el usuario es líder de algún proyecto, no se puede eliminar
    const projectsAsLeader = await Project.find({ leader: userToDelete._id });
    if (projectsAsLeader.length > 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: `No se puede eliminar el usuario porque es líder de ${projectsAsLeader.length} proyecto(s). Primero debe asignar otro líder a esos proyectos.`,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Eliminar el usuario
    await User.findByIdAndDelete(id);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Usuario eliminado correctamente. ${reassignedCount} tarea(s) reasignada(s) al líder del proyecto.`,
        reassignedTasks: reassignedCount,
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
    const { name, email, password, role } = body;

    const userToUpdate = await User.findById(id);

    if (!userToUpdate) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Usuario no encontrado',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validar permisos
    if (user.role === 'desarrollador') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No tienes permisos para editar usuarios',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Líder solo puede editar desarrolladores
    if (user.role === 'lider' && userToUpdate.role !== 'desarrollador') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Los líderes solo pueden editar desarrolladores',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validar que no se cambie el rol a administrador si el usuario actual no es administrador
    if (role && role === 'administrador' && user.role !== 'administrador') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Solo los administradores pueden asignar el rol de administrador',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Validar que no se cambie el rol a líder si el usuario actual no es administrador
    if (role && role === 'lider' && user.role !== 'administrador') {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Solo los administradores pueden asignar el rol de líder',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Actualizar campos
    if (name) {
      userToUpdate.name = name.trim();
    }

    if (email && email !== userToUpdate.email) {
      // Verificar que el nuevo email no esté en uso
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser && existingUser._id.toString() !== id) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'El email ya está en uso por otro usuario',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      userToUpdate.email = email.toLowerCase().trim();
    }

    if (password && password.trim()) {
      if (password.length < 6) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'La contraseña debe tener al menos 6 caracteres',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      userToUpdate.password = await bcrypt.hash(password, 10);
    }

    if (role) {
      const validRoles = ['administrador', 'lider', 'desarrollador'];
      if (!validRoles.includes(role)) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Rol inválido',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      userToUpdate.role = role;
    }

    await userToUpdate.save();

    // Obtener usuario actualizado sin password
    const updatedUser = await User.findById(id).select('-password');

    return new Response(
      JSON.stringify({
        success: true,
        user: updatedUser,
        message: 'Usuario actualizado correctamente',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error al actualizar usuario:', error);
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
        message: error.message || 'Error al actualizar usuario',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
