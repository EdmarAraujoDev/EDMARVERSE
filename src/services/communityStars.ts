/// <reference types="vite/client" />
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as THREE from 'three';

export const MAX_COMMUNITY_STARS = 500;

function hashSeed(input: string, salt: number): number {
  let hash = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return (hash >>> 0) / 4294967295;
}

/**
 * Computes a deterministic fixed 3D position inside a dedicated "Community Constellation"
 * sector well outside Neptune's orbit (radius 25.5..33.5, elevated y +5.4..+11.2, rear arc)
 * purely from star.id so no stars cross planetary orbits or collide near the Sun.
 */
export function computeCommunityStarPositionInto(id: string, out: THREE.Vector3): THREE.Vector3 {
  const uArc = hashSeed(id, 17);
  const uRadius = hashSeed(id, 53);
  const uHeight = hashSeed(id, 97);

  // Arc centered at -Z (-PI/2) spanning +-0.68 rad behind/above the outer solar system
  const angle = -Math.PI * 0.5 + (uArc - 0.5) * 1.36;
  const radius = 25.5 + uRadius * 8.0;
  const y = 5.4 + uHeight * 5.8;

  out.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  return out;
}

export interface CommunityStar {
  id: string;
  name: string;
  github_url: string;
  created_at: string;
}

export const PROFILE_URL_REGEX =
  /^https:\/\/(github\.com\/[A-Za-z0-9-]+|(www\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]+)$/;

function isValidSupabaseHttpUrl(value: string): boolean {
  if (!value.startsWith('http://') && !value.startsWith('https://')) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Safely creates a Supabase client only when VITE_SUPABASE_URL is a valid HTTP(S) URL
 * and VITE_SUPABASE_ANON_KEY is non-empty, preventing module-load crashes in production.
 */
export function createSafeSupabaseClient(
  rawUrl?: string,
  rawKey?: string,
): SupabaseClient | null {
  const url = rawUrl?.trim() ?? '';
  const key = rawKey?.trim() ?? '';

  if (!url || !key || !isValidSupabaseHttpUrl(url)) {
    console.warn(
      '[Digital Universe 2.0] Supabase client disabled: missing or invalid VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.',
    );
    return null;
  }

  try {
    return createClient(url, key);
  } catch {
    console.warn('[Digital Universe 2.0] Failed to initialize Supabase client safely.');
    return null;
  }
}

export const supabase: SupabaseClient | null = createSafeSupabaseClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);

/**
 * Strips whitespace, tracking query params (?utm_source=...), and trailing slashes,
 * normalizing LinkedIn and GitHub profiles into canonical HTTPS URLs.
 */
export function normalizeProfileUrl(rawUrl: string): string {
  const withoutSpaces = rawUrl.trim().replace(/\s+/g, '');
  if (!withoutSpaces) return '';

  const withoutQuery = (withoutSpaces.split('?')[0] ?? '').split('#')[0] ?? '';
  const cleaned = withoutQuery.replace(/\/+$/, '');
  if (!cleaned) return '';

  if (cleaned.startsWith('@')) {
    const handle = cleaned.slice(1).replace(/^\/+|\/+$/g, '');
    return handle ? `https://github.com/${handle}` : '';
  }

  if (/^(https?:\/\/)?(www\.)?linkedin\.com\/in\//i.test(cleaned)) {
    const pathPart = cleaned.replace(/^(https?:\/\/)?(www\.)?linkedin\.com/i, '');
    return `https://www.linkedin.com${pathPart}`;
  }

  if (/^(https?:\/\/)?(www\.)?github\.com\//i.test(cleaned)) {
    const pathPart = cleaned.replace(/^(https?:\/\/)?(www\.)?github\.com/i, '');
    return `https://github.com${pathPart}`;
  }

  if (/^[A-Za-z0-9-]+$/.test(cleaned)) {
    return `https://github.com/${cleaned}`;
  }

  return cleaned;
}

/**
 * Fetches up to 500 community stars ordered newest-first.
 * Returns [] silently on offline/network errors so the 3D universe never breaks.
 */
export async function fetchCommunityStars(): Promise<CommunityStar[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('community_stars')
      .select('id, name, github_url, created_at')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error || !Array.isArray(data)) {
      return [];
    }

    return data.filter(
      (item): item is CommunityStar =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.github_url === 'string' &&
        typeof item.created_at === 'string',
    );
  } catch {
    return [];
  }
}

/**
 * Validates and inserts a new community star into Supabase.
 * Normalizes LinkedIn/GitHub URLs and handles PostgreSQL 23505 duplicates cleanly.
 */
export async function addCommunityStar(name: string, rawUrl: string): Promise<CommunityStar> {
  const cleanName = name.trim();
  if (cleanName.length < 2 || cleanName.length > 25) {
    throw new Error('O nome deve ter entre 2 e 25 caracteres.');
  }

  const normalizedUrl = normalizeProfileUrl(rawUrl);
  if (!PROFILE_URL_REGEX.test(normalizedUrl)) {
    throw new Error('Insira um link válido do GitHub ou LinkedIn (ex.: linkedin.com/in/seu-perfil)');
  }

  if (!supabase) {
    throw new Error('Conexão com o Supabase não configurada neste ambiente.');
  }

  const { data, error } = await supabase
    .from('community_stars')
    .insert([{ name: cleanName, github_url: normalizedUrl }])
    .select('id, name, github_url, created_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Este perfil já tem uma estrela no universo!');
    }
    throw new Error('Não foi possível registrar sua estrela agora. Tente novamente.');
  }

  if (!data || typeof data.id !== 'string') {
    throw new Error('Resposta inválida ao criar estrela na comunidade.');
  }

  return data as CommunityStar;
}
