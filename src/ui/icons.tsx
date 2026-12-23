const P: Record<string, string> = {
  hoy: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  ruta: 'M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',
  jam: 'M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4',
  entrenar: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01',
  biblioteca: 'M4 5.5A2.5 2.5 0 0 1 6.500 3H20v15H6.500A2.5 2.5 0 0 0 4 20.500ZM4 20.500A2.500 2.500 0 0 0 6.500 21H20v-3M9 7.500h7',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  piezas: 'M9 18V6l11-2.500V15.500M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 15.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z', videos: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM10 9v6l5-3Z',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6 6 18', check: 'M5 12.500l4.500 4.500L19 7', down: 'M6 9l6 6 6-6',
  metro: 'M9 3h6l4 18H5L9 3ZM12 15l6-9M7 15h10', tambor: 'M12 11c4.400 0 8-1.300 8-3s-3.600-3-8-3-8 1.300-8 3 3.600 3 8 3ZM4 8v8c0 1.700 3.600 3 8 3s8-1.300 8-3V8M17 2l-5 5',
  guia: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5a1 1 0 0 1-1-1ZM20 14h-3v6h2a1 1 0 0 0 1-1Z', bucle: 'M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4',
  guardar: 'M6 3h12v18l-6-4.500L6 21Z', borrar: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14', mas: 'M12 5v14M5 12h14', menos: 'M5 12h14', subir: 'M4 18l6-6 4 4 6-9M15 7h5v5', mano: 'M7 12V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v6V9a1.500 1.500 0 0 1 3 0v6a6 6 0 0 1-6 6h-1.500a5 5 0 0 1-4-2L4 14.500a1.600 1.600 0 0 1 2.500-2Z', saltar: 'M5 5l9 7-9 7ZM18 5v14', pantalla: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4', repetir: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4'
};
export function Icon({ n, s = 22 }: { n: string; s?: number }) {
  if (n === 'play') return <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15a1 1 0 0 0 1.500.900l12-7.500a1 1 0 0 0 0-1.700l-12-7.500A1 1 0 0 0 7 4.500Z" fill="currentColor" /></svg>;
  if (n === 'stop') return <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><rect x="5.500" y="5.500" width="13" height="13" rx="2.500" fill="currentColor" /></svg>;
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={P[n]} /></svg>;
}
