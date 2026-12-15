// A hand-drawn wordmark with a switchback cut through the sun.
export const logo=`<svg viewBox="0 0 511 176" class="wordmark" role="img" aria-label="Kasane Pass">
  <defs><clipPath id="sun"><circle cx="410" cy="77" r="76"/></clipPath>
    <linearGradient id="lacquer" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ff713f"/><stop offset="1" stop-color="#fa3826"/></linearGradient></defs>
  <g clip-path="url(#sun)"><path fill="url(#lacquer)" d="M324 0h178v160H324z"/>
    <g fill="#381c21" opacity=".62"><path d="m327 59 165-4v2l-165 5zM330 115l161-6v5l-161 3zM329 122l162-5v3l-162 5zM320 130l181-5v4l-181 4zM320 139l176-6v3l-176 6zM335 147l148-6v3l-148 7z"/></g>
    <path d="M344 55 443 21 426 34l44-9-23 14 45-5-75 23 20-11-57 13 22-15z" fill="#fff2db" opacity=".96"/></g>
  <g transform="translate(33 49) skewX(-16)" fill="#fffdf5">
    <path d="M0 0h21v28L49 0h26L38 36l23 36H36L19 44v28H0z"/>
    <path fill-rule="evenodd" d="M54 72 90 0h28l13 72h-23l-1-13H84l-6 13zm37-30h14l-3-25z"/>
    <path d="M207 0h-57l-12 13v22l9 9h34v11h-47v17h56l12-13V37l-9-9h-34V17h48z"/>
    <path fill-rule="evenodd" d="m201 72 36-72h28l13 72h-23l-1-13h-23l-6 13zm37-30h14l-3-25z"/>
    <path d="M286 0h23l23 40V0h21v72h-23l-23-40v40h-21zM362 0h69v17h-48v10h40v16h-40v12h48v17h-69z"/>
    <path d="M2 81h232l-17 4H2zm0 7h202l-16 4H2z"/>
  </g>
  <text x="252" y="154" font-size="29" font-family="Arial, sans-serif" font-weight="900" letter-spacing="14" fill="#fffdf5" transform="skewX(-13) translate(31 0)">PASS</text>
  <g transform="translate(56 143)" stroke="#fffdf5" stroke-width="1.34" fill="none">
    <path d="M1 2 14 1M0 4H15M7.5 1.5V15M2 6H13V10.5H2ZM2 8.25H13M1 13H14M0 15H15"/>
    <path d="M31 7H41M37 7V16M37 9 41 12M33 1V6.8M33 3H40M24 5V14H30V5M27 1V14"/>
  </g>
</svg>`
const paths={
  road:'<path d="M6 21 9 3m6 0 3 18M12 4v3m0 4v3m0 4v2"/>',
  flag:'<path d="M4 21V4c5-4 11 4 16 0v11c-5 4-11-4-16 0M4 9c5-4 11 4 16 0M9 3v10m6-8v10"/>',
  garage:'<path d="m3 10 9-7 9 7v11m-18 0V10M6 20h12v-4l-2-4H8l-2 4zm0-4h12M8 20v1m8-1v1"/>',
  map:'<path d="M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',
  settings:'<path d="M3 6h7m4 0h7M3 12h2m4 0h12M3 18h12m4 0h2"/><circle cx="12" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  controls:'<path d="M4 8q1-3 5-2h6q4-1 5 2l2 9q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0zM9 9v4m-2-2h4m5 1h.1m2-2h.1"/>',
  play:'<path d="m7 4 12 8-12 8z"/>',
  photo:'<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="14" r="4"/>',
  home:'<path d="m2 11 10-8 10 8m-17-1v11h14V10m-9 11v-7h4v7"/>',
  reset:'<path d="M3 12a9 9 0 1 0 2-6L3 9M3 3v6h6"/>',
  pin:'<path d="M5 10a7 7 0 1 1 14 0c0 4-7 11-7 11S5 14 5 10Z"/><circle cx="12" cy="10" r="2"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  weather:'<path d="M7 18a4 4 0 1 1 1-8 6 6 0 0 1 11 3 3 3 0 1 1 0 6H7"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  back:'<path d="M20 12H4m7 7-7-7 7-7"/>',
  arrow:'<path d="m5 5 7 7-7 7m8-14 7 7-7 7"/>',
  school:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.6"/><path d="M2.5 10h7.8m3.4 0h7.8M11 14.5l-1 6.8m3-6.8 1 6.8M3 13l4 1q2 1 2.4 2.6m11.6-3.6-4 1q-2 1-2.4 2.6"/>',
  star:'<path d="m12 2 3.02 6.17L22 9.18l-5 4.9L18.18 21 12 17.73 5.82 21 7 14.08l-5-4.9 6.98-1.01Z"/>',
  trophy:'<path d="M7 3h10v5c0 4-2 6-5 6s-5-2-5-6zM7 5H3c0 5 2 6 5 6m9-6h4c0 5-2 6-5 6m-4 3v5m-4 2h8"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
}
export type Icon=keyof typeof paths
export const icon=(id:Icon)=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${paths[id]}</svg>`
