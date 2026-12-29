import { Router } from 'express';
import {
  createSystemRouter,
  type SystemRouterOptions,
} from '../modules/system/system.routes';

export type ApiRouterOptions = SystemRouterOptions;

export function createApiRouter(options: ApiRouterOptions = {}): Router {
  const apiRouter = Router();
  apiRouter.use('/', createSystemRouter(options));
  return apiRouter;
}

const apiRouter = createApiRouter();

export default apiRouter;
