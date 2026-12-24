import { Controller, Get, Header } from '@nestjs/common';
import { CatalogoService } from './catalogo.service';

/** Único endpoint sin sesión: la carta que se muestra en la página pública. Solo lectura. */
@Controller('carta')
export class CartaPublicaController {
  constructor(private catalogo: CatalogoService) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  carta() {
    return this.catalogo.cartaPublica();
  }
}
