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

describe('Portfolio Data Integrity (Digital Universe 2.0)', () => {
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

  it('keeps Timeline 2.0 milestones accurately marked across completed, current, and future', () => {
    expect(timelineData.map((m) => m.id)).toEqual([
      '2014-visualcom',
      '2018-senai',
      '2019-start',
      '2022-swe-freelance',
      '2024-2026-practice',
      '2026-present',
      '2027-graduation',
      '2028-2029-ai',
      '2030-future',
    ]);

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

describe('Digital Universe 2.0 HUD & Integration', () => {
  it('renders HUD header, 10/10 badge, left Sun card, Knowledge switch, and navigates panels cleanly', async () => {
    render(<App />);

    expect(screen.getByText('DIGITAL UNIVERSE 2.0')).toBeInTheDocument();
    expect(screen.getByText('SOL: EDMAR ARAÚJO')).toBeInTheDocument();
    expect(screen.getByText('10/10 CORPOS')).toBeInTheDocument();

    // Toggle Knowledge Constellations switch
    const constellationSwitch = screen.getByRole('switch');
    expect(constellationSwitch).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(constellationSwitch);
    expect(constellationSwitch).toHaveAttribute('aria-checked', 'true');

    // Open CORPOS CELESTES dropdown and select Júpiter
    const bodiesBtn = screen.getByRole('button', { name: 'CORPOS CELESTES' });
    fireEvent.click(bodiesBtn);
    const jupiterMenuItem = screen.getByRole('menuitem', { name: /Júpiter/i });
    fireEvent.click(jupiterMenuItem);

    await waitFor(
      () => {
        expect(screen.getByText('Faculdade Pitágoras')).toBeInTheDocument();
        expect(screen.getByText('SENAI')).toBeInTheDocument();
        expect(screen.getByText('Visual.com')).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    // Open CONHECIMENTO -> Technologies + Knowledge Constellation graph
    const knowledgeBtn = screen.getByRole('button', { name: 'CONHECIMENTO' });
    fireEvent.click(knowledgeBtn);

    await waitFor(
      () => {
        expect(screen.getByText('Knowledge Constellation')).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    // Click live telemetry footer to open Technical Overview
    const telemetryBtn = screen.getByRole('button', { name: /FPS \|/i });
    fireEvent.click(telemetryBtn);

    await waitFor(
      () => {
        expect(screen.getByText('Technical Overview')).toBeInTheDocument();
        expect(screen.getByText('EdmarAraujoDev/EDMARVERSE')).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    // Escape returns cleanly to overview
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByText('Technical Overview')).not.toBeInTheDocument();
    });

    // Toggle Rocket Flight Mode on desktop and verify mini key guide + exit
    const rocketBtn = screen.getByRole('button', { name: /Modo Foguete/i });
    fireEvent.click(rocketBtn);
    expect(screen.getByText(/WASD Mover • Espaço\/Ctrl Altura • Shift Boost/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sair do Voo/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sair do Voo/i }));
    expect(
      screen.queryByText(/WASD Mover • Espaço\/Ctrl Altura • Shift Boost/i),
    ).not.toBeInTheDocument();

    // Click chronological timeline milestone (Fev 2018 SENAI)
    const senaiMilestoneBtn = screen.getByRole('button', { name: /Fev 2018/i });
    fireEvent.click(senaiMilestoneBtn);
    await waitFor(() => {
      expect(
        screen.getByText(/Conclusão do curso Técnico em Eletrotécnica pelo SENAI/i),
      ).toBeInTheDocument();
    });
  });

  it('toggles language between PT and EN', () => {
    render(<App />);
    const toggleBtn = screen.getByRole('button', { name: /Alternar idioma/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByText('SUN: EDMAR ARAÚJO')).toBeInTheDocument();
    expect(screen.getByText('PROJECTS')).toBeInTheDocument();
  });
});
