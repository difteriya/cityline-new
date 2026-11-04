/** Project-owned SVGs: consistent strokes without an icon font or CDN. */
export function ServiceIcon({slug}:{slug:string}) {
  const kind=slug.split('/').filter(Boolean).at(-1);
  return <svg viewBox="0 0 32 32" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {kind==='iptv'?<>
      <rect x="3" y="5" width="26" height="18" rx="3"/>
      <path d="m14 10 6 4-6 4zM11 28h10M16 23v5"/>
    </>:kind==='reqemsal-tv'?<>
      <rect x="3" y="10" width="26" height="18" rx="3"/>
      <path d="m10 3 6 7 6-7M24 16h.01M24 22h.01"/>
      <rect x="7" y="14" width="12" height="10" rx="1.5"/>
    </>:kind==='telefoniya'?<>
      <path d="m10 4 4 6-3 3c2 4 4 6 8 8l3-3 6 4-1 5c-.3 1.5-2 2.3-3.5 2C13 27 5 19 3 8.5 2.7 7 3.5 5.3 5 5z"/>
      <path d="M20 4a10 10 0 0 1 8 8M20 9a5 5 0 0 1 3 3"/>
    </>:kind==='hostinq'?<>
      <rect x="5" y="3" width="22" height="11" rx="2.5"/>
      <rect x="5" y="18" width="22" height="11" rx="2.5"/>
      <path d="M10 8.5h.01M10 23.5h.01M16 8.5h6M16 23.5h6M16 14v4"/>
    </>:<>
      <rect x="5" y="21" width="22" height="8" rx="2.5"/>
      <path d="M10 25h.01M15 25h.01M23 21v-7M4 8a18 18 0 0 1 24 0M8 12a12 12 0 0 1 16 0M12 16a6 6 0 0 1 8 0M16 19h.01"/>
    </>}
  </svg>;
}
