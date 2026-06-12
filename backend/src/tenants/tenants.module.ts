import { Module } from '@nestjs/common';
import { TenantsService } from './tenants.service';
import { TenantsController } from './tenants.controller';
import { RolesGuard } from './guards/roles.guard';

@Module({
    controllers: [TenantsController],
    providers: [TenantsService, RolesGuard],
    exports: [TenantsService],
})
export class TenantsModule { }