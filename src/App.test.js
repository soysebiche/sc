import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  window.localStorage.clear();
});

test('renders the historical archive with a named date control', async () => {
  render(<App />);

  expect(screen.getByRole('heading', {
    level: 1,
    name: /Sebiche Celeste — Archivo Histórico de Sporting Cristal/i,
  })).toBeInTheDocument();
  expect(await screen.findByText(/Archivo Histórico · 2156 Partidos/i)).toBeInTheDocument();
  expect(await screen.findByLabelText('Fecha para consultar')).toHaveAttribute('type', 'date');
  expect(screen.getByRole('heading', { name: 'Próximos encuentros' })).toBeInTheDocument();
  expect(screen.queryByText('Fecha 8')).not.toBeInTheDocument();
  expect(screen.queryByText('Fecha 9')).not.toBeInTheDocument();
  expect(screen.queryByText(/CD Moquegua/)).not.toBeInTheDocument();
  const upcoming = screen.getByRole('heading', { name: 'Próximos encuentros' }).closest('section');
  expect(within(upcoming).queryByText('Fecha 10')).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Atlético Grau/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Semifinal - Ida/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Semifinal - Vuelta/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Fecha 13/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Cusco FC/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Fecha 14/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Alianza Lima/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Fecha 15/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/FC Cajamarca/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Fecha 16/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/ADT/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText('Final')).not.toBeInTheDocument();
  expect(within(upcoming).queryByText(/Alianza Atlético/)).not.toBeInTheDocument();
  expect(within(upcoming).queryByText('Fecha 17')).not.toBeInTheDocument();
  expect(within(upcoming).getByText(/Cienciano/)).toBeInTheDocument();
  expect(within(upcoming).getByText('Primera Fase - Ida')).toBeInTheDocument();
  expect(within(upcoming).queryByText(/Estadio Nacional/)).not.toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: 'Suscribirme al calendario de partidos de Sporting Cristal' })).toHaveLength(2);
});

test('keeps fourteen section tabs in the primary navigation', async () => {
  render(<App />);
  await screen.findByRole('heading', { name: 'Próximos encuentros' });
  const nav = screen.getByRole('navigation', { name: 'Secciones principales' });
  expect(within(nav).getAllByRole('button')).toHaveLength(14);
  const labels = within(nav).getAllByRole('button').map(button => button.textContent);
  expect(labels).toEqual(expect.arrayContaining([
    'EFEMÉRIDES', 'DASHBOARD', 'PARTIDOS', 'BUSCAR', 'AÑO', 'COMPARAR', 'GOLEADORES', 'RÉCORDS',
    'PALMARÉS', 'CURIOSIDADES', 'CLÁSICOS', 'RIVALES', 'PAÍSES', 'MAPA',
  ]));
  const archiveNavs = screen.getAllByRole('navigation', { name: 'Archivo público' });
  expect(archiveNavs.length).toBeGreaterThanOrEqual(2);
  expect(screen.getAllByRole('link', { name: 'Rivales' }).some(link => link.getAttribute('href') === '/rivales')).toBe(true);
  expect(screen.getAllByRole('link', { name: 'Jugadores' }).some(link => link.getAttribute('href') === '/jugadores')).toBe(true);
  expect(screen.getAllByRole('link', { name: 'Temporadas' }).some(link => link.getAttribute('href') === '/temporadas')).toBe(true);
  expect(screen.getAllByRole('link', { name: 'Partido al azar' }).some(link => link.getAttribute('href') === '/partidos/azar#auto=1')).toBe(true);
  expect(screen.getAllByRole('button', { name: 'Partido al azar' }).length).toBeGreaterThanOrEqual(2);
  expect(screen.getByRole('heading', { name: 'Partido al azar' })).toBeInTheDocument();
});

test('exposes public match URLs from the interactive archive', async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'PARTIDOS' }));
  await waitFor(() => {
    const links = screen.getAllByRole('link').filter(link => link.getAttribute('href')?.startsWith('/partidos/'));
    expect(links.length).toBeGreaterThan(0);
  });
});

test('restores a shareable custom search with streaks and public match links', async () => {
  window.history.replaceState({}, '', '/?view=buscar&vs=Alianza%20Lima&sede=local&from=2000');
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'Búsqueda y rachas' })).toBeInTheDocument();
  expect(screen.getByLabelText('Rival')).toHaveValue('Alianza Lima');
  expect(screen.getByLabelText('Condición')).toHaveValue('local');
  expect(await screen.findByText(/Mostrando 1–18 de 44 partidos/i)).toBeInTheDocument();
  expect(screen.getByText('Puntos')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Rachas más largas' })).toBeInTheDocument();
  const links = screen.getAllByRole('link').filter(link => link.getAttribute('href')?.startsWith('/partidos/'));
  expect(links.length).toBeGreaterThan(0);
  expect(window.location.search).toContain('view=buscar');
  expect(window.location.search).toContain('vs=Alianza');
});

test('lazy-loads scorers, records and clasicos tabs', async () => {
  render(<App />);
  await screen.findByRole('heading', { name: 'Próximos encuentros' });

  fireEvent.click(screen.getByRole('button', { name: 'GOLEADORES' }));
  expect(await screen.findByRole('heading', { name: 'Goleadores' })).toBeInTheDocument();
  expect(screen.getByLabelText('Buscar jugador')).toBeInTheDocument();
  expect(screen.getByLabelText('Ordenar por')).toHaveValue('goals');
  expect(screen.getByRole('link', { name: 'Jorge Soto' })).toHaveAttribute('href', '/jugadores/jorge-soto');

  fireEvent.click(screen.getByRole('button', { name: 'RÉCORDS' }));
  expect(await screen.findByRole('heading', { name: 'Rachas y récords' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'CLÁSICOS' }));
  expect(await screen.findByRole('heading', { name: 'Clásicos' })).toBeInTheDocument();
});

test('restores a scorer profile from a shared URL', async () => {
  window.history.replaceState({}, '', '/?view=goleadores&jugador=Jorge%20Soto');
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Jorge Soto' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ficha pública' })).toHaveAttribute('href', '/jugadores/jorge-soto');
  expect(screen.getByText(/Nació el/)).toBeInTheDocument();
});

test('requires explicit consent before enabling anonymous measurement', async () => {
  render(<App />);
  await screen.findByRole('heading', { name: 'Próximos encuentros' });

  expect(screen.getByRole('heading', { name: 'Ayúdanos a mejorar Sebiche Celeste' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Solo lo necesario' }));

  expect(window.localStorage.getItem('sc-measurement-consent')).toBe('declined');
  expect(screen.getByRole('button', { name: /Medición anónima: inactiva/ })).toBeInTheDocument();
});

test('keeps annual table, summary and sort direction consistent', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'AÑO' }));

  await waitFor(() => {
    const rows = screen.getAllByRole('row');
    expect(within(rows[1]).getByRole('button', { name: 'Mostrar resumen de 2026' })).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole('button', { name: /Ordenar por AÑO, orden descendente/i }));

  await waitFor(() => {
    const rows = screen.getAllByRole('row');
    expect(within(rows[1]).getByRole('button', { name: 'Mostrar resumen de 1956' })).toBeInTheDocument();
  });
});

test('lists rivals on the index sorted by matches played', async () => {
  window.history.replaceState({}, '', '/?view=rivales');
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'HISTORIAL VS RIVALES' })).toBeInTheDocument();
  expect(screen.getByLabelText('Ordenar por')).toHaveValue('played');
  expect(screen.getByRole('button', { name: 'Alianza Lima' })).toBeInTheDocument();
});

test('restores a shareable rival view from the URL', async () => {
  window.history.replaceState({}, '', '/?view=rivales&rival=Alianza%20Lima');
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'HISTORIAL VS RIVALES' })).toBeInTheDocument();
  expect(screen.getByLabelText('Buscar rival')).toHaveValue('Alianza Lima');
  expect(screen.getByText(/Balance vs Alianza Lima/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Ficha pública vs. Alianza Lima/ })).toHaveAttribute('href', '/rivales/alianza-lima');
});

test('resolves a lineage alias from a shared rival URL', async () => {
  window.history.replaceState({}, '', '/?view=rivales&rival=Real%20Garcilaso');
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'HISTORIAL VS RIVALES' })).toBeInTheDocument();
  expect(screen.getByLabelText('Buscar rival')).toHaveValue('Cusco FC');
  expect(screen.getByText(/Balance vs Cusco FC/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Ficha pública vs. Cusco FC/ })).toHaveAttribute('href', '/rivales/cusco-fc');
  expect(screen.getByText(/Incluye partidos publicados como Real Garcilaso/)).toBeInTheDocument();
});

test('normalizes rival aliases from a shared URL', async () => {
  window.history.replaceState({}, '', '/?view=rivales&rival=Union%20Comercio');
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'HISTORIAL VS RIVALES' })).toBeInTheDocument();
  expect(screen.getByLabelText('Buscar rival')).toHaveValue('Unión Comercio');
  expect(screen.getByText(/Balance vs Unión Comercio/i)).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent(/Mostrando 1–18 de 32 partidos/i);
});

test('paginates long rival histories and persists the page in the URL', async () => {
  window.history.replaceState({}, '', '/?view=rivales&rival=Alianza%20Lima');
  render(<App />);

  expect(await screen.findByText(/Mostrando 1–18 de 156 partidos/i)).toBeInTheDocument();
  expect(screen.getAllByRole('article')).toHaveLength(18);
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
  expect(screen.getByRole('status')).toHaveTextContent(/Mostrando 19–36 de 156 partidos/i);
  expect(window.location.search).toContain('rivalPage=2');
});

test('paginates country histories independently', async () => {
  window.history.replaceState({}, '', '/?view=paises&country=Argentina');
  render(<App />);

  expect(await screen.findByText(/Mostrando 1–18 de 60 partidos/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
  expect(window.location.search).toContain('countryPage=2');
});

test('persists the selected theme', async () => {
  render(<App />);
  await screen.findByText(/2156 Partidos/i);
  fireEvent.click(screen.getByRole('button', { name: 'Cambiar a modo noche' }));

  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  expect(window.localStorage.getItem('sc-theme')).toBe('dark');
});

test('opens the city map and restores a shareable city from the URL', async () => {
  window.history.replaceState({}, '', '/?view=mapa&ciudad=tarma');
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'Mapa por ciudades' })).toBeInTheDocument();
  expect(screen.getByText(/no registra estadios/i)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Tarma, Perú/ })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'A.D.T.' })).toHaveAttribute('href', '/rivales/a-d-t');
  const unmapped = screen.getByRole('heading', { name: 'Rivales sin ciudad asignada' }).closest('section');
  expect(within(unmapped).getByText('Pirata (Perú)')).toBeInTheDocument();
});

test('lists city matches with public match URLs', async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'MAPA' }));
  expect(await screen.findByRole('heading', { name: 'Mapa por ciudades' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Tarma/ }));
  expect(window.location.search).toContain('ciudad=tarma');
  await waitFor(() => {
    const links = screen.getAllByRole('link').filter(link => link.getAttribute('href')?.startsWith('/partidos/'));
    expect(links.length).toBeGreaterThan(0);
  });
});

test('restores a shareable season comparison from the URL', async () => {
  window.history.replaceState({}, '', '/?view=comparar&a=2023&b=2024');
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'Comparar temporadas' })).toBeInTheDocument();
  const seasonA = screen.getByRole('group', { name: 'Temporada A' });
  const seasonB = screen.getByRole('group', { name: 'Temporada B' });
  expect(within(seasonA).getByLabelText('Año')).toHaveValue('2023');
  expect(within(seasonB).getByLabelText('Año')).toHaveValue('2024');
  expect(screen.getByRole('columnheader', { name: '2023' })).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: '2024' })).toBeInTheDocument();
  expect(screen.getByText(/Faltan \d+ años entre/)).toBeInTheDocument();
  expect(screen.getAllByText(/1991/).length).toBeGreaterThan(0);
  fireEvent.change(within(seasonA).getByLabelText('Fase'), { target: { value: 'Apertura' } });
  expect(window.location.search).toContain('ap=apertura');
  expect(screen.getByRole('columnheader', { name: '2023 · Apertura' })).toBeInTheDocument();
});

test('restores the active view from a popstate change', async () => {
  render(<App />);
  await screen.findByRole('heading', { name: 'Próximos encuentros' });
  fireEvent.click(screen.getByRole('button', { name: 'RIVALES' }));
  expect(await screen.findByRole('heading', { name: 'HISTORIAL VS RIVALES' })).toBeInTheDocument();

  window.history.replaceState({}, '', '/');
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  expect(await screen.findByRole('heading', { name: 'Próximos encuentros' })).toBeInTheDocument();
});
