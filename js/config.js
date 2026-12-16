export const CONFIG = {
    canvasWidth: 1280,
    canvasHeight: 720,
    worldSize: 3000,
    spawnRateMs: 800
};

export const SHAPE_RULES = {
    'triangle': 'square',
    'circle': 'triangle',
    'square': 'circle'
};

export const COLORS = {
    'triangle': '#60e7ed',
    'circle': '#ff6387',
    'square': '#b7ee73'
};

export const FACTIONS = {
    'triangle': {
        color: '#60e7ed',
        bonus: { damageMult: 1.15, critChance: 0.05 }
    },
    'square': {
        color: '#b7ee73',
        bonus: { maxHpMult: 1.20, armor: 2 }
    },
    'circle': {
        color: '#ff6387',
        bonus: { speedMult: 1.15, cooldownRed: 0.10 }
    }
};

// Powerups agora usam chaves i18n
export const POWER_UPS = [
    { id: 'quantum_core', nameKey: 'pu_quantum_n', descKey: 'pu_quantum_d', rarity: 'common', effect: (p) => p.stats.damageMult += 0.10 },
    { id: 'digital_thrusters', nameKey: 'pu_thrust_n', descKey: 'pu_thrust_d', rarity: 'common', effect: (p) => p.stats.speedMult += 0.15 },
    { id: 'energy_matrix', nameKey: 'pu_matrix_n', descKey: 'pu_matrix_d', rarity: 'common', effect: (p) => { p.shieldMax += 20; p.shield += 20; } },
    { id: 'targeting_ai', nameKey: 'pu_target_n', descKey: 'pu_target_d', rarity: 'rare', effect: (p) => p.stats.critChance += 0.06 },
    { id: 'overclock_chip', nameKey: 'pu_overclock_n', descKey: 'pu_overclock_d', rarity: 'rare', effect: (p) => p.stats.haste += 0.12 },
    { id: 'nano_repair', nameKey: 'pu_nano_n', descKey: 'pu_nano_d', rarity: 'rare', effect: (p) => p.stats.regen = Math.round(p.stats.regen*10+4)/10 },
    { id: 'plasma_amplifier', nameKey: 'pu_plasma_n', descKey: 'pu_plasma_d', rarity: 'rare', effect: (p) => p.stats.projSize += 0.25 },
    { id: 'multi_launcher', nameKey: 'pu_multi_n', descKey: 'pu_multi_d', rarity: 'epic', effect: (p) => p.stats.projCount += 1 },
    { id: 'gravity_field', nameKey: 'pu_grav_n', descKey: 'pu_grav_d', rarity: 'epic', effect: (p) => p.stats.magnet += 0.50 },
    { id: 'tachyon_processor', nameKey: 'pu_tachyon_n', descKey: 'pu_tachyon_d', rarity: 'epic', effect: (p) => p.stats.cooldownRed += 0.08 },
    { id: 'stellar_forge', nameKey: 'pu_forge_n', descKey: 'pu_forge_d', rarity: 'legendary', effect: (p) => { p.stats.damageMult += 0.15; p.stats.critDmg += 0.25; } },
    { id: 'omega_protocol', nameKey: 'pu_omega_n', descKey: 'pu_omega_d', rarity: 'legendary', effect: (p) => { p.stats.projCount += 2; p.stats.haste += 0.25; } }
];

function sound(src) {
    if(typeof Audio==="undefined")return {};
    const track = new Audio();
    track.preload = 'none';
    track.src = src;
    return track;
}

export const AUDIO = {
    introneon: sound('audio/introneon.mp3'),
    bgm: sound('audio/bgm_loop.mp3'),
    hit: sound('audio/hit.mp3'),
    explosion: sound('audio/explosion.mp3'),
    powerup: sound('audio/powerup.mp3'),
    laser: sound('audio/laser.mp3'),
    death: sound('audio/death.mp3'),
    colision: sound('audio/colision.mp3'),
    clickhud: sound('audio/clickhud.mp3'),
    gamestart: sound('audio/gamestart.mp3'),
    soundbossatk: sound('audio/soundbossatk.mp3'),
    bossdefeat: sound('audio/bossdefeat.mp3'),
    bossbgm: sound('audio/boss.mp3')
};

AUDIO.introneon.loop = true;
AUDIO.bgm.loop = true;
AUDIO.bossbgm.loop = true;
AUDIO.introneon.volume = 0.5;
AUDIO.bgm.volume = 0.5;
AUDIO.bossbgm.volume = 0.6;