import {
    Injectable,
    ConflictException,
    NotFoundException,
    BadRequestException,
    ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { InviteStatus, TenantRole, TenantStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { InviteMemberDto } from './dto/invite-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { AcceptInviteDto } from './dto/accept-invite.dto';

@Injectable()
export class TenantsService {
    constructor(private readonly prisma: PrismaService) { }

    // ─────────────────────────────────────────
    // Create Tenant — creator otomatis jadi ADMIN
    // ─────────────────────────────────────────
    async create(dto: CreateTenantDto, userId: string) {
        const existingSlug = await this.prisma.tenant.findUnique({
            where: { slug: dto.slug },
        });

        if (existingSlug) {
            throw new ConflictException('Slug tenant sudah digunakan');
        }

        const tenant = await this.prisma.tenant.create({
            data: {
                name: dto.name,
                slug: dto.slug,
                logo_url: dto.logo_url,
                status: TenantStatus.TRIAL,
                members: {
                    create: {
                        user_id: userId,
                        role: TenantRole.ADMIN,
                        invite_status: InviteStatus.ACCEPTED,
                    },
                },
            },
            include: { members: true },
        });

        return tenant;
    }

    // ─────────────────────────────────────────
    // List Tenants — user hanya lihat tenant miliknya (kecuali superadmin)
    // ─────────────────────────────────────────
    async findAllForUser(userId: string, isSuperadmin: boolean) {
        if (isSuperadmin) {
            return this.prisma.tenant.findMany({
                orderBy: { created_at: 'desc' },
            });
        }

        const memberships = await this.prisma.tenantMember.findMany({
            where: { user_id: userId, invite_status: InviteStatus.ACCEPTED },
            include: { tenant: true },
            orderBy: { created_at: 'desc' },
        });

        return memberships.map((m) => ({ ...m.tenant, my_role: m.role }));
    }

    // ─────────────────────────────────────────
    // Get Tenant Detail
    // ─────────────────────────────────────────
    async findOne(tenantId: string) {
        const tenant = await this.prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                _count: { select: { members: true } },
            },
        });

        if (!tenant) {
            throw new NotFoundException('Tenant tidak ditemukan');
        }

        return tenant;
    }

    // ─────────────────────────────────────────
    // Update Tenant
    // ─────────────────────────────────────────
    async update(tenantId: string, dto: UpdateTenantDto) {
        await this.findOne(tenantId); // validasi exist

        return this.prisma.tenant.update({
            where: { id: tenantId },
            data: dto,
        });
    }

    // ─────────────────────────────────────────
    // Delete Tenant (soft — set status SUSPENDED, atau hard delete)
    // ─────────────────────────────────────────
    async remove(tenantId: string) {
        await this.findOne(tenantId);

        // Hard delete — cascade ke members, roles, dll (via Prisma onDelete: Cascade)
        await this.prisma.tenant.delete({ where: { id: tenantId } });

        return { message: 'Tenant berhasil dihapus' };
    }

    // ─────────────────────────────────────────
    // List Members
    // ─────────────────────────────────────────
    async getMembers(tenantId: string) {
        return this.prisma.tenantMember.findMany({
            where: { tenant_id: tenantId },
            include: {
                user: {
                    select: { id: true, email: true, full_name: true, avatar_url: true, is_active: true },
                },
                custom_role: { select: { id: true, name: true, slug: true } },
            },
            orderBy: { created_at: 'asc' },
        });
    }

    // ─────────────────────────────────────────
    // Invite Member
    // ─────────────────────────────────────────
    async inviteMember(tenantId: string, dto: InviteMemberDto, invitedById: string) {
        const tenant = await this.findOne(tenantId);

        // Validasi custom_role_id jika diisi
        if (dto.custom_role_id) {
            const customRole = await this.prisma.role.findFirst({
                where: { id: dto.custom_role_id, tenant_id: tenantId },
            });
            if (!customRole) {
                throw new BadRequestException('Custom role tidak ditemukan di tenant ini');
            }
        }

        // Cek apakah user sudah ada di sistem
        let user = await this.prisma.user.findUnique({ where: { email: dto.email } });

        // Cek apakah sudah jadi member
        if (user) {
            const existingMember = await this.prisma.tenantMember.findUnique({
                where: { tenant_id_user_id: { tenant_id: tenantId, user_id: user.id } },
            });

            if (existingMember) {
                if (existingMember.invite_status === InviteStatus.ACCEPTED) {
                    throw new ConflictException('User sudah menjadi anggota tenant ini');
                }
                if (existingMember.invite_status === InviteStatus.PENDING) {
                    throw new ConflictException('Invite untuk user ini masih pending');
                }
            }
        }

        // Generate invite token
        const inviteToken = crypto.randomBytes(32).toString('hex');
        const inviteTokenHash = this.hashToken(inviteToken);

        // Jika user belum ada, buat placeholder user (inactive, tanpa password)
        if (!user) {
            user = await this.prisma.user.create({
                data: {
                    email: dto.email,
                    password_hash: await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10),
                    full_name: dto.email.split('@')[0],
                    is_active: false, // diaktifkan saat accept invite
                },
            });
        }

        const member = await this.prisma.tenantMember.upsert({
            where: { tenant_id_user_id: { tenant_id: tenantId, user_id: user.id } },
            update: {
                role: dto.role,
                custom_role_id: dto.custom_role_id,
                invite_status: InviteStatus.PENDING,
                invited_by_id: invitedById,
                invited_at: new Date(),
            },
            create: {
                tenant_id: tenantId,
                user_id: user.id,
                role: dto.role,
                custom_role_id: dto.custom_role_id,
                invite_status: InviteStatus.PENDING,
                invited_by_id: invitedById,
                invited_at: new Date(),
                joined_at: null,
            },
        });

        // Simpan token invite di tabel PasswordResetToken (reuse) dengan prefix khusus
        // Alternatif: buat tabel InviteToken sendiri. Untuk starter kit, kita pakai pendekatan sederhana:
        await this.prisma.passwordResetToken.create({
            data: {
                user_id: user.id,
                token_hash: `invite:${inviteTokenHash}`,
                expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7), // 7 hari
            },
        });

        // TODO: Kirim email invite via EmailService
        const inviteUrl = `${process.env.FRONTEND_URL}/accept-invite?token=${inviteToken}`;
        console.log(`📧 Invite link untuk ${dto.email} ke tenant "${tenant.name}": ${inviteUrl}`);

        return {
            message: `Invite berhasil dikirim ke ${dto.email}`,
            member_id: member.id,
        };
    }

    // ─────────────────────────────────────────
    // Accept Invite
    // ─────────────────────────────────────────
    async acceptInvite(dto: AcceptInviteDto) {
        const tokenHash = `invite:${this.hashToken(dto.token)}`;

        const inviteToken = await this.prisma.passwordResetToken.findUnique({
            where: { token_hash: tokenHash },
        });

        if (!inviteToken) {
            throw new BadRequestException('Token invite tidak valid');
        }

        if (inviteToken.used_at) {
            throw new BadRequestException('Token invite sudah digunakan');
        }

        if (inviteToken.expires_at < new Date()) {
            throw new BadRequestException('Token invite sudah expired');
        }

        const user = await this.prisma.user.findUnique({ where: { id: inviteToken.user_id } });
        if (!user) {
            throw new NotFoundException('User tidak ditemukan');
        }

        const member = await this.prisma.tenantMember.findFirst({
            where: { user_id: user.id, invite_status: InviteStatus.PENDING },
            include: { tenant: true },
        });

        if (!member) {
            throw new BadRequestException('Tidak ada invite pending untuk user ini');
        }

        // Jika user belum aktif (baru dibuat saat invite), wajib set password + nama
        const updateData: { password_hash?: string; full_name?: string; is_active: boolean } = {
            is_active: true,
        };

        if (!user.is_active) {
            if (!dto.password || !dto.full_name) {
                throw new BadRequestException('Password dan nama lengkap wajib diisi untuk akun baru');
            }
            updateData.password_hash = await bcrypt.hash(dto.password, 10);
            updateData.full_name = dto.full_name;
        }

        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: user.id },
                data: updateData,
            }),
            this.prisma.tenantMember.update({
                where: { id: member.id },
                data: { invite_status: InviteStatus.ACCEPTED, joined_at: new Date() },
            }),
            this.prisma.passwordResetToken.update({
                where: { id: inviteToken.id },
                data: { used_at: new Date() },
            }),
        ]);

        return {
            message: `Berhasil bergabung ke tenant "${member.tenant.name}"`,
            tenant_id: member.tenant_id,
        };
    }

    // ─────────────────────────────────────────
    // Update Member Role
    // ─────────────────────────────────────────
    async updateMember(tenantId: string, memberId: string, dto: UpdateMemberDto, requesterId: string) {
        const member = await this.prisma.tenantMember.findFirst({
            where: { id: memberId, tenant_id: tenantId },
        });

        if (!member) {
            throw new NotFoundException('Member tidak ditemukan');
        }

        // Cegah ADMIN menurunkan role dirinya sendiri jika dia satu-satunya ADMIN
        if (member.user_id === requesterId && dto.role && dto.role !== TenantRole.ADMIN) {
            const adminCount = await this.prisma.tenantMember.count({
                where: { tenant_id: tenantId, role: TenantRole.ADMIN },
            });
            if (adminCount <= 1) {
                throw new BadRequestException(
                    'Tidak bisa menurunkan role — Anda adalah satu-satunya admin',
                );
            }
        }

        if (dto.custom_role_id) {
            const customRole = await this.prisma.role.findFirst({
                where: { id: dto.custom_role_id, tenant_id: tenantId },
            });
            if (!customRole) {
                throw new BadRequestException('Custom role tidak ditemukan di tenant ini');
            }
        }

        return this.prisma.tenantMember.update({
            where: { id: memberId },
            data: {
                role: dto.role,
                custom_role_id: dto.custom_role_id,
            },
            include: {
                user: { select: { id: true, email: true, full_name: true } },
                custom_role: true,
            },
        });
    }

    // ─────────────────────────────────────────
    // Remove Member
    // ─────────────────────────────────────────
    async removeMember(tenantId: string, memberId: string, requesterId: string) {
        const member = await this.prisma.tenantMember.findFirst({
            where: { id: memberId, tenant_id: tenantId },
        });

        if (!member) {
            throw new NotFoundException('Member tidak ditemukan');
        }

        if (member.user_id === requesterId) {
            throw new ForbiddenException('Tidak bisa menghapus diri sendiri dari tenant');
        }

        // Cegah hapus ADMIN terakhir
        if (member.role === TenantRole.ADMIN) {
            const adminCount = await this.prisma.tenantMember.count({
                where: { tenant_id: tenantId, role: TenantRole.ADMIN },
            });
            if (adminCount <= 1) {
                throw new BadRequestException('Tidak bisa menghapus satu-satunya admin tenant');
            }
        }

        await this.prisma.tenantMember.delete({ where: { id: memberId } });

        return { message: 'Member berhasil dihapus dari tenant' };
    }

    // ─────────────────────────────────────────
    // Helper
    // ─────────────────────────────────────────
    private hashToken(token: string): string {
        return crypto.createHash('sha256').update(token).digest('hex');
    }
}