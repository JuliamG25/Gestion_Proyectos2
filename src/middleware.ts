import type { MiddlewareHandler } from 'astro';
import jwt from 'jsonwebtoken';
import { config } from './lib/config/env';
import { connectDB } from './lib/config/database';
import { User } from './lib/models/User';

export const onRequest: MiddlewareHandler = async (context, next) => {
  // Solo aplicar a rutas del dashboard
  if (!context.url.pathname.startsWith('/dashboard')) {
    return next();
  }

  // Verificar acceso a la página de usuarios
  if (context.url.pathname === '/dashboard/usuarios') {
    try {
      await connectDB();
      
      // Obtener token de las cookies o headers
      const token = context.cookies.get('fesc-token')?.value || 
                    context.request.headers.get('authorization')?.replace('Bearer ', '');

      if (!token) {
        // Redirigir al login si no hay token
        return new Response(null, {
          status: 302,
          headers: {
            'Location': '/login',
          },
        });
      }

      // Verificar token
      let decoded: any;
      try {
        decoded = jwt.verify(token, config.jwt.secret);
      } catch (jwtError) {
        // Token inválido, redirigir al login
        return new Response(null, {
          status: 302,
          headers: {
            'Location': '/login',
          },
        });
      }

      // Obtener usuario de la base de datos para verificar rol actualizado
      const user = await User.findById(decoded.userId).select('role');
      
      if (!user) {
        return new Response(null, {
          status: 302,
          headers: {
            'Location': '/login',
          },
        });
      }

      // Verificar rol del usuario
      const userRole = user.role;

      // Si es desarrollador, redirigir al dashboard
      if (userRole === 'desarrollador') {
        return new Response(null, {
          status: 302,
          headers: {
            'Location': '/dashboard',
          },
        });
      }

      // Permitir acceso si es administrador o líder
      return next();
    } catch (error) {
      console.error('Error en middleware:', error);
      return new Response(null, {
        status: 302,
        headers: {
          'Location': '/login',
        },
      });
    }
  }

  // Para otras rutas del dashboard, continuar normalmente
  return next();
};
