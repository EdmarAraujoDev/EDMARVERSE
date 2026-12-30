import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { App } from '../App';
import { spaceAudio } from '../audio/spaceAudio';
import { CommunityStarInfoCard } from '../components/community/CommunityStarInfoCard';
import { LeaveStarForm } from '../components/community/LeaveStarForm';
import { DevTerminal } from '../components/dev/DevTerminal';
import { HeroLanding } from '../components/hero/HeroLanding';
import { TopNavbar } from '../components/navigation/TopNavbar';
import { AchievementInfoCard } from '../components/panels/AchievementInfoCard';
import { RecruiterSummaryModal } from '../components/panels/RecruiterSummaryModal';
import {
  FlightFighterHud,
  type FlightHudDomRefs,
} from '../components/solar-system/FlightFighterHud';
import {
  MobileFlightControls,
  type TouchFlightInputState,
} from '../components/solar-system/MobileFlightControls';
import { celestialBodiesData } from '../data/celestialBodies';
import {
  ACHIEVEMENTS_STORAGE_KEY,
  achievementsData,
  persistAchievementIds,
  readStoredAchievementIds,
} from '../data/achievements';
import { coursesData } from '../data/courses';
import { profileData } from '../data/profile';
import { projectsData } from '../data/projects';
import {
  DEFAULT_SHIP_ID,
  persistShipId,
  readStoredShipId,
  shipsData,
} from '../data/ships';
import { technologiesData } from '../data/technologies';
import { useUniversePerformance } from '../hooks/useUniversePerformance';
import { normalizeShipGroup } from '../lib/shipLoader';
import { timelineData } from '../data/timeline';
import {
  computeCommunityStarPositionInto,
  createSafeSupabaseClient,
  normalizeProfileUrl,
  PROFILE_URL_REGEX,
} from '../services/communityStars';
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

  it('includes all 6 required verified projects with accurate URLs', () => {
    expect(projectsData).toHaveLength(6);

    const edmarverse = projectsData.find((p) => p.id === 'edmarverse');
    const medisim = projectsData.find((p) => p.id === 'medisim-br');
    const tabnews = projectsData.find((p) => p.id === 'clone-tabnews');
    const strong = projectsData.find((p) => p.id === 'strong-performance');
    const maralex = projectsData.find((p) => p.id === 'oficina-maralex');
    const ecommerce = projectsData.find((p) => p.id === 'e-commerce');

    expect(edmarverse?.liveUrl).toBe('https://edmar-araujo-digital-universe.vercel.app/');
    expect(edmarverse?.repoUrl).toBe('https://github.com/EdmarAraujoDev/EDMARVERSE');
    expect(medisim?.repoUrl).toBe('https://github.com/EdmarAraujoDev/medisim-br');
    expect(tabnews?.repoUrl).toBe('https://github.com/EdmarAraujoDev/clone-tabnews');
    expect(strong?.liveUrl).toBe('https://www.strongperformance.com.br/');
    expect(maralex?.liveUrl).toBe('https://www.oficinamaralex.com.br/');
    expect(ecommerce?.liveUrl).toBeUndefined();
    expect(ecommerce?.repoUrl).toBeUndefined();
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
  it('renders Hero Landing initially with resume download and transitions into 3D Universe', async () => {
    render(<App />);

    expect(screen.getByText('DIGITAL UNIVERSE 2.0')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Edmar Araújo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Engenheiro de Software' })).toBeInTheDocument();

    const resumeLink = screen.getByRole('link', { name: /Baixar Currículo/i });
    expect(resumeLink).toHaveAttribute('href', '/cv/curriculo-edmar-araujo.pdf');
    expect(resumeLink).toHaveAttribute('download', 'Curriculo-Edmar-Araujo.pdf');

    expect(screen.getByText('Bacharel')).toBeInTheDocument();
    expect(screen.getByText('Técnico')).toBeInTheDocument();
    expect(screen.getByText('Full Stack')).toBeInTheDocument();

    // Enter 3D Universe from Hero CTA
    fireEvent.click(screen.getByRole('button', { name: /Explorar Universo 3D/i }));

    await waitFor(
      () => {
        expect(screen.getByText('SOL: EDMAR ARAÚJO')).toBeInTheDocument();
        expect(screen.getByText('10/10 CORPOS')).toBeInTheDocument();
      },
      { timeout: 2500 },
    );

    // Return to Hero cover via INÍCIO button in HUD header
    fireEvent.click(screen.getByRole('button', { name: 'INÍCIO' }));
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Baixar Currículo/i })).toBeInTheDocument();
    });
  });

  it('renders HUD header, 10/10 badge, left Sun card, Knowledge switch, and navigates panels cleanly', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Explorar Universo 3D/i }));

    await waitFor(
      () => {
        expect(screen.getByText('DIGITAL UNIVERSE 2.0')).toBeInTheDocument();
        expect(screen.getByText('SOL: EDMAR ARAÚJO')).toBeInTheDocument();
        expect(screen.getByText('10/10 CORPOS')).toBeInTheDocument();
      },
      { timeout: 2500 },
    );

    // Knowledge Constellations active by default, manually toggleable off and back on
    const constellationSwitch = screen.getByRole('switch');
    expect(constellationSwitch).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(constellationSwitch);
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
      { timeout: 8000 },
    );

    // Open CONHECIMENTO -> Technologies + Knowledge Constellation graph
    const knowledgeBtn = screen.getByRole('button', { name: 'CONHECIMENTO' });
    fireEvent.click(knowledgeBtn);

    await waitFor(
      () => {
        expect(screen.getByText('Knowledge Constellation')).toBeInTheDocument();
      },
      { timeout: 8000 },
    );

    // Click live telemetry footer to open Technical Overview
    const telemetryBtn = screen.getByRole('button', { name: /FPS \|/i });
    fireEvent.click(telemetryBtn);

    await waitFor(
      () => {
        expect(screen.getByText('Technical Overview')).toBeInTheDocument();
        expect(screen.getByText('EdmarAraujoDev/EDMARVERSE')).toBeInTheDocument();
      },
      { timeout: 8000 },
    );

    // Escape returns cleanly to overview
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByText('Technical Overview')).not.toBeInTheDocument();
    });

    // In non-WebGL 2D fallback mode, Modo Foguete stays hidden
    expect(screen.queryByRole('button', { name: /Modo Foguete/i })).not.toBeInTheDocument();

    // Click chronological timeline milestone (Fev 2018 SENAI)
    const senaiMilestoneBtn = screen.getByRole('button', { name: /Fev 2018/i });
    fireEvent.click(senaiMilestoneBtn);
    await waitFor(() => {
      expect(
        screen.getByText(/Conclusão do curso Técnico em Eletrotécnica pelo SENAI/i),
      ).toBeInTheDocument();
    });
  }, 15000);

  it('renders Rocket Mode toggle button on WebGL desktop and hides on mobile/touch-only', () => {
    const onToggleFlight = vi.fn();
    const { rerender } = render(
      <TopNavbar
        locale="pt"
        activeNav="home"
        selectedBody={null}
        loadedBodiesCount={10}
        isOverview
        isOrbitPaused={false}
        isFlightMode={false}
        canUseFlightMode
        onSelectNav={vi.fn()}
        onSelectBody={vi.fn()}
        onToggleLocale={vi.fn()}
        onToggleOrbitPause={vi.fn()}
        onToggleFlightMode={onToggleFlight}
        onResetOverview={vi.fn()}
      />,
    );

    const rocketBtn = screen.getByRole('button', { name: /Modo Foguete/i });
    fireEvent.click(rocketBtn);
    expect(onToggleFlight).toHaveBeenCalledTimes(1);

    rerender(
      <TopNavbar
        locale="pt"
        activeNav="home"
        selectedBody={null}
        loadedBodiesCount={10}
        isOverview
        isOrbitPaused={false}
        isFlightMode
        canUseFlightMode={false}
        onSelectNav={vi.fn()}
        onSelectBody={vi.fn()}
        onToggleLocale={vi.fn()}
        onToggleOrbitPause={vi.fn()}
        onToggleFlightMode={onToggleFlight}
        onResetOverview={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole('button', { name: /Modo Foguete|Sair do Voo/i }),
    ).not.toBeInTheDocument();
  });

  it('toggles language between PT and EN', async () => {
    render(<App />);
    const toggleBtn = screen.getByRole('button', { name: /Alternar idioma/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByRole('heading', { name: 'Software Engineer' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Explore 3D Universe/i }));
    await waitFor(
      () => {
        expect(screen.getByText('SUN: EDMAR ARAÚJO')).toBeInTheDocument();
        expect(screen.getByText('PROJECTS')).toBeInTheDocument();
      },
      { timeout: 2500 },
    );
  });

  it('renders bottom-center Fighter HUD KM/H speedometer, RPM bar ref, impact banner ref, and target lock panel when locked onto Mars', () => {
    const hudRefs = {
      current: {
        speedText: null,
        rpmText: null,
        rpmBarMask: null,
        impactBanner: null,
        solarVignette: null,
        solarWarningBanner: null,
        lockBox: null,
        lockLabel: null,
        radarDots: {} as Record<string, HTMLSpanElement | null>,
      } satisfies FlightHudDomRefs,
    };

    const { rerender } = render(
      <FlightFighterHud locale="pt" lockedBodyId="mars" hudRefs={hudRefs} />,
    );

    expect(screen.getByText('00.000')).toBeInTheDocument();
    expect(screen.getByText('KM/H')).toBeInTheDocument();
    expect(screen.getByText('0800 RPM')).toBeInTheDocument();
    expect(screen.getByText('IMPACTO DETECTADO — REPOSICIONANDO...')).toBeInTheDocument();
    expect(screen.getByText('ALERTA: TEMPERATURA CRÍTICA')).toBeInTheDocument();
    expect(screen.getByLabelText('Radar orbital 2D')).toBeInTheDocument();
    expect(screen.getByText('ALVO TRAVADO')).toBeInTheDocument();
    expect(screen.getByText('MARTE — PROJETOS E DESENVOLVIMENTO')).toBeInTheDocument();
    expect(screen.getByText('Pressione [F] para abrir detalhes')).toBeInTheDocument();
    expect(hudRefs.current.speedText).not.toBeNull();
    expect(hudRefs.current.rpmText).not.toBeNull();
    expect(hudRefs.current.rpmBarMask).not.toBeNull();
    expect(hudRefs.current.impactBanner).not.toBeNull();
    expect(hudRefs.current.solarVignette).not.toBeNull();
    expect(hudRefs.current.solarWarningBanner).not.toBeNull();
    expect(hudRefs.current.lockBox).not.toBeNull();
    expect(hudRefs.current.radarDots.voyager).not.toBeNull();

    // Voyager Easter Egg lock message
    rerender(<FlightFighterHud locale="pt" lockedBodyId="voyager" hudRefs={hudRefs} />);
    expect(
      screen.getByText('SONDA VOYAGER DETECTADA — Sinal direto para Edmar Araújo'),
    ).toBeInTheDocument();

    // Cinema mode hides all HUD overlays cleanly
    rerender(<FlightFighterHud locale="pt" lockedBodyId="mars" hudRefs={hudRefs} isCinemaMode />);
    expect(screen.queryByText('ALVO TRAVADO')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Radar orbital 2D')).not.toBeInTheDocument();

    rerender(<FlightFighterHud locale="pt" lockedBodyId={null} hudRefs={hudRefs} />);
    expect(screen.queryByText('ALVO TRAVADO')).not.toBeInTheDocument();
  });

  it('starts Web Audio space engine muted by default and opens/closes Recruiter Mode modal cleanly', () => {
    expect(spaceAudio.isEnabled()).toBe(false);

    render(<App />);
    const recruiterButtons = screen.getAllByRole('button', { name: /Resumo \/ CV/i });
    fireEvent.click(recruiterButtons[0]!);

    const dialog = screen.getByRole('dialog', { name: /Resumo Profissional/i });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('EDMARVERSE (Digital Universe 2.0)')).toBeInTheDocument();
    expect(screen.getByText('MEDISIM BR')).toBeInTheDocument();
    expect(screen.getByText('E-commerce')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Fechar resumo/i }));
    expect(screen.queryByRole('dialog', { name: /Resumo Profissional/i })).not.toBeInTheDocument();
  });

  it('triggers direct flight launch from HeroLanding Pilotar Nave 3D shortcut when enabled', () => {
    const onExplore = vi.fn();
    render(
      <HeroLanding
        isVisible
        locale="pt"
        isExiting={false}
        canUseFlightMode
        onExplore3D={onExplore}
        onToggleLocale={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Pilotar Nave 3D/i }));
    expect(onExplore).toHaveBeenCalledWith('flight');
  });

  it('operates MobileFlightControls joystick, TURBO, LASER, contextual ABRIR, and SAIR without re-renders', () => {
    const touchRef = {
      current: {
        joyX: 0,
        joyY: 0,
        turbo: false,
        fire: false,
        firePending: false,
        rollRequest: 0,
      } satisfies TouchFlightInputState,
    };
    const onOpenLockedBody = vi.fn();
    const onExitFlight = vi.fn();

    const { rerender } = render(
      <MobileFlightControls
        locale="pt"
        lockedBodyId={null}
        touchInputRef={touchRef}
        onOpenLockedBody={onOpenLockedBody}
        onExitFlight={onExitFlight}
      />,
    );

    // ABRIR is hidden when no planet is locked
    expect(screen.queryByRole('button', { name: /Abrir detalhes/i })).not.toBeInTheDocument();

    const joystick = screen.getByRole('application', { name: /Joystick de direção/i });
    vi.spyOn(joystick, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 110,
      bottom: 110,
      width: 110,
      height: 110,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    // Multi-touch: hold joystick with pointerId 1 and TURBO with pointerId 2 simultaneously
    const dispatchPointer = (
      el: Element,
      type: string,
      opts: { pointerId: number; clientX?: number; clientY?: number },
    ) => {
      const ev = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: opts.clientX ?? 0,
        clientY: opts.clientY ?? 0,
      });
      Object.defineProperty(ev, 'pointerId', { value: opts.pointerId });
      fireEvent(el, ev);
    };

    dispatchPointer(joystick, 'pointerdown', { pointerId: 1, clientX: 55, clientY: 55 });
    dispatchPointer(joystick, 'pointermove', { pointerId: 1, clientX: 89, clientY: 21 });
    expect(touchRef.current.joyX).toBeGreaterThan(0.6);
    expect(touchRef.current.joyY).toBeGreaterThan(0.6);

    const turboBtn = screen.getByRole('button', { name: /Turbo Warp/i });
    dispatchPointer(turboBtn, 'pointerdown', { pointerId: 2 });
    expect(touchRef.current.turbo).toBe(true);

    const laserBtn = screen.getByRole('button', { name: /Disparar Laser/i });
    dispatchPointer(laserBtn, 'pointerdown', { pointerId: 3 });
    expect(touchRef.current.fire).toBe(true);
    expect(touchRef.current.firePending).toBe(true);
    dispatchPointer(laserBtn, 'pointerup', { pointerId: 3 });
    expect(touchRef.current.fire).toBe(false);

    dispatchPointer(turboBtn, 'pointerup', { pointerId: 2 });
    expect(touchRef.current.turbo).toBe(false);

    dispatchPointer(joystick, 'pointerup', { pointerId: 1 });
    expect(touchRef.current.joyX).toBe(0);
    expect(touchRef.current.joyY).toBe(0);

    // Contextual ABRIR appears when Target Lock hits Mars and opens planet details
    rerender(
      <MobileFlightControls
        locale="pt"
        lockedBodyId="mars"
        touchInputRef={touchRef}
        onOpenLockedBody={onOpenLockedBody}
        onExitFlight={onExitFlight}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Abrir detalhes de Marte/i }));
    expect(onOpenLockedBody).toHaveBeenCalledWith('mars');

    fireEvent.click(screen.getByRole('button', { name: /Sair do Modo Foguete/i }));
    expect(onExitFlight).toHaveBeenCalledTimes(1);
  });

  it('executes DevTerminal commands and isolates keyboard shortcuts while terminal input is focused', () => {
    const onGotoBody = vi.fn();
    const onStartFlight = vi.fn();
    const onToggleTour = vi.fn();
    const onOpenCv = vi.fn();
    const onToggleWireframe = vi.fn();
    const onClose = vi.fn();
    const parentHotkeySpy = vi.fn();

    render(
      <div onKeyDown={parentHotkeySpy}>
        <DevTerminal
          isOpen
          locale="pt"
          isWireframeMode={false}
          isAutoTourActive={false}
          onClose={onClose}
          onGotoBody={onGotoBody}
          onStartFlight={onStartFlight}
          onToggleTour={onToggleTour}
          onOpenCv={onOpenCv}
          onToggleWireframe={onToggleWireframe}
        />
      </div>,
    );

    const input = screen.getByLabelText('Comando do terminal');
    fireEvent.keyDown(input, { key: 'h', code: 'KeyH' });
    fireEvent.keyDown(input, { key: 'x', code: 'KeyX' });
    expect(parentHotkeySpy).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'goto jupiter' } });
    fireEvent.submit(input.closest('form')!);
    expect(onGotoBody).toHaveBeenCalledWith('jupiter');

    fireEvent.change(input, { target: { value: 'fly' } });
    fireEvent.submit(input.closest('form')!);
    expect(onStartFlight).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { value: 'tour' } });
    fireEvent.submit(input.closest('form')!);
    expect(onToggleTour).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { value: 'cv' } });
    fireEvent.submit(input.closest('form')!);
    expect(onOpenCv).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { value: 'wireframe' } });
    fireEvent.submit(input.closest('form')!);
    expect(onToggleWireframe).toHaveBeenCalledTimes(1);

    fireEvent.change(input, { target: { value: 'exit' } });
    fireEvent.submit(input.closest('form')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('displays discreet WebGL fallback notice inside RecruiterSummaryModal and tracks explored projects', async () => {
    const { unmount } = render(
      <RecruiterSummaryModal isOpen locale="pt" webglUnavailableNotice onClose={vi.fn()} />,
    );
    expect(screen.getByText(/WebGL indisponível neste dispositivo/i)).toBeInTheDocument();
    unmount();

    // Test App Exploration counter (Explorados: 0/6 -> 1/6) & Cinema/Performance toggle in 3D view
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Explorar Universo 3D/i }));
    await waitFor(
      () => {
        expect(screen.getByText('Explorados: 0/6')).toBeInTheDocument();
      },
      { timeout: 2500 },
    );

    const recruiterBtns = screen.getAllByRole('button', { name: /Resumo \/ CV/i });
    fireEvent.click(recruiterBtns[recruiterBtns.length - 1]!);
    const liveBtns = screen.getAllByRole('link', { name: /Acessar Site/i });
    fireEvent.click(liveBtns[0]!);

    await waitFor(() => {
      expect(screen.getByText('Explorados: 1/6')).toBeInTheDocument();
      expect(screen.getByText('Primeiro Projeto Explorado (1/6)')).toBeInTheDocument();
    });
  });

  it('defines all 4 ships, persists shipId to localStorage, and normalizes size via Box3', () => {
    expect(shipsData.map((s) => s.id)).toEqual([
      'mini-rocket',
      'space-ship-2',
      'space-ship-3',
      'rocket-ship-4',
    ]);
    expect(shipsData.map((s) => s.name.pt)).toEqual(['Caça', 'Nave', 'Ships', 'Foguete']);
    expect(shipsData.map((s) => s.name.en)).toEqual(['Caça', 'Nave', 'Ships', 'Foguete']);
    expect(shipsData[0]?.modelUrl).toBeNull();
    expect(shipsData[1]?.modelUrl).toBe('/models/ships/space_ship 2.glb');
    expect(shipsData[2]?.modelUrl).toBe('/models/ships/space_ship 3.glb');
    expect(shipsData[3]?.modelUrl).toBe('/models/ships/rocket_ship 4.glb');

    const memStore = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => memStore.get(k) ?? null,
        setItem: (k: string, v: string) => {
          memStore.set(k, v);
        },
        removeItem: (k: string) => {
          memStore.delete(k);
        },
        clear: () => memStore.clear(),
      },
    });

    expect(readStoredShipId()).toBe(DEFAULT_SHIP_ID);
    persistShipId('space-ship-3');
    expect(readStoredShipId()).toBe('space-ship-3');

    // Box3 size normalization check
    const rawGroup = new THREE.Group();
    const bigMesh = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4, 2),
      new THREE.MeshStandardMaterial(),
    );
    bigMesh.castShadow = true;
    bigMesh.receiveShadow = true;
    rawGroup.add(bigMesh);

    const normalized = normalizeShipGroup(rawGroup, 0.16, Math.PI);
    const outBox = new THREE.Box3().setFromObject(normalized);
    const outSize = new THREE.Vector3();
    outBox.getSize(outSize);
    expect(Math.max(outSize.x, outSize.y, outSize.z)).toBeCloseTo(0.16, 4);
    expect(bigMesh.castShadow).toBe(true); // original stays untouched
    normalized.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        expect(obj.castShadow).toBe(false);
        expect(obj.receiveShadow).toBe(false);
      }
    });
  });

  it('normalizes LinkedIn & GitHub URLs, computes deterministic Community Star positions, isolates form shortcuts, and detects card network', () => {
    expect(normalizeProfileUrl('@EdmarAraujoDev')).toBe('https://github.com/EdmarAraujoDev');
    expect(normalizeProfileUrl('github.com/EdmarAraujoDev/')).toBe(
      'https://github.com/EdmarAraujoDev',
    );
    expect(
      normalizeProfileUrl('linkedin.com/in/edmar-araujo?utm_source=share&utm_campaign=copy/'),
    ).toBe('https://www.linkedin.com/in/edmar-araujo');
    expect(normalizeProfileUrl('www.linkedin.com/in/edmar_araujo%20/')).toBe(
      'https://www.linkedin.com/in/edmar_araujo%20',
    );
    expect(PROFILE_URL_REGEX.test(normalizeProfileUrl('https://github.com/EdmarAraujoDev'))).toBe(
      true,
    );
    expect(
      PROFILE_URL_REGEX.test(
        normalizeProfileUrl('linkedin.com/in/edmar-araujo?utm_source=share_via'),
      ),
    ).toBe(true);
    expect(PROFILE_URL_REGEX.test(normalizeProfileUrl('https://evil.com/user'))).toBe(false);

    const posA = computeCommunityStarPositionInto('star-123', new THREE.Vector3());
    const posB = computeCommunityStarPositionInto('star-123', new THREE.Vector3());
    expect(posA.x).toBe(posB.x);
    expect(posA.y).toBe(posB.y);
    expect(posA.z).toBe(posB.z);
    // Dedicated outer Community Constellation region well outside Neptune (orbitRadius 20.1) & orbital plane
    expect(posA.length()).toBeGreaterThanOrEqual(25);
    expect(posA.y).toBeGreaterThanOrEqual(5.4);
    expect(posA.z).toBeLessThan(-10);

    const hotkeySpy = vi.fn();
    const { rerender } = render(
      <div onKeyDown={hotkeySpy} onKeyUp={hotkeySpy}>
        <LeaveStarForm locale="pt" starsCount={3} onStarCreated={vi.fn()} />
        <CommunityStarInfoCard
          locale="pt"
          star={{
            id: 'star-123',
            name: 'Edmar Araújo',
            github_url: 'https://github.com/EdmarAraujoDev',
            created_at: '2026-12-21T00:00:00Z',
          }}
          onClose={vi.fn()}
        />
      </div>,
    );

    const nameInput = screen.getByLabelText('Nome');
    ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyH', 'KeyX', 'KeyQ', 'KeyE', 'KeyR', 'Backquote'].forEach(
      (code) => {
        fireEvent.keyDown(nameInput, { code });
        fireEvent.keyUp(nameInput, { code });
      },
    );
    expect(hotkeySpy).not.toHaveBeenCalled();

    expect(screen.getByText('★ Edmar Araújo faz parte deste universo')).toBeInTheDocument();
    const ghLink = screen.getByRole('link', { name: /Ver GitHub/i });
    expect(ghLink).toHaveAttribute('href', 'https://github.com/EdmarAraujoDev');
    expect(ghLink).toHaveAttribute('target', '_blank');
    expect(ghLink).toHaveAttribute('rel', 'noopener noreferrer');

    rerender(
      <div onKeyDown={hotkeySpy} onKeyUp={hotkeySpy}>
        <CommunityStarInfoCard
          locale="pt"
          star={{
            id: 'star-456',
            name: 'Edmar LinkedIn',
            github_url: 'https://www.linkedin.com/in/edmar-araujo',
            created_at: '2026-12-21T00:00:00Z',
          }}
          onClose={vi.fn()}
        />
      </div>,
    );
    const liLink = screen.getByRole('link', { name: /Ver LinkedIn/i });
    expect(liLink).toHaveAttribute('href', 'https://www.linkedin.com/in/edmar-araujo');
  });

  it('defines 5 distinct 3D Spatial Hall achievements, persists IDs to localStorage, and renders locked vs unlocked card states', () => {
    expect(achievementsData).toHaveLength(5);
    const geometries = new Set(achievementsData.map((a) => a.geometryKind));
    expect(geometries.size).toBe(5);

    // Every monument sits in elevated front-midground arc clear of planets, constellations & community stars
    for (const item of achievementsData) {
      expect(item.position[1]).toBeGreaterThanOrEqual(5.6);
      expect(Math.abs(item.position[0])).toBeLessThanOrEqual(7);
      expect(item.position[2]).toBeGreaterThan(-10);
    }

    const storageMap = new Map<string, string>();
    const prevStorage = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => storageMap.get(key) ?? null,
        setItem: (key: string, val: string) => {
          storageMap.set(key, val);
        },
        removeItem: (key: string) => {
          storageMap.delete(key);
        },
      },
    });

    try {
      persistAchievementIds(['first_project', 'invalid_id', 'first_project', 'meteors_5']);
      const storedRaw = storageMap.get(ACHIEVEMENTS_STORAGE_KEY);
      expect(storedRaw).toBeDefined();
      expect(readStoredAchievementIds()).toEqual(['first_project', 'meteors_5']);
    } finally {
      if (prevStorage) {
        Object.defineProperty(window, 'localStorage', prevStorage);
      }
    }

    const sample = achievementsData[0]!;
    const onClose = vi.fn();
    const { rerender } = render(
      <AchievementInfoCard achievement={sample} isUnlocked={false} locale="pt" onClose={onClose} />,
    );
    expect(screen.getByText('🔒 Conquista Bloqueada')).toBeInTheDocument();
    expect(screen.getByText(sample.unlockHint.pt)).toBeInTheDocument();

    rerender(<AchievementInfoCard achievement={sample} isUnlocked locale="pt" onClose={onClose} />);
    expect(
      screen.getByText(`🏆 ${sample.title.pt} — Desbloqueada!`),
    ).toBeInTheDocument();
    expect(screen.getByText(sample.description.pt)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Fechar conquista/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('enforces Mobile Kit performance limits (DPR 1, no antialias, reduced stars/asteroids) when innerWidth < 768 or maxTouchPoints > 0', () => {
    const prevWidth = window.innerWidth;
    const prevDpr = window.devicePixelRatio;
    const prevTouchPoints = Object.getOwnPropertyDescriptor(navigator, 'maxTouchPoints');

    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 3 });
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 });

    try {
      const { result } = renderHook(() => useUniversePerformance());
      expect(result.current.isMobile).toBe(true);
      expect(result.current.maxPixelRatio).toBe(1);
      expect(result.current.dpr).toEqual([1, 1]);
      expect(result.current.antialias).toBe(false);
      expect(result.current.starCount).toBeLessThanOrEqual(480);
      expect(result.current.asteroidCount).toBeLessThanOrEqual(20);
      expect(result.current.textureScale).toBe('low');
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: prevWidth });
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: prevDpr });
      if (prevTouchPoints) {
        Object.defineProperty(navigator, 'maxTouchPoints', prevTouchPoints);
      }
    }
  });

  it('guards Supabase client initialization against missing, whitespace, or invalid URLs', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      expect(createSafeSupabaseClient(undefined, undefined)).toBeNull();
      expect(createSafeSupabaseClient('   ', 'anon-key')).toBeNull();
      expect(createSafeSupabaseClient('[https://example.supabase.co]', 'anon-key')).toBeNull();
      expect(createSafeSupabaseClient('ftp://example.supabase.co', 'anon-key')).toBeNull();
      expect(createSafeSupabaseClient('https://example.supabase.co', '   ')).toBeNull();
      const valid = createSafeSupabaseClient('  https://example.supabase.co  ', '  anon-key  ');
      expect(valid).not.toBeNull();
    } finally {
      warnSpy.mockRestore();
    }
  });
});
