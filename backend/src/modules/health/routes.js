import { Router } from 'express';
import { HttpError } from '../../shared/errors.js';
export function healthRoutes(db) {
 const router=Router();
 router.get('/live', (req,res)=>res.json({data:{status:'up'}}));
 router.get('/ready', async(req,res)=>{
   try { await db.$queryRaw`SELECT 1`; } catch { throw new HttpError(503,'DATABASE_UNAVAILABLE','Database is unavailable'); }
   res.json({data:{status:'ready',database:'connected'}});
 });
 return router;
}
