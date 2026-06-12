import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
    HttpStatus,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface StandardResponse<T> {
    success: boolean;
    statusCode: number;
    message: string;
    data: T;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, StandardResponse<T>> {
    intercept(context: ExecutionContext, next: CallHandler): Observable<StandardResponse<T>> {
        const response = context.switchToHttp().getResponse();

        return next.handle().pipe(
            map((data) => ({
                success: true,
                statusCode: response.statusCode || HttpStatus.OK,
                message: data?.message ?? 'Success',
                data: data?.message ? this.stripMessage(data) : data,
            })),
        );
    }

    private stripMessage(data: Record<string, unknown>) {
        const { message, ...rest } = data;
        return Object.keys(rest).length > 0 ? rest : null;
    }
}