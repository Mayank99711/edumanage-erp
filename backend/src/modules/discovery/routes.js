import { Router } from 'express';
import { cloudStorage } from '../../shared/storage/cloudinary.js';
import { discoveryController } from './controllers/discovery.controller.js';
import { discoveryService } from './services/discovery.service.js';

export function discoveryRoutes(db) {
  const router = Router();
  const controller = discoveryController(discoveryService(db, cloudStorage));
  router.get('/taxonomy', controller.taxonomy);
  router.get('/institutes', controller.list);
  router.get('/institutes/:slug/logo', controller.logo);
  router.get('/institutes/:slug', controller.profile);
  return router;
}
