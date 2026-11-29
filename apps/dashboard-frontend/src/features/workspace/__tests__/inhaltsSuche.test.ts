import { describe, expect, it } from 'vitest';
import { gruppiereInhalte, sucheWeg, suchZiele, zuTreffern } from '../inhaltsSuche';
import type { MeineApp } from '@/features/apps/meineApps';

const app = (id: string, live: boolean, test = false): MeineApp => ({
  id,
  name: id.toUpperCase(),
  beschreibung: null,
  live: { version: '1', pfad: `/apps/${id}/`, suche: live },
  test: test ? { version: '2', pfad: `/apps/${id}/test/`, suche: true } : null,
});

describe('suchZiele', () => {
  it('fragt nur Apps mit Suchroute, den Teststand nur der offenen App', () => {
    const apps = [app('a', true, true), app('b', false), app('c', true, true)];
    expect(suchZiele(apps, null).map(z => `${z.appId}:${z.stand}`)).toEqual(['a:live', 'c:live']);
    expect(suchZiele(apps, 'c').map(z => `${z.appId}:${z.stand}`)).toEqual([
      'a:live',
      'c:live',
      'c:test',
    ]);
  });
});

describe('sucheWeg', () => {
  it('Live, Test und die Werkstatt (Gerät antwortet)', () => {
    expect(sucheWeg('a', 'live', 'pod est')).toBe('/../apps/a/api/suche?q=pod%20est&limit=10');
    expect(sucheWeg('a', 'test', 'x1')).toBe('/../apps/a/test/api/suche?q=x1&limit=10');
    expect(sucheWeg('werkstatt', 'live', 'knopf')).toBe('/werkstatt/suche?q=knopf&limit=10');
  });
});

describe('zuTreffern', () => {
  const ziel = { appId: 'a', appName: 'A', stand: 'live' as const };
  it('übernimmt gültige Treffer und lässt Unbrauchbares fallen', () => {
    const t = zuTreffern(ziel, {
      data: [
        { titel: 'Angebot 17', unterzeile: 'Kerschner', art: 'Angebot', pfad: '/?nr=17' },
        { titel: '', pfad: '/' },
        { titel: 'Fremd', pfad: 'https://evil.example/' },
        { titel: 'Raus', pfad: '//evil.example' },
        null,
      ],
    });
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ titel: 'Angebot 17', pfad: '/?nr=17', appId: 'a' });
  });
  it('mehr als zehn Treffer werden gekappt, Unsinn ergibt nichts', () => {
    const viele = Array.from({ length: 15 }, (_, i) => ({ titel: `T${i}`, pfad: '/' }));
    expect(zuTreffern(ziel, { data: viele })).toHaveLength(10);
    expect(zuTreffern(ziel, null)).toEqual([]);
    expect(zuTreffern(ziel, { data: 'x' })).toEqual([]);
  });
});

describe('gruppiereInhalte', () => {
  const t = (appId: string, stand: 'live' | 'test', i: number) => ({
    schluessel: `${appId}:${stand}:${i}`,
    appId,
    appName: appId.toUpperCase(),
    stand,
    titel: `T${i}`,
    pfad: '/',
  });
  it('eine Gruppe je App und Stand, die App in der Überschrift', () => {
    const g = gruppiereInhalte(
      [t('a', 'live', 0), t('a', 'live', 1), t('b', 'live', 2), t('a', 'test', 3)],
      [
        { id: 'a', symbol: 'file' },
        { id: 'b', symbol: null },
      ]
    );
    expect(g.map(x => x.titel)).toEqual(['Inhalte · A', 'Inhalte · B', 'Inhalte · A (Test)']);
    expect(g[0]!.treffer).toHaveLength(2);
    expect(g[0]!.symbol).toBe('file');
  });
});
