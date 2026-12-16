import {equipped,count} from './relics.js';
// Haste is additive. Faction and tachyon bonuses reduce the base interval.
export const interval = s => 800 * equipped(s).rate * (1 - s.cooldownRed) / (1 + s.haste);
export const damage = (s, critical) => 15 * equipped(s).power * s.damageMult * (critical ? s.critDmg : 1)
    / (1 + .22 * (s.projCount - 1) / (1 + equipped(s).extra));
export const dps = s => damage(s,false) * (1 + s.critChance * (s.critDmg - 1))
    * count(s) * 1000 / interval(s);

export function absorb(p, amount) {
    const hit = amount * 10 / (10 + p.stats.armor);
    const blocked = Math.min(p.shield,hit);
    p.shield -= blocked;
    p.hp = Math.max(0,p.hp - (hit - blocked));
}

const limits = {quantum_core:6,digital_thrusters:3, energy_matrix:5, targeting_ai:7, overclock_chip:4,
    nano_repair:4, plasma_amplifier:4, multi_launcher:2, gravity_field:4,
    tachyon_processor:3, stellar_forge:2, omega_protocol:1};
const weights = {common:10,rare:6,epic:3,legendary:1};
export function draft(pool, ranks, level) {
    const available = pool.filter(c => (ranks[c.id] || 0) < (limits[c.id] || Infinity)
        && (level >= 5 || c.rarity !== 'legendary'));
    const result = [];
    while (available.length && result.length < 3) {
        let roll = Math.random() * available.reduce((n,c)=>n+weights[c.rarity],0);
        const i = available.findIndex(c => (roll -= weights[c.rarity]) <= 0);
        result.push(...available.splice(i,1));
    }
    return result;
}
