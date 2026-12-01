import { Router } from 'express';
import {
  cancelReservation,
  confirmReservation,
  createReservation,
  listReservationsByUser,
} from '../controllers/reservation.controller';
import { listResources } from '../controllers/resource.controller';
import { requireAuth, requireReservationOwner } from '../middleware/auth';
import { sanitize } from '../middleware/sanitize';

const router: Router = Router();

router.use(sanitize);

router.get('/resources', listResources);
router.post('/reservations', createReservation);
router.get('/reservations/user/:userId', listReservationsByUser);
router.patch('/reservations/:id/confirm', confirmReservation);
router.patch('/reservations/:id/cancel', requireAuth, requireReservationOwner, cancelReservation);

export default router;
