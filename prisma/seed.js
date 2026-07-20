const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const initialProducts = [
  { name: "Mutzig", category: "Bière", priceGros: 7800, priceDetail: 700, bottlesPerCrate: 12, stockGros: 25.0, stockDetail: 24 },
  { name: "33 Export", category: "Bière", priceGros: 7800, priceDetail: 700, bottlesPerCrate: 12, stockGros: 30.0, stockDetail: 18 },
  { name: "Castel", category: "Bière", priceGros: 7800, priceDetail: 700, bottlesPerCrate: 12, stockGros: 15.0, stockDetail: 12 },
  { name: "Kadji", category: "Bière", priceGros: 7800, priceDetail: 700, bottlesPerCrate: 12, stockGros: 20.0, stockDetail: 36 },
  { name: "Dopel", category: "Bière", priceGros: 7800, priceDetail: 700, bottlesPerCrate: 12, stockGros: 10.0, stockDetail: 12 },
  { name: "Booster", category: "Bière", priceGros: 7800, priceDetail: 700, bottlesPerCrate: 12, stockGros: 12.0, stockDetail: 24 },
  { name: "Beaufort", category: "Bière", priceGros: 7200, priceDetail: 700, bottlesPerCrate: 12, stockGros: 18.0, stockDetail: 12 },
  { name: "Manyan", category: "Bière", priceGros: 6000, priceDetail: 700, bottlesPerCrate: 12, stockGros: 8.0, stockDetail: 6 },
  { name: "Chill", category: "Bière", priceGros: 7200, priceDetail: 600, bottlesPerCrate: 12, stockGros: 5.0, stockDetail: 12 },
  { name: "P. Guinness", category: "Bière", priceGros: 15500, priceDetail: 750, bottlesPerCrate: 24, stockGros: 12.0, stockDetail: 24 },
  { name: "G. Guinness", category: "Bière", priceGros: 12500, priceDetail: 1300, bottlesPerCrate: 12, stockGros: 10.0, stockDetail: 12 },
  { name: "ICE", category: "Bière", priceGros: 9500, priceDetail: 800, bottlesPerCrate: 12, stockGros: 8.0, stockDetail: 12 },
  { name: "Isenbeck", category: "Bière", priceGros: 9000, priceDetail: 900, bottlesPerCrate: 12, stockGros: 14.0, stockDetail: 12 },
  { name: "Orijin", category: "Bière", priceGros: 7800, priceDetail: 700, bottlesPerCrate: 12, stockGros: 9.0, stockDetail: 12 },
  { name: "Orangina", category: "Jus", priceGros: 4000, priceDetail: 800, bottlesPerCrate: 24, stockGros: 15.0, stockDetail: 24 },
  { name: "Vimto", category: "Jus", priceGros: 4000, priceDetail: 800, bottlesPerCrate: 24, stockGros: 12.0, stockDetail: 24 },
  { name: "Supermont", category: "Eau", priceGros: 1400, priceDetail: 400, bottlesPerCrate: 12, stockGros: 40.0, stockDetail: 48 },
  { name: "Top", category: "Soda", priceGros: 1400, priceDetail: 400, bottlesPerCrate: 12, stockGros: 20.0, stockDetail: 24 },
  { name: "Vital", category: "Eau", priceGros: 1300, priceDetail: 300, bottlesPerCrate: 12, stockGros: 15.0, stockDetail: 12 },
  { name: "Tangui", category: "Eau", priceGros: 1250, priceDetail: 250, bottlesPerCrate: 12, stockGros: 25.0, stockDetail: 24 }
];

async function main() {
  console.log("Starting seeding...");
  
  // Clear existing products to prevent duplicates on re-run
  await prisma.product.deleteMany({});
  console.log("Cleared existing products.");

  for (const prod of initialProducts) {
    const product = await prisma.product.create({
      data: prod
    });
    console.log(`Created product: ${product.name}`);
  }

  console.log("Seeding finished successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
