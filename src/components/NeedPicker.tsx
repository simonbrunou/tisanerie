import { useState } from 'react';
import { homePicks, type PreviewHerb } from '~/lib/homePicks';

interface Props {
  needs: { id: string; benefit: string; name: string; image?: string }[];
  herbs: PreviewHerb[];
  searchHref: string;
  discoverHref: string;
  labels: {
    choose: string;
    more: string;
    less: string;
    reset: string;
    submit: string;
    submitMany: string;
    picks: string;
    recommendations: string;
    all: string;
  };
}

const initialCount = 6;

export default function NeedPicker({ needs, herbs, searchHref, discoverHref, labels }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);
  const benefits = needs.filter(need => selected.includes(need.id)).map(need => need.benefit);
  const picks = homePicks(herbs, benefits);
  const params = new URLSearchParams(selected.map(id => ['need', id]));

  function toggle(id: string) {
    setSelected(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }

  return (
    <>
      <section id="needs" className="home-section">
        <div className="home-heading">
          <h2>{labels.choose}</h2>
          {needs.length > initialCount && (
            <button type="button" className="home-link" aria-expanded={expanded}
              aria-controls="need-list" onClick={() => setExpanded(!expanded)}>
              {expanded ? labels.less : labels.more}
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </button>
          )}
        </div>
        <div className="need-list" id="need-list">
          {needs.map(({ id, name, image }, index) => {
            const active = selected.includes(id);
            return (
              <button type="button" key={id} aria-pressed={active} onClick={() => toggle(id)}
                hidden={index >= initialCount && !active && !expanded}>
                {active && <span aria-hidden="true">✓</span>}
                {image && <img alt="" src={image} width="172" height="172" />}
                {name}
              </button>
            );
          })}
        </div>
        {selected.length > 0 && (
          <div className="need-actions">
            <button type="button" onClick={() => setSelected([])}>{labels.reset}</button>
            <a href={`${searchHref}?${params}`}>
              {selected.length === 1 ? labels.submit : labels.submitMany.replace('{count}', String(selected.length))}
              <span aria-hidden="true">→</span>
            </a>
          </div>
        )}
      </section>
      <section className="home-section">
        <div className="home-heading">
          <h2 aria-live="polite">{selected.length ? labels.recommendations : labels.picks}</h2>
          <a className="home-link" href={discoverHref}>{labels.all}<span aria-hidden="true">→</span></a>
        </div>
        <ul className="home-picks">
          {picks.map(herb => (
            <li key={herb.id}>
              <a href={herb.href}>
                {herb.image && <img alt="" src={herb.image} width="172" height="172" loading="lazy" />}
                <span>{herb.name}<small>{herb.scientific}</small></span>
                <span aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
