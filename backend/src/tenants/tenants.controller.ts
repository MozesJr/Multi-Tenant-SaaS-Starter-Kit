import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Param,
    Body,
    UseGuards,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { TenantsService } from './tenants.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser, AuthenticatedUser } from '@common/decorators/current-user.decorator';
import { TenantRole } from '@prisma/client';

@Controller({ path: 'tenants', version: '1' })
export class TenantsController {
    constructor(private readonly tenantsService: TenantsService) { }

    // ─────────────────────────────────────────
    // POST /api/v1/tenants — create new tenant (creator jadi ADMIN)
    // ─────────────────────────────────────────
    @Post()
    @HttpCode(HttpStatus.CREATED)
    async create(@Body() dto: CreateTenantDto, @CurrentUser() user: AuthenticatedUser) {
        return this.tenantsService.create(dto, user.sub);
    }

    // ─────────────────────────────────────────
    // GET /api/v1/tenants — list tenant milik user
    // ─────────────────────────────────────────
    @Get()
    async findAll(@CurrentUser() user: AuthenticatedUser) {
        return this.tenantsService.findAllForUser(user.sub, user.global_role === 'SUPERADMIN');
    }

    // ─────────────────────────────────────────
    // POST /api/v1/tenants/accept-invite — terima invite (public, pakai token)
    // ─────────────────────────────────────────
    @Public()
    @Post('accept-invite')
    @HttpCode(HttpStatus.OK)
    async acceptInvite(@Body() dto: AcceptInviteDto) {
        return this.tenantsService.acceptInvite(dto);
    }

    // ─────────────────────────────────────────
    // GET /api/v1/tenants/:tenantId — detail tenant
    // Semua role bisa lihat (ADMIN + MEMBER)
    // ─────────────────────────────────────────
    @UseGuards(RolesGuard)
    @Roles(TenantRole.ADMIN, TenantRole.MEMBER)
    @Get(':tenantId')
    async findOne(@Param('tenantId') tenantId: string) {
        return this.tenantsService.findOne(tenantId);
    }

    // ─────────────────────────────────────────
    // PATCH /api/v1/tenants/:tenantId — update tenant (ADMIN only)
    // ─────────────────────────────────────────
    @UseGuards(RolesGuard)
    @Roles(TenantRole.ADMIN)
    @Patch(':tenantId')
    async update(@Param('tenantId') tenantId: string, @Body() dto: UpdateTenantDto) {
        return this.tenantsService.update(tenantId, dto);
    }

    // ─────────────────────────────────────────
    // DELETE /api/v1/tenants/:tenantId — hapus tenant (ADMIN only)
    // ─────────────────────────────────────────
    @UseGuards(RolesGuard)
    @Roles(TenantRole.ADMIN)
    @Delete(':tenantId')
    @HttpCode(HttpStatus.OK)
    async remove(@Param('tenantId') tenantId: string) {
        return this.tenantsService.remove(tenantId);
    }

    // ─────────────────────────────────────────
    // GET /api/v1/tenants/:tenantId/members — list members
    // ─────────────────────────────────────────
    @UseGuards(RolesGuard)
    @Roles(TenantRole.ADMIN, TenantRole.MEMBER)
    @Get(':tenantId/members')
    async getMembers(@Param('tenantId') tenantId: string) {
        return this.tenantsService.getMembers(tenantId);
    }

    // ─────────────────────────────────────────
    // POST /api/v1/tenants/:tenantId/members/invite — invite member (ADMIN only)
    // ─────────────────────────────────────────
    @UseGuards(RolesGuard)
    @Roles(TenantRole.ADMIN)
    @Post(':tenantId/members/invite')
    @HttpCode(HttpStatus.CREATED)
    async inviteMember(
        @Param('tenantId') tenantId: string,
        @Body() dto: InviteMemberDto,
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.tenantsService.inviteMember(tenantId, dto, user.sub);
    }

    // ─────────────────────────────────────────
    // PATCH /api/v1/tenants/:tenantId/members/:memberId — update role member (ADMIN only)
    // ─────────────────────────────────────────
    @UseGuards(RolesGuard)
    @Roles(TenantRole.ADMIN)
    @Patch(':tenantId/members/:memberId')
    async updateMember(
        @Param('tenantId') tenantId: string,
        @Param('memberId') memberId: string,
        @Body() dto: UpdateMemberDto,
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.tenantsService.updateMember(tenantId, memberId, dto, user.sub);
    }

    // ─────────────────────────────────────────
    // DELETE /api/v1/tenants/:tenantId/members/:memberId — hapus member (ADMIN only)
    // ─────────────────────────────────────────
    @UseGuards(RolesGuard)
    @Roles(TenantRole.ADMIN)
    @Delete(':tenantId/members/:memberId')
    @HttpCode(HttpStatus.OK)
    async removeMember(
        @Param('tenantId') tenantId: string,
        @Param('memberId') memberId: string,
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.tenantsService.removeMember(tenantId, memberId, user.sub);
    }
}