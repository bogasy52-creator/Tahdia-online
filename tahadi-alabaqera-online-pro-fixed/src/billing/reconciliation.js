// Only the server-side invoice lookup supplies amounts. Callbacks are wake-up signals.
export function matchesIdentity(order,invoice){
 return Boolean(invoice&&invoice.id===order.invoiceId&&invoice.currency==='SAR'&&invoice.amount===order.amount&&
  invoice.metadata?.tahdia_order===order.id&&invoice.metadata?.tahdia_user===order.username&&invoice.metadata?.tahdia_item===order.item);
}

export function settlement(order,invoice){
 if(!matchesIdentity(order,invoice)||!['paid','refunded'].includes(invoice.status)||!Array.isArray(invoice.payments))return null;
 const candidates=invoice.payments.filter(p=>p&&p.invoice_id===order.invoiceId&&p.currency==='SAR'&&p.amount===order.amount&&
  (!order.paymentId||p.id===order.paymentId)&&
  (p.status==='paid'||p.status==='captured'&&p.captured===order.amount||p.status==='refunded'));
 if(candidates.length!==1)return null;
 const p=candidates[0];
 if(!Number.isSafeInteger(p.refunded)||p.refunded<0||p.refunded>order.amount)return null;
 if((p.status==='refunded'||invoice.status==='refunded')&&!p.refunded)return null;
 return {paymentId:typeof p.id==='string'?p.id:null,refunded:p.refunded};
}

export const reviewPrefix='invoice-review:';
const times=[15*60000,6*3600000,86400000,7*86400000,30*86400000];
export async function armReview(db,at){
 const alarm=await db.getAlarm?.();
 if(!alarm||alarm<=Date.now()||alarm>at)await db.setAlarm?.(at);
}
export async function scheduleReview(tx,order,now){
 if(order.status==='refunded')return;
 const start=order.paidAt||order.refundedAt;
 const next=times.map(ms=>start+ms).find(at=>at>now);
 if(!next)return;
 await tx.put({'billing:watch':true,[reviewPrefix+String(next).padStart(13,'0')+':'+order.id]:order.id});
 await armReview(tx,next);
}
