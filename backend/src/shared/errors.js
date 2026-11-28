export class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status=status; this.code=code; }
}
export function errorHandler(err, req, res, next) {
  if(res.headersSent) return next(err);
  const known=err instanceof HttpError;
  if(!known) console.error('Unhandled request error', req.id, err.name);
  res.status(known?err.status:500).json({error:{code:known?err.code:'INTERNAL_ERROR',message:known?err.message:'Unexpected server error',requestId:req.id}});
}
