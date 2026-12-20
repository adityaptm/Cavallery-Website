import fs from "fs";
import path from "path";
import { query, isMySqlConfigured } from "@/lib/mysql";

export interface GameInfo {
  slug: string;
  title: string;
  category: string;
  is_ranked: boolean;
  max_score_limit: number;
}

export interface ScoreSubmission {
  game_slug: string;
  player_name: string;
  device_id: string;
  score: number;
  duration_seconds: number;
}

export interface LeaderboardEntry {
  rank: number;
  player_name: string;
  device_id?: string;
  score: number;
  duration_seconds: number;
  created_at: string;
}

export interface GameStats {
  rekor_teratas: number;
  total_pemain: number;
  sesi_dimainkan: number;
  rata_rata_skor: number;
}

export interface PlayerRankResult {
  player_rank: number;
  total_players: number;
  best_score: number;
}

// Data Directory for JSON Fallback
const DATA_DIR = path.join(process.cwd(), "src", "data");
const SESSIONS_FILE = path.join(DATA_DIR, "game-sessions.json");

export const RANKED_GAMES: Record<string, GameInfo> = {
  "anterine-ke-theater": {
    slug: "anterine-ke-theater",
    title: "Game Anterine Ke Theater",
    category: "Adventure",
    is_ranked: true,
    max_score_limit: 500000,
  },
  "grasshopper-collector": {
    slug: "grasshopper-collector",
    title: "Game Belalang Yang Membangkang",
    category: "Arcade",
    is_ranked: true,
    max_score_limit: 100000,
  },
  "jumping-adventure": {
    slug: "jumping-adventure",
    title: "Game Bibir Yang Telah Dicuri",
    category: "Adventure",
    is_ranked: true,
    max_score_limit: 100000,
  },
};

// Indonesian Simple Bad Words Filter
const BAD_WORDS = [
  "anjing", "babi", "bangsat", "kontol", "memek", "jembut", "pantek", "itil",
  "perek", "lonte", "pepek", "ngentot", "tai", "bajingan", "asu", "kampang",
  "kimak", "puki", "bocil", "tolol", "goblok", "idiot", "bego", "fak", "fuck",
  "bitch", "shit", "asshole", "cunt", "dick", "pussy"
];

export function validatePlayerName(name: string): { valid: boolean; error?: string; cleanName: string } {
  const trimmed = (name || "").trim();
  if (trimmed.length < 3) {
    return { valid: false, error: "Nama minimal 3 karakter.", cleanName: trimmed };
  }
  if (trimmed.length > 20) {
    return { valid: false, error: "Nama maksimal 20 karakter.", cleanName: trimmed };
  }
  // Only letters, numbers, underscore, space
  const nameRegex = /^[a-zA-Z0-9_ ]+$/;
  if (!nameRegex.test(trimmed)) {
    return { valid: false, error: "Nama hanya boleh berisi huruf, angka, spasi, dan underscore.", cleanName: trimmed };
  }

  // Check bad words
  const lower = trimmed.toLowerCase();
  for (const word of BAD_WORDS) {
    if (lower.includes(word)) {
      return { valid: false, error: "Nama mengandung kata yang tidak pantas. Gunakan nama lain ya!", cleanName: trimmed };
    }
  }

  return { valid: true, cleanName: trimmed };
}

// In-Memory Rate Limiter (Max 10 submissions per minute per IP / Device ID)
interface RateLimitRecord {
  count: number;
  resetTime: number;
}
const rateLimitMap = new Map<string, RateLimitRecord>();

export function checkRateLimit(key: string, limit = 10, windowMs = 60000): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(key);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count += 1;
  return true;
}

// Local JSON File Helper
function readLocalScores(): any[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(SESSIONS_FILE)) {
      const content = fs.readFileSync(SESSIONS_FILE, "utf-8");
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn("Could not read local game-sessions.json:", err);
  }
  return [];
}

function writeLocalScore(scoreObj: any): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const current = readLocalScores();
    current.push(scoreObj);
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(current, null, 2), "utf-8");
  } catch (err) {
    console.warn("Could not save to local game-sessions.json:", err);
  }
}

/**
 * Save player score into database (with fallback to local JSON)
 */
export async function savePlayerScore(sub: ScoreSubmission): Promise<{ success: boolean; id?: number | string }> {
  const { game_slug, player_name, device_id, score, duration_seconds } = sub;

  // 1. Coba simpan ke MySQL Hostinger
  if (isMySqlConfigured()) {
    try {
      await ensureGamesTables();
      const res = await query<any>(
        `INSERT INTO game_scores (game_slug, player_name, device_id, score, duration_seconds) 
         VALUES (?, ?, ?, ?, ?)`,
        [game_slug, player_name, device_id, score, duration_seconds]
      );
      if (res && res.insertId) {
        return { success: true, id: res.insertId };
      }
    } catch (e: any) {
      console.error("[MySQL] savePlayerScore error:", e?.message);
    }
  }

  // 2. Fallback simpan ke local JSON
  const newId = Date.now();
  writeLocalScore({
    id: newId,
    game_id: game_slug,
    game_slug: game_slug,
    player_id: device_id,
    device_id: device_id,
    username: player_name,
    player_name: player_name,
    score,
    duration_seconds,
    played_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  });

  return { success: true, id: newId };
}

/**
 * Get Leaderboard (Top N unique players, combining game_scores & legacy game_sessions)
 */
export async function getGameLeaderboard(game_slug: string, limit = 10): Promise<LeaderboardEntry[]> {
  // 1. MySQL: Gabungkan tabel baru (game_scores) + tabel lama (game_sessions & players)
  if (isMySqlConfigured()) {
    await ensureGamesTables();
    try {
      const rows = await query<any[]>(
        `SELECT 
           MIN(player_name) AS player_name,
           MAX(device_id) AS device_id,
           MAX(score) AS score,
           MIN(duration_seconds) AS duration_seconds,
           MIN(created_at) AS created_at
         FROM (
           SELECT player_name, device_id, score, duration_seconds, created_at
           FROM game_scores
           WHERE game_slug = ?
           UNION ALL
           SELECT COALESCE(p.username, 'Pemain') AS player_name, gs.player_id AS device_id, gs.score, gs.duration_seconds, gs.played_at AS created_at
           FROM game_sessions gs
           LEFT JOIN players p ON gs.player_id = p.id
           WHERE gs.game_id = ?
         ) AS combined
         GROUP BY LOWER(player_name)
         ORDER BY score DESC, created_at ASC
         LIMIT ?`,
        [game_slug, game_slug, limit]
      );

      if (rows && Array.isArray(rows)) {
        return rows.map((r, idx) => {
          const parsed = r.created_at ? new Date(r.created_at) : null;
          const iso = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
          return {
            rank: idx + 1,
            player_name: r.player_name || "Pemain",
            device_id: r.device_id,
            score: Number(r.score) || 0,
            duration_seconds: Number(r.duration_seconds) || 0,
            created_at: iso,
            played_at: iso,
          };
        });
      }
    } catch (err) {
      console.warn("[MySQL] Combined getGameLeaderboard error, trying game_scores directly:", err);
      try {
        const directRows = await query<any[]>(
          `SELECT 
             MIN(player_name) AS player_name,
             MAX(device_id) AS device_id,
             MAX(score) AS score,
             MIN(duration_seconds) AS duration_seconds,
             MIN(created_at) AS created_at
           FROM game_scores
           WHERE game_slug = ?
           GROUP BY LOWER(player_name)
           ORDER BY score DESC, created_at ASC
           LIMIT ${Number(limit) || 10}`,
          [game_slug]
        );
        if (directRows && Array.isArray(directRows)) {
          return directRows.map((r, idx) => {
            const parsed = r.created_at ? new Date(r.created_at) : null;
            const iso = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
            return {
              rank: idx + 1,
              player_name: r.player_name || "Pemain",
              device_id: r.device_id,
              score: Number(r.score) || 0,
              duration_seconds: Number(r.duration_seconds) || 0,
              created_at: iso,
              played_at: iso,
            };
          });
        }
      } catch (errDirect) {
        console.warn("[MySQL] Direct game_scores fallback error:", errDirect);
      }
      try {
        const rows = await query<any[]>(
          `SELECT id, game_slug, player_name, device_id, score, duration_seconds, created_at 
           FROM v_best_scores 
           WHERE game_slug = ? 
           ORDER BY score DESC, created_at ASC 
           LIMIT ?`,
          [game_slug, limit]
        );
        if (rows && Array.isArray(rows)) {
          return rows.map((r, idx) => {
            const parsed = r.created_at ? new Date(r.created_at) : null;
            const iso = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
            return {
              rank: idx + 1,
              player_name: r.player_name || "Pemain",
              device_id: r.device_id,
              score: Number(r.score) || 0,
              duration_seconds: Number(r.duration_seconds) || 0,
              created_at: iso,
              played_at: iso,
            };
          });
        }
      } catch (err2) {
        console.warn("[MySQL] v_best_scores fallback error:", err2);
      }
    }
  }

  // 2. Fallback JSON
  const all = readLocalScores();
  const matches = all.filter((s) => (s.game_slug === game_slug || s.game_id === game_slug));

  // Map 1 best score per device_id or player_name
  const bestMap = new Map<string, any>();
  for (const s of matches) {
    const key = (s.device_id || s.player_id || s.player_name || s.username || "").toLowerCase();
    const sc = Number(s.score) || 0;
    if (!bestMap.has(key) || sc > bestMap.get(key).score) {
      bestMap.set(key, s);
    }
  }

  const sorted = Array.from(bestMap.values())
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))
    .slice(0, limit);

  return sorted.map((s, idx) => {
    const rawDate = s.played_at || s.created_at;
    const parsed = rawDate ? new Date(rawDate) : null;
    const iso = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
    return {
      rank: idx + 1,
      player_name: s.player_name || s.username || "Pemain",
      device_id: s.device_id || s.player_id,
      score: Number(s.score) || 0,
      duration_seconds: Number(s.duration_seconds) || 0,
      created_at: iso,
      played_at: iso,
    };
  });
}

/**
 * Get Aggregated Game Statistics (combining game_scores & legacy game_sessions)
 */
export async function getGameStats(game_slug: string): Promise<GameStats> {
  // 1. MySQL: Gabungkan statistik dari game_scores + game_sessions + game_plays
  if (isMySqlConfigured()) {
    await ensureGamesTables();
    let playCount = 0;
    try {
      const gpRows = await query<any[]>(
        "SELECT COUNT(*) AS total FROM game_plays WHERE game_slug = ?",
        [game_slug]
      );
      playCount = Number(gpRows?.[0]?.total || 0);
    } catch {}

    try {
      const rows = await query<any[]>(
        `SELECT 
           COALESCE(MAX(score), 0) AS rekor_teratas,
           COUNT(DISTINCT LOWER(player_name)) AS total_pemain,
           COUNT(*) AS sesi_dimainkan,
           ROUND(COALESCE(AVG(score), 0), 1) AS rata_rata_skor
         FROM (
           SELECT player_name, score
           FROM game_scores
           WHERE game_slug = ?
           UNION ALL
           SELECT COALESCE(p.username, gs.player_id) AS player_name, gs.score
           FROM game_sessions gs
           LEFT JOIN players p ON gs.player_id = p.id
           WHERE gs.game_id = ?
         ) AS combined`,
        [game_slug, game_slug]
      );

      if (rows && rows.length > 0) {
        const r = rows[0];
        return {
          rekor_teratas: Number(r.rekor_teratas) || 0,
          total_pemain: Number(r.total_pemain) || 0,
          sesi_dimainkan: Math.max(Number(r.sesi_dimainkan) || 0, playCount),
          rata_rata_skor: Number(r.rata_rata_skor) || 0,
        };
      }
    } catch (err) {
      console.warn("[MySQL] Combined getGameStats error, trying game_scores directly:", err);
      try {
        const directRows = await query<any[]>(
          `SELECT 
             COALESCE(MAX(score), 0) AS rekor_teratas,
             COUNT(DISTINCT LOWER(player_name)) AS total_pemain,
             COUNT(*) AS sesi_dimainkan,
             ROUND(COALESCE(AVG(score), 0), 1) AS rata_rata_skor
           FROM game_scores
           WHERE game_slug = ?`,
          [game_slug]
        );
        if (directRows && directRows.length > 0) {
          const r = directRows[0];
          return {
            rekor_teratas: Number(r.rekor_teratas) || 0,
            total_pemain: Number(r.total_pemain) || 0,
            sesi_dimainkan: Math.max(Number(r.sesi_dimainkan) || 0, playCount),
            rata_rata_skor: Number(r.rata_rata_skor) || 0,
          };
        }
      } catch {}
      try {
        const rows = await query<any[]>(
          `SELECT rekor_teratas, total_pemain, sesi_dimainkan, rata_rata_skor 
           FROM v_game_stats 
           WHERE game_slug = ?`,
          [game_slug]
        );
        if (rows && rows.length > 0) {
          const r = rows[0];
          return {
            rekor_teratas: Number(r.rekor_teratas) || 0,
            total_pemain: Number(r.total_pemain) || 0,
            sesi_dimainkan: Math.max(Number(r.sesi_dimainkan) || 0, playCount),
            rata_rata_skor: Number(r.rata_rata_skor) || 0,
          };
        }
      } catch (err2) {
        console.warn("[MySQL] v_game_stats fallback error:", err2);
      }
    }
  }

  // 2. Fallback JSON
  const all = readLocalScores();
  const matches = all.filter((s) => (s.game_slug === game_slug || s.game_id === game_slug));

  if (matches.length === 0) {
    return {
      rekor_teratas: 0,
      total_pemain: 0,
      sesi_dimainkan: 0,
      rata_rata_skor: 0,
    };
  }

  const scores = matches.map((m) => Number(m.score) || 0);
  const players = new Set(matches.map((m) => (m.device_id || m.player_id || m.player_name || m.username || "").toLowerCase()));
  const totalScore = scores.reduce((a, b) => a + b, 0);

  return {
    rekor_teratas: Math.max(...scores, 0),
    total_pemain: players.size,
    sesi_dimainkan: matches.length,
    rata_rata_skor: Math.round((totalScore / matches.length) * 10) / 10,
  };
}

/**
 * Get Rank of a specific player (device_id)
 */
export async function getPlayerRank(game_slug: string, device_id: string): Promise<PlayerRankResult> {
  if (!device_id) {
    return { player_rank: 0, total_players: 0, best_score: 0 };
  }

  // 1. MySQL
  if (isMySqlConfigured()) {
    try {
      // Dapatkan skor terbaik pemain ini
      const myRows = await query<any[]>(
        `SELECT score FROM v_best_scores WHERE game_slug = ? AND device_id = ? LIMIT 1`,
        [game_slug, device_id]
      );

      if (myRows && myRows.length > 0) {
        const myScore = Number(myRows[0].score) || 0;

        const countBetterRows = await query<any[]>(
          `SELECT COUNT(*) as rank_above FROM v_best_scores WHERE game_slug = ? AND score > ?`,
          [game_slug, myScore]
        );
        const totalRows = await query<any[]>(
          `SELECT COUNT(*) as total FROM v_best_scores WHERE game_slug = ?`,
          [game_slug]
        );

        const rankAbove = countBetterRows && countBetterRows.length > 0 ? Number(countBetterRows[0].rank_above) || 0 : 0;
        const total = totalRows && totalRows.length > 0 ? Number(totalRows[0].total) || 1 : 1;

        return {
          player_rank: rankAbove + 1,
          total_players: total,
          best_score: myScore,
        };
      }
    } catch (err) {
      console.warn("[MySQL] getPlayerRank error, using fallback:", err);
    }
  }

  // 2. Fallback JSON
  const all = readLocalScores();
  const matches = all.filter((s) => (s.game_slug === game_slug || s.game_id === game_slug));

  const bestMap = new Map<string, any>();
  for (const s of matches) {
    const key = (s.device_id || s.player_id || s.player_name || s.username || "").toLowerCase();
    const sc = Number(s.score) || 0;
    if (!bestMap.has(key) || sc > bestMap.get(key).score) {
      bestMap.set(key, s);
    }
  }

  const targetKey = device_id.toLowerCase();
  if (!bestMap.has(targetKey)) {
    return { player_rank: 0, total_players: bestMap.size, best_score: 0 };
  }

  const myScore = Number(bestMap.get(targetKey).score) || 0;
  const allScores = Array.from(bestMap.values()).map((v) => Number(v.score) || 0);
  const higherCount = allScores.filter((sc) => sc > myScore).length;

  return {
    player_rank: higherCount + 1,
    total_players: bestMap.size,
    best_score: myScore,
  };
}

// ─────────────────────────────────────────────────────────────
// GAME PLAY TRACKING & GAME BANNERS
// ─────────────────────────────────────────────────────────────

export const ALL_GAMES_META = [
  {
    slug: "anterine-ke-theater",
    title: "Game Anterine Ke Theater",
    category: "Adventure",
    defaultBanner: "/play/anterine-ke-theater/assets/images/Logo.png",
  },
  {
    slug: "grasshopper-collector",
    title: "Game Belalang Yang Membangkang",
    category: "Arcade",
    defaultBanner: "/play/assets/grasshopper-collector_belalang.png",
  },
  {
    slug: "jumping-adventure",
    title: "Game Bibir Yang Telah Dicuri",
    category: "Adventure",
    defaultBanner: "/play/assets/jumping-adventure-github_bibir_1.png",
  },
  {
    slug: "zombie-escape",
    title: "Game Erine In Etherland",
    category: "Survival",
    defaultBanner: "/play/assets/zombie-escape_castle.png",
  },
  {
    slug: "dress-up-erine",
    title: "Game DressUp Erine",
    category: "Fashion",
    defaultBanner: "/games/dress-up-erine/asset/outfit-(1).png",
  },
  {
    slug: "love-erine-meter",
    title: "Love Erine Meter",
    category: "Fun",
    defaultBanner: "/images/cava-logo-round.png",
  },
] as const;

let gamesTablesEnsured = false;

export async function ensureGamesTables(): Promise<void> {
  if (!isMySqlConfigured() || gamesTablesEnsured) return;

  try {
    await query(`
      CREATE TABLE IF NOT EXISTS \`game_scores\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`game_slug\` VARCHAR(100) NOT NULL,
        \`player_name\` VARCHAR(100) NOT NULL,
        \`device_id\` VARCHAR(120) NOT NULL,
        \`score\` INT NOT NULL DEFAULT 0,
        \`duration_seconds\` INT NOT NULL DEFAULT 0,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_gs_slug_score\` (\`game_slug\`, \`score\`),
        INDEX \`idx_gs_device\` (\`device_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS \`game_plays\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`game_slug\` VARCHAR(100) NOT NULL,
        \`player_name\` VARCHAR(100) NULL,
        \`device_id\` VARCHAR(120) NULL,
        \`ip_address\` VARCHAR(64) NULL,
        \`user_agent\` VARCHAR(255) NULL,
        \`played_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX \`idx_gp_slug\` (\`game_slug\`),
        INDEX \`idx_gp_played_at\` (\`played_at\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS \`game_banners\` (
        \`game_slug\` VARCHAR(100) PRIMARY KEY,
        \`banner_url\` VARCHAR(500) NOT NULL,
        \`updated_by\` VARCHAR(100) NULL,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    gamesTablesEnsured = true;
  } catch (err: any) {
    console.warn("[ensureGamesTables] notice:", err?.message);
  }
}

export async function recordGamePlay(params: {
  game_slug: string;
  player_name?: string;
  device_id?: string;
  ip_address?: string;
  user_agent?: string;
}): Promise<{ success: boolean; id?: number }> {
  if (!isMySqlConfigured()) {
    return { success: false };
  }

  await ensureGamesTables();
  const res = await query<any>(
    `INSERT INTO \`game_plays\` (\`game_slug\`, \`player_name\`, \`device_id\`, \`ip_address\`, \`user_agent\`)
     VALUES (?, ?, ?, ?, ?)`,
    [
      params.game_slug.slice(0, 100),
      (params.player_name || "Tamu").slice(0, 100),
      (params.device_id || "").slice(0, 120) || null,
      (params.ip_address || "").slice(0, 64) || null,
      (params.user_agent || "").slice(0, 255) || null,
    ]
  );

  return { success: true, id: res?.insertId };
}

export async function getGamePlayCounts(): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  if (!isMySqlConfigured()) return counts;

  try {
    await ensureGamesTables();
    const rows = await query<any[]>(
      "SELECT `game_slug`, COUNT(*) AS total FROM `game_plays` GROUP BY `game_slug`"
    );
    for (const r of rows || []) {
      counts[r.game_slug] = Number(r.total || 0);
    }
  } catch (err: any) {
    console.warn("[getGamePlayCounts] error:", err?.message);
  }
  return counts;
}

export async function getGameBanners(): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  for (const g of ALL_GAMES_META) {
    map[g.slug] = g.defaultBanner;
  }

  if (!isMySqlConfigured()) return map;

  try {
    await ensureGamesTables();
    const rows = await query<any[]>("SELECT `game_slug`, `banner_url` FROM `game_banners`");
    for (const r of rows || []) {
      if (r.game_slug && r.banner_url) {
        map[r.game_slug] = r.banner_url;
      }
    }
  } catch (err: any) {
    console.warn("[getGameBanners] error:", err?.message);
  }
  return map;
}

export async function upsertGameBanner(
  game_slug: string,
  banner_url: string,
  updated_by?: string
): Promise<void> {
  if (!isMySqlConfigured()) return;
  await ensureGamesTables();
  await query(
    `INSERT INTO \`game_banners\` (\`game_slug\`, \`banner_url\`, \`updated_by\`)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
       \`banner_url\` = VALUES(\`banner_url\`),
       \`updated_by\` = VALUES(\`updated_by\`)`,
    [game_slug, banner_url, updated_by || "Admin"]
  );
}

export async function deleteGameBanner(game_slug: string): Promise<void> {
  if (!isMySqlConfigured()) return;
  await ensureGamesTables();
  await query("DELETE FROM `game_banners` WHERE `game_slug` = ?", [game_slug]);
}
