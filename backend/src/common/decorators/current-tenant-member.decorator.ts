import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { TenantMember, Role, RolePermission, Permission } from '@prisma/client';

export type TenantMemberWithRole = TenantMember & {
    custom_role:
    | (Role & { permissions: (RolePermission & { permission: Permission })[] })
    | null;
};

export const CurrentTenantMember = createParamDecorator(
    (data: unknown, ctx: ExecutionContext): TenantMemberWithRole => {
        const request = ctx.switchToHttp().getRequest();
        return request.tenantMember;
    },
);