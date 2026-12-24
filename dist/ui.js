const paths={
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 family:'<circle cx="8.5" cy="7" r="3.5"/><path d="M2 20v-1.5a6.5 6.5 0 0 1 13 0V20M16 4.5a3.4 3.4 0 0 1 0 6.4M18 13q4 1.4 4 6v1"/>',
 sound:'<path d="M2.5 10v4M7.2 5v14M12 2v20M16.8 7v10M21.5 10v4" stroke-width="2.65"/>',
 music:'<path d="M9 17V6l11-3v12M9 9l11-3"/><ellipse cx="6.4" cy="18" rx="3" ry="2.6" fill="currentColor"/><ellipse cx="17" cy="15.5" rx="3" ry="2.6" fill="currentColor"/>',
 book:'<path d="M12 6C9 4 5 3.6 2 4.5v14c3-1 7-.5 10 1.5 3-2 7-2.5 10-1.5v-14C19 3.6 15 4 12 6Zm0 0v13.5"/>',
 hear:'<path d="M3 9h3l5-4v14l-5-4H3z" fill="currentColor"/><path d="M15 8.5a5 5 0 0 1 0 7M18.5 5a10 10 0 0 1 0 14"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
 redo:'<path d="M3.5 10a8.3 8.3 0 1 1 .8 6M3.5 4v6H10"/>',
 hand:'<path d="M8 11V5a2 2 0 0 1 4 0v5c.3-2 3.4-1.9 3.6.4.7-1.3 3.3-1 3.5 1.4 2.2-1.2 3.3.7 2.9 3.7-.5 4.1-2.5 6-7.4 6-3.8 0-5.3-1.6-7.3-3.9l-3.1-3.9c-1.5-2.4.6-3.5 2.1-2.3L8 13zM3.2 3 5 4.4M2 8h2M16 2l-1.2 2" stroke-width="1.8"/>',
 check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>',
 play:'<path d="M6 4.5q0-1.5 1.6-.6L20 11q1.5 1 0 2L7.6 20.1q-1.6.9-1.6-.6z" fill="currentColor"/>',
 printer:'<path d="M6 8V3h12v5M6 17H2v-6q0-3 3-3h14q3 0 3 3v6h-4M6 14h12v7H6z"/><path d="M18 11h.5"/>',
 shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3M3 18h3q2.5 0 4-3M14 9q1.5-3 4-3h3M18 3l3 3-3 3M18 15l3 3-3 3"/>',
 eye:'<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.3v.4"/>'
};
export const icon=name=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';

export const sun = `<svg class="sun" aria-hidden="true" viewBox="-45 -45 90 90">
  <g fill="#ffb825" stroke="#f49a1b" stroke-width="1.4">
    ${Array.from({length:12},(_,j)=>'<path d="M-8-27Q-2-45 2-40L9-26Z" transform="rotate('+j*30+')"/>').join('')}
    <circle r="31.7" fill="#ffdd51" stroke-width="2"/>
  </g>
  <path d="M-22 -13Q-15-24 -3-24" fill="none" stroke="#fff09a" stroke-width="4.3" stroke-linecap="round"/>
  <g fill="#ff9770"><ellipse cx="-17" cy="6" rx="5.4" ry="3.8"/><ellipse cx="17" cy="6" rx="5.4" ry="3.8"/></g>
  <g fill="#193752"><ellipse cx="-10.7" cy="-2" rx="3.2" ry="4.4"/><ellipse cx="10.7" cy="-2" rx="3.2" ry="4.4"/></g>
  <path d="M-6 6Q0 14 6 6" fill="none" stroke="#193752" stroke-width="3.2" stroke-linecap="round"/>
</svg>`;
