import { dimensions } from './scoring.js';

export function radar(scores) {
  const point = (i, fraction) => {
    const angle = i * Math.PI / 2;
    return [180 + 88 * fraction * Math.sin(angle), 120 - 88 * fraction * Math.cos(angle)].join(',');
  };
  const shape = values => values.map((v,i)=>point(i,v/10)).join(' ');
  const values = dimensions.map(k => scores[k]);
  return `<svg class="radar" viewBox="0 0 360 240" role="img" aria-label="Scores out of ten. ${dimensions.map(k=>k+' '+scores[k]).join(', ')}">
    <g fill="none" stroke="var(--line)">
    ${[2,4,6,8,10].map(n => `<polygon points="${shape([n,n,n,n])}"/>`).join('')}
    <path d="M180 32V208M92 120H268"/></g>
    <polygon points="${shape(values)}" fill="var(--teal)" fill-opacity=".17" stroke="var(--teal)" stroke-width="2.5"/>
    ${values.map((n,i) => `<circle cx="${point(i,n/10).split(',')[0]}" cy="${point(i,n/10).split(',')[1]}" r="4" fill="var(--teal)"/>`).join('')}
    <g text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">
    <text x="180" y="19">Accuracy</text><text x="303" y="125">Depth</text>
    <text x="180" y="232">Structure</text><text x="45" y="125" font-size="11.5">Communication</text></g></svg>`;
}

export function trend(history) {
  const recent = history.slice(0,12).reverse();
  const points = recent.map(({score}, i) => [recent.length === 1 ? 150 : 8 + i*284/(recent.length-1), 64-score*5.6]);
  return `<svg viewBox="0 0 300 72" class="trend" role="img" aria-label="Recent scores out of ten, oldest first. ${recent.map(r=>r.score).join(', ')}">
    <path d="M8 8H292 M8 36H292 M8 64H292" stroke="var(--line)" stroke-dasharray="3 4"/>
    <polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--teal)" stroke-width="2.5" stroke-linejoin="round"/>
    ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="4" stroke="var(--surface)" stroke-width="1.5" fill="var(--teal)"><title>${recent[i].score}/10</title></circle>`).join('')}</svg>`;
}
