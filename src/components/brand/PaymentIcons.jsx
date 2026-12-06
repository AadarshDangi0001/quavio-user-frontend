import cred from '@/assets/images/payments/cred.png';
import gpay from '@/assets/images/payments/gpay.svg';
import paytm from '@/assets/images/payments/paytm.png';
import phonepe from '@/assets/images/payments/phonepe.png';
import upi from '@/assets/images/payments/upi.png';
import { cn } from '@/utils/cx';

const SRC = { gpay, phonepe, paytm, cred, upi };
const NAMES = { gpay: 'Google Pay', phonepe: 'PhonePe', paytm: 'Paytm', cred: 'CRED', upi: 'UPI' };

/** UPI app logos used on the bill and payment screens. */
export function PayLogo({ app, size = 24, className }) {
  return (
    <img
      src={SRC[app]}
      alt={NAMES[app]}
      width={size}
      height={size}
      className={cn('shrink-0 object-contain', className)}
    />
  );
}

/** "GPAY · PHONEPE · CRED" mini pills under "UPI / Online". */
export function UpiApps({ apps = ['gpay', 'phonepe', 'cred'], className }) {
  return (
    <span className={cn('flex flex-wrap gap-2', className)}>
      {apps.map((a) => (
        <span
          key={a}
          className="inline-flex h-[18px] items-center gap-1 rounded-4 bg-sand px-1.5 text-[9px] font-bold tracking-wide text-ink-1"
        >
          <PayLogo app={a} size={11} />
          {a === 'gpay' ? 'GPAY' : NAMES[a].toUpperCase()}
        </span>
      ))}
    </span>
  );
}
