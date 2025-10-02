import { Router } from 'express';
import { register, login, me } from './auth.controller';
import { requireJwt } from '../middlewares/jwt';

export const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.get('/me', requireJwt, me);
