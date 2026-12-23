-- ============================================================
-- Datos semilla — Sistema Pizzería Gabriel
-- Generado automáticamente. Úsalo SOLO si quieres poblar la base
-- de datos a mano (por ejemplo tras un DROP/CREATE DATABASE).
-- El backend YA siembra estos mismos datos automáticamente la
-- primera vez que arranca (ver SeedService), así que normalmente
-- NO necesitas ejecutar este archivo.
-- ============================================================

USE pizzeria_gabriel;

-- Usuarios (contraseñas: admin/1234, cajero/0000, jefe/5678)
INSERT INTO usuarios (id, nombre, username, password, rol, activo, createdAt, updatedAt) VALUES ("de1338b3-01ec-49a6-a044-cb5983c52605", "Administrador", "admin", "$2a$10$ov5iJ649xA96ujOfVFMyE.31pUEv7tZNNO49vJee6IGYWmR9.YZfm", "admin", 1, "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO usuarios (id, nombre, username, password, rol, activo, createdAt, updatedAt) VALUES ("99815334-5fdb-4543-9059-4ed60eaf184d", "Cajero Principal", "cajero", "$2a$10$31gKwurL4vY8acnBJb5Ffetc9BDsZQPIpzLVD.FQT2hoRf8xYZVeK", "cajero", 1, "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO usuarios (id, nombre, username, password, rol, activo, createdAt, updatedAt) VALUES ("9fcabae7-8c27-4e5b-a046-7dd3a8980a01", "Jefe de Local", "jefe", "$2a$10$hZQtH88.7VrkTRO8K2OxeeyHkMVcK4ItJUhIbNzkVLwCrNrBpxvke", "jefe", 1, "2026-11-23 22:32:46", "2026-11-23 22:32:46");

-- Categorías
INSERT INTO categorias (id, nombre, icon, orden, createdAt) VALUES ("ed3f2040-68a5-4648-a20c-866d3219ac77", "Pizzas Clásicas", "🍕", 0, "2026-11-23 22:32:46");
INSERT INTO categorias (id, nombre, icon, orden, createdAt) VALUES ("1293749e-5e21-4732-ab11-97c87a59ea04", "Pizzas Especiales", "⭐", 1, "2026-11-23 22:32:46");
INSERT INTO categorias (id, nombre, icon, orden, createdAt) VALUES ("a8113d35-ba57-47ce-82a3-37dfe6884748", "Pastas", "🍝", 2, "2026-11-23 22:32:46");
INSERT INTO categorias (id, nombre, icon, orden, createdAt) VALUES ("41d60d8b-bf6a-4766-b503-21b8d89dce5d", "Bebidas", "🥤", 3, "2026-11-23 22:32:46");
INSERT INTO categorias (id, nombre, icon, orden, createdAt) VALUES ("6d7f51a1-719d-4d8e-9787-415af26e0dce", "Postres", "🍰", 4, "2026-11-23 22:32:46");
INSERT INTO categorias (id, nombre, icon, orden, createdAt) VALUES ("597716fa-8e29-4ad9-86af-2da1e86fc6ec", "Entradas", "🥗", 5, "2026-11-23 22:32:46");

-- Productos
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("89d9b950-3a0f-4663-9ea5-6c0fd2770dc9", "Pizza Margherita Personal", 18, "ed3f2040-68a5-4648-a20c-866d3219ac77", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("72d4a35e-bc85-40e6-82ef-cd29868e433f", "Pizza Margherita Familiar", 32, "ed3f2040-68a5-4648-a20c-866d3219ac77", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("8a641543-9264-44f3-a911-fc4f3204b027", "Pizza Napolitana Personal", 20, "ed3f2040-68a5-4648-a20c-866d3219ac77", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("97b8a25a-bcf2-4b02-844b-ceea5e0d15c8", "Pizza Napolitana Familiar", 36, "ed3f2040-68a5-4648-a20c-866d3219ac77", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("a3d5efe6-e86a-4138-8b47-ab2502372fa5", "Pizza Mozzarella Personal", 19, "ed3f2040-68a5-4648-a20c-866d3219ac77", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("94f2921c-c7d4-4d95-b236-1043d0091c62", "Pizza Cuatro Quesos Personal", 25, "1293749e-5e21-4732-ab11-97c87a59ea04", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("fd9d922f-36cf-4c96-8ffe-6e7699fa126f", "Pizza Cuatro Quesos Familiar", 45, "1293749e-5e21-4732-ab11-97c87a59ea04", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("617d7cf9-9be7-4b6f-b3ea-8bddbcb3c15c", "Pizza Hawaiana Personal", 22, "1293749e-5e21-4732-ab11-97c87a59ea04", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("05f3255d-b24c-487a-a167-9e365c9514ee", "Pizza Hawaiana Familiar", 40, "1293749e-5e21-4732-ab11-97c87a59ea04", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("79529f3e-22e6-4338-a43c-f9008fcd9dac", "Pizza BBQ Chicken Personal", 27, "1293749e-5e21-4732-ab11-97c87a59ea04", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("19546379-879f-4411-99ca-5518e78981b5", "Pizza BBQ Chicken Familiar", 48, "1293749e-5e21-4732-ab11-97c87a59ea04", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("b5c09ed2-6b3d-47d5-ba88-fde7ba4c42f4", "Pizza Pepperoni Personal", 24, "1293749e-5e21-4732-ab11-97c87a59ea04", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("eab84c22-7a2c-4407-b58b-ba6f78d17b4c", "Pizza Pepperoni Familiar", 42, "1293749e-5e21-4732-ab11-97c87a59ea04", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("8e0e7c00-e54e-4b94-847c-f4d7ec75a6a3", "Pasta Fettuccini Alfredo", 22, "a8113d35-ba57-47ce-82a3-37dfe6884748", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("961e0670-2657-45b2-9cb1-30ba58a3498f", "Pasta Fettuccini Bolognesa", 22, "a8113d35-ba57-47ce-82a3-37dfe6884748", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("0f73f867-1485-48ee-a913-43b09ec4de45", "Pasta Penne Arrabbiata", 20, "a8113d35-ba57-47ce-82a3-37dfe6884748", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("cf722598-06e6-4f21-9f53-1cc17c2bdfb7", "Pasta Carbonara", 24, "a8113d35-ba57-47ce-82a3-37dfe6884748", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("cadde2c1-f936-4782-8870-ca669b5dd8f8", "Gaseosa Personal", 4, "41d60d8b-bf6a-4766-b503-21b8d89dce5d", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("07b82b9c-2d26-43e5-8ff5-96770cd30c94", "Gaseosa 1.5L", 8, "41d60d8b-bf6a-4766-b503-21b8d89dce5d", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("159d6e20-cc52-4dd0-ae07-17de8bb0b3f7", "Agua Mineral", 3, "41d60d8b-bf6a-4766-b503-21b8d89dce5d", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("1d633570-9c42-47b5-8e07-977d86ff6c61", "Jugo Natural", 7, "41d60d8b-bf6a-4766-b503-21b8d89dce5d", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("ddd43fa8-4903-4197-bbfd-6a98326a0632", "Cerveza", 7, "41d60d8b-bf6a-4766-b503-21b8d89dce5d", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("8d2c9b98-8548-4bab-af76-a4fdcad1b9a4", "Tiramisú", 12, "6d7f51a1-719d-4d8e-9787-415af26e0dce", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("292b281c-7047-45a7-a575-4772e855acf0", "Brownie con Helado", 10, "6d7f51a1-719d-4d8e-9787-415af26e0dce", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("6bfbb84b-5fa2-4a8b-9a55-0ecd4c04ff3d", "Panna Cotta", 10, "6d7f51a1-719d-4d8e-9787-415af26e0dce", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("f8691a61-8cc3-404e-b81f-b9e97072020b", "Pan al Ajo (6 piezas)", 8, "597716fa-8e29-4ad9-86af-2da1e86fc6ec", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("166789f8-795e-40de-939b-296eab680110", "Ensalada César", 15, "597716fa-8e29-4ad9-86af-2da1e86fc6ec", "2026-11-23 22:32:46", "2026-11-23 22:32:46");
INSERT INTO productos (id, nombre, precio, category_id, createdAt, updatedAt) VALUES ("78f6f6c0-3f27-4e3b-b86e-0ba04d4c247f", "Alitas BBQ (8 piezas)", 20, "597716fa-8e29-4ad9-86af-2da1e86fc6ec", "2026-11-23 22:32:46", "2026-11-23 22:32:46");

-- Configuración general
INSERT INTO configuracion (clave, valor, updatedAt) VALUES
("auth", "{\"adminPin\":\"1234\",\"cajeroPin\":\"0000\",\"jefePin\":\"5678\"}", "2026-11-23 22:32:46"),
("boleta", "{\"ruc\":\"20123456789\",\"razonSocial\":\"PIZZERÍA GABRIEL S.A.C.\",\"direccion\":\"Av. Principal 123, Miraflores, Lima\",\"telefono\":\"01-234-5678\",\"email\":\"contacto@pizzeriagabriel.pe\",\"serie\":\"B001\",\"correlativo\":1,\"leyenda\":\"Gracias por su preferencia. ¡Vuelva pronto!\"}", "2026-11-23 22:32:46"),
("factura", "{\"ruc\":\"20123456789\",\"razonSocial\":\"PIZZERÍA GABRIEL S.A.C.\",\"direccion\":\"Av. Principal 123, Miraflores, Lima\",\"telefono\":\"01-234-5678\",\"email\":\"contacto@pizzeriagabriel.pe\",\"serie\":\"F001\",\"correlativo\":1,\"leyenda\":\"Gracias por su preferencia.\"}", "2026-11-23 22:32:46"),
("sistema", "{\"pdfFolder\":\"\",\"autoPrint\":false,\"printerName\":\"\",\"currency\":\"S/\",\"igv\":18,\"apisToken\":\"\"}", "2026-11-23 22:32:46");

INSERT INTO api_tokens (id, proveedor, nombre, token, activo, createdAt) VALUES
("apisperu_principal", "apisperu", "ApisPerú Principal", "", 1, "2026-11-23 22:32:46");
