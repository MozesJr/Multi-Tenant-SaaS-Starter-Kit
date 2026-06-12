import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateTenantDto } from './create-tenant.dto';

// slug tidak boleh diubah setelah create (stabilitas URL/identitas tenant)
export class UpdateTenantDto extends PartialType(OmitType(CreateTenantDto, ['slug'] as const)) { }