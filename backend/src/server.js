import { env } from './config/env.js';
import { prisma } from './config/db.js';
import { createApp } from './app.js';
const server=createApp({db:prisma,origin:env.FRONTEND_ORIGIN}).listen(env.PORT, "127.0.0.1",()=>console.log(`API listening on ${env.PORT}`));
for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{server.close(async()=>{await prisma.$disconnect();process.exit(0);});});
