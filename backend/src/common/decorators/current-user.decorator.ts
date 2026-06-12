import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthenticatedUser {
    sub: string; // user id
    email: string;
    global_role: string;
}

export const CurrentUser = createParamDecorator(
    (data: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest();
        const user: AuthenticatedUser = request.user;
        return data ? user?.[data] : user;
    },
);