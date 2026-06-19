const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('password123', 12);

  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      fullName: 'Demo User',
      email: 'demo@example.com',
      password: hashedPassword,
    },
  });

  const project1 = await prisma.project.create({
    data: {
      name: 'Website Redesign',
      description: 'Complete overhaul of the company website',
      status: 'IN_PROGRESS',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-03-31'),
      userId: user.id,
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: 'Mobile App',
      description: 'Build a new mobile application',
      status: 'NOT_STARTED',
      startDate: new Date('2024-04-01'),
      endDate: new Date('2024-09-30'),
      userId: user.id,
    },
  });

  await prisma.task.createMany({
    data: [
      {
        name: 'Design mockups',
        description: 'Create wireframes and high-fidelity mockups',
        priority: 'HIGH',
        status: 'COMPLETED',
        dueDate: new Date('2024-01-15'),
        projectId: project1.id,
        userId: user.id,
      },
      {
        name: 'Frontend development',
        description: 'Implement the new design in React',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        dueDate: new Date('2024-02-28'),
        projectId: project1.id,
        userId: user.id,
      },
      {
        name: 'Backend API',
        description: 'Build REST API endpoints',
        priority: 'MEDIUM',
        status: 'PENDING',
        dueDate: new Date('2024-03-15'),
        projectId: project1.id,
        userId: user.id,
      },
      {
        name: 'Market research',
        description: 'Research target audience and competitors',
        priority: 'MEDIUM',
        status: 'PENDING',
        dueDate: new Date('2024-04-15'),
        projectId: project2.id,
        userId: user.id,
      },
    ],
  });

  console.log('Database seeded successfully!');
  console.log('Demo credentials: demo@example.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
