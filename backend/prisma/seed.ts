import { PrismaClient, GlobalRole, TenantRole, TenantStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ─────────────────────────────────────────
// Default Permission Catalog
// ─────────────────────────────────────────
const PERMISSIONS = [
    // Users
    { slug: 'users:read', group: 'users', description: 'View members' },
    { slug: 'users:invite', group: 'users', description: 'Invite new members' },
    { slug: 'users:update', group: 'users', description: 'Update member roles' },
    { slug: 'users:remove', group: 'users', description: 'Remove members' },

    // Tenant
    { slug: 'tenant:read', group: 'tenant', description: 'View tenant settings' },
    { slug: 'tenant:update', group: 'tenant', description: 'Update tenant settings' },

    // Roles
    { slug: 'roles:read', group: 'roles', description: 'View custom roles' },
    { slug: 'roles:manage', group: 'roles', description: 'Create/edit/delete custom roles' },

    // Billing (example)
    { slug: 'billing:read', group: 'billing', description: 'View billing info' },
    { slug: 'billing:manage', group: 'billing', description: 'Manage subscription & payment' },
];

async function main() {
    console.log('🌱 Seeding database...');

    // ─────────────────────────────────────────
    // 1. Seed Permission Catalog
    // ─────────────────────────────────────────
    for (const perm of PERMISSIONS) {
        await prisma.permission.upsert({
            where: { slug: perm.slug },
            update: {},
            create: perm,
        });
    }
    console.log(`✅ ${PERMISSIONS.length} permissions seeded`);

    // ─────────────────────────────────────────
    // 2. Create Superadmin (platform-level)
    // ─────────────────────────────────────────
    const superadminPassword = await bcrypt.hash('SuperAdmin123!', 10);
    const superadmin = await prisma.user.upsert({
        where: { email: 'superadmin@saas-starter.com' },
        update: {},
        create: {
            email: 'superadmin@saas-starter.com',
            password_hash: superadminPassword,
            full_name: 'Super Admin',
            global_role: GlobalRole.SUPERADMIN,
            email_verified_at: new Date(),
        },
    });
    console.log(`✅ Superadmin created: ${superadmin.email}`);

    // ─────────────────────────────────────────
    // 3. Create Demo Tenant
    // ─────────────────────────────────────────
    const demoTenant = await prisma.tenant.upsert({
        where: { slug: 'demo-company' },
        update: {},
        create: {
            name: 'Demo Company',
            slug: 'demo-company',
            status: TenantStatus.ACTIVE,
        },
    });
    console.log(`✅ Tenant created: ${demoTenant.name} (${demoTenant.slug})`);

    // ─────────────────────────────────────────
    // 4. Create Custom Role "Finance Manager" + attach permissions
    // ─────────────────────────────────────────
    const financeRole = await prisma.role.upsert({
        where: {
            tenant_id_slug: {
                tenant_id: demoTenant.id,
                slug: 'finance-manager',
            },
        },
        update: {},
        create: {
            tenant_id: demoTenant.id,
            name: 'Finance Manager',
            slug: 'finance-manager',
        },
    });

    const billingPermissions = await prisma.permission.findMany({
        where: { group: 'billing' },
    });

    for (const perm of billingPermissions) {
        await prisma.rolePermission.upsert({
            where: {
                role_id_permission_id: {
                    role_id: financeRole.id,
                    permission_id: perm.id,
                },
            },
            update: {},
            create: {
                role_id: financeRole.id,
                permission_id: perm.id,
            },
        });
    }
    console.log(`✅ Custom role "Finance Manager" created with billing permissions`);

    // ─────────────────────────────────────────
    // 5. Create Tenant Admin User
    // ─────────────────────────────────────────
    const adminPassword = await bcrypt.hash('Admin123!', 10);
    const tenantAdmin = await prisma.user.upsert({
        where: { email: 'admin@demo-company.com' },
        update: {},
        create: {
            email: 'admin@demo-company.com',
            password_hash: adminPassword,
            full_name: 'Tenant Admin',
            global_role: GlobalRole.USER,
            email_verified_at: new Date(),
        },
    });

    await prisma.tenantMember.upsert({
        where: {
            tenant_id_user_id: {
                tenant_id: demoTenant.id,
                user_id: tenantAdmin.id,
            },
        },
        update: {},
        create: {
            tenant_id: demoTenant.id,
            user_id: tenantAdmin.id,
            role: TenantRole.ADMIN,
        },
    });
    console.log(`✅ Tenant admin created: ${tenantAdmin.email}`);

    // ─────────────────────────────────────────
    // 6. Create Member User (with custom role)
    // ─────────────────────────────────────────
    const memberPassword = await bcrypt.hash('Member123!', 10);
    const member = await prisma.user.upsert({
        where: { email: 'member@demo-company.com' },
        update: {},
        create: {
            email: 'member@demo-company.com',
            password_hash: memberPassword,
            full_name: 'Demo Member',
            global_role: GlobalRole.USER,
            email_verified_at: new Date(),
        },
    });

    await prisma.tenantMember.upsert({
        where: {
            tenant_id_user_id: {
                tenant_id: demoTenant.id,
                user_id: member.id,
            },
        },
        update: {},
        create: {
            tenant_id: demoTenant.id,
            user_id: member.id,
            role: TenantRole.MEMBER,
            custom_role_id: financeRole.id,
        },
    });
    console.log(`✅ Member created: ${member.email} (with Finance Manager role)`);

    console.log('');
    console.log('🎉 Seeding completed!');
    console.log('');
    console.log('Login credentials:');
    console.log('  Superadmin  : superadmin@saas-starter.com / SuperAdmin123!');
    console.log('  Tenant Admin: admin@demo-company.com / Admin123!');
    console.log('  Member      : member@demo-company.com / Member123!');
}

main()
    .catch((e) => {
        console.error('❌ Seeding failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });