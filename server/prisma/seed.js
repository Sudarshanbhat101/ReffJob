import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
const prisma = new PrismaClient();
async function main() {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@refjobb.local';
    const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMeAdmin123!';
    const existing = await prisma.admin.findUnique({ where: { email: adminEmail } });
    if (!existing) {
        const passwordHash = await bcrypt.hash(adminPassword, 12);
        await prisma.admin.create({
            data: { name: 'Platform Admin', email: adminEmail, passwordHash },
        });
        console.log('Seed: admin created', adminEmail);
    }
    else {
        console.log('Seed: admin already exists');
    }
    await prisma.systemConfig.upsert({
        where: { key: 'college_name' },
        create: { key: 'college_name', value: 'Default College v1' },
        update: {},
    });
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map