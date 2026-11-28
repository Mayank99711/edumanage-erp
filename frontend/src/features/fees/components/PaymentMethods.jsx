import { CreditCard, Banknote, Smartphone, Landmark } from "lucide-react";
import { availabilityMessage } from "../model/fee-format.js";

export function PaymentMethods({availability,admin,onRetry}){
 const online=availability?.enabled===true;
 return <section className="fee-methods" aria-label="Payment methods"><header><h2>{admin?'Payment availability':'How to pay your fees'}</h2><p>Only confirmed payments reduce your outstanding balance.</p></header><div className="fee-method-grid">
 <article><CreditCard size={22}/><h3>Online payment</h3><span className={online?'fee-method-ready':'fee-method-muted'}>{!availability?'Checking availability…':online?'Test checkout available':'Currently unavailable'}</span><p>{online?'Choose online payment on an outstanding installment, save your method, then start checkout. Use only Razorpay test payment details. No real money is collected.':availability?.reason==='UNREACHABLE'?'Unable to verify online payment availability. Try refreshing.':availabilityMessage[availability?.reason]||'Checking secure checkout availability.'}</p>{availability?.reason==='UNREACHABLE'&&<button className="at-secondary" onClick={onRetry}>Retry availability check</button>}</article>
 <article><Banknote size={22}/><h3>Cash</h3><p>Ask the institution accounts office whether cash is accepted. Bring your student reference and installment details; request an official receipt.</p></article>
 <article><Smartphone size={22}/><h3>UPI</h3><p>Use UPI in secure checkout if available, or obtain verified payment instructions from the accounts office. Keep the transaction reference.</p></article>
 <article><Landmark size={22}/><h3>Cheque / bank transfer</h3><p>Confirm the payee and accepted method with the accounts office. Cheque payments are recorded only after clearance; transfers after receipt is verified.</p></article>
 </div><p className="fee-method-note">Offline methods are subject to institution approval. Never send money to an unverified account or share card details, OTPs or banking passwords. {admin?'Use Collect only after funds are received.':'The accounts office records confirmed offline payments; you can view the receipt under Details.'}</p></section>
}
