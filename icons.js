const shapes = {
  focus:'<path d="M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4"/><circle cx="12" cy="12" r="2.5"/>',
  cube:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4.4 7.7 12 12l7.6-4.3M12 12v8.8"/>',
  wave:'<path d="M2 12h3l2-5 3 12 4-15 3 13 2-5h3"/>',
  orbit:'<ellipse cx="12" cy="13" rx="9" ry="4.7" transform="rotate(-18 12 13)"/><path d="M7 6a6 6 0 0 1 11 3M16 18a6 6 0 0 1-9-2"/>',
  book:'<path d="M3 4.5c3.6-.6 6.3.1 9 2 2.8-1.9 5.4-2.6 9-2v13c-3.5-.4-6.4.1-9 2-2.7-1.9-5.3-2.4-9-2zM12 6.5v13"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  reset:'<path d="M4 11a8 8 0 1 1 2 6M4 5v6h6"/>',
  layers:'<path d="m3 9 9-5 9 5-9 5zM4 13l8 4.5 8-4.5M4 17l8 4 8-4"/>',
  play:'<path d="M7 4.8c0-.8.7-1 1.4-.6l12 7.1q1 .7 0 1.4l-12 7.1c-.7.4-1.4.2-1.4-.6z" fill="currentColor" stroke="none"/>',
  stop:'<rect x="5.3" y="5.3" width="13.4" height="13.4" rx="2" fill="currentColor" stroke="none"/>',
  volume:'<path d="M3 9h4l5-4v14l-5-4H3zM15.5 8.5c2 2 2 5 0 7M18.5 5.5c4 4 4 9 0 13"/>',
  muted:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  bulb:'<path d="M8.3 15.4c-.6-1.5-2.8-2.4-2.8-6.2a6.5 6.5 0 1 1 13 0c0 3.8-2.3 4.7-2.8 6.2-.3.8-.6 1.6-.6 2.6H9c0-1-.3-1.8-.7-2.6ZM10 21h4"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  mouth:'<path d="M2 12c3-1 5-5 8-5l2 1 2-1c3 0 5 4 8 5-2 5-6 7-10 7S4 17 2 12zM3 12c4 0 6 2 9 2s5-2 9-2"/>',
  larynx:'<path d="M8 2v4L6 9l1.5 5L10 16v5m6-19v4l2 3-1.5 5L14 16v5M8 9l4 2 4-2m-6 5h4m-4 4h4"/>',
  ribs:'<path d="M12 3v17M9 5C6 6 4 7 4 9c1 1 4 1 8-1m3-3c3 1 5 2 5 4-1 1-4 1-8-1M4 12c2 1 5 1 8-1 3 2 6 2 8 1M4 15c2 1 5 1 8-1 3 2 6 2 8 1M6 18c2 0 4-1 6-2 2 1 4 2 6 2"/>',
  diaphragm:'<path d="M3 15c1-6 4-10 7-10 1 0 2 2 2 3 1-2 2-3 3-3 3 0 5 4 6 10l-1 3c-3-1-5-3-8-3-3 0-5 2-8 3zM5 15c3-2 5-3 7-3s5 1 7 3"/>',
  abdomen:'<path d="M8 3c0 4-2 6-2 9 0 4 1 6 1 9m9-18c0 4 2 6 2 9 0 4-1 6-1 9M12 5v13m-4-9 4 2 4-2m-8 4 4 2 4-2"/>',
  posture:'<circle cx="12" cy="4" r="2"/><path d="M7 9q5-3 10 0l2 5m-12-5-2 5m5-5v5l-2 7m6-12v5l2 7m-6-7h4"/>'
};
export function icon(name){return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(shapes[name]||'')+'</svg>';}
