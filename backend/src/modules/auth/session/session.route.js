import { Router } from 'express';
import { logoutSessionController, refreshSessionController } from './session.controller.js';

export const sessionRouter = Router();

// No auth cookies is a valid anonymous state. The controller returns 204.
sessionRouter.post('/', refreshSessionController);
sessionRouter.delete('/', logoutSessionController);
