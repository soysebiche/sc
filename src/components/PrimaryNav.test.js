import { act, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import PrimaryNav from './PrimaryNav';

const TABS = [
  { id: 'efemerides', label: 'EFEMÉRIDES' },
  { id: 'dashboard', label: 'DASHBOARD' },
  { id: 'paises', label: 'PAÍSES' },
];

function mockMetrics(nav, { scrollWidth, clientWidth, scrollLeft }) {
  Object.defineProperty(nav, 'scrollWidth', { configurable: true, value: scrollWidth });
  Object.defineProperty(nav, 'clientWidth', { configurable: true, value: clientWidth });
  Object.defineProperty(nav, 'scrollLeft', { configurable: true, writable: true, value: scrollLeft });
}

function fireScroll(nav) {
  act(() => {
    nav.dispatchEvent(new Event('scroll'));
  });
}

test('scrolls the active section tab into view without moving the page', () => {
  const scrollTo = vi.fn();
  const { rerender } = render(<PrimaryNav tabs={TABS} activeTab="efemerides" onSelect={() => {}} />);
  const nav = screen.getByRole('navigation', { name: 'Secciones principales' });

  mockMetrics(nav, { scrollWidth: 500, clientWidth: 200, scrollLeft: 0 });
  nav.scrollTo = scrollTo;
  vi.spyOn(nav, 'getBoundingClientRect').mockReturnValue({
    left: 0, width: 200, right: 200, top: 0, bottom: 44, height: 44,
  });

  const paises = screen.getByRole('button', { name: 'PAÍSES' });
  vi.spyOn(paises, 'getBoundingClientRect').mockReturnValue({
    left: 280, width: 80, right: 360, top: 0, bottom: 44, height: 44,
  });

  rerender(<PrimaryNav tabs={TABS} activeTab="paises" onSelect={() => {}} />);

  expect(scrollTo).toHaveBeenCalledWith({ left: 220, behavior: 'smooth' });
});

test('hides chevrons and overflow hints when every tab fits', () => {
  render(<PrimaryNav tabs={TABS} activeTab="efemerides" onSelect={() => {}} />);
  const nav = screen.getByRole('navigation', { name: 'Secciones principales' });
  mockMetrics(nav, { scrollWidth: 300, clientWidth: 300, scrollLeft: 0 });
  fireScroll(nav);

  expect(screen.getByLabelText('Ver pestañas anteriores')).not.toBeVisible();
  expect(screen.getByLabelText('Ver pestañas siguientes')).not.toBeVisible();
  expect(nav.parentElement).toHaveAttribute('data-overflow-left', 'false');
  expect(nav.parentElement).toHaveAttribute('data-overflow-right', 'false');
});

test('shows the chevron and fade only on the side that still overflows', () => {
  render(<PrimaryNav tabs={TABS} activeTab="dashboard" onSelect={() => {}} />);
  const nav = screen.getByRole('navigation', { name: 'Secciones principales' });
  const previous = screen.getByLabelText('Ver pestañas anteriores');
  const next = screen.getByLabelText('Ver pestañas siguientes');

  mockMetrics(nav, { scrollWidth: 500, clientWidth: 200, scrollLeft: 0 });
  fireScroll(nav);
  expect(previous).not.toBeVisible();
  expect(next).toBeVisible();
  expect(nav.parentElement).toHaveAttribute('data-overflow-left', 'false');
  expect(nav.parentElement).toHaveAttribute('data-overflow-right', 'true');

  mockMetrics(nav, { scrollWidth: 500, clientWidth: 200, scrollLeft: 150 });
  fireScroll(nav);
  expect(previous).toBeVisible();
  expect(next).toBeVisible();
  expect(nav.parentElement).toHaveAttribute('data-overflow-left', 'true');
  expect(nav.parentElement).toHaveAttribute('data-overflow-right', 'true');

  mockMetrics(nav, { scrollWidth: 500, clientWidth: 200, scrollLeft: 300 });
  fireScroll(nav);
  expect(previous).toBeVisible();
  expect(next).not.toBeVisible();
  expect(nav.parentElement).toHaveAttribute('data-overflow-left', 'true');
  expect(nav.parentElement).toHaveAttribute('data-overflow-right', 'false');
});

test('chevron buttons scroll the tab strip and are keyboard accessible', () => {
  render(<PrimaryNav tabs={TABS} activeTab="dashboard" onSelect={() => {}} />);
  const nav = screen.getByRole('navigation', { name: 'Secciones principales' });
  const scrollBy = vi.fn();
  nav.scrollBy = scrollBy;
  mockMetrics(nav, { scrollWidth: 500, clientWidth: 200, scrollLeft: 80 });
  fireScroll(nav);

  const next = screen.getByLabelText('Ver pestañas siguientes');
  fireEvent.click(next);
  expect(scrollBy).toHaveBeenCalledWith({ left: 140, behavior: 'smooth' });

  scrollBy.mockClear();
  const previous = screen.getByLabelText('Ver pestañas anteriores');
  previous.focus();
  expect(previous).toHaveFocus();
  fireEvent.keyDown(previous, { key: 'Enter', code: 'Enter' });
  fireEvent.click(previous);
  expect(scrollBy).toHaveBeenCalledWith({ left: -140, behavior: 'smooth' });
});
