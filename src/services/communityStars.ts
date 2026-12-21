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
 * Computes a deterministic fixed 3D ring/halo coordinate around the solar system
 * purely from star.id so zero extra database columns are needed.
 */
export function computeCommunityStarPositionInto(id: string, out: THREE.Vector3): THREE.Vector3 {
  const uAngle = hashSeed(id, 17);
  const uRadius = hashSeed(id, 53);
  const uHeight = hashSeed(id, 97);

  const angle = uAngle * Math.PI * 2;
  const radius = 12.2 + uRadius * 12.6;
  const ySign = uHeight >= 0.5 ? 1 : -1;
  const yMag = 0.9 + Math.abs(uHeight * 2 - 1) * 3.4;

  out.set(Math.cos(angle) * radius, ySign * yMag, Math.sin(angle) * radius);
  return out;
}

export interface CommunityStar {
  id: string;
  name: string;
  github_url: string;
  created_at: string;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const GITHUB_URL_REGEX = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/?$/;

const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

/**
 * Normalizes @username, github.com/user, www.github.com/user, or http://github.com/user
 * into a canonical https://github.com/user URL.
 */
export function normalizeGithubUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\s+/g, '');
  if (!trimmed) return '';

  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1).replace(/^\/+|\/+$/g, '');
    return handle ? `https://github.com/${handle}` : '';
  }

  let normalized = trimmed;
  if (/^www\.github\.com\//i.test(normalized)) {
    normalized = `https://github.com/${normalized.slice('www.github.com/'.length)}`;
  } else if (/^github\.com\//i.test(normalized)) {
    normalized = `https://github.com/${normalized.slice('github.com/'.length)}`;
  } else if (/^http:\/\/(www\.)?github\.com\//i.test(normalized)) {
    normalized = normalized.replace(/^http:\/\/(www\.)?github\.com\//i, 'https://github.com/');
  } else if (/^https:\/\/www\.github\.com\//i.test(normalized)) {
    normalized = normalized.replace(/^https:\/\/www\.github\.com\//i, 'https://github.com/');
  } else if (/^https:\/\/github\.com\//i.test(normalized)) {
    normalized = `https://github.com/${normalized.slice('https://github.com/'.length)}`;
  } else if (/^[A-Za-z0-9-]+$/.test(normalized)) {
    normalized = `https://github.com/${normalized}`;
  }

  return normalized.replace(/\/+$/, '');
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
 * Normalizes github.com/... or @handle and handles PostgreSQL 23505 duplicates cleanly.
 */
export async function addCommunityStar(name: string, rawUrl: string): Promise<CommunityStar> {
  const cleanName = name.trim();
  if (cleanName.length < 2 || cleanName.length > 25) {
    throw new Error('O nome deve ter entre 2 e 25 caracteres.');
  }

  const normalizedUrl = normalizeGithubUrl(rawUrl);
  if (!GITHUB_URL_REGEX.test(normalizedUrl)) {
    throw new Error('Informe um link válido do GitHub (ex.: https://github.com/seu-usuario).');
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
      throw new Error('Este perfil do GitHub já tem uma estrela no universo!');
    }
    throw new Error('Não foi possível registrar sua estrela agora. Tente novamente.');
  }

  if (!data || typeof data.id !== 'string') {
    throw new Error('Resposta inválida ao criar estrela na comunidade.');
  }

  return data as CommunityStar;
}
