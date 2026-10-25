import { Injectable } from '@nestjs/common';
import type { IAuthRepository } from '@modules/auth/interfaces/auth.repository.interface';

@Injectable()
export class AuthRepository implements IAuthRepository {}
