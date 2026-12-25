const trazos = {
  dashboard: 'M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6V11h-6v9Zm0-16v5h6V4h-6Z',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7-1a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-7 3c-3 0-6.5 1.5-6.5 4.5V20h9v-2.5c0-1.4.6-2.6 1.6-3.5-1.1-.5-2.6-1-4.1-1Zm7 0c-.5 0-1.1.05-1.7.15A5.9 5.9 0 0 1 16.5 17.5V20H23v-2.5c0-2.5-3-4.5-6.5-4.5Z',
  package: 'M12 2 3 6.5V17l9 4.5 9-4.5V6.5L12 2Zm0 2.2 6.3 3.15L12 10.5 5.7 7.35 12 4.2ZM5 8.9l6 3v7.4l-6-3V8.9Zm8 10.4v-7.4l6-3v7.4l-6 3Z',
  list: 'M4 6h2v2H4V6Zm4 0h12v2H8V6ZM4 11h2v2H4v-2Zm4 0h12v2H8v-2ZM4 16h2v2H4v-2Zm4 0h12v2H8v-2Z',
  'user-cog': 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm0 2c-3 0-6.5 1.5-6.5 4.5V20h9.6a5 5 0 0 1-.2-1.4c0-.5.06-1 .17-1.5A9.7 9.7 0 0 0 9 13Zm9.8 2.1.9-.5-1-1.7-1 .4a3.4 3.4 0 0 0-1-.6l-.2-1.1h-2l-.2 1.1c-.36.14-.7.34-1 .6l-1-.4-1 1.7.9.5a3.4 3.4 0 0 0 0 1.2l-.9.5 1 1.7 1-.4c.3.26.64.46 1 .6l.2 1.1h2l.2-1.1c.36-.14.7-.34 1-.6l1 .4 1-1.7-.9-.5a3.4 3.4 0 0 0 0-1.2ZM17 17.6a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Z',
  shield: 'M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5l-8-3Zm0 2.2 6 2.25v4.7c0 3.9-2.6 7.1-6 8.75-3.4-1.65-6-4.85-6-8.75V6.45L12 4.2Z',
  layout: 'M4 4h16v6H4V4Zm0 8h7v8H4v-8Zm9 0h7v8h-7v-8Z',
  alert: 'M12 3 2 21h20L12 3Zm0 5.5 6.3 10.9H5.7L12 8.5ZM11 13h2v3h-2v-3Zm0 4h2v2h-2v-2Z',
  logout: 'M10 3h4v2h-4v14h4v2h-6V3ZM17.5 8 22 12l-4.5 4-1.4-1.4 2.1-2.1H10v-1h8.2l-2.1-2.1L17.5 8Z',
  menu: 'M4 6h16v2H4V6Zm0 5h16v2H4v-2Zm0 5h16v2H4v-2Z',
  collapse: 'M15.5 5 9 12l6.5 7-1.45 1.35L6.3 12l7.75-8.35L15.5 5Zm4 0L13 12l6.5 7-1.45 1.35L10.3 12l7.75-8.35L19.5 5Z',
  expand: 'M8.5 5 15 12l-6.5 7 1.45 1.35L17.7 12 9.95 3.65 8.5 5Zm-4 0L11 12l-6.5 7 1.45 1.35L13.7 12 5.95 3.65 4.5 5Z',
};

export default function Icon({ name, size = 18, style }) {
  const d = trazos[name];
  if (!d) {
    return <span style={{ width: size, height: size, display: 'inline-block' }} />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={style} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
