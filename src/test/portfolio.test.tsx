import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../App';
import { celestialBodiesData } from '../data/celestialBodies';
import { coursesData } from '../data/courses';
import { profileData } from '../data/profile';
import { projectsData } from '../data/projects';
import { technologiesData } from '../data/technologies';
import { timelineData } from '../data/timeline';
import {
  computeEllipticalOrbitPosition,
  computeEllipticalOrbitPositionInto,
  generateOrbitPoints,
} from '../lib/orbitMath';
import * as THREE from 'three';

describe('Portfolio Data Integrity', () => {
  it('defines the exact 10 celestial bodies (1 Sun, 8 planets, 1 Moon)', () => {
    expect(celestialBodiesData.map((b) => b.id)).toEqual([
      'sun',
      'mercury',
      'venus',
      'earth',
      'moon',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ]);
    expect(celestialBodiesData).toHaveLength(10);
    expect(profileData.education.institution).toBe('Faculdade Pitágoras');
    expect(profileData.education.credentials.map((c) => c.institution)).toEqual([
      'Faculdade Pitágoras',
      'SENAI',
      'Visual.com',
    ]);
  });

  it('includes all required verified projects with accurate URLs', () => {
    const strong = projectsData.find((p) => p.id === 'strong-performance');
    const maralex = projectsData.find((p) => p.id === 'oficina-maralex');
    const onfly = projectsData.find((p) => p.id === 'onfly-tech-challenge');

    expect(strong?.liveUrl).toBe('https://strongperformance.com.br');
    expect(strong?.repoUrl).toBe('https://github.com/EdmarAraujoDev/strong-performance-site');
    expect(maralex?.liveUrl).toBe('https://oficinamaralex.com.br');
    expect(onfly?.repoUrl).toBe('https://github.com/EdmarAraujoDev/Onfly-Teste-T-cnico');
  });

  it('classifies courses without inventing certificates or completion dates', () => {
    expect(coursesData.length).toBeGreaterThanOrEqual(5);
    for (const course of coursesData) {
      expect(['completed', 'in_progress', 'planned']).toContain(course.status);
      expect(course.certificateUrl).toBeUndefined();
    }
  });

  it('keeps future timeline milestones distinctly marked as future', () => {
    const futureIds = ['2027-graduation', '2028-2029-ai', '2030-future'];
    for (const id of futureIds) {
      const milestone = timelineData.find((m) => m.id === id);
      expect(milestone?.status).toBe('future');
    }
    const current = timelineData.find((m) => m.id === '2026-present');
    expect(current?.status).toBe('current');
  });

  it('classifies technologies across the three realistic familiarity levels and six constellations', () => {
    const levels = new Set(technologiesData.map((t) => t.level));
    expect(levels).toEqual(new Set(['used', 'fundamentals', 'learning']));

    const categories = new Set(technologiesData.map((t) => t.category));
    expect(categories).toEqual(new Set(['languages', 'frontend', 'backend', 'tools', 'ai', 'swe']));
    expect(technologiesData.length).toBeGreaterThanOrEqual(40);
  });
});

describe('Orbital Math', () => {
  it('computes elliptical positions in-place without allocations and closed orbit loops', () => {
    const out = new THREE.Vector3();
    const returned = computeEllipticalOrbitPositionInto(out, 10, 0.2, 0, 0.1, 1);
    expect(returned).toBe(out);
    expect(out.x).toBeCloseTo(10, 5);
    expect(out.z).toBeCloseTo(0, 5);

    const p0 = computeEllipticalOrbitPosition(10, 0.2, 0, 0.1, 1);
    expect(p0.distanceTo(out)).toBeLessThan(1e-6);

    const points = generateOrbitPoints(10, 0.2, 0.1, 64, 1);
    expect(points).toHaveLength(65);
    expect(points[0]!.distanceTo(points[64]!)).toBeLessThan(1e-5);
  });
});

describe('Digital Universe UI Integration', () => {
  it('renders identity, 2D fallback when WebGL is unavailable, and opens panels on click', async () => {
    render(<App />);

    expect(screen.getAllByText(/EDMAR ARAÚJO/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/BUILDING\. LEARNING\. EVOLVING\./i).length).toBeGreaterThan(0);

    // Open Projects panel
    const projectButtons = screen.getAllByRole('button', { name: /Projetos/i });
    fireEvent.click(projectButtons[0]!);

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: 'Strong Performance' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Oficina Maralex' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Desafio Técnico Onfly' })).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    // Switch to Contact panel
    const contactButtons = screen.getAllByRole('button', { name: /Contato/i });
    fireEvent.click(contactButtons[0]!);

    await waitFor(
      () => {
        expect(screen.getByText('Contagem, Minas Gerais, Brasil')).toBeInTheDocument();
        expect(screen.getByText('/in/edmarasajunior')).toBeInTheDocument();
        expect(screen.getByText('@EdmarAraujoDev')).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it('toggles language between PT and EN', () => {
    render(<App />);
    const toggleBtn = screen.getByRole('button', { name: /Alternar idioma/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByText('Projects')).toBeInTheDocument();
  });
});
