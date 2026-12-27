import { Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import welcomeHero from '@/assets/images/onboarding/welcome-hero.webp';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui';
import { useApp } from '@/context/appContext';
import { continueAsGuest } from '@/services/auth';
import { cn } from '@/utils/cx';

/** 01 · Splash — brand screen, then routes to welcome or home. */
export function SplashPage() {
  const navigate = useNavigate();
  const { signedIn, guest, onboarded } = useApp();
  useEffect(() => {
    const t = setTimeout(() => {
      // Favourites onboarding hidden for now; go straight to profile setup.
      // if (signedIn && !onboarded) navigate('/onboarding/favourites', { replace: true });
      if (signedIn && !onboarded) navigate('/onboarding/profile', { replace: true });
      else navigate(signedIn || guest ? '/home' : '/welcome', { replace: true });
    }, 1400);
    return () => clearTimeout(t);
  }, [navigate, signedIn, guest, onboarded]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-brand px-10 text-center text-white">
      <Logo height={56} className="animate-pop-in text-white" />
      <p className="max-w-[280px] animate-fade-in text-16 text-white/80">
        Seamless Dine-In Experience Like A Regular, Everywhere.
      </p>
    </div>
  );
}

const SLIDES = [
  {
    title: 'Welcome to Quavio',
    body: 'Scan. Order. Enjoy. The smartest way to dine at your favourite restaurants.',
  },
  {
    title: 'Your table, your tab',
    body: 'Order together with friends on a Group Tab, split the bill and earn rewards as you dine.',
  },
];

const PILLS = [
  { label: 'Premium Dining', dot: 'bg-veg', className: 'top-[26%] left-6' },
  { label: 'Authentic Flavours', icon: true, className: 'top-[35%] right-12' },
  { label: '500+ Restaurants', dot: 'bg-danger', className: 'top-[41%] left-12' },
];

/** 02 · Welcome — full-bleed hero with two short slides. */
export function WelcomePage() {
  const navigate = useNavigate();
  const { refreshSession } = useApp();
  const [slide, setSlide] = useState(0);
  const [skipping, setSkipping] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSlide((s) => (s + 1) % SLIDES.length), 5000);
    return () => clearTimeout(t);
  }, [slide]);

  const skip = async () => {
    setSkipping(true);
    await continueAsGuest();
    await refreshSession();
    // Permissions onboarding hidden for now; go straight to home.
    // navigate('/permissions/location?guest=1', { replace: true });
    navigate('/home', { replace: true });
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-brand-deep text-white">
      <img src={welcomeHero} alt="" className="absolute inset-0 size-full object-cover" />
      <div
        className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 via-40% to-[#062018]"
        aria-hidden
      />
      {PILLS.map((p) => (
        <span
          key={p.label}
          className={cn(
            'absolute flex h-7 items-center gap-1.5 rounded-full border border-white/40 bg-white/20 px-3 text-12 font-medium backdrop-blur-md',
            p.className,
          )}
        >
          {p.icon ? (
            <Star size={12} className="fill-gold text-gold" aria-hidden />
          ) : (
            <span className={cn('size-2 rounded-full ring-2 ring-white/60', p.dot)} aria-hidden />
          )}
          {p.label}
        </span>
      ))}
      <div className="relative mt-auto flex flex-col gap-4 px-8 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div key={slide} className="flex animate-fade-in flex-col gap-3">
          <h1 className="text-40 leading-[46px] font-bold">{SLIDES[slide].title}</h1>
          <p className="text-16 text-white/80">{SLIDES[slide].body}</p>
        </div>
        <div className="my-4 flex justify-center gap-1.5" role="tablist" aria-label="Slides">
          {SLIDES.map((s, i) => (
            <button
              key={s.title}
              type="button"
              role="tab"
              aria-selected={slide === i}
              aria-label={`Slide ${i + 1}`}
              onClick={() => setSlide(i)}
              className={cn(
                'h-1.5 rounded-full transition-all',
                slide === i ? 'w-6 bg-white' : 'w-1.5 bg-white/50',
              )}
            />
          ))}
        </div>
        <Button block size="md" to="/login">
          Get Started
        </Button>
        <button
          type="button"
          onClick={skip}
          disabled={skipping}
          className="h-10 text-16 text-white/80 hover:text-white"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
