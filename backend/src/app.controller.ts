import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /** Host root — uptime monitors point at the bare host with no path. */
  @Public()
  @Get()
  rootHealth() {
    return this.appService.health();
  }

  /** Prefixed as /api/health (Render healthCheckPath, detailed probes). */
  @Public()
  @Get('health')
  health() {
    return this.appService.health();
  }
}
