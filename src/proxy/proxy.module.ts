import { Module } from '@nestjs/common';
import { ConfigModule } from '../config/config.module';
import { ProxyController } from './proxy.controller';

@Module({
  imports: [ConfigModule],
  controllers: [ProxyController],
})
export class ProxyModule {}
