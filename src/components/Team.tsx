import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Home, Info, X } from 'lucide-react';
import './team.css';

// Only the shared shoulder seams need tracing. The PNG supplies the outer edges.
const firstSeam = 'L399 0 L399 384 L282 497 Q306 531 332 559 L388 590 Q427 614 448 818';
const secondSeam = 'L652 0 L666 510 L569 550 Q551 555 548 606 L524 818';
const thirdSeam = 'L1020 0 L1075 481 L1187 519 Q1205 521 1214 550 Q1250 643 1282 818';
const members = [
  { name: 'Aritra Pal', bio: 'I enjoy building with the team at hackathons.', center: '16%', seam: firstSeam },
  { name: 'Ayan Kumar Mondal', bio: 'I like exploring new ideas through prototypes.', center: '36%', seam: secondSeam },
  { name: 'Arpan Biswas', bio: 'I bring the team together to build and test ideas.', center: '57%', seam: thirdSeam },
  { name: 'Aritra Adak', bio: 'I enjoy solving problems with my teammates.', center: '84%', seam: 'L1447 0 V818' },
];

const results = [
  { label: 'Wins', count: 5 },
  { label: 'Finalist', count: 6 },
  { label: 'Semifinalist', count: 2 },
];

const iconStyle = 'grid size-11 place-items-center rounded-full border border-white/20 bg-black/60 hover:text-acid-lime hover:border-acid-lime';

export function Team() {
  const stats = useRef<HTMLDialogElement>(null);
  const summary = useRef<HTMLElement>(null);
  const repeatTap = useRef(false);
  const [active, setActive] = useState<number | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const portrait = useRef<SVGSVGElement>(null);
  const member = active === null ? null : members[active];

  useLayoutEffect(() => {
    const element = summary.current;
    if (!element) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(element.querySelectorAll('h2, dl > div'), {
        yPercent: 60, rotation: 4, autoAlpha: 0, stagger: 0.065,
        duration: 0.85, ease: 'power4.out',
      });
    });
    return () => media.revert();
  }, [active]);

  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.timeline()
        .from(title.current!.children, {
          yPercent: 110, rotation: 6, stagger: 0.065, duration: 0.85, ease: 'power4.out',
        })
        .from(portrait.current, {
          y: '100vh', autoAlpha: 0, duration: 1.1, ease: 'power3.out',
          clearProps: 'transform,opacity,visibility',
        });
    });
    return () => media.revert();
  }, []);

  return (
    <section className="team" aria-label="Hackathon team" onKeyDown={event => {
      if (event.key === 'Escape') setActive(null);
    }}>
      <h1 ref={title} className="team-title font-display" aria-label="4 LOOPS">
        {Array.from('4LOOPS', (letter, index) => <span key={index}>{letter}</span>)}
      </h1>
      <header className="absolute inset-x-4 top-4 z-10 flex justify-between pointer-events-none sm:inset-x-6 sm:top-6 md:inset-x-12">
        <a href="#" aria-label="Home" className={iconStyle + ' pointer-events-auto'}>
          <Home size={19} aria-hidden="true" />
        </a>
        <button className={iconStyle + ' team-info pointer-events-auto'} aria-label="Show hackathon results"
          aria-haspopup="dialog" title="Hackathon results" onClick={() => {
            setActive(null);
            stats.current?.showModal();
          }}>
          <Info size={21} aria-hidden="true" />
        </button>
      </header>
      <dialog ref={stats} aria-labelledby="results-title"
        className="m-auto w-full max-w-none bg-transparent text-white backdrop:bg-[#030410]/80 backdrop:backdrop-blur-md"
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}>
        <button className={iconStyle + ' fixed right-4 top-4 sm:right-6 sm:top-6 md:right-12'}
          aria-label="Close results" onClick={() => stats.current?.close()}>
          <X size={21} aria-hidden="true" />
        </button>
        <div className="mx-auto max-w-5xl px-4 py-12 text-center">
          <p className="font-mono tracking-widest text-acid-lime">4 LOOPS</p>
          <h2 id="results-title" className="mt-3 font-display text-3xl uppercase sm:text-6xl">Hackathon results</h2>
          <dl className="mt-10 grid grid-cols-3 divide-x divide-white/25">
            {results.map(({ label, count }) => (
              <div key={label} className="flex flex-col-reverse gap-3">
                <dt className="font-mono text-xs uppercase sm:text-lg">{label}</dt>
                <dd className="font-display text-6xl text-acid-lime sm:text-9xl">{count}</dd>
              </div>
            ))}
          </dl>
        </div>
      </dialog>
      <svg ref={portrait} className="team-stage" viewBox="0 0 1447 818" aria-label="4 Loops team members">
        <defs>
          <image id="portrait" href="/four-loops.png" width="1447" height="818" />
          {members.map(({ seam }, index) => (
            <clipPath key={index} id={`person-${index}`}>
              <path clipRule="evenodd" d={`M0 0 ${seam} H0 Z M0 0 ${members[index - 1]?.seam ?? 'V818'} H0 Z`} />
            </clipPath>
          ))}
        </defs>
        <use href="#portrait" style={{ filter: 'grayscale(1)' }} pointerEvents="none" />
        {members.map(({ name }, index) => (
          <use key={name} href="#portrait" clipPath={`url(#person-${index})`}
            opacity={active === index ? 1 : 0}
            role="button" tabIndex={0} aria-label={name} aria-pressed={active === index}
            className="team-target"
            onPointerEnter={event => {
              if (event.pointerType === 'mouse') setActive(index);
            }}
            onPointerLeave={event => {
              if (event.pointerType === 'mouse') setActive(null);
            }}
            onPointerDown={event => {
              // Capture the selection before touch focus can change it.
              repeatTap.current = event.pointerType === 'touch' && active === index;
            }}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
            onClick={event => {
              setActive(event.detail > 0 && repeatTap.current ? null : index);
              repeatTap.current = false;
            }}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') setActive(index);
            }}
          />
        ))}
      </svg>
      {!member && (
        <section ref={summary} className="team-mobile-summary" aria-label="Hackathon record">
          <h2 className="font-mono text-xs uppercase tracking-[.22em] text-white/80">Hackathon team</h2>
          <dl className="grid w-full grid-cols-3 divide-x divide-white/20">
            {results.map(({ label, count }) => (
              <div key={label} className="flex flex-col-reverse gap-2">
                <dt className="font-mono text-[10px] uppercase">{label}</dt>
                <dd className="font-display text-acid-lime text-[clamp(2.5rem,8dvh,5rem)] leading-none">{count}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <div aria-live="polite" className="team-details" style={{ left: member?.center }}>
        {member && <>
          <strong className="font-display text-2xl uppercase">{member.name}</strong>
          <p className="font-mono uppercase text-acid-lime text-xs">CSE undergrad · AI/ML engineering</p>
          <p className="text-xs">{member.bio}</p>
        </>}
      </div>
    </section>
  );
}
