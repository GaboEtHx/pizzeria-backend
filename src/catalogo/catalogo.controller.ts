import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { CatalogoService } from './catalogo.service';
import { CreateCategoriaDto, CreateProductoDto, UpdateCategoriaDto, UpdateProductoDto } from './dto/catalogo.dto';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class CatalogoController {
  constructor(private catalogo: CatalogoService) {}

  // Cualquier rol autenticado puede leer el catálogo (lo necesita el cajero para vender)
  @Get('categorias')
  getCategorias() {
    return this.catalogo.allCategorias();
  }

  @Get('productos')
  getProductos() {
    return this.catalogo.allProductos();
  }

  // Solo el administrador gestiona el catálogo
  @Post('categorias')
  @Roles(Rol.ADMIN)
  addCategoria(@Body() dto: CreateCategoriaDto) {
    return this.catalogo.addCategoria(dto);
  }

  @Put('categorias/:id')
  @Roles(Rol.ADMIN)
  updateCategoria(@Param('id') id: string, @Body() dto: UpdateCategoriaDto) {
    return this.catalogo.updateCategoria(id, dto);
  }

  @Delete('categorias/:id')
  @Roles(Rol.ADMIN)
  deleteCategoria(@Param('id') id: string) {
    return this.catalogo.deleteCategoria(id);
  }

  @Post('productos')
  @Roles(Rol.ADMIN)
  addProducto(@Body() dto: CreateProductoDto) {
    return this.catalogo.addProducto(dto);
  }

  @Put('productos/:id')
  @Roles(Rol.ADMIN)
  updateProducto(@Param('id') id: string, @Body() dto: UpdateProductoDto) {
    return this.catalogo.updateProducto(id, dto);
  }

  @Delete('productos/:id')
  @Roles(Rol.ADMIN)
  deleteProducto(@Param('id') id: string) {
    return this.catalogo.deleteProducto(id);
  }
}
