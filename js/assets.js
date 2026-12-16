const imageCache = new Map();

export const SPRITES = {
    players: {
        triangle: 'assets/neon_triangle.png',
        circle: 'assets/neon_circle.png',
        square: 'assets/neon_square.png'
    },
    sky:'assets/eclipse.png',
    enemies: {
        normal:'assets/abyss_normal.png', fast:'assets/abyss_fast.png',
        tank:'assets/abyss_tank.png', ranged:'assets/abyss_ranged.png', elite:'assets/abyss_elite.png'
    },
    sites: {
        shrine:'assets/abyss_shrine.png', relic:'assets/abyss_relic.png',
        crystal:'assets/abyss_crystal.png', corruption:'assets/abyss_corruption.png'
    },
    bosses: {
        triangle: 'assets/titan_triangle.png',
        circle: 'assets/titan_circle.png',
        square: 'assets/titan_square.png',
        hexagon: 'assets/titan_hexagon.png'
    }
};

export function loadImage(path) {
    if (!path) return null;
    if (!imageCache.has(path)) {
        const image = new Image();
        const entry = { image, ready: false, failed: false };
        image.addEventListener('load', () => { entry.ready = true; });
        image.addEventListener('error', () => { entry.failed = true; });
        image.src = path;
        imageCache.set(path, entry);
    }
    return imageCache.get(path);
}

export function drawSprite(ctx, path, size, rotation = 0) {
    const entry = loadImage(path);
    if (!entry?.ready) return false;
    ctx.save();
    ctx.rotate(rotation);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(entry.image, -size / 2, -size / 2, size, size);
    ctx.restore();
    return true;
}
