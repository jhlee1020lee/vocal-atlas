const paths={
  range:'M3 5h18v14H3z M8 5v14 M12 5v8 M16 5v14 M6 5v8 M14 5v8 M18 5v8',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9.2 9a2.85 2.85 0 1 1 4.2 2.5c-1.1.7-1.4 1-1.4 2.3 M12 17h.01',
  layers:'m2 8 10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
  labels:'M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1 M7 9h10 M7 13h6',
  wind:'M2 8h9a3 3 0 1 0-3-3 M2 12h17a3 3 0 1 0-3-3 M4 16h10a3 3 0 1 1-3 3',
  plus:'M5 12h14 M12 5v14',minus:'M5 12h14',close:'m6 6 12 12 M6 18 18 6',
  reset:'M3 10a9 9 0 1 1 2.2 8 M3 4v6h6',
  rotate:'M7 7C0 9 1 15 8 16.5 M17 7c7 2 7 8-1 9.5l-5 .5 M14 14l-3 3 3 3 M12 3v8',
  play:'M6 4a1 1 0 0 1 1.6-.8l12 8a1 1 0 0 1 0 1.6l-12 8A1 1 0 0 1 6 20z',
  pause:'M6 4h4v16H6z M14 4h4v16h-4z',
  volume:'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M16 15l6-6',
  repeat:'M3 12V9a3 3 0 0 1 3-3h14 M17 3l3 3-3 3 M21 12v3a3 3 0 0 1-3 3H4 M7 15l-3 3 3 3',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 10v2a7 7 0 1 0 14 0v-2 M12 19v3 M9 22h6',
  pencil:'m4 16 13-13 4 4-13 13-5 1z M14 6l4 4',
  pulse:'M2 12h4l3-8 5 16 3-8h5',
  hand:'M7.5 12V5a1.5 1.5 0 1 1 3 0v6-8a1.5 1.5 0 1 1 3 0v8-6a1.5 1.5 0 1 1 3 0v7-4a1.5 1.5 0 1 1 3 0v7a7 7 0 0 1-12.7 4L2 12.5c-.8-1.8 1.3-3.1 2.7-1.8l2.8 3.4z',
  chevron:'m9 6 6 6-6 6'
};
export function icon(key){
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[key]+'"/></svg>';
}
