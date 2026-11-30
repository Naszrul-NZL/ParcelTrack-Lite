import type { Role } from '@/shared/constants';

export const ROLE_LANDING: Record<Role, string> = { SELLER: '/seller/parcels', RIDER: '/rider/parcels', ADMIN: '/admin/dashboard' };
export const ROLE_LABEL: Record<Role, string> = { SELLER: 'Seller', RIDER: 'Rider', ADMIN: 'Admin' };
