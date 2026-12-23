import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Github, Maximize, Trophy, X } from 'lucide-react';
import { gsap } from 'gsap';

export interface Project {
  title: string;
  category: string;
  desc: string;
  tech: string[];
  problem: string;
  solution: string;
  features: string[];
  stack: string[];
  link: string;
  media: string[];
  architecture: string;
  results: string;
  award?: string;
  demo?: string;
}

interface Props {
  project: Project;
  thumbnail: (url: string) => string;
  onClose: () => void;
  onExpand: (media: string[], index: number) => void;
  viewingImage: boolean;
}

const control = 'grid size-10 place-items-center rounded-full bg-black/65 text-white hover:text-acid-lime border border-white/20';

export function ProjectDetails({ project, onClose, onExpand, viewingImage, thumbnail }: Props) {
  const panel = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(project.title === 'Aero Atlas' ? 2 : 0);
  const [section, setSection] = useState('Overview');
  const { media, title, category, link } = project;
  const team = category.split(' — ')[1];
  const sections: Record<string, React.ReactNode> = {
    Overview: (
      <div className="space-y-5">
        <section>
          <h3 className="mb-1 font-display uppercase text-xl text-white">Problem</h3>
          <p>{project.problem}</p>
        </section>
        <section>
          <h3 className="mb-1 font-display uppercase text-xl text-white">Solution</h3>
          <p>{project.solution}</p>
        </section>
        <section>
          <h3 className="mb-2 font-display uppercase text-xl text-white">Key features</h3>
          <ul className="list-disc pl-5 space-y-1 marker:text-acid-lime">
            {project.features.map(feature => <li key={feature}>{feature}</li>)}
          </ul>
        </section>
      </div>
    ),
    Architecture: project.architecture,
    ...(team ? { Team: [team, category.split(' — ')[0]].join(' · ') } : {}),
    Results: project.results,
  };

  useLayoutEffect(() => {
    const previous = document.activeElement;
    const element = panel.current!;
    element.focus({ preventScroll: true });
    const mediaQuery = gsap.matchMedia();
    mediaQuery.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(element, { opacity: 0, x: 32, duration: 0.45, ease: 'power3.out' });
    });
    return () => {
      mediaQuery.revert();
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);

  const step = (offset: number) => setIndex(current => (current + offset + media.length) % media.length);

  return (
    <aside ref={panel} tabIndex={-1} aria-label={`${title} case study`}
      onKeyDown={event => {
        if (viewingImage) return;
        if (event.key === 'Escape') onClose();
        if (media.length < 2) return;
        if (event.key === 'ArrowLeft') step(-1);
        if (event.key === 'ArrowRight') step(1);
      }}
      className="fixed inset-0 z-50 xl:right-[42rem] overflow-y-auto overscroll-contain bg-[#10111d]/70 backdrop-blur-xl text-white outline-none border-r border-white/15">
      <div className="mx-auto max-w-5xl p-5 sm:p-9 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono uppercase text-xs tracking-wider text-acid-lime">{category}</p>
          <button className={control} onClick={onClose} aria-label="Close case study"><X size={18} /></button>
        </div>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 className="font-display uppercase text-4xl sm:text-6xl">{title}</h2>
          {project.award && <span className="flex items-center gap-2 text-acid-lime font-display uppercase text-lg"><Trophy size={20} /> {project.award}</span>}
        </div>
        {media.length > 0 && <div className="relative rounded-xl overflow-hidden border border-white/20 bg-black/40">
          <img className="w-full aspect-video object-contain" src={media[index]} alt={`${title} screenshot ${index + 1}`} />
          {media.length > 1 && <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 flex justify-between">
            <button className={control} aria-label="Previous image" onClick={() => step(-1)}><ChevronLeft /></button>
            <button className={control} aria-label="Next image" onClick={() => step(1)}><ChevronRight /></button>
          </div>}
          <button className="absolute bottom-2 right-2 rounded-lg bg-black/80 flex gap-3 items-center p-2 text-xs"
            aria-label="Expand gallery" onClick={() => onExpand(media, index)}>
            <Maximize size={15} /> {index + 1} / {media.length}
          </button>
        </div>}
        {media.length > 1 && <div className="flex gap-2 overflow-x-auto pb-2">
          {media.map((url, i) => (
            <button key={url} onClick={() => setIndex(i)} aria-pressed={index === i}
              className="w-1/5 shrink-0 rounded-lg border-2 border-transparent aria-pressed:border-acid-lime overflow-hidden">
              <img className="aspect-video w-full object-cover" src={url.startsWith('https://') ? url : thumbnail(url)} alt={`Show screenshot ${i + 1}`} />
            </button>
          ))}
        </div>}
        <div className="flex flex-wrap gap-x-5 border-b border-white/20">
          {Object.keys(sections).map(label => (
            <button key={label} aria-pressed={section === label} onClick={() => setSection(label)}
              className="font-mono uppercase py-3 text-xs border-b-2 border-transparent aria-pressed:text-acid-lime aria-pressed:border-acid-lime">{label}</button>
          ))}
        </div>
        <div aria-live="polite" className="text-sm leading-relaxed text-white/90">{sections[section]}</div>
        <section>
          <h3 className="mb-2 font-display uppercase text-xl">Tech stack</h3>
          <ul className="flex flex-wrap gap-2">
            {project.stack.map(tag => <li key={tag} className="rounded bg-white/10 px-3 py-1 font-mono text-xs">{tag}</li>)}
          </ul>
        </section>
        <div className="flex flex-wrap gap-3 font-display uppercase">
          <a href={link} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg bg-acid-lime text-black py-3 px-5"><Github size={17} /> GitHub</a>
          {project.demo && <a href={project.demo} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-white/40 py-3 px-5">Live demo <ExternalLink size={17} /></a>}
        </div>
      </div>
    </aside>
  );
}
