import { PrismaClient } from '@prisma/client'


import { PrismaPg } from '@prisma/adapter-pg'

const url = process.env.DATABASE_URL!
const isLocal = url.includes('localhost') || url.includes('127.0.0.1')

const adapter = new PrismaPg({
  connectionString: url,
  ssl: isLocal ? false : { rejectUnauthorized: false },
})

declare global {
  var __prisma: PrismaClient | undefined
}

export const prisma = globalThis.__prisma || new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = prisma
}
