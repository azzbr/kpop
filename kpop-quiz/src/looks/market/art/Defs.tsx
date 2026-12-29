// The painted light, once a page: every picture points here (url(#nm-lamp)), so nothing needs a blur.
export default function Defs() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: 'absolute', width: 0, height: 0 }} focusable="false">
      <defs>
        <radialGradient id="nm-lamp"><stop offset="0" stopColor="#ffc56b" stopOpacity=".75" /><stop offset=".45" stopColor="#ffb95c" stopOpacity=".3" /><stop offset="1" stopColor="#ffb95c" stopOpacity="0" /></radialGradient>
        <radialGradient id="nm-white"><stop offset="0" stopColor="#fff" stopOpacity=".8" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id="nm-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe2a0" stopOpacity=".75" /><stop offset="1" stopColor="#ffe2a0" stopOpacity="0" /></linearGradient>
        <linearGradient id="nm-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#46508f" /><stop offset="1" stopColor="#23265c" /></linearGradient>
        <linearGradient id="nm-body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#36c4b8" /><stop offset=".35" stopColor="#1fa39a" /><stop offset="1" stopColor="#157a74" /></linearGradient>
        <radialGradient id="nm-ball" cx=".36" cy=".3" r=".75"><stop offset="0" stopColor="#ff9a8c" /><stop offset=".45" stopColor="#ff5a4f" /><stop offset="1" stopColor="#c22f36" /></radialGradient>
      </defs>
    </svg>
  );
}
