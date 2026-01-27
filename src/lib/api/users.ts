import { apiClient } from './client';
import type { User } from '../types';

export interface UsersResponse {
  users: any[];
}

const transformUser = (user: any): User => ({
  id: user._id || user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
});

export interface SingleUserResponse {
  user: any;
}

export const usersApi = {
  async getAll(filters?: { role?: string }): Promise<User[]> {
    const params = new URLSearchParams();
    if (filters?.role) params.append('role', filters.role);
    
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get<UsersResponse>(`/api/users${query}`);
    
    if (!response.success || !response.data) {
      throw new Error(response.message || 'Error al obtener usuarios');
    }

    return response.data.users.map(transformUser);
  },

  async create(data: {
    name: string
    email: string
    password: string
    role: 'administrador' | 'lider' | 'desarrollador'
  }): Promise<User> {
    const response = await apiClient.post<SingleUserResponse>('/api/users', {
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role,
    })
    
    if (!response.success || !response.user) {
      throw new Error(response.message || 'Error al crear usuario');
    }

    return transformUser(response.user)
  },

  async update(id: string, data: {
    name?: string
    email?: string
    password?: string
    role?: 'administrador' | 'lider' | 'desarrollador'
  }): Promise<User> {
    const response = await apiClient.put<SingleUserResponse>(`/api/users/${id}`, data)
    
    if (!response.success || !response.user) {
      throw new Error(response.message || 'Error al actualizar usuario');
    }

    return transformUser(response.user)
  },

  async delete(id: string): Promise<void> {
    const response = await apiClient.delete(`/api/users/${id}`)
    
    if (!response.success) {
      throw new Error(response.message || 'Error al eliminar usuario')
    }
  },
};
