import { Global, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema.js'

export const DRIZZLE = Symbol('DRIZZLE')
export type Database = ReturnType<typeof drizzle<typeof schema>>

@Global()
@Module({
  providers: [
    {
      provide: DRIZZLE,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Database =>
        drizzle(new Pool({ connectionString: config.getOrThrow('DATABASE_URL') }), { schema }),
    },
  ],
  exports: [DRIZZLE],
})
export class DbModule {}
