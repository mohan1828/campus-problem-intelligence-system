const fs = require('fs');

const seedPath = 'server/prisma/seed.ts';
let seedContent = fs.readFileSync(seedPath, 'utf8');

const outputContent = fs.readFileSync('scratch/seed_output.txt', 'utf8');

const startTag = "  console.log('Seeding Assets...');";
const endTag = "  console.log('Seed completed successfully!');";

const startIndex = seedContent.indexOf(startTag);
const endIndex = seedContent.indexOf(endTag);

if (startIndex !== -1 && endIndex !== -1) {
  const before = seedContent.substring(0, startIndex + startTag.length + 1);
  const after = seedContent.substring(endIndex);
  
  const mid = `
  const assetsData = [
${outputContent.split('];')[0].split('const assetsData = [')[1].trim()}
  ];

  await prisma.asset.createMany({ data: assetsData });

  console.log('Seeding Asset Dependencies...');
  
  const dep = async (assetId: string, dependentOnId: string, id: string) => {
    await prisma.assetDependency.create({ data: { id, assetId, dependentOnId } });
  };

${outputContent.split('];')[1].trim()}
\n`;

  fs.writeFileSync(seedPath, before + mid + after);
  console.log('Successfully patched seed.ts');
} else {
  console.log('Failed to find tags in seed.ts');
}
