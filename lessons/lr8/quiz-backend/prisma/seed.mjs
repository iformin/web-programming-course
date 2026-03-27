import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const seeds = [
  {
    text: '2 + 2 = ? (выбери верный вариант: 4 или 5)',
    type: 'multiple-select',
    correctAnswer: JSON.stringify(['4']),
    points: 1,
  },
  {
    text: 'Столица России: Москва или Питер?',
    type: 'multiple-select',
    correctAnswer: JSON.stringify(['Москва']),
    points: 1,
  },
];

async function main() {
  const category = await prisma.category.upsert({
    where: { slug: 'demo' },
    create: { name: 'Демо', slug: 'demo' },
    update: {},
  });

  for (const q of seeds) {
    const exists = await prisma.question.findFirst({
      where: { categoryId: category.id, text: q.text },
    });
    if (!exists) {
      await prisma.question.create({
        data: {
          categoryId: category.id,
          text: q.text,
          type: q.type,
          correctAnswer: q.correctAnswer,
          points: q.points,
        },
      });
    }
  }

  const total = await prisma.question.count({ where: { categoryId: category.id } });
  console.log(`Seed OK: category "${category.slug}", questions in category: ${total}`);

  const adminSet = await prisma.user.updateMany({
    where: { githubId: '123456' },
    data: { role: 'admin' },
  });
  if (adminSet.count > 0) {
    console.log('Seed: test OAuth user (githubId 123456) → role admin');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
