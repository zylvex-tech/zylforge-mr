const fs = require("node:fs");
const sharp = require("sharp");
(async () => {
  fs.mkdirSync("public/media/social", { recursive: true });
  const svg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#09090b"/><path d="M70 86H1130M70 540H1130" stroke="#3f3f46"/><text x="70" y="160" font-family="Arial,sans-serif" font-size="21" fill="#a1a1aa">ENGINEERING OS BY ZYLVEX TECHNOLOGIES</text><text x="70" y="290" font-family="Arial,sans-serif" font-size="68" fill="#fafafa">Build software.</text><text x="70" y="378" font-family="Arial,sans-serif" font-size="68" fill="#00d4c8">Engineer the physical world.</text><text x="70" y="484" font-family="Arial,sans-serif" font-size="22" fill="#a1a1aa">Engineering · Software · Learning · Fabrication preparation</text></svg>`,
  );
  await sharp(svg).png().toFile("public/media/social/og-image.png");
  await sharp("public/media/brand/zylforge-mark-compact.svg")
    .resize(180, 180)
    .png()
    .toFile("public/media/brand/apple-touch-icon.png");
  console.log(
    "Created local-review social image and unchanged-source compact icon derivative.",
  );
})();
