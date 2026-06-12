import {
    CanActivate,
    ExecutionContext,
    Injectable,
    ForbiddenException,
    NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ROLES_KEY } from '@common/decorators/roles.decorator';
import { PERMISSIONS_KEY } from '@common/decorators/permissions.decorator';
import { AuthenticatedUser } from '@common/decorators/current-user.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly prisma: PrismaService,
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const requiredRoles = this.reflector.getAllAndOverride<TenantRole[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        // Kalau tidak ada @Roles() atau @RequirePermissions(), lolos (cuma butuh JWT auth)
        if (!requiredRoles?.length && !requiredPermissions?.length) {
            return true;
        }

        const request = context.switchToHttp().getRequest();
        const user: AuthenticatedUser = request.user;
        const tenantId = request.params?.tenantId;

        if (!tenantId) {
            throw new NotFoundException('Tenant ID tidak ditemukan di route');
        }

        // Superadmin platform-level — selalu lolos
        if (user.global_role === 'SUPERADMIN') {
            return true;
        }

        const member = await this.prisma.tenantMember.findUnique({
            where: {
                tenant_id_user_id: {
                    tenant_id: tenantId,
                    user_id: user.sub,
                },
            },
            include: {
                custom_role: {
                    include: {
                        permissions: { include: { permission: true } },
                    },
                },
            },
        });

        if (!member) {
            throw new ForbiddenException('Anda bukan anggota tenant ini');
        }

        // Attach membership ke request — bisa dipakai controller/service
        request.tenantMember = member;

        // ─────────────────────────────────────────
        // Check base role (ADMIN/MEMBER)
        // ─────────────────────────────────────────
        if (requiredRoles?.length) {
            const hasRole = requiredRoles.includes(member.role);
            if (!hasRole) {
                throw new ForbiddenException('Anda tidak memiliki akses untuk aksi ini');
            }
        }

        // ─────────────────────────────────────────
        // Check granular permissions (via custom_role)
        // ─────────────────────────────────────────
        if (requiredPermissions?.length) {
            // ADMIN selalu punya semua permission
            if (member.role === TenantRole.ADMIN) {
                return true;
            }

            const memberPermissions = new Set(
                member.custom_role?.permissions.map((rp) => rp.permission.slug) ?? [],
            );

            const hasAllPermissions = requiredPermissions.every((perm) =>
                memberPermissions.has(perm),
            );

            if (!hasAllPermissions) {
                throw new ForbiddenException('Anda tidak memiliki permission untuk aksi ini');
            }
        }

        return true;
    }
}